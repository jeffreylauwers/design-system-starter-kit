/**
 * Converts a measured CSS value to what Figma expects: pixels, rounded
 * numbers, colors as paints, and an SVG with hex colors.
 */

import { parseCssColor } from './css-color.js';

// =============================================================================
// VALUE CONVERSION
// =============================================================================

/** `12px` -> 12. `normal` and empty values -> fallback. */
export function px(value, fallback = 0) {
  const number = Number.parseFloat(value);
  return Number.isFinite(number) ? Math.round(number * 100) / 100 : fallback;
}

/** Figma separates color and alpha: opacity sits on the paint, not in the color. */
export function rgbOf({ r, g, b }) {
  return { r, g, b };
}

/**
 * Converts the colors in the attributes of an SVG to hex.
 *
 * The extractor writes the computed color into the SVG, and in this design
 * system that is often `oklch()`. Whether `figma.createNodeFromSvg` reads that is not
 * certain; every SVG parser reads hex. A transparent color puts its alpha in
 * the corresponding `-opacity` attribute.
 */
export function svgWithHexColors(svg) {
  const hex = (channel) =>
    Math.round(channel * 255)
      .toString(16)
      .padStart(2, '0');

  return svg.replace(/<[^>]+>/g, (tag) => {
    let result = tag;
    for (const attribute of ['fill', 'stroke']) {
      const pattern = new RegExp(`\\s${attribute}="([^"]+)"`);
      const value = result.match(pattern)?.[1];
      const color = value && value !== 'none' ? parseCssColor(value) : null;
      if (!color) continue;
      result = result.replace(
        pattern,
        ` ${attribute}="#${hex(color.r)}${hex(color.g)}${hex(color.b)}"`
      );
      if (color.a === undefined || color.a >= 1) continue;
      const opacity = new RegExp(`\\s${attribute}-opacity="([^"]+)"`);
      const current = Number(result.match(opacity)?.[1] ?? 1);
      const combined = Math.round(current * color.a * 1000) / 1000;
      result = opacity.test(result)
        ? result.replace(opacity, ` ${attribute}-opacity="${combined}"`)
        : result.replace(
            /\s*\/?>$/,
            (end) => ` ${attribute}-opacity="${combined}"${end}`
          );
    }
    return result;
  });
}

export function paintFrom(cssColor) {
  const color = parseCssColor(cssColor);
  if (!color || color.a === 0) return [];
  return [{ type: 'SOLID', color: rgbOf(color), opacity: color.a }];
}

/** Two decimals, as the measurement also yields them. */
export function round(value) {
  return Math.round(value * 100) / 100;
}
