/**
 * Runs the import logic against the real generated JSON, with a mock of
 * the Figma Plugin API. Catches ordering and alias errors before the plugin is
 * loaded in Figma.
 *
 *   node scripts/smoke-test.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { figma, state } from './figma-mock.js';
import { serializeState } from './serialize-mock.js';
import { dependencyOrder, planImports } from '../src/contract.js';

// The modules talk to a global `figma`, just like in the sandbox.
globalThis.figma = figma;

const { importVariables } = await import('../src/variables.js');
const { importComponentSet } = await import('../src/components.js');
const { importIconSet } = await import('../src/icons.js');
const { loadVariableIndex } = await import('../src/bindings.js');
const { diagnoseColors } = await import('./diagnose.js');

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(__dirname, '..', '..', '..');

const problems = [];
const log = {
  info: () => {},
  // Exists so the progress messages in the import actually come through here
  // and a typo in them stands out.
  progress: () => {},
  warn: (message) => problems.push({ level: 'warn', message }),
  error: (message) => problems.push({ level: 'error', message }),
};

function check(label, condition, detail) {
  const mark = condition ? '  ✓' : '  ✗';
  console.log(`${mark} ${label}${detail ? `  ${detail}` : ''}`);
  if (!condition) process.exitCode = 1;
}

/** The first layer with a fill, in these layers or deeper. */
function firstPainted(nodes) {
  for (const node of nodes) {
    if (node.fills?.length) return node;
    const found = firstPainted(node.children ?? []);
    if (found) return found;
  }
  return undefined;
}

/** All INSTANCE specs in a component set, nested ones included. */
function instanceSpecsOf(value) {
  if (Array.isArray(value)) return value.flatMap(instanceSpecsOf);
  if (!value || typeof value !== 'object') return [];
  const own = value.type === 'INSTANCE' ? [value] : [];
  return [...own, ...Object.values(value).flatMap(instanceSpecsOf)];
}

function read(relative) {
  return JSON.parse(fs.readFileSync(path.join(monorepoRoot, relative), 'utf8'));
}

/**
 * The paint that carries the color of an icon.
 *
 * Not `children[0]`: an icon from the icon set is an instance with `Group >
 * Shape` inside, while a baked-in icon is a frame with separate vectors.
 * The first layer with a paint is in both cases the layer that determines
 * the color.
 */
function iconPaint(node) {
  if (!node) return undefined;
  const paint = node.fills?.[0] ?? node.strokes?.[0];
  if (paint) return paint;
  for (const child of node.children ?? []) {
    const found = iconPaint(child);
    if (found) return found;
  }
  return undefined;
}

/**
 * The name of a component property from its key.
 *
 * Figma keys `componentPropertyDefinitions` on `name#nodeId:sessionId` and
 * does not put the name on the definition. So the plugin does this too, and the test must
 * read along the same route as what it checks.
 */
function propertyNameOf(key) {
  const suffix = key.lastIndexOf('#');
  return suffix === -1 ? key : key.slice(0, suffix);
}

/**
 * The component files, in the order in which a designer must
 * import them: a set that contains instances of another comes after that other.
 * The other way round the plugin refuses, and then the test would test a situation that
 * does not occur in Figma. The same order the plugin itself picks.
 */
function inDependencyOrder(files) {
  const specs = new Map(
    files.map((file) => [file, read(`packages/figma-sync/dist/${file}`)])
  );
  return dependencyOrder(files, (file) => specs.get(file).componentSet);
}

const componentFiles = inDependencyOrder(
  fs
    .readdirSync(path.join(monorepoRoot, 'packages/figma-sync/dist'))
    .filter((file) => file.endsWith('.json'))
    // icons.json has its own schema and its own section below.
    .filter((file) => file !== 'icons.json')
);

/** All INSTANCE specs in a tree, with the built layer alongside. */
function pairInstances(node, spec, into = []) {
  if (spec?.type === 'INSTANCE') {
    into.push({ node, spec });
    return into;
  }
  (spec?.children ?? []).forEach((childSpec, index) =>
    pairInstances(node?.children?.[index], childSpec, into)
  );
  return into;
}

// =============================================================================
// Order of a selection
// =============================================================================

// What the plugin does with files chosen all at once: the file picker
// delivers them alphabetically, and then button.json comes before variables.json.
{
  const selection = [
    ...[...componentFiles, 'icons.json'].map((file) => ({
      name: file,
      payload: read(`packages/figma-sync/dist/${file}`),
    })),
    {
      name: 'variables.json',
      payload: read('packages/design-tokens/dist/figma/variables.json'),
    },
    { name: 'iets-anders.json', payload: { $schema: 'iets/1' } },
  ].sort((a, b) => a.name.localeCompare(b.name));

  const { jobs, rejected } = planImports(selection);
  const kinds = jobs.map((job) => job.kind);
  check(
    'een selectie gaat op volgorde: variables, dan iconen, dan componenten',
    kinds[0] === 'variables' &&
      kinds[1] === 'icons' &&
      kinds.slice(2).every((kind) => kind === 'components'),
    kinds.slice(0, 3).join(', ')
  );

  const position = new Map(
    jobs.map((job, index) => [
      `${job.payload.componentSet?.page}|${job.payload.componentSet?.name}`,
      index,
    ])
  );
  const tooEarly = jobs.filter((job, index) =>
    (job.payload.componentSet?.dependsOn ?? []).some(
      ({ name, page }) => position.get(`${page}|${name}`) > index
    )
  );
  check(
    'een set komt ná de sets waar hij instances van bevat',
    tooEarly.length === 0,
    tooEarly.map((job) => job.name).join(', ')
  );
  check(
    'een onbekend schema wordt geweigerd en niet geïmporteerd',
    rejected.length === 1 && rejected[0].name === 'iets-anders.json'
  );
}

// =============================================================================
// Order: components without variables
// =============================================================================

// This must come before the variables import, because after it they do exist. A component
// set that comes in with fixed values looks fine but does not follow the
// theme switch; letting that happen silently is worse than refusing.
console.log('\n=== import zonder variables ===');
let refused = false;
try {
  await importComponentSet(
    read(`packages/figma-sync/dist/${componentFiles[0]}`),
    log
  );
} catch (error) {
  refused = /variables\.json/.test(error.message);
}
check('componenten importeren zonder variables wordt geweigerd', refused);

let iconsRefused = false;
try {
  await importIconSet(read('packages/figma-sync/dist/icons.json'), log);
} catch (error) {
  iconsRefused = /variables\.json/.test(error.message);
}
check('iconen importeren zonder variables wordt geweigerd', iconsRefused);

// =============================================================================
// Variables
// =============================================================================

console.log('\n=== variables.json ===');
const variablesPayload = read(
  'packages/design-tokens/dist/figma/variables.json'
);

// A file from before #328: Density had modes without a theme. They must be
// renamed and not stay, otherwise the collection counts 9 modes
// and every frame where a designer chose a mode loses that choice.
const legacyDensity = figma.variables.createVariableCollection('dsn/Density');
const legacyModeNames = Object.keys(
  variablesPayload.collections.find((c) => c.name === 'dsn/Density')
    .renamedModes ?? {}
);
legacyModeNames.forEach((name, index) => {
  if (index === 0)
    legacyDensity.renameMode(legacyDensity.modes[0].modeId, name);
  else legacyDensity.addMode(name);
});
const legacyModeIds = Object.fromEntries(
  legacyDensity.modes.map((mode) => [mode.name, mode.modeId])
);

// A file from before the rename: the semantic tokens lived in a collection
// called `dsn/Primitives`. The import must rename it, not create
// `dsn/Semantic` next to it, otherwise every existing binding stays on the
// old collection.
const semanticSpec = variablesPayload.collections.find(
  (c) => c.name === 'dsn/Semantic'
);
const legacySemantic =
  figma.variables.createVariableCollection('dsn/Primitives');
const legacyVariableSpec = semanticSpec.variables[0];
const legacyVariable = figma.variables.createVariable(
  legacyVariableSpec.name,
  legacySemantic,
  legacyVariableSpec.type
);

const result = await importVariables(variablesPayload, log);

const expectedVariables = variablesPayload.collections.reduce(
  (total, collection) => total + collection.variables.length,
  0
);

check(
  'collections aangemaakt',
  state.collections.length === variablesPayload.collections.length,
  `${state.collections.length}/${variablesPayload.collections.length}`
);
check(
  'variables aangemaakt',
  state.variables.length === expectedVariables,
  `${state.variables.length}/${expectedVariables}`
);

const density = state.collections.find((c) => c.name === 'dsn/Density');
// Per theme: default is fluid (one mode per viewport), information-dense is
// fixed (one mode). Three per theme, for every theme the token build found.
const themeCount = read('packages/design-tokens/dist/json/themes.json').themes
  .length;
check(
  `Density heeft ${themeCount * 3} modes`,
  density && density.modes.length === themeCount * 3,
  density ? density.modes.map((m) => m.name).join(', ') : 'ontbreekt'
);

const renamedModes =
  variablesPayload.collections.find((c) => c.name === 'dsn/Density')
    .renamedModes ?? {};
const keptIds = Object.entries(renamedModes).filter(
  ([from, to]) =>
    density?.modes.find((mode) => mode.name === to)?.modeId ===
    legacyModeIds[from]
);
check(
  'oude Density-modes hernoemd met behoud van modeId',
  legacyModeNames.length === 3 && keptIds.length === legacyModeNames.length,
  `${keptIds.length}/${legacyModeNames.length}`
);

check(
  'dsn/Primitives hernoemd naar dsn/Semantic met behoud van id',
  legacySemantic.name === 'dsn/Semantic' &&
    !state.collections.some((c) => c.name === 'dsn/Primitives') &&
    state.collections.filter((c) => c.name === 'dsn/Semantic').length === 1,
  state.collections.map((c) => c.name).join(', ')
);
check(
  'bestaande variable in dsn/Semantic hergebruikt',
  state.variables.filter(
    (v) =>
      v.name === legacyVariableSpec.name &&
      v.variableCollectionId === legacySemantic.id
  ).length === 1 && state.variables.includes(legacyVariable)
);

// Every variable must have a value for every mode of its collection.
let missingValues = 0;
for (const collection of state.collections) {
  const modeIds = collection.modes.map((m) => m.modeId);
  for (const variable of state.variables.filter(
    (v) => v.variableCollectionId === collection.id
  )) {
    for (const modeId of modeIds) {
      if (variable.valuesByMode[modeId] === undefined) missingValues += 1;
    }
  }
}
check(
  'elke variable heeft een waarde per mode',
  missingValues === 0,
  `${missingValues} gaten`
);

// Aliases must point to an existing variable.
const byId = new Map(state.variables.map((v) => [v.id, v]));
let brokenAliases = 0;
let aliasValues = 0;
for (const variable of state.variables) {
  for (const value of Object.values(variable.valuesByMode)) {
    if (value && value.type === 'VARIABLE_ALIAS') {
      aliasValues += 1;
      if (!byId.has(value.id)) brokenAliases += 1;
    }
  }
}
check(
  'aliassen wijzen naar bestaande variables',
  brokenAliases === 0,
  `${aliasValues} aliaswaarden`
);
check(
  'aliassen gelegd',
  result.aliasFailed === 0,
  `${result.aliasCount} variables`
);

// Sample: a component token must refer through to the typography scale.
const paragraph = state.variables.find(
  (v) => v.name === 'paragraph/default/font-size'
);
const paragraphTarget =
  paragraph && byId.get(Object.values(paragraph.valuesByMode)[0]?.id);
check(
  'paragraph/default/font-size aliast naar text/font-size/md',
  paragraphTarget && paragraphTarget.name === 'text/font-size/md',
  paragraphTarget ? paragraphTarget.name : 'geen alias'
);

// Shadows: one effect style per semantic shadow token, with the color of each
// layer bound to a Semantic variable. Without that binding the style does not follow the
// light/dark switch: in start-dark the shadow is five times as dark.
const expectedStyles = variablesPayload.effectStyles ?? [];
check(
  'effect styles aangemaakt',
  expectedStyles.length > 0 &&
    state.effectStyles.length === expectedStyles.length &&
    result.effectStyles.created === expectedStyles.length,
  state.effectStyles.map((style) => style.name).join(', ')
);
const unboundShadowColors = state.effectStyles.flatMap((style) =>
  style.effects
    .filter((effect) => {
      const variable = byId.get(effect.boundVariables?.color?.id);
      return !variable || !variable.name.startsWith('color/shadow/');
    })
    .map(() => style.name)
);
check(
  'elke schaduwkleur hangt aan een color/shadow-variable',
  unboundShadowColors.length === 0,
  unboundShadowColors.length ? unboundShadowColors.join(', ') : ''
);
const styleIds = state.effectStyles.map((style) => style.id).join('|');

