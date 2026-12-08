/**
 * Runner: reads the SVG icons and writes the Figma node spec for the icon set.
 *
 *   node src/build-icons.js
 *
 * This is a different type of generator from build-components.js. There it is measured in a
 * browser because the final value only follows from the cascade; here the
 * source is a file with a fixed viewBox. There is nothing to measure, so nothing
 * is measured: after normalization the SVG goes to the plugin unchanged.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { ICON_PAGE, SCHEMAS } from '../../figma-plugin/src/contract.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const packageRoot = path.join(__dirname, '..');
const monorepoRoot = path.join(packageRoot, '..', '..');

const iconsDir = path.join(
  monorepoRoot,
  'packages/components-html/assets/icons'
);
const registryFile = path.join(
  monorepoRoot,
  'packages/components-react/src/Icon/icon-registry.generated.ts'
);
const outputDir = path.join(packageRoot, 'dist');

/**
 * Icons are `currentColor` in the browser; Figma does not know that concept and turns
 * it black. A standalone icon component has no text parent to inherit the color
 * from, so it gets the neutral text color as a starting point, bound
 * to the variable so the icon follows the theme switch. An instance can
 * override that color, exactly like `currentColor` in the browser.
 *
 * Note: this is a chosen default, not a measured binding. The verification
 * from DR-2026-06 (measured value must equal the token value) does not apply
 * here, because there is no measurement to check against.
 */
const COLOR = {
  collection: 'dsn/Primitives',
  name: 'color/neutral/color-default',
};

/** The base size in Figma. All icons have viewBox `0 0 24 24`. */
const SIZE = 24;

/**
 * Takes the names from the generated registry, so code and Figma
 * demonstrably use the same term instead of both happening to derive the same
 * from the file names.
 */
function registryNames() {
  if (!fs.existsSync(registryFile)) return null;
  const source = fs.readFileSync(registryFile, 'utf8');
  const union = source.match(/export type IconName =([\s\S]*?);/);
  if (!union) return null;
  return [...union[1].matchAll(/'([^']+)'/g)].map((match) => match[1]);
}

/**
 * The 24x24 helper path Tabler ships in 31 of the 51 files.
 *
 * It draws nothing (`fill="none"` and `stroke="none"`) and only serves to fix the
 * size. In Figma it does yield an extra vector layer, and
 * that is exactly what makes an instance swap fail: the number of layers
 * then differs per icon, and Figma puts the color override on the wrong layer.
 * The size comes from the explicit `width`/`height` here, so the path can go.
 */
const BOUNDING_PATH =
  /<path\s+stroke="none"\s+d="M0 0h24v24H0z"\s+fill="none"\s*\/>/g;

/**
 * Prepares the SVG for `figma.createNodeFromSvg`.
 *
 * - `class` removed: the Tabler classes mean nothing in Figma and would otherwise
 *   become the layer name of the vector.
 * - `width` and `height` explicitly 24: 31 of the 51 files have them,
 *   20 do not, and without a size Figma derives the size from the viewBox. That
 *   happens to be right here, but not if an icon with a different
 *   viewBox is ever added.
 *
 * `fill="currentColor"` and `stroke="currentColor"` stay. Figma turns them
 * black; the plugin then colors exactly the fills and strokes the
 * SVG had, and so keeps the difference between a filled and a line icon intact.
 */
function normalizeSvg(source) {
  const opening = source.match(/<svg\b[^>]*>/);
  if (!opening || !/viewBox="/.test(opening[0])) return null;

  const tag = opening[0]
    .replace(/\sclass="[^"]*"/g, '')
    .replace(/\swidth="[^"]*"/g, '')
    .replace(/\sheight="[^"]*"/g, '')
    .replace(/<svg/, `<svg width="${SIZE}" height="${SIZE}"`);

  // Indentation between elements becomes neither an empty text node nor anything
  // else useful in Figma; removing it keeps the spec readable in the diff.
  return source
    .replace(opening[0], tag)
    .replace(/\s*\n\s*/g, '')
    .replace(BOUNDING_PATH, '')
    .trim();
}

function main() {
  if (!fs.existsSync(iconsDir)) {
    console.error(`❌ Iconenmap niet gevonden: ${iconsDir}`);
    process.exit(1);
  }

  console.log('🎨 Building Figma icon set...\n');

  const files = fs
    .readdirSync(iconsDir)
    .filter((file) => file.endsWith('.svg'))
    .sort();

  const warnings = [];
  const icons = [];

  for (const file of files) {
    const name = path.basename(file, '.svg');
    const svg = normalizeSvg(
      fs.readFileSync(path.join(iconsDir, file), 'utf8')
    );

    if (!svg) {
      warnings.push(
        `${file} heeft geen bruikbare <svg …viewBox> en is overgeslagen`
      );
      continue;
    }

    icons.push({
      name,
      svg,
      width: SIZE,
      height: SIZE,
      boundVariables: { fills: COLOR },
    });
  }

  // The registry is the list the code works with. If it gets out of step with
  // what goes out the door here, instance swap properties will point
  // to an icon that has a different name in Figma than in the code.
  const registry = registryNames();
  if (!registry) {
    warnings.push(
      'icon-registry.generated.ts kon niet gelezen worden; namen zijn alleen uit de bestandsnamen afgeleid'
    );
  } else {
    const generated = new Set(icons.map((icon) => icon.name));
    const missing = registry.filter((name) => !generated.has(name));
    const extra = [...generated].filter((name) => !registry.includes(name));
    if (missing.length) {
      warnings.push(
        `in de registry maar niet in de iconset: ${missing.join(', ')}`
      );
    }
    if (extra.length) {
      warnings.push(
        `in de iconset maar niet in de registry: ${extra.join(', ')}. Draai: node packages/components-react/scripts/generate-icons.js`
      );
    }
  }

  const payload = {
    $schema: SCHEMAS.icons,
    generatedAt: new Date().toISOString(),
    iconSet: {
      page: ICON_PAGE,
      size: SIZE,
      icons,
    },
    warnings,
    // The same shape as for the components, so the plugin has one check
    // for "are the variables there yet?".
    bindings: { collections: [COLOR.collection] },
  };

  fs.mkdirSync(outputDir, { recursive: true });
  fs.writeFileSync(
    path.join(outputDir, 'icons.json'),
    `${JSON.stringify(payload, null, 2)}\n`
  );

  console.log(
    `   ${String(icons.length).padStart(3)} iconen op pagina ${ICON_PAGE}  -> dist/icons.json`
  );
  console.log(
    `   ${' '.repeat(3)} kleur gebonden aan ${COLOR.collection} / ${COLOR.name}`
  );

  if (warnings.length) {
    console.log(`\n   ⚠️  ${warnings.length} aandachtspunten:`);
    for (const warning of warnings) console.log(`      ${warning}`);
  }

  console.log('\n✅ Klaar\n');
}

main();
