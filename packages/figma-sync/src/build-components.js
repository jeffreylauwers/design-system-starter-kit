/**
 * Runner: renders the matrices and writes out the Figma node specs.
 *
 *   node src/build-components.js            # all matrices
 *   node src/build-components.js button     # one matrix
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { extractMatrix } from './extract.js';
import { setNameFor, toComponentSet } from './to-figma.js';
import { dependencyOrder, findCandidates } from './instances.js';
import {
  createVariableIndex,
  loadVariablesPayload,
  modesForMatrix,
  VARIABLES_FILE,
} from './variable-index.js';
import { rootShapeOf } from '../../figma-plugin/src/contract.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const outputDir = path.join(__dirname, '..', 'dist');

async function loadMatrices(requested) {
  const dir = path.join(__dirname, 'matrices');
  const files = fs
    .readdirSync(dir)
    .filter((file) => file.endsWith('.js'))
    .filter(
      (file) => !requested.length || requested.includes(path.parse(file).name)
    );

  return Promise.all(
    files.map(async (file) => ({
      key: path.parse(file).name,
      matrix: (await import(path.join(dir, file))).default,
    }))
  );
}

/**
 * Cleans up specs that no longer have a matrix.
 *
 * `dist/` is in `.gitignore` and so survives a branch switch. A matrix
 * that exists on one branch and not on the other leaves its JSON behind there,
 * and that is then simply picked up by `pnpm test:figma-plugin` and by
 * the plugin. Then you test a spec from one branch against a plugin from the
 * other, without anything warning you.
 *
 * Only on a full build: if a filter is running (`build-components
 * button`), the absence of the other files says nothing about their
 * right to exist, and cleaning up would discard exactly what should be there.
 *
 * `icons.json` always stays: that file comes from `build-icons.js` and
 * has no matrix.
 */
function pruneStaleSpecs(matrices) {
  const expected = new Set([
    'icons.json',
    ...matrices.map(({ key }) => `${key}.json`),
  ]);

  const stale = fs
    .readdirSync(outputDir)
    .filter((file) => file.endsWith('.json'))
    .filter((file) => !expected.has(file));

  for (const file of stale) fs.rmSync(path.join(outputDir, file));

  return stale;
}

/**
 * What an instance of a set must know: the name, the page, the variants
 * to compare against, and how the plugin builds the root (`rootShapeOf` in the
 * contract).
 *
 * A component that collapses into one text layer or icon (Heading, Paragraph)
 * cannot be itself in Figma: the plugin puts a frame around it, and then
 * the text inside the instance sits one layer deeper. That is `wrapped`. An SVG
 * that is not an icon (Logo) itself becomes the component, with the shapes directly
 * inside: no frame around it, so no layer `[0]` either. That is `flatSvg`.
 */
function targetFrom(spec) {
  const set = spec.componentSet;
  const rootShape = rootShapeOf(set.components[0]?.node);
  return {
    name: set.name,
    page: set.page,
    components: set.components,
    flatSvg: rootShape === 'svg',
    wrapped: rootShape === 'wrapped',
    exposed: (set.componentProperties ?? []).length > 0,
    properties: set.componentProperties ?? [],
    variantFromTag: set.variantFromTag,
    mergeAdornments: set.mergeAdornments,
    absoluteAdornments: set.absoluteAdornments,
    // From slot to property, for the icons that are an instance swap: a
    // different icon there is a property on the instance and not a different structure.
    swaps: new Map(
      (set.componentProperties ?? [])
        .filter((property) => property.type === 'INSTANCE_SWAP')
        .map((property) => [property.slot, property.name])
    ),
  };
}

/** The sets from an earlier build, insofar as they are not in this run. */
function loadBuiltTargets(inThisRun) {
  const targets = new Map();
  if (!fs.existsSync(outputDir)) return targets;

  for (const file of fs.readdirSync(outputDir)) {
    if (!file.endsWith('.json') || file === 'icons.json') continue;
    const spec = JSON.parse(
      fs.readFileSync(path.join(outputDir, file), 'utf8')
    );
    // The key, not the name in Figma: `__item` exists on several pages.
    const name = spec.componentSet?.key ?? spec.componentSet?.name;
    if (!name || inThisRun.has(name)) continue;
    targets.set(name, targetFrom(spec));
  }
  return targets;
}

