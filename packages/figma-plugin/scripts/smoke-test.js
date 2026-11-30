/**
 * Draait de import-logica tegen de echte gegenereerde JSON, met een mock van
 * de Figma Plugin API. Vangt volgorde- en aliasfouten voordat de plugin in
 * Figma geladen wordt.
 *
 *   node scripts/smoke-test.js
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { figma, state } from './figma-mock.js';
import { serializeState } from './serialize-mock.js';
import { dependencyOrder, planImports } from '../src/contract.js';

// De modules praten tegen een globale `figma`, net als in de sandbox.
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
  // Bestaat zodat de voortgangsmeldingen in de import hier ook echt langskomen
  // en een tikfout erin opvalt.
  progress: () => {},
  warn: (message) => problems.push({ level: 'warn', message }),
  error: (message) => problems.push({ level: 'error', message }),
};

function check(label, condition, detail) {
  const mark = condition ? '  ✓' : '  ✗';
  console.log(`${mark} ${label}${detail ? `  ${detail}` : ''}`);
  if (!condition) process.exitCode = 1;
}

/** De eerste laag met een vulling, in deze lagen of dieper. */
function firstPainted(nodes) {
  for (const node of nodes) {
    if (node.fills?.length) return node;
    const found = firstPainted(node.children ?? []);
    if (found) return found;
  }
  return undefined;
}

/** Alle INSTANCE-specs in een component set, ook genest. */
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
 * De paint die de kleur van een icoon draagt.
 *
 * Niet `children[0]`: een icoon uit de iconset is een instance met `Group >
 * Shape` erin, terwijl een ingebakken icoon een frame met losse vectoren is.
 * De eerste laag mét een paint is in beide gevallen de laag die de kleur
 * bepaalt.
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
 * De naam van een component property uit zijn sleutel.
 *
 * Figma sleutelt `componentPropertyDefinitions` op `naam#nodeId:sessionId` en
 * zet de naam niet op de definitie. De plugin doet dit dus ook, en de test moet
 * langs dezelfde route lezen als wat hij controleert.
 */
function propertyNameOf(key) {
  const suffix = key.lastIndexOf('#');
  return suffix === -1 ? key : key.slice(0, suffix);
}

/**
 * De componentbestanden, in de volgorde waarin een designer ze moet
 * importeren: een set die instances van een andere bevat komt ná die andere.
 * Andersom weigert de plugin, en dan zou de test een situatie testen die in
 * Figma niet voorkomt. Dezelfde volgorde als de plugin zelf kiest.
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
    // icons.json heeft een eigen schema en een eigen sectie hieronder.
    .filter((file) => file !== 'icons.json')
);

/** Alle INSTANCE-specs in een boom, met de gebouwde laag ernaast. */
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
// Volgorde van een selectie
// =============================================================================

// Wat de plugin doet met alles tegelijk gekozen bestanden: de bestandskiezer
// levert ze alfabetisch aan, en dan staat button.json vóór variables.json.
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
// Volgorde: componenten zonder variables
// =============================================================================

// Dit moet vóór de variables-import, want daarna bestaan ze wel. Een component
// set die op vaste waarden binnenkomt ziet er goed uit maar volgt de
// theme-schakelaar niet; dat stil laten gebeuren is erger dan weigeren.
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

// Een bestand van vóór #328: Density had modes zonder theme. Die moeten
// hernoemd worden en niet blijven staan, anders telt de collection 9 modes
// en verliest elk frame waar een designer een mode op koos die keuze.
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
// Per theme: default is fluid (een mode per viewport), information-dense is
// vast (één mode). Drie per theme, voor elk theme dat de token-build vond.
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

// Elke variable moet voor elke mode van zijn collection een waarde hebben.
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

// Aliassen moeten naar een bestaande variable wijzen.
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

// Steekproef: een component-token moet doorverwijzen naar de typografieschaal.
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

// Schaduwen: een effect style per schaduwprimitief, met de kleur van elke
// laag aan een Primitives-variable. Zonder die binding volgt de style de
// light/dark-schakelaar niet: in start-dark is de schaduw vijf keer zo donker.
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

