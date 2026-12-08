/**
 * Converts a measured CSS color to Figma's RGBA object.
 *
 * Separate from to-figma.js, because the shadows (effects.js) also read measured
 * colors.
 */

import { parseColor } from '../../design-tokens/src/config/color.js';

/**
 * Computed color -> Figma RGBA (channels 0..1).
 *
 * A browser does not convert a color to rgb: what is written as `oklch()`
 * also comes out of `getComputedStyle` as `oklch()`. That form goes through
 * the same conversion as the variables build, so the measured color and the
 * value of the token match exactly.
 */
export function parseCssColor(input) {
  const match = String(input).match(
    /rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.%]+))?\s*\)/i
  );
  // `oklch()`, and `color(srgb ...)`: that is how a `color-mix()` comes out of
  // `getComputedStyle`, for example the color of a shadow.
  if (!match) return parseColor(input);

  const [, r, g, b, a] = match;
  let alpha = 1;
  if (a !== undefined) {
    alpha = a.endsWith('%') ? Number(a.slice(0, -1)) / 100 : Number(a);
  }

  return {
    r: Number(r) / 255,
    g: Number(g) / 255,
    b: Number(b) / 255,
    a: alpha,
  };
}