// Idempotent: running again must not duplicate anything.
const beforeRerun = state.variables.length;
const variablesRerun = await importVariables(variablesPayload, log);
check(
  'tweede import dupliceert niets',
  state.variables.length === beforeRerun,
  `${state.variables.length} variables`
);
// A layer a designer attached to a style is attached to its id.
check(
  'tweede import werkt de effect styles bij in plaats van ze te vervangen',
  state.effectStyles.map((style) => style.id).join('|') === styleIds &&
    variablesRerun.effectStyles.updated === expectedStyles.length &&
    variablesRerun.effectStyles.created === 0,
  `${variablesRerun.effectStyles.updated} bijgewerkt`
);

// =============================================================================
// Order: components without icon set
// =============================================================================

// An instance swap property swaps the mainComponent of an instance.
// Without an icon set the icon layers are baked-in SVGs and there is nothing to
// swap. That must be reported, not silently skipped: silently skipping
// is exactly the manual work that has to be redone after every import.
console.log('\n=== import zonder iconset ===');
const buttonSpec = read('packages/figma-sync/dist/button.json');
const declared = buttonSpec.componentSet.componentProperties ?? [];
check(
  'button.json declareert component properties',
  declared.length > 0,
  declared.map((property) => property.name).join(', ')
);

const beforeIconless = problems.length;
const iconless = await importComponentSet(buttonSpec, log);
const iconlessProblems = problems.slice(beforeIconless);

check(
  'de ingebakken iconen worden gemeld',
  iconlessProblems.some(
    (problem) => problem.level === 'warn' && /icons\.json/.test(problem.message)
  ),
  'waarschuwing over icons.json'
);
check(
  'instance swap properties worden gerapporteerd als niet gelegd',
  declared
    .filter((property) => property.type === 'INSTANCE_SWAP')
    .every((property) =>
      iconlessProblems.some(
        (problem) =>
          problem.level === 'error' && problem.message.includes(property.name)
      )
    ),
  'fout per instance swap'
);
check(
  'de properties die wél kunnen worden gewoon gelegd',
  iconless.properties.includes('label') &&
    iconless.properties.includes('showIconStart'),
  iconless.properties.join(', ')
);

// =============================================================================
// Iconen
// =============================================================================

// Before the components: soon the icons in a Button are instances of these
// components, and then they must already exist.
console.log('\n=== icons.json ===');
const iconsPayload = read('packages/figma-sync/dist/icons.json');
// The icon import opens the icon page to be able to build and should afterwards
// restore what the designer had open.
const pageBeforeIcons = figma.currentPage;
const icons = await importIconSet(iconsPayload, log);

const iconsPage = state.root.children.find(
  (page) => page.name === iconsPayload.iconSet.page
);
check(
  'eigen pagina aangemaakt',
  Boolean(iconsPage),
  iconsPage ? iconsPage.name : 'ontbreekt'
);
check(
  'alle iconen als component',
  iconsPage &&
    iconsPage.children.filter((node) => node.type === 'COMPONENT').length ===
      iconsPayload.iconSet.icons.length,
  `${iconsPage?.children.length ?? 0}/${iconsPayload.iconSet.icons.length}`
);

// The icon import opens its own page to be able to build, but should not drag the
// designer along: when it finishes, whatever was open is open again.
check(
  'de iconimport laat de open pagina met rust',
  figma.currentPage === pageBeforeIcons,
  figma.currentPage.name
);

// The names are the link between code and Figma: an instance swap will
// point to an icon by name.
const registrySource = fs.readFileSync(
  path.join(
    monorepoRoot,
    'packages/components-react/src/Icon/icon-registry.generated.ts'
  ),
  'utf8'
);
const registryNames = [
  ...registrySource
    .match(/export type IconName =([\s\S]*?);/)[1]
    .matchAll(/'([^']+)'/g),
].map((match) => match[1]);
const figmaNames = (iconsPage?.children ?? []).map((node) => node.name);
check(
  'namen komen overeen met icon-registry.generated.ts',
  registryNames.length === figmaNames.length &&
    registryNames.every((name) => figmaNames.includes(name)),
  `${figmaNames.length} in Figma, ${registryNames.length} in de registry`
);

// Without wrapper: createNodeFromSvg returns a frame, and that frame should not
// stay in between.
const wrapped = (iconsPage?.children ?? []).filter((component) =>
  component.children.some((child) => child.isSvg)
);
check(
  'geen wrapperframe rond de vectoren',
  wrapped.length === 0,
  wrapped.length ? `${wrapped.length} iconen` : ''
);

// Build debris. `createNodeFromSvg` puts its frame on the current page and
// `outlineStroke()` can do that too; if anything of that remains, it is
// a half-built icon left behind on the page.
const leftovers = (iconsPage?.children ?? []).filter(
  (node) => node.type !== 'COMPONENT'
);
check(
  'geen losse lagen op de iconpagina',
  leftovers.length === 0,
  leftovers.length
    ? `${leftovers.length}x, o.a. ${leftovers[0].type} "${leftovers[0].name}"`
    : ''
);

// This is the check that would have caught the swap bug. Figma finds the overrides on
// an instance back via the **layer path**. If that path differs per icon, then
// the color override lands on a different layer than intended after a swap: the glyph
// keeps the default color and another layer gets the color meant for the glyph.
// That is exactly what happened when the number of vector layers per
// icon varied from 1 to 4.
const shapes = [];
for (const component of iconsPage?.children ?? []) {
  const path = [];
  let node = component;
  while (node.children.length) {
    node = node.children[0];
    path.push(`${node.type}:${node.name}`);
  }
  const layers = (function count(current) {
    return current.children.reduce((total, child) => total + count(child), 1);
  })(component);
  shapes.push({ name: component.name, path: path.join(' > '), layers });
}
const wrongShape = shapes.filter(
  (icon) => icon.path !== 'GROUP:Group > VECTOR:Shape' || icon.layers !== 3
);
check(
  'elk icoon heeft dezelfde laagstructuur (Group > Shape)',
  wrongShape.length === 0,
  wrongShape.length
    ? `${wrongShape.length}x afwijkend, o.a. ${wrongShape[0].name}: ${wrongShape[0].path} (${wrongShape[0].layers} lagen)`
    : `${shapes.length} iconen`
);

// A line icon and a filled icon must take their color from the same field,
// otherwise an override on `fills` lands on one icon and not on the
// other.
const withStrokes = (iconsPage?.children ?? []).filter((component) => {
  const walk = (node) =>
    (Array.isArray(node.strokes) && node.strokes.length) ||
    node.children.some(walk);
  return walk(component);
});
check(
  'geen enkel icoon draagt zijn kleur nog op een stroke',
  withStrokes.length === 0,
  withStrokes.length
    ? `${withStrokes.length}x, o.a. ${withStrokes[0].name}`
    : 'alles is een vulling'
);

// An icon that is not bound to a variable stays black when the file switches to
// dark.
check(
  'iconen aan een kleur-variable gebonden',
  icons.bindings.bound === iconsPayload.iconSet.icons.length,
  `${icons.bindings.bound}/${iconsPayload.iconSet.icons.length}`
);
check(
  'geen ontbrekende variables',
  icons.bindings.missing.length === 0,
  icons.bindings.missing.join(', ')
);

// Idempotent, and stricter than for the variables: the node id must stay the same.
// A new component with the same name is a different component to Figma, and
// then every placed instance gets detached.
const idsBefore = new Map(
  (iconsPage?.children ?? []).map((node) => [node.name, node.id])
);
const moved = iconsPage.children[0];
moved.x = 999;

const again = await importIconSet(iconsPayload, log);
check(
  'tweede import dupliceert niets',
  iconsPage.children.length === iconsPayload.iconSet.icons.length,
  `${iconsPage.children.length} componenten`
);
check(
  'tweede import werkt bij in plaats van te vervangen',
  again.updated === iconsPayload.iconSet.icons.length && again.created === 0,
  `${again.updated} bijgewerkt, ${again.created} nieuw`
);
check(
  'instances blijven aan hetzelfde component hangen',
  iconsPage.children.every((node) => idsBefore.get(node.name) === node.id),
  'node-ids ongewijzigd'
);
check(
  'een verplaatst icoon wordt niet teruggeduwd',
  moved.x === 999,
  `x=${moved.x}`
);

// =============================================================================
// Order: a composition without its target components
// =============================================================================

// A set with instances of another set can only come once that other one exists.
// Continuing would yield a rebuilt copy that does not move along, and you cannot see
// that from the set. So the plugin must refuse, with a message that says
// what has to come first, and before anything is put on the page.
const allComposed = componentFiles
  .map((file) => ({ file, payload: read(`packages/figma-sync/dist/${file}`) }))
  .filter(({ payload }) => (payload.componentSet.dependsOn ?? []).length);
// A set none of whose target sets is in the file yet. The Button set was
// already imported above (without icons), so ActionGroup does not count.
const present = new Set(
  state.root.children.flatMap((page) =>
    page.children.map((node) => `${page.name}|${node.name}`)
  )
);
const composed = allComposed.find(({ payload }) =>
  payload.componentSet.dependsOn.every(
    ({ name, page }) => !present.has(`${page}|${name}`)
  )
);

check(
  'er is minstens één set met instances van een andere set',
  Boolean(composed)
);

if (composed) {
  const pagesBefore = state.root.children.length;
  let refusal = null;
  try {
    await importComponentSet(composed.payload, log);
  } catch (error) {
    refusal = error;
  }
  const firstTarget = composed.payload.componentSet.dependsOn[0];
  check(
    `${composed.file} wordt geweigerd zolang zijn doelsets ontbreken`,
    refusal?.message.includes(firstTarget.name) &&
      refusal.message.includes(firstTarget.page),
    refusal ? refusal.message.slice(0, 120) : 'niet geweigerd'
  );
  check(
    'bij die weigering is er niets op een pagina gezet',
    state.root.children.length === pagesBefore
  );
}

// =============================================================================
// Componenten
// =============================================================================

