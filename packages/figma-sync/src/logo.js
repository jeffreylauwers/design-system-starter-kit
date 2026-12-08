/**
 * The logo for use in a matrix, from the same file as the component.
 *
 * Logo, PageHeader and PageFooter first drew the logo with hand-copied
 * paths, and the letters were missing there: Figma showed an empty rectangle. Here
 * `components-html/src/logo/logo_starter-kit.svg` is read, just like
 * `icons.js` reads the icons from the assets folder.
 *
 * In that file the paths carry a fixed color. In the component they are bound
 * to a class, and via `logo.css` to a token: the first color becomes
 * `dsn-logo__primary` (the rectangle and the letters), the second
 * `dsn-logo__label` (the area inside it), as in `Logo.tsx`.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.resolve(
  __dirname,
  '..',
  '..',
  'components-html',
  'src',
  'logo',
  'logo_starter-kit.svg'
);

/**
 * @param {string} [attributes] extra attributes on the `<svg>`, like
 *   `data-figma-root`
 */
export function logo(attributes = '') {
  const source = fs.readFileSync(file, 'utf8');
  const fills = [
    ...new Set([...source.matchAll(/ fill="([^"]+)"/g)].map((m) => m[1])),
  ].filter((fill) => fill !== 'none');
  if (fills.length !== 2) {
    throw new Error(
      `${path.basename(file)} heeft ${fills.length} kleuren; logo.js verwacht er twee (primair en label)`
    );
  }
  const classFor = {
    [fills[0]]: 'dsn-logo__primary',
    [fills[1]]: 'dsn-logo__label',
  };

  const paths = [...source.matchAll(/<path\b([^>]*?)\/?>/g)].map(([, rest]) => {
    const fill = rest.match(/ fill="([^"]+)"/)?.[1];
    const d = rest.match(/ d="([^"]+)"/)?.[1];
    return `<path class="${classFor[fill]}" d="${d}"/>`;
  });

  return `<svg class="dsn-logo" xmlns="http://www.w3.org/2000/svg" width="186" height="48" viewBox="0 0 186 48" fill="none" role="img" aria-label="Starter Kit"${attributes ? ` ${attributes}` : ''}>
  ${paths.join('\n  ')}
</svg>`;
}