async function main() {
  const requested = process.argv.slice(2);
  const matrices = await loadMatrices(requested);

  if (!matrices.length) {
    console.error(`❌ Geen matrix gevonden voor: ${requested.join(', ')}`);
    process.exit(1);
  }

  fs.mkdirSync(outputDir, { recursive: true });
  console.log('🧩 Building Figma component specs...\n');

  // Only on a full build; see pruneStaleSpecs.
  const stale = requested.length ? [] : pruneStaleSpecs(matrices);
  if (stale.length) {
    console.log(
      `   🧹 ${stale.length} verouderde spec${stale.length === 1 ? '' : 's'} opgeruimd: ${stale.join(', ')}\n      Er is geen matrix meer die daarbij hoort.\n`
    );
  }

  // The variables determine what can be bound. If they are missing, the
  // build simply continues with fixed values; the components then just do not
  // follow the theme switch in Figma yet.
  const variablesPayload = loadVariablesPayload();
  if (!variablesPayload) {
    console.warn(
      `   ⚠️  ${VARIABLES_FILE} ontbreekt; er worden geen variables gebonden.\n      Draai eerst: pnpm build:figma-variables\n`
    );
  }

  // Measure everything first, then convert. A matrix with instances needs the
  // spec of its target sets when converting (the variant is chosen by
  // comparing), so those must be converted earlier. Which ones that are only becomes
  // clear from the measurement.
  const measured = new Map();
  for (const { key, matrix } of matrices) {
    const started = Date.now();
    measured.set(key, {
      matrix,
      extracted: await extractMatrix(matrix),
      seconds: (Date.now() - started) / 1000,
    });
  }

  // Which set belongs to which matrix: from this run, and otherwise from dist/ of
  // an earlier build (with `build-components heading-group`).
  const keyForSet = new Map();
  for (const [key, { matrix, extracted }] of measured) {
    keyForSet.set(setNameFor(matrix, extracted), key);
  }
  const targets = loadBuiltTargets(keyForSet);

  const dependenciesOf = (key) => {
    const { matrix, extracted } = measured.get(key);
    if (!matrix.instances) return [];
    const blocks = new Set();
    for (const { tree } of extracted) {
      for (const block of findCandidates(tree)) blocks.add(block);
    }
    return [...blocks].map((block) => keyForSet.get(block)).filter(Boolean);
  };

  const order = dependencyOrder([...measured.keys()], dependenciesOf);

  for (const key of order) {
    const { matrix, extracted, seconds: measuredSeconds } = measured.get(key);
    const started = Date.now();
    // One index per measured width. The modes of `dsn/Density` hang on that
    // width, and the verification of a binding requires the token to reproduce the measured
    // value in the same theme, mode and viewport setting. A
    // matrix with variants on two viewports therefore has two indexes, and every
    // variant is verified against the one for its own width.
    const widths = matrix.viewports
      ? [
          ...new Set(
            Object.values(matrix.viewports).map((entry) => entry.width)
          ),
        ]
      : [matrix.viewport?.width ?? 360];
    const variableIndexes = variablesPayload
      ? new Map(
          widths.map((width) => [
            width,
            createVariableIndex(
              variablesPayload,
              modesForMatrix(matrix, variablesPayload.collections, width)
            ),
          ])
        )
      : undefined;

    const spec = toComponentSet(matrix, extracted, variableIndexes, {
      targets,
    });
    // From now on a next matrix can make instances of it.
    targets.set(
      spec.componentSet.key ?? spec.componentSet.name,
      targetFrom(spec)
    );

    const destination = path.join(outputDir, `${key}.json`);
    fs.writeFileSync(destination, `${JSON.stringify(spec, null, 2)}\n`);

    const seconds = (measuredSeconds + (Date.now() - started) / 1000).toFixed(
      1
    );
    console.log(
      `   ${matrix.component.padEnd(12)} ${String(extracted.length).padStart(3)} varianten  ${seconds}s  -> dist/${key}.json`
    );

    const { bound, unbound, styled = 0 } = spec.bindings;
    console.log(
      `   ${' '.repeat(12)} ${String(bound).padStart(3)} bindingen${styled ? `, ${styled} effect styles` : ''}${unbound.length ? `, ${unbound.length} eigenschappen zonder token` : ''}`
    );

    if (unbound.length) {
      console.log('\n   🔗 Niet gebonden (houden hun vaste waarde):');
      for (const miss of unbound) {
        console.log(
          `      ${miss.property.padEnd(26)} ${miss.reason}${miss.detail ? ` (${miss.detail})` : ''}  [${miss.nodes}x]`
        );
      }
      console.log();
    }

    const instances = spec.componentSet.dependsOn ?? [];
    if (instances.length) {
      console.log(
        `   ${' '.repeat(12)} instances van ${instances.map((target) => target.name).join(', ')}`
      );
    }
    if (spec.instanceCandidates) {
      console.log(
        `   ${' '.repeat(12)} nog gemeten, kan instance worden: ${spec.instanceCandidates.join(', ')}`
      );
    }

    if (spec.warnings.length) {
      console.log(`\n   ⚠️  ${spec.warnings.length} aandachtspunten:`);
      for (const warning of spec.warnings) console.log(`      ${warning}`);
      console.log();
    }
  }

  console.log('\n✅ Klaar\n');
}

main().catch((error) => {
  console.error('❌ Component build failed:', error);
  process.exit(1);
});