for (const file of componentFiles) {
  console.log(`\n=== ${file} ===`);
  const payload = read(`packages/figma-sync/dist/${file}`);
  const before = problems.length;

  // Every component is imported twice, and all checks below
  // look at the result of the second. An import that is only correct on an empty
  // file is worthless for a library that is already in use: the
  // second is the import a designer runs in practice.
  await importComponentSet(payload, log);

  const componentPage = state.root.children.find(
    (page) => page.name === payload.componentSet.page
  );
  // A matrix without axes yields no component set but a standalone
  // component in a canvas frame with the same name. A set in Figma must have an
  // axis, and an axis with one value is a property a designer
  // gets nothing from.
  const single =
    payload.componentSet.components.length === 1 &&
    Object.keys(payload.componentSet.components[0].variantProperties ?? {})
      .length === 0;

  const setsHere = () =>
    (componentPage?.children ?? []).filter(
      (node) =>
        node.type === (single ? 'FRAME' : 'COMPONENT_SET') &&
        node.name === payload.componentSet.name
    );
  const firstSet = setsHere()[0];
  const idsAfterFirst = new Map(
    (firstSet?.children ?? []).map((variant) => [variant.name, variant.id])
  );
  // The nested instances of the first import. A second import should
  // reuse them: they carry the overrides that a placed instance of
  // this set inherits (see issue #388, for the icons).
  const nestedAfterFirst = (firstSet?.children ?? []).map((variant, index) => {
    const spec = payload.componentSet.components[index]?.node;
    const root = spec?.type === 'FRAME' ? variant : variant?.children?.[0];
    return pairInstances(root, spec).map(({ node }) => node?.id);
  });

  const imported = await importComponentSet(payload, log);

  check(
    'alle varianten gebouwd',
    imported.variants === payload.componentSet.components.length,
    `${imported.variants}/${payload.componentSet.components.length}`
  );
  check(
    single ? 'als los component geïmporteerd' : 'component set gecombineerd',
    single
      ? imported.single === true &&
          setsHere()[0]?.children[0]?.type === 'COMPONENT'
      : imported.combined === true
  );

  // Every component gets its own page. Without that separation one
  // page with 73 component sets clogs up and nothing can be found anymore.
  check(
    single
      ? 'er staat precies één canvasframe met deze naam op zijn eigen pagina'
      : 'er staat precies één set met deze naam op zijn eigen pagina',
    setsHere().length === 1,
    `${setsHere().length}x op ${payload.componentSet.page}`
  );
  check(
    'de plugin meldt op welke pagina de set staat',
    imported.page === payload.componentSet.page,
    imported.page
  );

  const setNode = setsHere()[0];

  // The core of updating: a variant that is recreated has
  // the same name but a different node id, and then every placed
  // instance detaches.
  check(
    'de tweede import werkt de varianten bij in plaats van ze te vervangen',
    imported.created === 0 &&
      imported.updated === payload.componentSet.components.length &&
      setNode?.id === firstSet?.id &&
      (setNode?.children ?? []).every(
        (variant) => idsAfterFirst.get(variant.name) === variant.id
      ),
    `${imported.updated} bijgewerkt, ${imported.created} nieuw`
  );

  // The root element is the component itself, so the built tree starts at the
  // component node and not at a frame inside it. Exception: a root that
  // collapses entirely into text or a vector cannot be itself, so
  // there the plugin does put a frame around it and the spec sits one layer deeper.
  const built = (index) => {
    const variant = setNode?.children[index];
    const rootType = payload.componentSet.components[index].node.type;
    return rootType === 'FRAME' ? variant : variant?.children[0];
  };

  const fresh = problems
    .slice(before)
    .filter((p) => !payload.warnings.includes(p.message));
  const errors = fresh.filter((p) => p.level === 'error');
  check(
    'geen importfouten',
    errors.length === 0,
    errors.map((e) => e.message).join(' | ')
  );

  const sizingWarnings = fresh.filter((p) =>
    p.message.includes('layoutSizing')
  );
  check(
    'geen ongeldige sizing',
    sizingWarnings.length === 0,
    sizingWarnings.length ? sizingWarnings[0].message : ''
  );

  const placementWarnings = fresh.filter((p) =>
    p.message.includes('plaatsing')
  );
  check(
    'geen mislukte plaatsingen',
    placementWarnings.length === 0,
    placementWarnings.length ? placementWarnings[0].message : ''
  );

  // Icons inherit currentColor in the browser; Figma turns them black if the
  // color is not passed on explicitly.
  const black = [];
  const visit = (node, spec) => {
    if (spec?.type === 'VECTOR' && spec.fills?.length) {
      const paint = iconPaint(node);
      const expected = spec.fills[0].color;
      if (
        !paint ||
        paint.color.r !== expected.r ||
        paint.color.g !== expected.g ||
        paint.color.b !== expected.b
      ) {
        black.push(spec.name ?? 'icon');
      }
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      visit(node.children?.[index], childSpec)
    );
  };
  for (const [index, component] of payload.componentSet.components.entries()) {
    visit(built(index), component.node);
  }
  check(
    'iconen dragen de tekstkleur',
    black.length === 0,
    black.length ? `${black.length} zwart gebleven` : ''
  );

  // Without gridColumnSizes Figma keeps its own default (all tracks
  // FLEX) and all columns become equally wide, regardless of the CSS.
  const gridMismatch = [];
  const checkGrid = (node, spec) => {
    if (spec?.layoutMode === 'GRID') {
      const applied = node?.gridColumnSizes ?? [];
      if (
        applied.length !== spec.gridColumnSizes.length ||
        applied.some((track, i) => track.type !== spec.gridColumnSizes[i].type)
      ) {
        gridMismatch.push(spec.name ?? 'grid');
      }
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      checkGrid(node?.children?.[index], childSpec)
    );
  };
  for (const [index, component] of payload.componentSet.components.entries()) {
    checkGrid(built(index), component.node);
  }
  // The placement setting of a grid should land on the node. Without this
  // check a value Figma refuses would only give a warning
  // (the plugin no longer breaks off on it) and the set would silently look
  // different in Figma than the spec asks. That is how 'AUTO' got through the mock.
  const positioningMismatch = [];
  const checkPositioning = (node, spec) => {
    if (
      spec?.gridItemsPositioning &&
      node?.gridItemsPositioning !== spec.gridItemsPositioning
    ) {
      positioningMismatch.push(
        `${spec.name}: ${node?.gridItemsPositioning} i.p.v. ${spec.gridItemsPositioning}`
      );
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      checkPositioning(node?.children?.[index], childSpec)
    );
  };
  for (const [index, component] of payload.componentSet.components.entries()) {
    checkPositioning(built(index), component.node);
  }
  check(
    'de plaatsingsstand van een grid is toegepast',
    positioningMismatch.length === 0,
    positioningMismatch.length
      ? `${positioningMismatch.length}x, o.a. ${positioningMismatch[0]}`
      : ''
  );

  // A span without an anchor comes from auto-placement (`grid-column: span N`). It
  // should land on the layer, otherwise a twelve-column GridItem is
  // one column wide in Figma.
  const spanMismatch = [];
  const checkSpan = (node, spec) => {
    if (spec?.gridColumnSpan && node?.gridColumnSpan !== spec.gridColumnSpan) {
      spanMismatch.push(
        `${spec.name}: ${node?.gridColumnSpan} i.p.v. ${spec.gridColumnSpan}`
      );
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      checkSpan(node?.children?.[index], childSpec)
    );
  };
  for (const [index, component] of payload.componentSet.components.entries()) {
    checkSpan(built(index), component.node);
  }
  check(
    'grid-spans toegepast',
    spanMismatch.length === 0,
    spanMismatch.length
      ? `${spanMismatch.length}x, o.a. ${spanMismatch[0]}`
      : ''
  );

  // Every child on the cell from the spec, and no extra row. On a second import
  // of Note and Alert the icon and the Paragraph ended up in a third row, because
  // the reused instances still occupied the cells.
  const cellMismatch = [];
  const checkCells = (node, spec) => {
    if (
      spec?.layoutMode === 'GRID' &&
      spec.gridRowCount &&
      node?.gridRowCount !== spec.gridRowCount
    ) {
      cellMismatch.push(
        `${spec.name}: ${node?.gridRowCount} rijen i.p.v. ${spec.gridRowCount}`
      );
    }
    if (
      spec?.gridRowAnchorIndex !== undefined &&
      (node?.gridRowAnchorIndex !== spec.gridRowAnchorIndex ||
        node?.gridColumnAnchorIndex !== spec.gridColumnAnchorIndex)
    ) {
      cellMismatch.push(
        `${spec.name}: cel (${node?.gridRowAnchorIndex}, ${node?.gridColumnAnchorIndex}) i.p.v. (${spec.gridRowAnchorIndex}, ${spec.gridColumnAnchorIndex})`
      );
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      checkCells(node?.children?.[index], childSpec)
    );
  };
  for (const [index, component] of payload.componentSet.components.entries()) {
    checkCells(built(index), component.node);
  }
  check(
    'grid-kinderen staan op hun cel',
    cellMismatch.length === 0,
    cellMismatch.length
      ? `${cellMismatch.length}x, o.a. ${cellMismatch[0]}`
      : ''
  );

  check(
    'grid-tracks toegepast',
    gridMismatch.length === 0,
    gridMismatch.length ? `${gridMismatch.length} niet overgenomen` : ''
  );

  // ---------------------------------------------------------------------------
  // Variable-bindingen
  // ---------------------------------------------------------------------------

  check(
    'alle verwachte bindingen gelegd',
    imported.bindings.bound === payload.bindings.bound,
    `${imported.bindings.bound}/${payload.bindings.bound}`
  );
  check(
    'geen mislukte bindingen',
    imported.bindings.failed === 0,
    `${imported.bindings.failed}`
  );
  check(
    'alle aangewezen variables bestaan',
    imported.bindings.missing.length === 0,
    imported.bindings.missing.join(', ')
  );

  // The count alone says nothing about whether the right variable ended up on the
  // right field. So walk the spec and the built tree side by side
  // and read back the name of the variable per field.
  const wrongBindings = [];
  const checkBindings = (node, spec) => {
    for (const [field, reference] of Object.entries(
      spec?.boundVariables ?? {}
    )) {
      const alias =
        field === 'fills' || field === 'strokes'
          ? // For an icon the color sits on the vectors, not on the frame.
            (spec.type === 'VECTOR' ? iconPaint(node) : node?.[field]?.[0])
              ?.boundVariables?.color
          : node?.boundVariables?.[field];

      const variable = alias && byId.get(alias.id);
      if (!variable || variable.name !== reference.name) {
        wrongBindings.push(
          `${spec.name ?? spec.type}.${field} -> ${variable ? variable.name : 'niets'} (verwacht ${reference.name})`
        );
      }
    }
    // The spread from the spec must be there in Figma too; without clip content
    // Figma drops it (see the mock).
    for (const [position, effectSpec] of (spec?.effects ?? []).entries()) {
      if (
        effectSpec.spread &&
        !spec.effectStyle &&
        node?.effects?.[position]?.spread !== effectSpec.spread
      ) {
        lostSpreads.push(
          `${spec.name ?? spec.type}: spread ${node?.effects?.[position]?.spread ?? 'geen'} (verwacht ${effectSpec.spread})`
        );
      }
    }
    // A shadow field is bound on the effect itself, not on the layer.
    for (const [position, effectSpec] of (spec?.effects ?? []).entries()) {
      for (const [field, reference] of Object.entries(
        effectSpec.boundVariables ?? {}
      )) {
        const alias = node?.effects?.[position]?.boundVariables?.[field];
        const variable = alias && byId.get(alias.id);
        if (!variable || variable.name !== reference.name) {
          wrongBindings.push(
            `${spec.name ?? spec.type}.effects[${position}].${field} -> ${variable ? variable.name : 'niets'} (verwacht ${reference.name})`
          );
        }
      }
    }
    if (spec?.effectStyle) {
      const style = state.effectStyles.find(
        (candidate) => candidate.id === node?.effectStyleId
      );
      if (style?.name !== spec.effectStyle) {
        wrongStyles.push(
          `${spec.name ?? spec.type} -> ${style ? style.name : 'geen style'} (verwacht ${spec.effectStyle})`
        );
      }
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      checkBindings(node?.children?.[index], childSpec)
    );
  };
  const wrongStyles = [];
  const lostSpreads = [];
  for (const [index, component] of payload.componentSet.components.entries()) {
    checkBindings(built(index), component.node);
  }
  check(
    'de spread van elke schaduw komt aan',
    lostSpreads.length === 0,
    lostSpreads.length ? `${lostSpreads.length}x, o.a. ${lostSpreads[0]}` : ''
  );
  if (payload.bindings.styled) {
    check(
      'alle verwachte effect styles gelegd',
      imported.effectStyles.applied === payload.bindings.styled &&
        imported.effectStyles.missing.length === 0,
      `${imported.effectStyles.applied}/${payload.bindings.styled}`
    );
    check(
      'schaduwlagen hangen aan de juiste effect style',
      wrongStyles.length === 0,
      wrongStyles.length
        ? `${wrongStyles.length}x, o.a. ${wrongStyles[0]}`
        : payload.bindings.effectStyles.join(', ')
    );
  }
  check(
    'bindingen wijzen naar de juiste variable',
    wrongBindings.length === 0,
    wrongBindings.length
      ? `${wrongBindings.length}x, o.a. ${wrongBindings[0]}`
      : ''
  );

  // Without this a spec without a single binding would be green above.
  check(
    'er is daadwerkelijk gebonden',
    imported.bindings.bound > 0,
    `${imported.bindings.bound} lagen`
  );

  // ---------------------------------------------------------------------------
  // Laagstructuur
  // ---------------------------------------------------------------------------

  // The root element should be the component itself. A frame in between yields
  // an empty layer with the same auto layout, and so unnecessary nesting.
  const doubleWrapped = payload.componentSet.components.filter(
    (component, index) =>
      component.node.type === 'FRAME' &&
      built(index)?.children.length === 1 &&
      built(index)?.children[0].name === component.node.name
  );
  check(
    'geen extra wrapperframe rond de root',
    doubleWrapped.length === 0,
    doubleWrapped.length ? `${doubleWrapped.length} varianten` : ''
  );

  // A reused variant must be emptied before it is rebuilt.
  // If that does not happen, the new layers land on top of the old ones and
  // that is structurally invisible: the old layers are identical. In the
  // count it does show.
  const extraLayers = [];
  const checkChildCount = (node, spec) => {
    // A VECTOR becomes in Figma an instance with `Group > Shape` inside or a
    // baked-in SVG; those children are not in the spec. An INSTANCE has
    // the layers of its own component.
    if (!spec || spec.type === 'VECTOR' || spec.type === 'INSTANCE') return;
    if (node && node.children.length !== (spec.children ?? []).length) {
      extraLayers.push(
        `${spec.name ?? spec.type}: ${node.children.length} lagen i.p.v. ${(spec.children ?? []).length}`
      );
    }
    (spec.children ?? []).forEach((childSpec, index) =>
      checkChildCount(node?.children?.[index], childSpec)
    );
  };
  payload.componentSet.components.forEach((component, index) =>
    checkChildCount(built(index), component.node)
  );
  check(
    'geen lagen uit de vorige import blijven staan',
    extraLayers.length === 0,
    extraLayers.length ? `${extraLayers.length}x, o.a. ${extraLayers[0]}` : ''
  );

  // A HUG frame recalculates its size, so a min size that does not
  // arrive disappears silently: the button then becomes lower than its touch target.
  const missingMinimums = [];
  const checkMinimums = (node, spec) => {
    for (const field of ['minWidth', 'minHeight']) {
      if (spec?.[field] === undefined) continue;
      if (node?.[field] !== spec[field]) {
        missingMinimums.push(`${spec.name}.${field}=${spec[field]}`);
      }
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      checkMinimums(node?.children?.[index], childSpec)
    );
  };
  payload.componentSet.components.forEach((component, index) =>
    checkMinimums(built(index), component.node)
  );
  check(
    'minimum-maten toegepast',
    missingMinimums.length === 0,
    missingMinimums.length
      ? `${missingMinimums.length}x, o.a. ${missingMinimums[0]}`
      : ''
  );

  // ---------------------------------------------------------------------------
  // Slots
  // ---------------------------------------------------------------------------

  const slotSpecs = payload.componentSet.components.flatMap(
    (component, index) =>
      (component.node.children ?? [])
        .map((child, position) => ({ child, position, index }))
        .filter(({ child }) => child.type === 'SLOT')
  );
  if (slotSpecs.length) {
    const wrongSlots = slotSpecs.filter(({ child, position, index }) => {
      const node = built(index)?.children?.[position];
      return (
        node?.type !== 'SLOT' ||
        node.name !== child.name ||
        node.children.length !== (child.children ?? []).length
      );
    });
    check(
      'elk slot uit de spec is een SLOT-node met zijn standaardinhoud',
      wrongSlots.length === 0,
      wrongSlots.length
        ? `${wrongSlots.length}x, o.a. "${wrongSlots[0].child.name}"`
        : `${slotSpecs.length} slots`
    );

    // Variants with a slot of the same name share one property, and a
    // second import does not add a "slot 2".
    const owner = single ? built(0) : setNode;
    const slotProperties = Object.entries(
      owner?.componentPropertyDefinitions ?? {}
    )
      .filter(([, definition]) => definition.type === 'SLOT')
      .map(([key]) => propertyNameOf(key));
    const slotNames = [...new Set(slotSpecs.map(({ child }) => child.name))];
    check(
      'precies één SLOT-property per slot',
      slotProperties.slice().sort().join('|') === slotNames.sort().join('|'),
      slotProperties.join(', ')
    );
  }

  // ---------------------------------------------------------------------------
  // Geneste componenten
  // ---------------------------------------------------------------------------

  const pairs = payload.componentSet.components.flatMap((component, index) =>
    pairInstances(built(index), component.node).map((pair) => ({
      ...pair,
      variantIndex: index,
    }))
  );
  if (pairs.length) {
    // An instance of the right variant, in the right set. A measured layer
    // in that place looks the same and does not move along.
    const wrongTarget = pairs.filter(
      ({ node, spec }) =>
        node?.type !== 'INSTANCE' ||
        node.mainComponent?.name !== spec.variant ||
        (node.mainComponent?.parent?.name !== spec.component &&
          node.mainComponent?.name !== spec.component)
    );
    check(
      'geneste componenten zijn instances van de juiste variant',
      wrongTarget.length === 0,
      wrongTarget.length
        ? `${wrongTarget.length}x, o.a. ${wrongTarget[0].spec.component} (${wrongTarget[0].spec.variant}) -> ${wrongTarget[0].node?.type} ${wrongTarget[0].node?.mainComponent?.name}`
        : `${pairs.length} instances`
    );

    const nestedNow = payload.componentSet.components.map((component, index) =>
      pairInstances(built(index), component.node).map(({ node }) => node?.id)
    );
    const notReused = nestedNow.flatMap((ids, index) =>
      ids.filter((id, position) => id !== nestedAfterFirst[index]?.[position])
    );
    check(
      'de tweede import hergebruikt de geneste instances',
      notReused.length === 0,
      notReused.length ? `${notReused.length} opnieuw aangemaakt` : ''
    );

    const notExposed = pairs.filter(
      ({ node, spec }) => spec.exposed && !node?.isExposedInstance
    );
    check(
      'instances met eigen properties zijn exposed',
      notExposed.length === 0,
      notExposed.length ? `${notExposed.length} niet` : ''
    );

    // An override must land on the nested layer, with the right variable.
    // Without this check "all expected bindings applied" does count them,
    // but says nothing about the layer they ended up on.
    const wrongOverrides = [];
    for (const { node, spec } of pairs) {
      for (const override of spec.overrides ?? []) {
        let layer = node;
        for (const step of override.path) layer = layer?.children?.[step];
        if (!layer) {
          wrongOverrides.push(
            `${spec.name} > ${override.path}: laag ontbreekt`
          );
          continue;
        }
        if (
          override.layoutSizingHorizontal &&
          layer.layoutSizingHorizontal !== override.layoutSizingHorizontal
        ) {
          wrongOverrides.push(
            `${spec.name} > ${override.path}: ${layer.layoutSizingHorizontal} i.p.v. ${override.layoutSizingHorizontal}`
          );
        }
        // A different text in the instance, such as the number of each item in
        // an OrderedList. It must be on the layer, not only in the spec.
        if (
          override.characters !== undefined &&
          layer.characters !== override.characters
        ) {
          wrongOverrides.push(
            `${spec.name} > ${override.path}: tekst "${layer.characters}" i.p.v. "${override.characters}"`
          );
        }
        for (const [field, reference] of Object.entries(
          override.boundVariables ?? {}
        )) {
          // For an icon the color sits on the vectors inside, not on the
          // instance itself; that must stay empty.
          const painted =
            override.icon && field === 'fills'
              ? firstPainted(layer.children ?? [])
              : layer;
          if (override.icon && field === 'fills' && layer.fills?.length) {
            wrongOverrides.push(
              `${spec.name} > ${override.path}: het icoon zelf heeft een vulling`
            );
          }
          const alias =
            field === 'fills' || field === 'strokes'
              ? painted?.[field]?.[0]?.boundVariables?.color
              : layer.boundVariables?.[field];
          const variable = alias && byId.get(alias.id);
          if (variable?.name !== reference.name) {
            wrongOverrides.push(
              `${spec.name} > ${override.path}.${field} -> ${variable?.name ?? 'niets'} (verwacht ${reference.name})`
            );
          }
        }
      }
    }
    check(
      'overrides landen op de geneste laag, met de juiste variable',
      wrongOverrides.length === 0,
      wrongOverrides.length
        ? `${wrongOverrides.length}x, o.a. ${wrongOverrides[0]}`
        : ''
    );
  }

  // A part that only exists inside its component is named after its
  // BEM element, with `__` in front so Figma does not publish it.
  const { name: setName, key: setKey } = payload.componentSet;
  check(
    'de component set heet naar de CSS-klasse',
    setName.startsWith('dsn-') ||
      (setName.startsWith('__') && Boolean(setKey?.endsWith(setName))),
    setKey ? `${setName} (${setKey})` : setName
  );

  // A FIXED axis should keep the measured size. Figma recalculates an auto-layout
  // frame on a HUG axis, and that happens after the resize in applyFrame:
  // without restoring, FIXED does not freeze the measured value but what Figma
  // made of it. Seen as a Checkbox 20.08 wide instead of 24.
  const wrongSizes = [];
  const checkFixedSizes = (node, spec) => {
    if (spec?.layoutSizingHorizontal === 'FIXED' && spec.width) {
      if (Math.abs(node?.width - spec.width) > 0.5) {
        wrongSizes.push(
          `${spec.name}: breedte ${node?.width} i.p.v. ${spec.width}`
        );
      }
    }
    if (spec?.layoutSizingVertical === 'FIXED' && spec.height) {
      if (Math.abs(node?.height - spec.height) > 0.5) {
        wrongSizes.push(
          `${spec.name}: hoogte ${node?.height} i.p.v. ${spec.height}`
        );
      }
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      checkFixedSizes(node?.children?.[index], childSpec)
    );
  };
  payload.componentSet.components.forEach((component, index) =>
    checkFixedSizes(built(index), component.node)
  );
  // A rotation from the CSS (`transform: rotate()`) should land on the layer.
  // Without this check the chevron of Details points the same way in the open and the closed
  // variant, and that cannot be seen in the spec.
  const missingRotations = [];
  const checkRotation = (node, spec) => {
    if (spec?.rotation && node?.rotation !== spec.rotation) {
      missingRotations.push(
        `${spec.name}: ${node?.rotation} i.p.v. ${spec.rotation}`
      );
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      checkRotation(node?.children?.[index], childSpec)
    );
  };
  payload.componentSet.components.forEach((component, index) =>
    checkRotation(built(index), component.node)
  );
  check(
    'een gedraaide laag staat gedraaid',
    missingRotations.length === 0,
    missingRotations.length
      ? `${missingRotations.length}x, o.a. ${missingRotations[0]}`
      : ''
  );

  // A frame without auto layout does not place its children itself. Without an
  // explicit x and y every child lands on 0,0, and then the label and the
  // description of a FormField overlap: that is how it was until #369.
  const misplaced = [];
  const checkPositions = (node, spec) => {
    if (spec && spec.layoutMode === 'NONE' && spec.type === 'FRAME') {
      (spec.children ?? []).forEach((childSpec, index) => {
        const child = node?.children?.[index];
        if (childSpec.x === undefined || childSpec.layoutPositioning) return;
        const x = childSpec.x - (spec.x ?? 0);
        const y = childSpec.y - (spec.y ?? 0);
        if (Math.abs(child?.x - x) > 0.5 || Math.abs(child?.y - y) > 0.5) {
          misplaced.push(
            `${childSpec.name ?? childSpec.type}: ${child?.x},${child?.y} i.p.v. ${x},${y}`
          );
        }
      });
    }
    (spec?.children ?? []).forEach((childSpec, index) =>
      checkPositions(node?.children?.[index], childSpec)
    );
  };
  payload.componentSet.components.forEach((component, index) =>
    checkPositions(built(index), component.node)
  );
  check(
    'in een frame zonder auto layout staat elk kind op zijn gemeten plek',
    misplaced.length === 0,
    misplaced.length ? `${misplaced.length}x, o.a. ${misplaced[0]}` : ''
  );

  check(
    'een FIXED as houdt de gemeten maat',
    wrongSizes.length === 0,
    wrongSizes.length ? `${wrongSizes.length}x, o.a. ${wrongSizes[0]}` : ''
  );

  // ---------------------------------------------------------------------------
  // The canvas around the set
  // ---------------------------------------------------------------------------

  const canvas = payload.componentSet.canvas;
  check(
    'de varianten staan onder elkaar met lucht ertussen',
    setNode?.layoutMode === 'VERTICAL' &&
      setNode?.itemSpacing === canvas.itemSpacing &&
      setNode?.paddingTop === canvas.padding &&
      setNode?.paddingLeft === canvas.padding,
    `${setNode?.layoutMode}, gap ${setNode?.itemSpacing}, padding ${setNode?.paddingTop}`
  );

  // Without a bound background a designer in dark mode looks at dark
  // components on a light plate, and no variant can be read anymore.
  const canvasAlias = setNode?.fills?.[0]?.boundVariables?.color;
  const canvasVariable = canvasAlias && byId.get(canvasAlias.id);
  check(
    'de achtergrond hangt aan de documentachtergrond',
    canvasVariable?.name === canvas.boundVariables?.fills.name,
    canvasVariable ? canvasVariable.name : 'niet gebonden'
  );

  // ---------------------------------------------------------------------------
  // Component properties
  // ---------------------------------------------------------------------------

  // For a standalone component the properties belong on the component itself; the
  // canvas frame around it is not a component and cannot carry them.
  const set = single ? setNode.children[0] : setNode;
  const definitions = set.componentPropertyDefinitions ?? {};
  const declaredHere = payload.componentSet.componentProperties ?? [];

  if (declaredHere.length) {
    const byName = new Map(
      Object.entries(definitions).map(([propertyId, definition]) => [
        propertyNameOf(propertyId),
        { propertyId, ...definition },
      ])
    );

    const wrongType = declaredHere.filter(
      (property) => byName.get(property.name)?.type !== property.type
    );
    check(
      'alle gedeclareerde properties staan op de set',
      wrongType.length === 0,
      wrongType.length
        ? wrongType.map((property) => property.name).join(', ')
        : declaredHere.map((property) => property.name).join(', ')
    );

    // A property on the set that has no layer in a variant does nothing there
    // half the time, and you cannot see that from the set.
    const FIELD = {
      TEXT: 'characters',
      BOOLEAN: 'visible',
      INSTANCE_SWAP: 'mainComponent',
    };
    const unlinked = [];
    for (const property of declaredHere) {
      const definition = byName.get(property.name);
      if (!definition) continue;
      // For a standalone component there is one "variant", namely the component
      // itself; `set.children` are its own layers there.
      const hosts = single ? [set] : set.children;
      const linked = hosts.filter((variant) => {
        const find = (node) =>
          node.componentPropertyReferences?.[FIELD[property.type]] ===
          definition.propertyId
            ? node
            : node.children.map(find).find(Boolean);
        return find(variant);
      });
      // An optional property only hangs in the variants where the spec has the
      // layer: the value of a text field exists where Show Value is
      // on, not elsewhere.
      const hasSlot = (node) =>
        node.componentSlot === property.slot ||
        (node.children ?? []).some(hasSlot);
      const expected = property.optional
        ? payload.componentSet.components.filter((component) =>
            hasSlot(component.node)
          ).length
        : hosts.length;
      if (linked.length !== expected) {
        unlinked.push(
          `${property.name} in ${linked.length} van de verwachte ${expected} varianten`
        );
      }
    }
    check(
      'elke property hangt in elke variant met die laag aan een laag',
      unlinked.length === 0,
      unlinked.join(', ')
    );

    // An instance swap only works on an instance. If the icon was baked in,
    // there is nothing to swap.
    const swaps = declaredHere.filter(
      (property) => property.type === 'INSTANCE_SWAP'
    );
    if (swaps.length) {
      const notInstances = [];
      for (const variant of set.children) {
        const walk = (node) => {
          if (
            node.componentPropertyReferences?.mainComponent &&
            node.type !== 'INSTANCE'
          ) {
            notInstances.push(node.name);
          }
          node.children.forEach(walk);
        };
        walk(variant);
      }
      check(
        'de icoonlagen zijn instances van het icooncomponent',
        notInstances.length === 0,
        notInstances.length ? `${notInstances.length} ingebakken` : ''
      );
    }

    // The default setting of a boolean must also be on the layer, otherwise
    // the set shows something different from what the property says.
    const booleans = declaredHere.filter(
      (property) => property.type === 'BOOLEAN'
    );
    const wrongDefault = [];
    for (const property of booleans) {
      const definition = byName.get(property.name);
      if (!definition) continue;
      for (const variant of set.children) {
        const walk = (node) => {
          if (
            node.componentPropertyReferences?.visible ===
              definition.propertyId &&
            node.visible !== definition.defaultValue
          ) {
            wrongDefault.push(`${property.name} in ${variant.name}`);
          }
          node.children.forEach(walk);
        };
        walk(variant);
      }
    }
    check(
      'de lagen staan op de standaardstand van hun boolean',
      wrongDefault.length === 0,
      wrongDefault.length ? wrongDefault[0] : ''
    );
  }

  // A layer named "icon" forces a designer to dig into the file to
  // see which icon it is.
  const unnamedIcons = [];
  const findIcons = (spec) => {
    if (spec?.type === 'VECTOR' && spec.name === 'icon')
      unnamedIcons.push(spec);
    (spec?.children ?? []).forEach(findIcons);
  };
  payload.componentSet.components.forEach((component) =>
    findIcons(component.node)
  );
  check(
    'iconen dragen hun eigen naam',
    unnamedIcons.length === 0,
    unnamedIcons.length ? `${unnamedIcons.length} zonder data-icon` : ''
  );
}

