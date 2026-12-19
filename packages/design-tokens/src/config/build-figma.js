/**
 * Generates dist/figma/variables.json (+ a report) from the design tokens.
 *
 * Called from build.js, but can also be run on its own:
 *   node src/config/build-figma.js
 */

import StyleDictionary from 'style-dictionary';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import {
  themes,
  modes,
  projectTypes,
  projectTypeSources,
  readFluidViewport,
} from './config.js';
import { buildFigmaVariables } from './figma.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.join(__dirname, '..', '..');

/**
 * Loads the fully resolved token set for one theme x mode x density.
 * Same source order as createFullConfig: project types come last so their
 * overrides win.
 */
async function loadTokens(theme, mode, projectType) {
  const sd = new StyleDictionary(
    {
      source: [
        `src/tokens/themes/${theme}/base.json`,
        `src/tokens/themes/${theme}/colors-${mode}.json`,
        'src/tokens/components/*.json',
        ...projectTypeSources[projectType],
      ],
      platforms: {
        js: {
          transformGroup: 'dsn/js',
          fluidViewport: readFluidViewport(theme),
        },
      },
      log: { verbosity: 'silent', warnings: 'disabled' },
    },
    { init: false }
  );
  await sd.init();
  const dictionary = await sd.getPlatformTokens('js');
  return dictionary.allTokens;
}

function summarise(payload) {
  const lines = [];
  for (const collection of payload.collections) {
    const aliases = collection.variables.filter((v) => v.alias).length;
    const types = collection.variables.reduce((acc, v) => {
      acc[v.type] = (acc[v.type] ?? 0) + 1;
      return acc;
    }, {});
    const typeSummary = Object.entries(types)
      .map(([type, count]) => `${count} ${type}`)
      .join(', ');
    lines.push(
      `   ${collection.name.padEnd(16)} ${String(collection.variables.length).padStart(4)} variables  ` +
        `(${collection.modes.length} mode${collection.modes.length === 1 ? '' : 's'}: ${collection.modes.join(', ')})`
    );
    lines.push(
      `   ${''.padEnd(16)}      ${typeSummary}${aliases ? `, waarvan ${aliases} als alias` : ''}`
    );
  }
  return lines.join('\n');
}

export async function buildFigma() {
  console.log('🎯 Building Figma variables...\n');

  const payload = await buildFigmaVariables({
    loadTokens,
    themes,
    modes,
    densities: projectTypes,
  });

  const outputDir = path.join(packageRoot, 'dist', 'figma');
  fs.mkdirSync(outputDir, { recursive: true });

  fs.writeFileSync(
    path.join(outputDir, 'variables.json'),
    `${JSON.stringify(payload, null, 2)}\n`
  );

  // The report is deliberately a separate file: it does not belong in the
  // payload that goes to Figma, but in a review you do want to see what was dropped.
  const grouped = payload.skipped.reduce((acc, entry) => {
    (acc[entry.reason] ??= []).push(entry.token);
    return acc;
  }, {});
  fs.writeFileSync(
    path.join(outputDir, 'variables-report.json'),
    `${JSON.stringify(
      {
        generatedAt: payload.generatedAt,
        meta: payload.meta,
        totals: Object.fromEntries(
          payload.collections.map((c) => [c.name, c.variables.length])
        ),
        skippedCount: payload.skipped.length,
        skippedByReason: grouped,
        // References that could not be set as a Figma alias because the
        // target token itself does not map to a variable. These variables get
        // a fixed value and therefore do not follow a theme or mode switch.
        danglingReferences: payload.danglingReferences,
        // Fluid values outside the typography scale. They live in collections
        // with a different mode axis and are therefore pinned to one viewport.
        viewportPinnedCount: payload.viewportPinned.length,
        viewportPinned: payload.viewportPinned,
        // Variables that did not have a value in every mode and were therefore
        // left out; in Figma they would fall back to a default value.
        incomplete: payload.incomplete,
        // Semantic shadow tokens that did not become an effect style, with the reason.
        effectStyles: payload.effectStyles.map((style) => style.name),
        effectStylesSkipped: payload.effectStylesSkipped,
      },
      null,
      2
    )}\n`
  );

  console.log(summarise(payload));
  console.log(
    `   ${'effect styles'.padEnd(16)} ${String(payload.effectStyles.length).padStart(4)} styles     (${payload.effectStyles.map((style) => style.name).join(', ')})`
  );
  console.log(
    `\n   ${payload.skipped.length} tokens overgeslagen, ` +
      `${payload.viewportPinned.length} fluid waarden vastgeprikt op ${payload.meta.viewports['vp-large']}px`
  );
  if (payload.incomplete.length) {
    console.log(
      `   ${payload.incomplete.length} variables weggelaten: niet in elke mode een waarde`
    );
  }
  console.log('   (alles verantwoord in dist/figma/variables-report.json)');
  console.log('\n✅ dist/figma/variables.json\n');

  return payload;
}

// Run directly (not imported)? Then run it ourselves.
if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  buildFigma().catch((error) => {
    console.error('❌ Figma build failed:', error);
    process.exit(1);
  });
}