// Idempotent: nog een keer draaien mag niets dupliceren.
const beforeRerun = state.variables.length;
const variablesRerun = await importVariables(variablesPayload, log);
check(
  'tweede import dupliceert niets',
  state.variables.length === beforeRerun,
  `${state.variables.length} variables`
);
// Een laag die een designer aan een style hing, hangt aan zijn id.
check(
  'tweede import werkt de effect styles bij in plaats van ze te vervangen',
  state.effectStyles.map((style) => style.id).join('|') === styleIds &&
    variablesRerun.effectStyles.updated === expectedStyles.length &&
    variablesRerun.effectStyles.created === 0,
  `${variablesRerun.effectStyles.updated} bijgewerkt`
);

// =============================================================================
// Volgorde: componenten zonder iconset
// =============================================================================

// Een instance swap property verwisselt het mainComponent van een instance.
// Zonder iconset zijn de icoonlagen ingebakken SVG's en is er niets te
// verwisselen. Dat moet gemeld worden, niet stil overgeslagen: stil overslaan
// is precies het handwerk dat na elke import opnieuw gedaan moet worden.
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

// Vóór de componenten: straks zijn de iconen in een Button instances van deze
// componenten, en dan moeten ze er al staan.
console.log('\n=== icons.json ===');
const iconsPayload = read('packages/figma-sync/dist/icons.json');
// De iconimport opent de iconpagina om te kunnen bouwen en hoort daarna terug
// te zetten wat de designer openhad.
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

// De iconimport opent zijn eigen pagina om te kunnen bouwen, maar hoort de
// designer niet te verslepen: bij afloop staat weer open wat er openstond.
check(
  'de iconimport laat de open pagina met rust',
  figma.currentPage === pageBeforeIcons,
  figma.currentPage.name
);

// De namen zijn het koppelstuk tussen code en Figma: een instance swap wijst
// straks een icoon aan op naam.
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

// Zonder wrapper: createNodeFromSvg levert een frame op, en dat frame hoort er
// niet tussen te blijven staan.
const wrapped = (iconsPage?.children ?? []).filter((component) =>
  component.children.some((child) => child.isSvg)
);
check(
  'geen wrapperframe rond de vectoren',
  wrapped.length === 0,
  wrapped.length ? `${wrapped.length} iconen` : ''
);

// Bouwrommel. `createNodeFromSvg` zet zijn frame op de huidige pagina en
// `outlineStroke()` kan dat ook doen; blijft daar iets van staan, dan is dat
// een half opgebouwd icoon dat op de pagina is achtergebleven.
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

// Dit is de controle die de swap-bug had gevangen. Figma zoekt de overrides op
// een instance terug via het **laagpad**. Verschilt dat pad per icoon, dan
// landt de kleuroverride na een swap op een andere laag dan bedoeld: het glyph
// houdt de standaardkleur en een andere laag krijgt de kleur die voor het glyph
// bedoeld was. Dat is precies wat er gebeurde toen het aantal vectorlagen per
// icoon varieerde van 1 tot 4.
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

// Een lijn-icoon en een vlak-icoon moeten hun kleur uit hetzelfde veld halen,
// anders komt een override op `fills` bij het ene icoon wel en bij het andere
// niet terecht.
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

// Een icoon dat niet aan een variable hangt blijft zwart als het bestand naar
// dark schakelt.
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

// Idempotent, en strenger dan bij de variables: de node-id moet gelijk blijven.
// Een nieuw component met dezelfde naam is voor Figma een ander component, en
// dan raakt elke geplaatste instance los.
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
// Volgorde: een samenstelling zonder zijn doelcomponenten
// =============================================================================

// Een set met instances van een andere set kan pas als die andere er staat.
// Doorgaan zou een nagebouwde kopie opleveren die niet meebeweegt, en dat zie
// je aan de set niet. De plugin moet dus weigeren, met een melding die zegt
// wat er eerst moet, en vóórdat er iets op de pagina is gezet.
const allComposed = componentFiles
  .map((file) => ({ file, payload: read(`packages/figma-sync/dist/${file}`) }))
  .filter(({ payload }) => (payload.componentSet.dependsOn ?? []).length);