// =============================================================================
// Re-importing a target set
// =============================================================================

// A Heading set that is re-imported must not detach its instances in a
// HeadingGroup. That works as long as the variants of the
// target set keep their node id (see "Hoe een component set wordt bijgewerkt"),
// and that is exactly what is pinned down here: without this an import of
// heading.json would silently make every HeadingGroup fall back to a detached copy.
for (const composed of allComposed) {
  const hostPage = state.root.children.find(
    (page) => page.name === composed.payload.componentSet.page
  );
  const host = hostPage?.children.find(
    (node) => node.name === composed.payload.componentSet.name
  );
  const pairs = () =>
    composed.payload.componentSet.components.flatMap((component, index) =>
      pairInstances(host?.children[index], component.node)
    );

  for (const target of composed.payload.componentSet.dependsOn) {
    // By page and name: `__item` exists on several pages.
    const targetFile = componentFiles.find((file) => {
      const { componentSet } = read(`packages/figma-sync/dist/${file}`);
      return (
        componentSet.name === target.name && componentSet.page === target.page
      );
    });
    const ofTarget = () =>
      pairs().filter(({ spec }) => spec.component === target.name);

    const before = ofTarget().map(({ node }) => node?.mainComponent);
    await importComponentSet(
      read(`packages/figma-sync/dist/${targetFile}`),
      log
    );
    const after = ofTarget();

    check(
      `na een nieuwe import van ${targetFile} hangen de instances in ${composed.file} nog aan die set`,
      before.length > 0 &&
        after.length === before.length &&
        after.every(
          ({ node }, index) =>
            node?.mainComponent === before[index] &&
            node.mainComponent.parent !== null
        ),
      `${after.length} instances`
    );

    // The overrides on the nested layers should survive that too. Measured in
    // Figma Desktop: after a new import of heading.json the text in
    // the HeadingGroup was on HUG instead of FILL. The text layer in the Heading
    // variant was replaced, and the override hung on the old one. Reading `instances`
    // makes the mock re-derive the mirrors, like Figma does.
    const lost = [];
    for (const { node, spec } of after) {
      void node?.mainComponent?.instances;
      for (const override of spec.overrides ?? []) {
        let layer = node;
        for (const step of override.path) layer = layer?.children?.[step];
        if (
          override.layoutSizingHorizontal &&
          layer?.layoutSizingHorizontal !== override.layoutSizingHorizontal
        ) {
          lost.push(
            `${spec.variant} > ${override.path}: ${layer?.layoutSizingHorizontal} i.p.v. ${override.layoutSizingHorizontal}`
          );
        }
        // Not only the sizing: every override on a nested layer, such as the
        // inverse color of a label or the bottom border of a MenuLink in
        // PageHeader. A layer that was recreated on the new import
        // no longer has them.
        if (
          override.characters !== undefined &&
          layer?.characters !== override.characters
        ) {
          lost.push(
            `${spec.variant} > ${override.path}: tekst "${layer?.characters}" i.p.v. "${override.characters}"`
          );
        }
        for (const [field, weight] of Object.entries(
          override.strokeWeights ?? {}
        )) {
          if (layer?.[field] !== weight) {
            lost.push(
              `${spec.variant} > ${override.path}.${field}: ${layer?.[field]} i.p.v. ${weight}`
            );
          }
        }
        for (const [field, reference] of Object.entries(
          override.boundVariables ?? {}
        )) {
          if (override.icon && field === 'fills') continue;
          const alias =
            field === 'fills' || field === 'strokes'
              ? layer?.[field]?.[0]?.boundVariables?.color
              : layer?.boundVariables?.[field];
          const name = alias && byId.get(alias.id)?.name;
          if (name !== reference.name) {
            lost.push(
              `${spec.variant} > ${override.path}.${field}: ${name ?? 'niets'} i.p.v. ${reference.name}`
            );
          }
        }
      }
    }
    check(
      `na een nieuwe import van ${targetFile} houden de geneste lagen in ${composed.file} hun overrides`,
      lost.length === 0,
      lost.length ? `${lost.length}x, o.a. ${lost[0]}` : ''
    );
  }
}

