/**
 * Icons for use in a matrix, from the same source as the icon set.
 *
 * The matrices first drew their icons with hand-copied paths. That
 * works as long as there are two of them, but it is a second truth: an icon that
 * is updated in `assets/icons` then changes in the icon set and not in
 * the components that show it. Here the same file is read that
 * `build-icons.js` reads.
 *
 * The `data-icon` attribute is the link: it becomes the name of the layer in
 * Figma, and the plugin uses it to look up the icon component on `dsn/Icons` and
 * place an instance of it.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const iconsDir = path.resolve(
  __dirname,
  '..',
  '..',
  'components-html',
  'assets',
  'icons'
);

/**
 * The drawing paths of an icon.
 *
 * The 24x24 helper path Tabler ships (`<path stroke="none" d="M0 0h24v24H0z"
 * fill="none"/>`) is removed, just like in `build-icons.js`: it draws nothing and
 * only yields an extra empty vector layer in Figma.
 */
function drawingPaths(name) {
  const file = path.join(iconsDir, `${name}.svg`);
  if (!fs.existsSync(file)) {
    throw new Error(
      `Icoon "${name}" bestaat niet in components-html/assets/icons. Gebruik een naam uit die map, anders vindt de plugin het icooncomponent niet.`
    );
  }

  const source = fs.readFileSync(file, 'utf8');
  return [...source.matchAll(/<path\b[^>]*\/>/g)]
    .map((match) => match[0])
    .filter((tag) => !/stroke="none"/.test(tag))
    .join('');
}

/**
 * A single icon as inline SVG, ready for the measurement page.
 *
 * @param {string} name file name from the assets folder, without `.svg`
 * @param {{modifier?: string, className?: string, slot?: string}} [options]
 *   `modifier` is a `dsn-icon--*` size class, `className` an extra class
 *   a component uses to control its own icon (`dsn-icon-list__icon`),
 *   and `slot` a `data-figma-slot` a component property is attached to.
 */
export function icon(name, { modifier, className, slot } = {}) {
  const classes = ['dsn-icon', modifier && `dsn-icon--${modifier}`, className]
    .filter(Boolean)
    .join(' ');
  const slotAttribute = slot ? ` data-figma-slot="${slot}"` : '';

  return `<svg class="${classes}" data-icon="${name}"${slotAttribute} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${drawingPaths(name)}</svg>`;
}