// Een set waarvan geen doelset al in het bestand staat. De Button-set is
// hierboven al geïmporteerd (zonder iconen), dus ActionGroup telt niet.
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

  // Elk component wordt twee keer geïmporteerd, en alle controles hieronder
  // kijken naar het resultaat van de tweede. Een import die alleen op een leeg
  // bestand klopt is voor een library die al in gebruik is niets waard: de
  // tweede is de import die een designer in de praktijk draait.
  await importComponentSet(payload, log);

  const componentPage = state.root.children.find(
    (page) => page.name === payload.componentSet.page
  );
  // Een matrix zonder assen levert geen component set op maar een los
  // component in een canvasframe met dezelfde naam. Een set in Figma moet een
  // as hebben, en een as met één waarde is een property waar een designer
  // niets aan heeft.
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
  // De geneste instances van de eerste import. Een tweede import hoort ze te
  // hergebruiken: daar hangen de overrides aan die een geplaatste instance van
  // deze set erft (zie issue #388, bij de iconen).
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

  // Elk component krijgt zijn eigen pagina. Zonder die scheiding groeit één
  // pagina met 73 component sets dicht en is er niets meer terug te vinden.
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

  // De kern van het bijwerken: een variant die opnieuw wordt aangemaakt heeft
  // dezelfde naam maar een andere node-id, en dan laat elke geplaatste
  // instance los.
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

  // Het root-element is het component zelf, dus de gebouwde boom begint bij de
  // component-node en niet bij een frame daarbinnen. Uitzondering: een root die
  // in zijn geheel tot tekst of een vector inklapt kán zichzelf niet zijn, dus
  // daar zet de plugin wél een frame omheen en zit de spec een laag dieper.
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

  // Iconen erven in de browser currentColor; Figma maakt er zwart van als de
  // kleur niet expliciet wordt doorgezet.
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

  // Zonder gridColumnSizes houdt Figma zijn eigen standaard aan (alle tracks
  // FLEX) en worden alle kolommen even breed, ongeacht de CSS.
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
  // De plaatsingsstand van een grid hoort op de node te landen. Zonder deze
  // controle zou een waarde die Figma weigert alleen een waarschuwing geven
  // (de plugin breekt er niet meer op af) en zou de set er in Figma stil
  // anders uitzien dan de spec vraagt. Zo kwam 'AUTO' door de mock heen.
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

  // Een span zonder anchor komt van autoplaatsing (`grid-column: span N`). Die
  // hoort op de laag te landen, anders is een GridItem van twaalf kolommen in
  // Figma één kolom breed.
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

  // Elk kind op de cel uit de spec, en geen rij erbij. Bij een tweede import
  // van Note en Alert kwamen het icoon en de Paragraph in een derde rij, omdat
  // de hergebruikte instances de cellen al bezet hielden.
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

  // Het aantal alleen zegt niets over de vraag of de juiste variable op het
  // juiste veld terecht is gekomen. Daarom de spec en de gebouwde boom naast
  // elkaar aflopen en per veld de naam van de variable teruglezen.
  const wrongBindings = [];
  const checkBindings = (node, spec) => {
    for (const [field, reference] of Object.entries(
      spec?.boundVariables ?? {}
    )) {
      const alias =
        field === 'fills' || field === 'strokes'
          ? // Bij een icoon zit de kleur op de vectoren, niet op het frame.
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
    // De spread uit de spec moet er in Figma ook staan; zonder clip content
    // laat Figma hem vallen (zie de mock).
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
    // Een schaduwveld is gebonden op het effect zelf, niet op de laag.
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

  // Zonder dit zou een spec zonder enkele binding hierboven groen zijn.
  check(
    'er is daadwerkelijk gebonden',
    imported.bindings.bound > 0,
    `${imported.bindings.bound} lagen`
  );

  // ---------------------------------------------------------------------------
  // Laagstructuur
  // ---------------------------------------------------------------------------

  // Het root-element hoort het component zélf te zijn. Een frame ertussen levert
  // een lege laag met dezelfde auto layout op, en dus onnodige nesting.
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

  // Een hergebruikte variant moet leeggemaakt worden voordat hij opnieuw wordt
  // opgebouwd. Gebeurt dat niet, dan komen de nieuwe lagen bovenop de oude en
  // is dat structureel niet te zien: de oude lagen zijn identiek. Aan het
  // aantal wel.
  const extraLayers = [];
  const checkChildCount = (node, spec) => {
    // Een VECTOR wordt in Figma een instance met `Group > Shape` erin of een
    // ingebakken SVG; die kinderen staan niet in de spec. Een INSTANCE heeft
    // de lagen van zijn eigen component.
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

  // Een HUG-frame rekent zijn maat opnieuw uit, dus een min-maat die niet
  // aankomt verdwijnt geruisloos: de button wordt dan lager dan zijn aanraakdoel.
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

    // Varianten met een slot van dezelfde naam delen één property, en een
    // tweede import maakt er geen "slot 2" bij.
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
    // Een instance van de juiste variant, in de juiste set. Een gemeten laag
    // op die plek ziet er hetzelfde uit en beweegt niet mee.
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

    // Een override moet op de geneste laag landen, met de juiste variable.
    // Zonder deze controle telt "alle verwachte bindingen gelegd" ze wel mee,
    // maar zegt niets over de laag waar ze terechtkwamen.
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
        // Een andere tekst in de instance, zoals het nummer van elk item in
        // een OrderedList. Die moet op de laag staan, niet alleen in de spec.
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
          // Bij een icoon zit de kleur op de vectoren erin, niet op de
          // instance zelf; die moet leeg blijven.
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

  // Een onderdeel dat alleen binnen zijn component bestaat heet naar zijn
  // BEM-element, met `__` ervoor zodat Figma het niet publiceert.
  const { name: setName, key: setKey } = payload.componentSet;
  check(
    'de component set heet naar de CSS-klasse',
    setName.startsWith('dsn-') ||
      (setName.startsWith('__') && Boolean(setKey?.endsWith(setName))),
    setKey ? `${setName} (${setKey})` : setName
  );

  // Een FIXED as hoort de gemeten maat te houden. Figma rekent een auto-layout
  // frame op een HUG-as opnieuw uit, en dat gebeurt ná de resize in applyFrame:
  // zonder herstel bevriest FIXED niet de gemeten waarde maar wat Figma ervan
  // maakte. Zichtbaar geweest als een Checkbox van 20.08 breed in plaats van 24.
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
  // Een rotatie uit de CSS (`transform: rotate()`) hoort op de laag te landen.
  // Zonder deze controle wijst de chevron van Details in de open en de dichte
  // variant dezelfde kant op, en dat is in de spec niet te zien.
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

  // Een frame zonder auto layout plaatst zijn kinderen niet zelf. Zonder een
  // expliciete x en y komt elk kind op 0,0, en dan liggen het label en de
  // beschrijving van een FormField over elkaar: dat stond er zo tot #369.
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
  // Het canvas rond de set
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

  // Zonder gebonden achtergrond kijkt een designer in dark mode naar donkere
  // componenten op een lichte plaat, en is geen enkele variant meer te lezen.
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

  // Bij een los component horen de properties op het component zelf; het
  // canvasframe eromheen is geen component en kan ze niet dragen.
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

    // Een property op de set die in een variant geen laag heeft doet daar de
    // helft van de tijd niets, en dat zie je aan de set niet.
    const FIELD = {
      TEXT: 'characters',
      BOOLEAN: 'visible',
      INSTANCE_SWAP: 'mainComponent',
    };
    const unlinked = [];
    for (const property of declaredHere) {
      const definition = byName.get(property.name);
      if (!definition) continue;
      // Bij een los component is er één "variant", namelijk het component
      // zelf; `set.children` zijn daar zijn eigen lagen.
      const hosts = single ? [set] : set.children;
      const linked = hosts.filter((variant) => {
        const find = (node) =>
          node.componentPropertyReferences?.[FIELD[property.type]] ===
          definition.propertyId
            ? node
            : node.children.map(find).find(Boolean);
        return find(variant);
      });
      // Een optionele property hangt alleen in de varianten waar de spec de
      // laag heeft: de waarde van een tekstveld bestaat waar Show Value aan
      // staat, niet daarbuiten.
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

    // Een instance swap kan alleen op een instance. Was het icoon ingebakken,
    // dan is er niets te verwisselen.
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

    // De standaardstand van een boolean moet ook op de laag staan, anders toont
    // de set iets anders dan de property zegt.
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

  // Een laag die "icon" heet dwingt een designer het bestand open te trekken om
  // te zien wélk icoon het is.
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
// Een doelset opnieuw importeren
// =============================================================================

// Een Heading-set die opnieuw wordt geïmporteerd mag de instances ervan in een
// HeadingGroup niet loslaten. Dat gaat goed zolang de varianten van de
// doelset hun node-id houden (zie "Hoe een component set wordt bijgewerkt"),
// en dat is precies wat hier vastligt: zonder dit zou een import van
// heading.json elke HeadingGroup stil laten terugvallen op een losse kopie.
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
    // Op pagina én naam: `__item` staat op meer pagina's.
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

    // De overrides op de geneste lagen horen dat ook te overleven. Gemeten in
    // Figma Desktop: na een nieuwe import van heading.json stond de tekst in
    // de HeadingGroup op HUG in plaats van FILL. De tekstlaag in de Heading-
    // variant werd vervangen, en de override hing aan de oude. `instances`
    // lezen laat de mock de spiegels opnieuw afleiden, zoals Figma dat doet.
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
        // Niet alleen de sizing: elke override op een geneste laag, zoals de
        // inverse kleur van een label of de rand onderaan van een MenuLink in
        // PageHeader. Een laag die bij de nieuwe import opnieuw gemaakt is,
        // heeft ze niet meer.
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
// Slots: wat een designer erin zette, overleeft een tweede import
// =============================================================================

// Issue #451: een icon-only Button houdt zijn label als verborgen laag (de
// toegankelijke naam), en een Button met een ander icoon in een host is een
// instance met dat icoon via de instance swap.
console.log('\n=== icon-only Button ===');
{
  const pageOf = (name) =>
    state.root.children.find((page) => page.name === name);
  const buttonSet = pageOf('dsn/Button')?.children.find(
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

  const dialog = pageOf('dsn/ModalDialog')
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
    .find((page) => page.name === 'dsn/Spinner')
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

// Gemeten in Figma bij issue #450: zolang het slot zelf blijft staan, houdt een
// geplaatste instance de items die een designer erin zette. Een slot dat weg
// en opnieuw gemaakt wordt zet hem terug op de standaardinhoud.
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
  list.instances; // de spiegel bijwerken, zoals Figma dat vanzelf doet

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

  // Een slot dieper in de variant: de navigatie van PageHeader hangt in de
  // navbar, niet direct onder de root. De plugin verhangt het voor het
  // herbouwen, zodat het dezelfde node blijft.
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
    large.instances; // de spiegel bijwerken, zoals Figma dat vanzelf doet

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

  // Een slot dat uit de spec verdwijnt gaat weg, met zijn property: Figma laat
  // die zelf als wees staan.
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

  // En terug, zodat de rest van de test de lijst weer met slot ziet.
  await importComponentSet(read(`packages/figma-sync/dist/${listFile}`), log);
}

console.log('\n=== paginavolgorde ===');

const managed = state.root.children
  .filter((page) => page.name.startsWith('dsn/'))
  .map((page) => page.name);
const alphabetical = [...managed].sort((a, b) => a.localeCompare(b, 'nl'));
check(
  'de dsn-paginas staan alfabetisch',
  managed.join('|') === alphabetical.join('|'),
  managed.join(', ')
);

// Een lijst en zijn item delen een pagina. Zonder plaatsing kwamen ze allebei
// op 0,0 terecht, over elkaar heen.
const shared = state.root.children.filter(
  (page) => page.name.startsWith('dsn/') && page.children.length > 1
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
const listPage = shared.find((page) => page.name === 'dsn/UnorderedList');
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

// De pagina's van de designer horen te blijven staan waar ze stonden: een
// plugin die de hele lijst herschikt gooit een indeling om die met de hand is
// gemaakt.
check(
  'de eigen paginas van de designer blijven staan',
  state.root.children[0] === state.page,
  state.root.children[0].name
);

// =============================================================================
// Een tweede import van een component set
// =============================================================================

// Dit is waar het bij een library om draait. Een tweede import moet de
// bestaande set bijwerken, want elke instance in een designbestand hangt aan de
// node-id van zijn variant: een nieuwe variant met dezelfde naam is voor Figma
// een ánder component en laat elke instance los.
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

// Een geplaatste instance, zoals een designer die in een designbestand zet.
// Die moet de import overleven.
const placed = setBefore.children[0].createInstance();
state.page.appendChild(placed);
const placedOn = setBefore.children[0];

// Een variant die wel in Figma staat maar niet meer in de spec. Verwijderen
// zou elke instance ervan detachen, dus die hoort te blijven staan en gemeld te
// worden.
// Een variant die uit de spec valt maar wél alle assen draagt, zoals na een
// wijziging in `skipVariant`. Die hoort te blijven staan.
const ghost = figma.createComponent();
// Dezelfde assen als de echte varianten, met een waarde die niet in de spec
// staat. Zo blijft het een wees en geen variant uit een andere as-indeling.
ghost.name = rerunPayload.componentSet.components[0].name.replace(
  /variant=[^,]+/,
  'variant=ghost'
);
setBefore.appendChild(ghost);

// Een variant uit een oudere as-indeling. Die kan niet blijven staan: Figma
// eist dat elk kind dezelfde variant-properties draagt, en anders mislukken de
// component properties van de hele set.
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

// Strenger dan alleen tellen: een variant die opnieuw aangemaakt wordt heeft
// dezelfde naam maar een andere node-id, en juist daar hangen de instances aan.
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

// De inhoud wordt wél vervangen: het component blijft, zijn lagen niet. Zonder
// deze controle zou een import die de variant ongemoeid laat hier net zo groen
// zijn, en dan komt een CSS-wijziging nooit in Figma aan.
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

// Een losse component op de pagina, buiten de set: wat er overblijft als een
// import halverwege afbreekt. Die hoort gemeld te worden, niet weggegooid.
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

// Een property opnieuw aanmaken levert een nieuwe property-id op, en Figma
// bewaart de waarde die een instance aan een property geeft onder díé id.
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

// Figma weigert een dubbele propertynaam niet maar hernoemt hem naar
// "label 2". Alleen op de id letten zou dat missen: dat is een ander id, en
// het aantal klopt zolang de oude er ook nog staat.
const namesAfter = propertyIdsAfter.map(propertyNameOf).sort();
const declaredNames = (rerunPayload.componentSet.componentProperties ?? [])
  .map((property) => property.name)
  .sort();
// Een import die niets aan een property verandert hoort er ook niets aan te
// schrijven. Figma duwt een opnieuw gezette INSTANCE_SWAP-default door naar
// elke gekoppelde geneste instance, en die swap wist de kleuroverride die de
// plugin op het icoon had gelegd: het icoon valt dan terug op de kleur van het
// icooncomponent zelf.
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

// Een variant die in Figma ontbreekt maar wel in de spec staat hoort erbij te
// komen, anders mist een nieuwe maat of stand na een import.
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

// Een toegevoegde variant hangt achteraan in de kinderlijst, dus zonder
// herordenen staat een teruggezette `state=hover` onderaan de plaat in plaats
// van bij zijn eigen maat. De varianten die niet meer in de spec staan horen
// juist wél achteraan.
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

// `diagnoseColors` (in `diagnose.js` hiernaast) leest elke gebonden kleurlaag
// terug op de variant en op elke geplaatste instance ervan. Eerst wordt
// gecontroleerd dat de meting de goede lagen te pakken heeft, daarna wat hij
// meet; zie issue #388 hieronder.
console.log('\n=== kleurmeting ===');

const measured = await importComponentSet(rerunPayload, log);
const diagnosis = await diagnoseColors(
  { colorChecks: measured.colorChecks, variables: await loadVariableIndex() },
  log,
  measured.name
);

// De gebonden kleurlagen: per variant de iconen en de tekst. Een variant met
// tekst heeft er drie, een icon-only variant twee.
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

// Dit is issue #388, en het is de enige controle hier die op de plek kijkt waar
// het misging. De kleur op de variant klopte namelijk altijd al; in Figma was
// hij fout op een geplaatste instance, omdat de override op een geneste
// instance via het laagpad wordt teruggezocht en `resetVariant` dat pad elke
// import opnieuw opbouwde.
//
// Deze regel wordt rood zodra `resetVariant` de icoon-instances weer weggooit
// in plaats van ze te hergebruiken. Dat is precies wat de mock hiervoor niet
// kon zien.
// Een host mag een icoon in een geplaatste Button bewust een andere kleur
// geven, zoals de knoppen van een inverse PageHeader. Die lagen tellen in de
// meting als "anders dan de variant", en horen dat ook te doen: zoveel als er
// zulke overrides in de specs staan, niet meer.
const hostOverrides = fs
  .readdirSync(path.join(monorepoRoot, 'packages/figma-sync/dist'))
  .filter((file) => file.endsWith('.json') && file !== 'icons.json')
  .map((file) => read(`packages/figma-sync/dist/${file}`))
  .flatMap((spec) => instanceSpecsOf(spec.componentSet))
  .filter((instance) => instance.component === 'dsn-button')
  .flatMap((instance) => instance.overrides ?? [])
  .filter((override) => override.boundVariables?.fills);
const hostIconColors = hostOverrides.filter((override) => override.icon).length;
// Tekst: de labelkleur van een knop in een inverse PageHeader. Die blijft
// sinds het hergebruik van lagen ook op een geplaatste instance staan.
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
// Volgt een gebonden laag de theme-schakelaar?
// =============================================================================

// Dit is de hele reden dat er gebonden wordt. Zonder deze controle zou een
// import die netjes alles aan variables hangt die toevallig in elke mode
// dezelfde waarde hebben er net zo goed uitzien.
console.log('\n=== theme-schakelaar ===');

const collectionOf = (variable) =>
  state.collections.find((c) => c.id === variable.variableCollectionId);

/** Lost een variable op in een mode, door de aliasketen heen. */
const resolveInMode = (variable, modeName, depth = 0) => {
  if (!variable || depth > 10) return undefined;
  const collection = collectionOf(variable);
  // Een collection met één mode (dsn/Components) kent `start-light` niet; de
  // alias die daaruit vertrekt lost verderop wel per mode op.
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

// Hetzelfde voor het icoon. Dat het icoon de kleur uit de spec draagt is één
// ding; de reden dat die kleur aan een variable hangt is dat hij meebeweegt met
// de mode. Zonder deze controle zou een icoon dat netjes gebonden is aan een
// variable die in elke mode dezelfde waarde heeft er even goed uitzien.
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

// Een maat die van theme én viewport afhangt (#328). De padding naast het
// chevron-icoon van Select is icoongrootte (viewport x line-height van het
// theme) plus ruimte; hij moet dus per viewport en per theme verschillen. Vóór
// #328 stond hij vastgeprikt op 1440px en werd de binding geweigerd.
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

// De maat van een checkbox komt uit `calc(var(--dsn-text-font-size-md) * ...)`.
// Zonder `width`-binding (of met een binding die `resize()` weer losmaakte)
// bleef hij in Figma op elk artboard 24px.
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

// Lagen binnen een component die met de maat mee moeten. Het icoon in Alert
// en Note stond op FILL en verloor zo zijn breedtebinding; de control van
// Checkbox en Radio (`inset: 0`) had geen eigen token en bleef 24 bij 24.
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
    ['dsn/Checkbox', 'dsn-checkbox__control'],
    ['dsn/Radio', 'dsn-radio__control'],
    ['dsn/Alert', 'info-circle'],
    ['dsn/Note', 'info-circle'],
  ]) {
    const nodes = layersIn(page, layer);
    check(
      `${layer} in ${page} is in breedte én hoogte aan een variable gebonden`,
      sized(nodes),
      `${nodes.length} lagen, ${nodes.filter((node) => node.boundVariables?.width).length} met breedte`
    );
  }

  // `border-radius: 50%` moet rond blijven als de maat meeschaalt. Omgerekend
  // naar de gemeten 12px werd de Radio op `vp-large` (30px) een afgeronde
  // rechthoek.
  const radios = layersIn('dsn/Radio', 'dsn-radio__control');
  check(
    'de Radio blijft rond op elke maat',
    radios.length > 0 && radios.every((node) => node.cornerRadius >= 999),
    `cornerRadius ${[...new Set(radios.map((node) => node.cornerRadius))].join(', ')}`
  );

  // Een flex-item in een rij krimpt om zijn inhoud. Het item van
  // BreadcrumbNavigation stond op een vaste breedte en groeide dus niet mee
  // met een langere tekst.
  const crumbs = layersIn(
    'dsn/BreadcrumbNavigation',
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
// Een as erbij
// =============================================================================

// De tekstvelden kregen `showValue` en `showPlaceholder`. Daarmee heet elke
// bestaande variant anders, en op naam zouden ze allemaal als wees blijven
// staan terwijl de instances in ontwerpen er nog aan hangen. De oude variant
// hoort over te gaan in de nieuwe variant waarin de nieuwe assen op hun eerste
// waarde staan.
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
  test.componentSet.page = 'dsn/TextInputAsErbij';

  // De set zoals hij vóór deze twee stappen in Figma stond: zonder `showValue`
  // en `showPlaceholder`, en met `disabled` en `invalid` als waarde van de
  // `state`-as in plaats van als eigen as.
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
  // Een eigen kopie op een eigen pagina: de echte DateInput is eerder in
  // deze test al twee keer geïmporteerd, en de fout zat in de eerste.
  const spec = read('packages/figma-sync/dist/date-input.json');
  spec.componentSet.name = 'dsn-date-input-knop';
  spec.componentSet.page = 'dsn/DateInputKnop';
  const knopSpec = walk(spec.componentSet.components[0].node).find(
    (node) => node.type === 'INSTANCE'
  );
  const knopIn = () =>
    walk(
      state.root.children
        .find((page) => page.name === spec.componentSet.page)
        ?.children.find((node) => node.type === 'COMPONENT_SET')?.children[0]
    ).find((node) => node.type === 'INSTANCE' && node.name === 'dsn-button');

  // De constraint mag de knop niet verschuiven. Het veld krijgt zijn maat pas
  // ná zijn kinderen, en met MAX schoof de knop dan buiten het veld. Bij de
  // eerste import, want bij een tweede is het veld al breed genoeg.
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
    .find((page) => page.name === 'dsn/Drawer')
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
  test.componentSet.page = 'dsn/DrawerAsEraf';

  // De set zoals hij stond toen de footer nog een as was, en nog geen slot.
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

// De eindstand van de mock, voor `scripts/figma-snapshot.mjs`: een refactor van
// de plugin hoort precies dezelfde lagen op te leveren.
if (process.env.FIGMA_SNAPSHOT) {
  fs.writeFileSync(
    process.env.FIGMA_SNAPSHOT,
    `${JSON.stringify(serializeState(state), null, 2)}\n`
  );
}

console.log(
  `\n${process.exitCode ? '✗ smoke test gefaald' : '✓ smoke test geslaagd'}\n`
);