// =============================================================================
// Paginavolgorde
// =============================================================================

// =============================================================================
// Slots: what a designer put in them survives a second import
// =============================================================================

// Issue #451: an icon-only Button keeps its label as a hidden layer (the
// accessible name), and a Button with a different icon in a host is an
// instance with that icon via the instance swap.
console.log('\n=== icon-only Button ===');
{
  const pageOf = (name) =>
    state.root.children.find((page) => page.name === name);
  const buttonSet = pageOf('Button')?.children.find(
    (node) => node.type === 'COMPONENT_SET' && node.name === 'dsn-button'
  );
  const iconOnly = buttonSet?.children.find((variant) =>
    variant.name.endsWith('iconOnly=true')
  );
  const label = iconOnly?.children.find((child) => child.type === 'TEXT');
  check(
    'een icon-only variant heeft zijn label als verborgen laag',
    label &&
      label.visible === false &&
      label.componentPropertyReferences?.characters,
    label ? `visible=${label.visible}` : 'geen tekstlaag'
  );

  const dialog = pageOf('ModalDialog')
    ?.children.flatMap((node) => [node, ...(node.children ?? [])])
    .find(
      (node) => node.type === 'COMPONENT' && node.name === 'dsn-modal-dialog'
    );
  const walk = (node) => [node, ...(node?.children ?? []).flatMap(walk)];
  const close = dialog
    ? walk(dialog).find(
        (node) =>
          node.type === 'INSTANCE' &&
          node.mainComponent?.name.endsWith('iconOnly=true')
      )
    : undefined;
  const closeIcon = close?.children.find((child) => child.type === 'INSTANCE');
  check(
    'de sluitknop van ModalDialog is een instance van de icon-only Button',
    Boolean(close),
    close?.mainComponent?.name ?? 'niet gevonden'
  );
  check(
    'de sluitknop toont het icoon x via de instance swap',
    closeIcon?.mainComponent?.name === 'x',
    closeIcon?.mainComponent?.name ?? 'geen icoon'
  );
}

console.log('\n=== Spinner: een SVG die geen icoon is ===');
{
  const spinnerSet = state.root.children
    .find((page) => page.name === 'Spinner')
    ?.children.find((node) => node.type === 'COMPONENT_SET');
  const walk = (node) => [node, ...(node?.children ?? []).flatMap(walk)];
  const layers = walk(spinnerSet).filter((node) =>
    ['dsn-spinner__track', 'dsn-spinner__arc'].includes(node.name)
  );
  check(
    'elke cirkel is een eigen laag',
    layers.length === 4,
    `${layers.length} lagen in 2 varianten`
  );
  check(
    'de lijnkleur van elke cirkel hangt aan een variable',
    layers.length > 0 &&
      layers.every((layer) => layer.strokes[0]?.boundVariables?.color),
    layers
      .filter((layer) => !layer.strokes[0]?.boundVariables?.color)
      .map((layer) => layer.name)
      .join(', ')
  );
  check(
    'de cirkels hebben geen vulling',
    layers.every((layer) => layer.fills.length === 0)
  );
  check(
    'de cirkel wordt niet als icoon gemeld',
    !problems.some((problem) => problem.message.includes('dsn-spinner__circle'))
  );
}

// Measured in Figma for issue #450: as long as the slot itself stays, a
// placed instance keeps the items a designer put in it. A slot that is removed
// and recreated resets it to the default content.
console.log('\n=== slots bij een tweede import ===');
{
  const listFile = 'unordered-list.json';
  const listPayload = read(`packages/figma-sync/dist/${listFile}`);
  const listPage = state.root.children.find(
    (page) => page.name === listPayload.componentSet.page
  );
  const canvas = listPage.children.find(
    (node) => node.name === listPayload.componentSet.name
  );
  const list = canvas?.children.find((node) => node.type === 'COMPONENT');
  const itemSet = listPage.children.find((node) => node.name === '__item');
  const item = itemSet?.children?.[0];
  const slotOf = (node) =>
    node?.children.find((child) => child.type === 'SLOT');

  const placed = list.createInstance();
  state.page.appendChild(placed);
  slotOf(placed).appendChild(item.createInstance());
  const designerCount = slotOf(placed).children.length;
  const slotBefore = slotOf(list);

  await importComponentSet(read(`packages/figma-sync/dist/${listFile}`), log);
  list.instances; // update the mirror, as Figma does on its own

  check(
    'het slot in het component blijft dezelfde node',
    slotOf(list) === slotBefore,
    slotOf(list)?.id
  );
  check(
    'de items die een designer in het slot zette blijven staan',
    slotOf(placed)?.children.length === designerCount,
    `${slotOf(placed)?.children.length} items, verwacht ${designerCount}`
  );

  // A slot deeper in the variant: the navigation of PageHeader hangs in the
  // navbar, not directly under the root. The plugin re-parents it before
  // rebuilding, so it stays the same node.
  {
    const headerFile = 'page-header.json';
    const headerPayload = read(`packages/figma-sync/dist/${headerFile}`);
    const headerSet = state.root.children
      .find((page) => page.name === headerPayload.componentSet.page)
      ?.children.find((node) => node.type === 'COMPONENT_SET');
    const large = headerSet?.children.find((variant) =>
      variant.name.startsWith(
        'layout=default, colorScheme=default, viewport=large'
      )
    );
    const deepSlot = (node) => {
      for (const child of node?.children ?? []) {
        if (child.type === 'SLOT' && child.name === 'primary-navigation') {
          return child;
        }
        const found = deepSlot(child);
        if (found) return found;
      }
      return undefined;
    };
    const navBefore = deepSlot(large);
    const placedHeader = large.createInstance();
    state.page.appendChild(placedHeader);
    deepSlot(placedHeader)?.appendChild(figma.createFrame());
    const headerItems = deepSlot(placedHeader)?.children.length;

    await importComponentSet(headerPayload, log);
    large.instances; // update the mirror, as Figma does on its own

    check(
      'een dieper slot blijft na een tweede import dezelfde node',
      Boolean(navBefore) && deepSlot(large) === navBefore,
      navBefore ? deepSlot(large)?.parent?.name : 'geen slot gevonden'
    );
    check(
      'wat een designer in een dieper slot zette blijft staan',
      deepSlot(placedHeader)?.children.length === headerItems,
      `${deepSlot(placedHeader)?.children.length} items, verwacht ${headerItems}`
    );
  }

  // A slot that disappears from the spec goes away, with its property: Figma leaves
  // that behind as an orphan itself.
  const withoutSlot = read(`packages/figma-sync/dist/${listFile}`);
  for (const component of withoutSlot.componentSet.components) {
    for (const child of component.node.children ?? []) {
      if (child.type === 'SLOT') child.type = 'FRAME';
    }
  }
  const warnsBefore = problems.length;
  await importComponentSet(withoutSlot, log);
  const slotPropertiesLeft = Object.values(
    list.componentPropertyDefinitions ?? {}
  ).filter((definition) => definition.type === 'SLOT').length;
  check(
    'een slot dat uit de spec verdwijnt neemt zijn property mee',
    slotPropertiesLeft === 0 && !slotOf(list),
    `${slotPropertiesLeft} SLOT-properties over`
  );
  check(
    'dat wordt gemeld',
    problems
      .slice(warnsBefore)
      .some((problem) => /staat niet meer in de spec/.test(problem.message)),
    ''
  );

  // And back, so the rest of the test sees the list with a slot again.
  await importComponentSet(read(`packages/figma-sync/dist/${listFile}`), log);
}

console.log('\n=== paginavolgorde ===');

// The mark the plugin leaves on its own pages; see `isManaged` in `pages.js`.
const isManagedPage = (page) => page.getPluginData('dsn-page') === page.name;
const managed = state.root.children
  .filter(isManagedPage)
  .map((page) => page.name);
const alphabetical = [...managed].sort((a, b) => a.localeCompare(b, 'nl'));
check(
  'de beheerde paginas staan alfabetisch',
  managed.length > 1 && managed.join('|') === alphabetical.join('|'),
  managed.join(', ')
);

// A list and its item share a page. Without placement they both ended up
// on 0,0, on top of each other.
const shared = state.root.children.filter(
  (page) => isManagedPage(page) && page.children.length > 1
);
const overlapping = shared.filter((page) =>
  page.children.some((a, i) =>
    page.children.some(
      (b, j) =>
        i < j &&
        a.x < b.x + b.width &&
        b.x < a.x + a.width &&
        a.y < b.y + b.height &&
        b.y < a.y + a.height
    )
  )
);
const listPage = shared.find((page) => page.name === 'UnorderedList');
const [first, second] = listPage?.children ?? [];
check(
  'sets op dezelfde pagina staan naast elkaar, niet over elkaar',
  shared.length > 0 && overlapping.length === 0,
  overlapping.length
    ? overlapping.map((page) => page.name).join(', ')
    : shared.map((page) => page.name).join(', ')
);
check(
  'het list item staat links van de lijst',
  first?.name === '__item' &&
    second?.name === 'dsn-unordered-list' &&
    first.x + first.width < second.x,
  listPage?.children.map((node) => `${node.name}@${node.x}`).join(', ')
);

// The designer's pages should stay where they were: a
// plugin that reorders the whole list throws away an arrangement that was made
// by hand.
check(
  'de eigen paginas van de designer blijven staan',
  state.root.children[0] === state.page,
  state.root.children[0].name
);

// =============================================================================
// Page names without the `dsn/` prefix
// =============================================================================

console.log('\n=== paginanamen zonder dsn/ ===');
{
  const buttonPayload = read('packages/figma-sync/dist/button.json');
  const listPayload = read('packages/figma-sync/dist/unordered-list.json');
  const pagesNamed = (name) =>
    state.root.children.filter((page) => page.name === name);
  const idsOf = (page) => page.children.map((node) => node.id).join('|');

  check(
    'geen enkele pagina heeft de prefix dsn/',
    !state.root.children.some((page) => page.name.startsWith('dsn/'))
  );

  // A file from before the rename: prefix in the name, no mark.
  const before = state.root.children.filter(isManagedPage);
  const namesBefore = before.map((page) => page.name);
  const contentBefore = before.map(idsOf);
  for (const page of before) {
    page.name = `dsn/${page.name}`;
    page.setPluginData('dsn-page', '');
  }
  // A page of the designer that happens to have the name of a component.
  const own = figma.createPage();
  own.name = 'Button';

  const problemsBefore = problems.length;
  // The list needs `__item`, which may only come from its own page, so this
  // also covers looking up a nested set right after the rename.
  await importComponentSet(listPayload, log);
  await importComponentSet(buttonPayload, log);

  check(
    'bestaande dsn/-paginas zijn hernoemd en niet opnieuw gemaakt',
    before.every((page, index) => page.name === namesBefore[index]) &&
      state.root.children.filter(isManagedPage).length === before.length,
    `${before.length} paginas`
  );
  check(
    'de sets op die paginas houden hun id',
    before.every((page, index) => idsOf(page) === contentBefore[index])
  );
  check(
    'een eigen pagina Button van de designer blijft ongemoeid',
    own.children.length === 0 &&
      !isManagedPage(own) &&
      state.root.children.at(-1) === own &&
      pagesNamed('Button').length === 2
  );
  check(
    'iconen zijn na het hernoemen nog te vinden',
    !problems
      .slice(problemsBefore)
      .some(({ message }) => message.includes('staat niet op de pagina'))
  );
  own.remove();

  // A designer who removed the prefix by hand: right name, no mark.
  const buttonHome = pagesNamed('Button')[0];
  buttonHome.setPluginData('dsn-page', '');
  await importComponentSet(buttonPayload, log);
  check(
    'een met de hand hernoemde pagina wordt overgenomen',
    pagesNamed('Button').length === 1 && isManagedPage(buttonHome)
  );

  // Both names present: do not guess, but say so.
  const stale = figma.createPage();
  stale.name = 'dsn/Button';
  const warningsBefore = problems.length;
  await importComponentSet(buttonPayload, log);
  check(
    'bestaan beide paginas, dan blijft de oude staan met een melding',
    stale.name === 'dsn/Button' &&
      problems
        .slice(warningsBefore)
        .some(({ message }) => message.includes('is niet hernoemd'))
  );
  stale.remove();
  // Expected, so not part of the report at the end.
  problems.length = warningsBefore;
}

// =============================================================================
// A second import of a component set
// =============================================================================

// This is what a library is all about. A second import must update the
// existing set, because every instance in a design file hangs on the
// node id of its variant: a new variant with the same name is to Figma
// a different component and detaches every instance.
console.log('\n=== tweede import van een component set ===');

const rerunPayload = read('packages/figma-sync/dist/button.json');
const buttonPage = state.root.children.find(
  (page) => page.name === rerunPayload.componentSet.page
);
const setsOf = (page, name) =>
  page.children.filter(
    (node) => node.type === 'COMPONENT_SET' && node.name === name
  );

const setBefore = setsOf(buttonPage, rerunPayload.componentSet.name)[0];
const setIdBefore = setBefore.id;
const variantIdsBefore = new Map(
  setBefore.children.map((variant) => [variant.name, variant.id])
);
const propertyIdsBefore = Object.keys(
  setBefore.componentPropertyDefinitions ?? {}
).sort();

// A placed instance, like a designer puts in a design file.
// It must survive the import.
const placed = setBefore.children[0].createInstance();
state.page.appendChild(placed);
const placedOn = setBefore.children[0];

// A variant that is in Figma but no longer in the spec. Removing it
// would detach every instance of it, so it should stay and be
// reported.
// A variant that drops out of the spec but does carry all axes, as after a
// change in `skipVariant`. It should stay.
const ghost = figma.createComponent();
// The same axes as the real variants, with a value that is not in the spec.
// That way it stays an orphan and not a variant from a different axis layout.
ghost.name = rerunPayload.componentSet.components[0].name.replace(
  /variant=[^,]+/,
  'variant=ghost'
);
setBefore.appendChild(ghost);

// A variant from an older axis layout. It cannot stay: Figma
// requires every child to carry the same variant properties, and otherwise the
// component properties of the whole set fail.
const staleAxisVariant = figma.createComponent();
staleAxisVariant.name = 'appearance=default';
setBefore.appendChild(staleAxisVariant);

const beforeRerunProblems = problems.length;
const editsBeforeRerun = state.propertyEdits;
const rerun = await importComponentSet(rerunPayload, log);
const rerunProblems = problems.slice(beforeRerunProblems);
const editsDuringRerun = state.propertyEdits - editsBeforeRerun;

check(
  'er komt geen tweede set naast de bestaande',
  setsOf(buttonPage, rerunPayload.componentSet.name).length === 1,
  `${setsOf(buttonPage, rerunPayload.componentSet.name).length} sets op ${buttonPage.name}`
);

const setAfter = setsOf(buttonPage, rerunPayload.componentSet.name)[0];
check(
  'de set zelf is dezelfde node',
  setAfter.id === setIdBefore,
  `${setAfter.id}`
);

check(
  'alle varianten uit de spec worden bijgewerkt, geen enkele nieuw aangemaakt',
  rerun.updated === rerunPayload.componentSet.components.length &&
    rerun.created === 0,
  `${rerun.updated} bijgewerkt, ${rerun.created} nieuw`
);

// Stricter than just counting: a variant that is recreated has
// the same name but a different node id, and that is exactly what the instances hang on.
const changedIds = setAfter.children.filter(
  (variant) =>
    variantIdsBefore.has(variant.name) &&
    variantIdsBefore.get(variant.name) !== variant.id
);
check(
  'de varianten houden hun node-id',
  changedIds.length === 0,
  changedIds.length
    ? `${changedIds.length}x gewijzigd, o.a. ${changedIds[0].name}`
    : `${variantIdsBefore.size} varianten`
);

check(
  'een geplaatste instance blijft aan zijn component hangen',
  placed.mainComponent === placedOn && placedOn.parent === setAfter,
  placed.mainComponent === placedOn ? 'zelfde component' : 'losgeraakt'
);

// The content is replaced: the component stays, its layers do not. Without
// this check an import that leaves the variant untouched would be just as green
// here, and then a CSS change never arrives in Figma.
const rebuilt = setAfter.children.find(
  (variant) => variant.name === rerunPayload.componentSet.components[0].name
);
check(
  'de inhoud van een bijgewerkte variant is opnieuw opgebouwd',
  rebuilt.children.length > 0,
  `${rebuilt.children.length} lagen`
);

check(
  'een variant die niet meer in de spec staat blijft staan en wordt gemeld',
  ghost.parent === setAfter &&
    rerun.orphans.includes(ghost.name) &&
    rerunProblems.some(
      (problem) =>
        problem.level === 'warn' && problem.message.includes(ghost.name)
    ),
  ghost.parent === setAfter ? 'gemeld en behouden' : 'weggegooid'
);

// A standalone component on the page, outside the set: what remains when an
// import breaks off halfway. It should be reported, not discarded.
const strayBefore = figma.createComponent();
strayBefore.name = 'dsn-button-restant';
buttonPage.appendChild(strayBefore);
const strayRun = await importComponentSet(rerunPayload, log);
check(
  'een los component buiten de set wordt gemeld en blijft staan',
  strayBefore.parent === buttonPage &&
    problems.some(
      (problem) =>
        problem.level === 'warn' &&
        problem.message.includes('dsn-button-restant') &&
        problem.message.includes('buiten de set')
    ),
  strayBefore.parent === buttonPage ? 'gemeld en behouden' : 'weggegooid'
);
strayBefore.remove();
void strayRun;

check(
  'een variant met andere assen wordt verwijderd en gemeld',
  staleAxisVariant.parent === null &&
    rerunProblems.some(
      (problem) =>
        problem.level === 'warn' &&
        problem.message.includes('appearance=default') &&
        problem.message.includes('verwijderd')
    ),
  staleAxisVariant.parent === null ? 'verwijderd en gemeld' : 'blijft staan'
);

// Recreating a property yields a new property id, and Figma
// stores the value an instance gives a property under that id.
const propertyIdsAfter = Object.keys(
  setAfter.componentPropertyDefinitions ?? {}
).sort();
check(
  'de component properties houden hun id',
  propertyIdsAfter.join('|') === propertyIdsBefore.join('|'),
  `${propertyIdsAfter.length} properties`
);
check(
  'de properties zijn niet gedupliceerd',
  propertyIdsAfter.length ===
    (rerunPayload.componentSet.componentProperties ?? []).length,
  propertyIdsAfter.join(', ')
);

// Figma does not refuse a duplicate property name but renames it to
// "label 2". Only watching the id would miss that: it is a different id, and
// the count is right as long as the old one is still there too.
const namesAfter = propertyIdsAfter.map(propertyNameOf).sort();
const declaredNames = (rerunPayload.componentSet.componentProperties ?? [])
  .map((property) => property.name)
  .sort();
// An import that changes nothing about a property should not write anything
// to it either. Figma pushes a re-set INSTANCE_SWAP default through to
// every linked nested instance, and that swap wipes the color override the
// plugin had put on the icon: the icon then falls back to the color of the
// icon component itself.
check(
  'een ongewijzigde property wordt niet opnieuw geschreven',
  editsDuringRerun === 0,
  `${editsDuringRerun} schrijfacties`
);

check(
  'de properties houden hun naam, zonder "2" erachter',
  namesAfter.join('|') === declaredNames.join('|'),
  namesAfter.join(', ')
);

// A variant that is missing in Figma but is in the spec should be
// added, otherwise a new size or state is missing after an import.
const dropped = setAfter.children.find(
  (variant) => variant.name === rerunPayload.componentSet.components[1].name
);
const droppedName = dropped.name;
dropped.remove();

const added = await importComponentSet(rerunPayload, log);
const setWithAdded = setsOf(buttonPage, rerunPayload.componentSet.name)[0];
check(
  'een variant die nog niet in Figma staat wordt toegevoegd',
  added.created === 1 &&
    added.updated === rerunPayload.componentSet.components.length - 1 &&
    setWithAdded.children.some((variant) => variant.name === droppedName),
  `${added.created} nieuw, ${added.updated} bijgewerkt`
);

// An added variant hangs at the end of the child list, so without
// reordering a restored `state=hover` sits at the bottom of the plate instead
// of with its own size. The variants no longer in the spec should
// in fact be at the end.
const specOrder = rerunPayload.componentSet.components.map(
  (component) => component.name
);
check(
  'de varianten staan in de volgorde van de spec',
  setWithAdded.children
    .slice(0, specOrder.length)
    .every((variant, index) => variant.name === specOrder[index]),
  `positie van ${droppedName}: ${setWithAdded.children.findIndex((v) => v.name === droppedName)}, verwacht ${specOrder.indexOf(droppedName)}`
);
check(
  'een variant die niet meer in de spec staat schuift naar achteren',
  setWithAdded.children.at(-1) === ghost,
  setWithAdded.children.at(-1)?.name
);

// =============================================================================
// De kleurmeting
// =============================================================================

// `diagnoseColors` (in `diagnose.js` next to this file) reads back every bound color layer
// on the variant and on every placed instance of it. First it is
// checked that the measurement has hold of the right layers, then what it
// measures; see issue #388 below.
console.log('\n=== kleurmeting ===');

const measured = await importComponentSet(rerunPayload, log);
const diagnosis = await diagnoseColors(
  { colorChecks: measured.colorChecks, variables: await loadVariableIndex() },
  log,
  measured.name
);

// The bound color layers: per variant the icons and the text. A variant with
// text has three, an icon-only variant two.
const expectedProbes = rerunPayload.componentSet.components.reduce(
  (total, component) =>
    total +
    component.node.children.filter(
      (child) => child.type === 'VECTOR' || child.type === 'TEXT'
    ).length,
  0
);
check(
  'de meting pakt elke gebonden kleurlaag, iconen én tekst',
  diagnosis?.probes === expectedProbes,
  `${diagnosis?.probes} lagen, verwacht ${expectedProbes}`
);

check(
  'op de variant draagt elke laag de kleur uit de spec',
  diagnosis?.before.variantWrong === 0 &&
    diagnosis.before.variantOk === expectedProbes,
  `${diagnosis?.before.variantOk} zoals gevraagd, ${diagnosis?.before.variantWrong} niet`
);

// This is issue #388, and it is the only check here that looks at the place where
// it went wrong. The color on the variant was always correct; in Figma
// it was wrong on a placed instance, because the override on a nested
// instance is found back via the layer path and `resetVariant` rebuilt that path on every
// import.
//
// This line turns red as soon as `resetVariant` discards the icon instances again
// instead of reusing them. That is exactly what the mock could not
// see before.
// A host may deliberately give an icon in a placed Button a different color,
// such as the buttons of an inverse PageHeader. Those layers count in the
// measurement as "different from the variant", and should do so: as many as there are
// such overrides in the specs, no more.
const hostOverrides = fs
  .readdirSync(path.join(monorepoRoot, 'packages/figma-sync/dist'))
  .filter((file) => file.endsWith('.json') && file !== 'icons.json')
  .map((file) => read(`packages/figma-sync/dist/${file}`))
  .flatMap((spec) => instanceSpecsOf(spec.componentSet))
  .filter((instance) => instance.component === 'dsn-button')
  .flatMap((instance) => instance.overrides ?? [])
  .filter((override) => override.boundVariables?.fills);
const hostIconColors = hostOverrides.filter((override) => override.icon).length;
// Text: the label color of a button in an inverse PageHeader. Since layers are
// reused, it also stays on a placed instance.
const hostTextColors = hostOverrides.filter(
  (override) => !override.icon && override.characters !== undefined
).length;
check(
  'op een geplaatste instance draagt elke laag de kleur uit de spec',
  diagnosis?.placed > 0 &&
    diagnosis.before.iconInstanceWrong === hostIconColors &&
    diagnosis.before.textInstanceWrong === hostTextColors,
  `${diagnosis?.placed} instances gemeten, ${diagnosis?.before.instanceWrong} lagen anders dan de variant (${diagnosis?.before.iconInstanceWrong} icoon, waarvan ${hostIconColors} bewust door de host; ${diagnosis?.before.textInstanceWrong} tekst, waarvan ${hostTextColors} bewust door de host)`
);

// =============================================================================
// Does a bound layer follow the theme switch?
// =============================================================================

// This is the whole reason for binding. Without this check an
// import that neatly binds everything to variables that happen to have the same
// value in every mode would look just as good.
console.log('\n=== theme-schakelaar ===');

const collectionOf = (variable) =>
  state.collections.find((c) => c.id === variable.variableCollectionId);

/** Resolves a variable in a mode, through the alias chain. */
const resolveInMode = (variable, modeName, depth = 0) => {
  if (!variable || depth > 10) return undefined;
  const collection = collectionOf(variable);
  // A collection with one mode (dsn/Components) does not know `start-light`; the
  // alias that starts there does resolve per mode further down.
  const mode =
    collection.modes.find((m) => m.name === modeName) ?? collection.modes[0];
  const value = variable.valuesByMode[mode.modeId];
  if (value && value.type === 'VARIABLE_ALIAS') {
    return resolveInMode(byId.get(value.id), modeName, depth + 1);
  }
  return value;
};

const buttonPayload = read('packages/figma-sync/dist/button.json');
const withFill = buttonPayload.componentSet.components.find(
  (component) => component.node.boundVariables?.fills
);
const fillReference = withFill?.node.boundVariables.fills;
const fillVariable = state.variables.find(
  (variable) =>
    variable.name === fillReference?.name &&
    collectionOf(variable).name === fillReference.collection
);

const inLight = resolveInMode(fillVariable, 'start-light');
const inDark = resolveInMode(fillVariable, 'start-dark');
const channels = (color) =>
  color ? ['r', 'g', 'b'].map((c) => color[c].toFixed(2)).join('/') : 'niets';

check(
  'de achtergrond van een gebonden Button verschilt per mode',
  Boolean(inLight) && JSON.stringify(inLight) !== JSON.stringify(inDark),
  `${fillReference?.name}: light ${channels(inLight)} vs dark ${channels(inDark)}`
);

// The same for the icon. That the icon carries the color from the spec is one
// thing; the reason that color is bound to a variable is that it moves along with
// the mode. Without this check an icon neatly bound to a
// variable that has the same value in every mode would look just as good.
const iconNode = withFill?.node.children.find(
  (child) => child.type === 'VECTOR' && child.boundVariables?.fills
);
const iconReference = iconNode?.boundVariables.fills;
const iconVariable = state.variables.find(
  (variable) =>
    variable.name === iconReference?.name &&
    collectionOf(variable).name === iconReference.collection
);

const iconLight = resolveInMode(iconVariable, 'start-light');
const iconDark = resolveInMode(iconVariable, 'start-dark');

check(
  'de icoonkleur van een gebonden Button verschilt per mode',
  Boolean(iconLight) && JSON.stringify(iconLight) !== JSON.stringify(iconDark),
  `${iconReference?.name}: light ${channels(iconLight)} vs dark ${channels(iconDark)}`
);

// A size that depends on theme and viewport (#328). The padding next to the
// chevron icon of Select is icon size (viewport x line-height of the
// theme) plus space; so it must differ per viewport and per theme. Before
// #328 it was pinned to 1440px and the binding was refused.
const selectPayload = read('packages/figma-sync/dist/select.json');
const paddingReference = selectPayload.componentSet.components.find(
  (component) => component.node.boundVariables?.paddingRight
)?.node.boundVariables.paddingRight;
const paddingVariable = state.variables.find(
  (variable) =>
    variable.name === paddingReference?.name &&
    collectionOf(variable).name === paddingReference.collection
);
const paddingIn = (mode) => resolveInMode(paddingVariable, mode);
const paddings = [
  'start-default-vp-small',
  'start-default-vp-large',
  'wireframe-default-vp-small',
].map(paddingIn);

// The size of a checkbox comes from `calc(var(--dsn-text-font-size-md) * ...)`.
// Without a `width` binding (or with a binding that `resize()` detached again)
// it stayed 24px on every artboard in Figma.
const checkboxPayload = read('packages/figma-sync/dist/checkbox.json');
const findBound = (node, field) =>
  node?.boundVariables?.[field]
    ? node
    : (node?.children ?? [])
        .map((child) => findBound(child, field))
        .find(Boolean);
const sizedSpec = findBound(
  checkboxPayload.componentSet.components[0].node,
  'width'
);
const sizeVariable = state.variables.find(
  (variable) =>
    variable.name === sizedSpec?.boundVariables.width.name &&
    collectionOf(variable).name === sizedSpec.boundVariables.width.collection
);
const sizes = [
  'start-default-vp-small',
  'start-default-vp-large',
  'wireframe-default-vp-small',
].map((mode) => resolveInMode(sizeVariable, mode));
check(
  'de maat van Checkbox volgt viewport én theme',
  sizes.every((value) => typeof value === 'number') &&
    new Set(sizes).size === sizes.length,
  `${sizedSpec?.boundVariables.width.name}: ${sizes.join(' / ')}`
);

check(
  'de padding naast het icoon van Select volgt viewport én theme',
  paddings.every((value) => typeof value === 'number') &&
    new Set(paddings).size === paddings.length,
  `${paddingReference?.name}: ${paddings.join(' / ')}`
);

// Layers inside a component that must follow the size. The icon in Alert
// and Note was on FILL and so lost its width binding; the control of
// Checkbox and Radio (`inset: 0`) had no token of its own and stayed 24 by 24.
{
  const walk = (node) => [node, ...(node?.children ?? []).flatMap(walk)];
  const layersIn = (page, name) =>
    walk(state.root.children.find((p) => p.name === page)).filter(
      (node) => node.name === name
    );
  const sized = (nodes) =>
    nodes.length > 0 &&
    nodes.every(
      (node) => node.boundVariables?.width && node.boundVariables?.height
    );
  for (const [page, layer] of [
    ['Checkbox', 'dsn-checkbox__control'],
    ['Radio', 'dsn-radio__control'],
    ['Alert', 'info-circle'],
    ['Note', 'info-circle'],
  ]) {
    const nodes = layersIn(page, layer);
    check(
      `${layer} in ${page} is in breedte én hoogte aan een variable gebonden`,
      sized(nodes),
      `${nodes.length} lagen, ${nodes.filter((node) => node.boundVariables?.width).length} met breedte`
    );
  }

  // `border-radius: 50%` must stay round when the size scales. Converted
  // to the measured 12px, the Radio became a rounded rectangle on `vp-large`
  // (30px).
  const radios = layersIn('Radio', 'dsn-radio__control');
  check(
    'de Radio blijft rond op elke maat',
    radios.length > 0 && radios.every((node) => node.cornerRadius >= 999),
    `cornerRadius ${[...new Set(radios.map((node) => node.cornerRadius))].join(', ')}`
  );

  // A flex item in a row shrinks to its content. The item of
  // BreadcrumbNavigation had a fixed width and so did not grow
  // with a longer text.
  const crumbs = layersIn(
    'BreadcrumbNavigation',
    'dsn-breadcrumb-navigation__item'
  ).filter((node) => node.visible !== false);
  check(
    'een item van BreadcrumbNavigation hugt in de breedte',
    crumbs.length > 0 &&
      crumbs.every((node) => node.layoutSizingHorizontal === 'HUG'),
    [...new Set(crumbs.map((node) => node.layoutSizingHorizontal))].join(', ')
  );
}

// =============================================================================
// An added axis
// =============================================================================

// The text fields got `showValue` and `showPlaceholder`. With that every
// existing variant has a different name, and by name they would all stay as orphans
// while the instances in designs still hang on them. The old variant
// should turn into the new variant in which the new axes are at their first
// value.
console.log('\n=== een as erbij (TextInput) ===');
{
  const nieuw = read('packages/figma-sync/dist/text-input.json');
  const nieuweAssen = ['showValue', 'showPlaceholder'];
  const naamVan = (properties) =>
    Object.entries(properties)
      .map(([axis, value]) => `${axis}=${value}`)
      .join(', ');

  const test = structuredClone(nieuw);
  test.componentSet.name = 'dsn-text-input-as-erbij';
  test.componentSet.page = 'TextInputAsErbij';

  // The set as it was in Figma before these two steps: without `showValue`
  // and `showPlaceholder`, and with `disabled` and `invalid` as a value of the
  // `state` axis instead of as an axis of their own.
  const vlaggen = ['disabled', 'invalid'];
  const weg = [...nieuweAssen, ...vlaggen];
  const oud = structuredClone(test);
  oud.componentSet.componentProperties = [];
  oud.componentSet.variantAxes = {
    ...Object.fromEntries(
      Object.entries(oud.componentSet.variantAxes).filter(
        ([axis]) => !weg.includes(axis)
      )
    ),
    state: [...oud.componentSet.variantAxes.state, ...vlaggen],
  };
  oud.componentSet.components = oud.componentSet.components
    .filter((component) =>
      nieuweAssen.every((axis) => component.variantProperties[axis] === 'false')
    )
    .map((component) => {
      const vlagAan = vlaggen.find(
        (vlag) => component.variantProperties[vlag] === 'true'
      );
      const properties = Object.fromEntries(
        Object.entries(component.variantProperties)
          .filter(([axis]) => !weg.includes(axis))
          .map(([axis, value]) => [
            axis,
            axis === 'state' && vlagAan ? vlagAan : value,
          ])
      );
      return {
        ...component,
        name: naamVan(properties),
        variantProperties: properties,
      };
    });

  await importComponentSet(oud, log);
  const page = state.root.children.find(
    (node) => node.name === test.componentSet.page
  );
  const set = () =>
    page.children.find(
      (node) =>
        node.type === 'COMPONENT_SET' && node.name === test.componentSet.name
    );
  const idsVoor = new Map(set().children.map((node) => [node.name, node.id]));
  const instance = set().children[0].createInstance();
  const hoofdVoor = instance.mainComponent.id;

  const voorProblemen = problems.length;
  const resultaat = await importComponentSet(test, log);
  const wezen = problems
    .slice(voorProblemen)
    .filter((problem) => /niet meer in de spec/.test(problem.message));

  check(
    'de oude varianten worden overgenomen, niet opnieuw gemaakt',
    resultaat.updated === oud.componentSet.components.length &&
      resultaat.created ===
        test.componentSet.components.length -
          oud.componentSet.components.length,
    `${resultaat.updated} bijgewerkt, ${resultaat.created} nieuw`
  );
  check(
    'er blijven geen wezen achter',
    wezen.length === 0,
    wezen[0]?.message ?? ''
  );
  check(
    'een oude variant heet nu naar de nieuwe assen, met dezelfde node-id',
    [...idsVoor].every(([naam, id]) => {
      const properties = Object.fromEntries(
        naam.split(', ').map((part) => part.split('='))
      );
      const vlagAan = vlaggen.find((vlag) => properties.state === vlag);
      const nieuweNaam = test.componentSet.components.find(
        (component) =>
          Object.entries(properties).every(
            ([axis, value]) =>
              component.variantProperties[axis] === value ||
              (axis === 'state' &&
                vlagAan &&
                component.variantProperties[axis] ===
                  test.componentSet.variantAxes.state[0])
          ) &&
          vlaggen.every(
            (vlag) =>
              component.variantProperties[vlag] ===
              (vlag === vlagAan ? 'true' : 'false')
          ) &&
          nieuweAssen.every(
            (axis) => component.variantProperties[axis] === 'false'
          )
      )?.name;
      return set().children.find((node) => node.id === id)?.name === nieuweNaam;
    })
  );
  check(
    'een geplaatste instance hangt nog aan dezelfde variant',
    instance.mainComponent?.id === hoofdVoor
  );

  const definities = Object.keys(set().componentPropertyDefinitions ?? {}).map(
    (key) => key.split('#')[0]
  );
  check(
    'de tekst-properties staan op de set',
    ['value', 'placeholder'].every((naam) => definities.includes(naam)),
    definities.join(', ')
  );
}

console.log('\n=== absolute knop en vullende body ===');
{
  const walk = (node) => [node, ...(node?.children ?? []).flatMap(walk)];
  // A copy of its own on a page of its own: the real DateInput was already imported
  // twice earlier in this test, and the bug was in the first.
  const spec = read('packages/figma-sync/dist/date-input.json');
  spec.componentSet.name = 'dsn-date-input-knop';
  spec.componentSet.page = 'DateInputKnop';
  const knopSpec = walk(spec.componentSet.components[0].node).find(
    (node) => node.type === 'INSTANCE'
  );
  const knopIn = () =>
    walk(
      state.root.children
        .find((page) => page.name === spec.componentSet.page)
        ?.children.find((node) => node.type === 'COMPONENT_SET')?.children[0]
    ).find((node) => node.type === 'INSTANCE' && node.name === 'dsn-button');

  // The constraint must not move the button. The field only gets its size
  // after its children, and with MAX the button then moved outside the field. On the
  // first import, because on a second the field is already wide enough.
  await importComponentSet(spec, log);
  const opPlek = (knop) =>
    knop?.x === knopSpec.x &&
    knop.y === knopSpec.y &&
    knop.x + knop.width <= knop.parent.width;
  const plek = (knop) =>
    `x=${knop?.x} (spec ${knopSpec.x}), veld ${knop?.parent?.width} breed`;

  const eerste = knopIn();
  check(
    'de knop van DateInput staat na de eerste import binnen het veld',
    opPlek(eerste),
    plek(eerste)
  );

  await importComponentSet(spec, log);
  const knop = knopIn();
  check(
    'de knop van DateInput staat absoluut en hangt rechts en in het midden',
    knop?.layoutPositioning === 'ABSOLUTE' &&
      knop.constraints?.horizontal === 'MAX' &&
      knop.constraints?.vertical === 'CENTER',
    JSON.stringify(knop?.constraints ?? null)
  );
  check('en na een tweede import ook', opPlek(knop), plek(knop));

  await importComponentSet(read('packages/figma-sync/dist/drawer.json'), log);
  const drawerSet = state.root.children
    .find((page) => page.name === 'Drawer')
    ?.children.find((node) => node.type === 'COMPONENT_SET');
  const body = walk(drawerSet?.children[0]).find(
    (node) => node.type === 'SLOT' && node.name === 'body'
  );
  check(
    'de body van Drawer vult de hoogte',
    body?.layoutSizingVertical === 'FILL',
    `layoutSizingVertical=${body?.layoutSizingVertical}`
  );
}

console.log('\n=== een as eraf (Drawer) ===');
{
  const nieuw = read('packages/figma-sync/dist/drawer.json');
  const test = structuredClone(nieuw);
  test.componentSet.name = 'dsn-drawer-as-eraf';
  test.componentSet.page = 'DrawerAsEraf';

  // The set as it was when the footer was still an axis, and not yet a slot.
  const oud = structuredClone(test);
  oud.componentSet.variantAxes = {
    ...oud.componentSet.variantAxes,
    footer: ['with-footer', 'no-footer'],
  };
  oud.componentSet.components = oud.componentSet.components.flatMap(
    (component) =>
      ['with-footer', 'no-footer'].map((footer) => ({
        ...structuredClone(component),
        name: `${component.name}, footer=${footer}`,
        variantProperties: { ...component.variantProperties, footer },
      }))
  );

  await importComponentSet(oud, log);
  const page = state.root.children.find(
    (node) => node.name === test.componentSet.page
  );
  const set = () =>
    page.children.find(
      (node) =>
        node.type === 'COMPONENT_SET' && node.name === test.componentSet.name
    );
  const metFooter = set().children.find(
    (node) => node.name === 'side=right, footer=with-footer'
  );
  const idVoor = metFooter.id;
  const instance = metFooter.createInstance();

  const resultaat = await importComponentSet(test, log);

  check(
    'de varianten met footer worden overgenomen, niet opnieuw gemaakt',
    resultaat.updated === test.componentSet.components.length &&
      resultaat.created === 0,
    `${resultaat.updated} bijgewerkt, ${resultaat.created} nieuw`
  );
  check(
    'een oude variant heet nu naar de overgebleven as, met dezelfde node-id',
    set().children.find((node) => node.id === idVoor)?.name === 'side=right'
  );
  check(
    'een geplaatste instance hangt nog aan dezelfde variant',
    instance.mainComponent?.id === idVoor
  );
}

console.log('\n=== afbeeldingen en de onderdelen van Table ===');
{
  const all = (node) => [node, ...(node.children ?? []).flatMap(all)];
  const pageOf = (name) =>
    state.root.children.find((node) => node.name === name);

  const pictures = all(pageOf('Image')).filter(
    (node) => node.name === 'dsn-image__img'
  );
  const hashes = new Set(pictures.map((node) => node.fills[0]?.imageHash));
  check(
    'elke Image-variant heeft dezelfde afbeelding als image fill',
    pictures.length ===
      read('packages/figma-sync/dist/image.json').componentSet.components
        .length &&
      pictures.every((node) => node.fills[0]?.type === 'IMAGE') &&
      hashes.size === 1,
    `${pictures.length} lagen, ${hashes.size} afbeelding`
  );

  // The position in the spec is relative to the root, in Figma to the parent.
  // The fill hung below its track as long as the plugin did not convert it.
  for (const [page, name] of [
    ['ProgressBar', 'dsn-progress-bar__fill'],
    ['RangeInput', 'dsn-range-input__fill'],
    ['File', 'dsn-file__preview'],
  ]) {
    const layers = all(pageOf(page)).filter((node) => node.name === name);
    check(
      `${name} ligt precies op zijn ouder`,
      layers.length > 0 &&
        layers.every(
          (node) =>
            Math.abs(node.x) < 0.5 &&
            Math.abs(node.y) < 0.5 &&
            Math.abs(node.height - node.parent.height) < 0.5
        ),
      `${layers.length} lagen, x=${layers[0]?.x}, y=${layers[0]?.y}`
    );
  }

  const tablePage = pageOf('Table');
  const plates = tablePage.children.map((node) => node.name);
  check(
    'de onderdelen van Table staan op de pagina van Table',
    ['__cell', '__header-cell', '__row', 'dsn-table-wrapper'].every((name) =>
      plates.includes(name)
    ),
    plates.join(', ')
  );

  const table = all(tablePage).find(
    (node) => node.type === 'COMPONENT' && node.name === 'dsn-table-wrapper'
  );
  const rows = all(table).find(
    (node) => node.type === 'SLOT' && node.name === 'rows'
  );
  check(
    'de rijen van Table zijn instances in het slot rows',
    rows?.children.length === 3 &&
      rows.children.every(
        (node) => node.type === 'INSTANCE' && node.name === '__row'
      ),
    `${rows?.children.length} rijen`
  );
}

// The final state of the mock, for `scripts/figma-snapshot.mjs`: a refactor of
// the plugin should yield exactly the same layers.
if (process.env.FIGMA_SNAPSHOT) {
  fs.writeFileSync(
    process.env.FIGMA_SNAPSHOT,
    `${JSON.stringify(serializeState(state), null, 2)}\n`
  );
}

console.log(
  `\n${process.exitCode ? '✗ smoke test gefaald' : '✓ smoke test geslaagd'}\n`
);
