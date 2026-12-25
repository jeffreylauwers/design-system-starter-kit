/**
 * The style of one layer from the computed styles: borders, corner radius, text style
 * and rotation.
 */

import { parseCssColor } from './css-color.js';
import { paintFrom, px, rgbOf } from './values.js';

/** The four borders, in the order CSS uses. */
const SIDES = ['top', 'right', 'bottom', 'left'];

/** `top` -> `strokeTopWeight`. */
function weightFieldFor(side) {
  return `stroke${side[0].toUpperCase()}${side.slice(1)}Weight`;
}

/**
 * Borders to a Figma stroke.
 *
 * A border does not have to go all the way around. Note only draws an accent border on the
 * inline-start, and Table and DataList separate their rows with a single line. Taking over such a
 * border as a uniform stroke would put a frame around the whole
 * component in Figma: not worth a warning but a wrong component.
 *
 * Figma therefore has a `stroke*Weight` per side. Those are set as soon as the
 * sides differ; the sides without a border get 0 and so draw nothing.
 * `strokeWeight` stays the thickest value, because that is what Figma returns
 * as long as nothing has been set per side.
 */
export function strokesFrom(styles, warnings, pathLabel) {
  const widths = SIDES.map((side) =>
    px(styles[`border${side[0].toUpperCase()}${side.slice(1)}Width`])
  );
  // With different borders per side the browser returns the shorthand
  // ("none none none solid"); reading per side is the reliable route.
  const borderStyles = SIDES.map(
    (side) => styles[`border${side[0].toUpperCase()}${side.slice(1)}Style`]
  );

  const drawn = SIDES.map(
    (_, index) => widths[index] > 0 && borderStyles[index] !== 'none'
  );
  if (!drawn.some(Boolean)) return null;

  // The side that actually draws the border supplies color, width and style.
  // For Note that is `left`, and `border-top-color` does not even exist there.
  const reference = drawn.indexOf(true);
  const side = SIDES[reference];
  const style = borderStyles[reference];

  if (style !== 'solid' && style !== 'dashed') {
    warnings.push(
      `${pathLabel}: border-style ${style} wordt in Figma een doorlopende lijn`
    );
  }

  const color = parseCssColor(
    styles[`border${side[0].toUpperCase()}${side.slice(1)}Color`]
  );
  if (!color) return null;

  const effective = widths.map((width, index) => (drawn[index] ? width : 0));
  const uniform = effective.every((width) => width === effective[0]);

  const spec = {
    strokeWeight: Math.max(...effective),
    strokes: [{ type: 'SOLID', color: rgbOf(color), opacity: color.a }],
    dashPattern: style === 'dashed' ? [4, 4] : [],
    // Where the border comes from; bindings.js binds to the tokens of that side.
    strokeSide: side,
  };

  if (!uniform) {
    spec.strokeWeights = Object.fromEntries(
      SIDES.map((name, index) => [weightFieldFor(name), effective[index]])
    );
  }

  return spec;
}

/** The paints of a border that shows against its own background. */
function isVisibleBorder(border, background) {
  const stroke = border?.strokes[0];
  if (!stroke || stroke.opacity === 0) return false;
  const [fill] = paintFrom(background);
  return JSON.stringify(stroke.color) !== JSON.stringify(fill?.color);
}

/**
 * The dashes of an outline as Chromium draws them: a thin line gets relatively
 * longer dashes and gaps.
 */
function dashesOf(width) {
  return width >= 3 ? [2 * width, width] : [3 * width, 2 * width];
}

/**
 * A focus ring (`outline`) to a Figma stroke on the outside.
 *
 * An outline takes no space, and neither does a stroke with `strokeAlign:
 * OUTSIDE`. A layer in Figma has one stroke, so the ring replaces the border.
 * That is only allowed if the border does not show: the button of FileInput
 * gives it the color of its background on focus. `auto` is the ring of the
 * browser itself and not a style of the design system.
 */
export function focusRingFrom(styles, border, warnings, pathLabel) {
  const width = px(styles.outlineWidth);
  const style = styles.outlineStyle;
  if (!width || (style !== 'solid' && style !== 'dashed')) return null;

  const color = parseCssColor(styles.outlineColor);
  if (!color || color.a === 0) return null;

  if (isVisibleBorder(border, styles.backgroundColor)) {
    warnings.push(
      `${pathLabel}: heeft een rand en een focusomtrek; Figma kent één lijn per laag, dus de omtrek ontbreekt`
    );
    return null;
  }
  if (px(styles.outlineOffset) !== 0) {
    warnings.push(
      `${pathLabel}: outline-offset ${styles.outlineOffset} bestaat niet in Figma, de focusomtrek sluit aan op de rand`
    );
  }

  return {
    strokeWeight: width,
    strokes: [{ type: 'SOLID', color: rgbOf(color), opacity: color.a }],
    strokeAlign: 'OUTSIDE',
    dashPattern: style === 'dashed' ? dashesOf(width) : [],
    strokeSide: 'outline',
  };
}

/**
 * Corner radius, with percentages converted to pixels.
 *
 * `border-radius: 50%` comes out of getComputedStyle as "50%". If you passed that on as 50,
 * the value would only be right as long as Figma happens to clamp it to
 * half the shortest side; with a wider element it becomes a rounded
 * rectangle instead of a pill.
 */
const FULLY_ROUND = 999;

export function cornerRadiusFrom(styles, rect) {
  // Figma has one radius per corner, CSS two (horizontal and vertical).
  // For a percentage we take the shortest side, which is exactly right for the round controls
  // in this system (square).
  const shortestSide = Math.min(rect.width, rect.height);
  const toPixels = (value) => {
    const percentage = String(value)
      .trim()
      .match(/^([\d.]+)%$/);
    if (!percentage) return px(value);
    // 50% or more is fully round in CSS, at any size. Converted to the
    // measured pixels the Radio on `vp-large` (30px, radius 12) would become a
    // rounded rectangle. Figma itself limits a radius to half
    // of the shortest side, so 999 (the value of `border-radius.round`) stays
    // round, however the size scales.
    if (Number(percentage[1]) >= 50) return FULLY_ROUND;
    return (Number(percentage[1]) / 100) * shortestSide;
  };

  const corners = [
    toPixels(styles.borderTopLeftRadius),
    toPixels(styles.borderTopRightRadius),
    toPixels(styles.borderBottomRightRadius),
    toPixels(styles.borderBottomLeftRadius),
  ];
  const uniform = corners.every((corner) => corner === corners[0]);
  return uniform
    ? { cornerRadius: corners[0] }
    : {
        topLeftRadius: corners[0],
        topRightRadius: corners[1],
        bottomRightRadius: corners[2],
        bottomLeftRadius: corners[3],
      };
}

/** How many pixels font-size times ratio may deviate from the measured line height. */
const LINE_HEIGHT_TOLERANCE = 0.5;

/**
 * The line height, as a ratio where the CSS has one too.
 *
 * In code line-height is unitless (`1.5`): a ratio that scales with the font-size.
 * Figma knows that as a percentage (`150%`). The computed style is always
 * a pixel value, so whether it was a ratio is in the cascade: a
 * unitless declaration, or a token in the `var()` chain whose value is a
 * ratio.
 *
 * Deliberately no variable. Figma reads a number variable on `lineHeight` as
 * pixels, and a percentage variable does not exist. A fixed percentage value therefore
 * follows the viewport modes (the font-size changes, the ratio stays)
 * but not the theme switch (1.5 in `start`, 1.4 in `wireframe`).
 *
 * Just as with the bindings the ratio is verified: font-size times
 * ratio must yield the measured line height. If not, it stays the
 * measured pixel value.
 */
function lineHeightFrom(styles, sources, index) {
  if (styles.lineHeight === 'normal') return { unit: 'AUTO' };

  const measured = px(styles.lineHeight);
  const fontSize = px(styles.fontSize, 16);
  const source = sources?.['line-height'];

  const candidates = [];
  if (source && /^\s*\d*\.?\d+\s*$/.test(source.value)) {
    candidates.push(Number(source.value));
  }
  for (const cssName of source?.chain ?? []) {
    const variable = index?.lookup(cssName);
    if (variable?.type === 'FLOAT' && typeof variable.value === 'number') {
      candidates.push(variable.value);
    }
  }

  const ratio = candidates.find(
    (candidate) =>
      Math.abs(fontSize * candidate - measured) <= LINE_HEIGHT_TOLERANCE
  );
  if (ratio === undefined) return { unit: 'PIXELS', value: measured };

  // Two decimals: 1.1 is 110%, not 110.00000000000001%.
  return { unit: 'PERCENT', value: Math.round(ratio * 10000) / 100 };
}

/**
 * `text-align` to what Figma accepts. The logical values are resolved for
 * left-to-right, the direction the matrices are measured in. An unknown value
 * makes Figma throw, and that aborts the import halfway: `end` on the value of
 * RangeInput left one loose variant on the page instead of a set.
 */
const TEXT_ALIGN = {
  start: 'LEFT',
  left: 'LEFT',
  center: 'CENTER',
  end: 'RIGHT',
  right: 'RIGHT',
  justify: 'JUSTIFIED',
};

/** Text style from the computed styles of the *parent* element. */
export function textStyleFrom(styles, sources, index) {
  return {
    fontFamily: styles.fontFamily.split(',')[0].replace(/['"]/g, '').trim(),
    fontSize: px(styles.fontSize, 16),
    fontWeight: Number.parseInt(styles.fontWeight, 10) || 400,
    italic: styles.fontStyle === 'italic',
    lineHeight: lineHeightFrom(styles, sources, index),
    letterSpacing:
      styles.letterSpacing === 'normal' ? 0 : px(styles.letterSpacing),
    textAlignHorizontal: TEXT_ALIGN[styles.textAlign] ?? 'LEFT',
    textDecoration:
      styles.textDecorationLine === 'underline' ? 'UNDERLINE' : 'NONE',
    textCase: styles.textTransform === 'uppercase' ? 'UPPER' : 'ORIGINAL',
    fills: paintFrom(styles.color),
  };
}

/**
 * The rotation from a CSS transform, in degrees for Figma.
 *
 * Only a rotation is taken over. That is what is used in the design system:
 * the chevron of Details flips with
 * `transform: rotate(180deg)` as soon as the panel is open, and without this step
 * both variants point the same way in Figma.
 *
 * The browser returns a matrix, not the written function. From
 * `matrix(a, b, c, d, e, f)` the angle is `atan2(b, a)`, and that turns
 * clockwise because the y axis of the screen points down; Figma counts the other
 * way, so the sign flips. If there is scale or skew in the matrix, there is
 * more going on than a rotation and a warning is issued: silently taking over half
 * is worse than reporting it.
 */
export function rotationFrom(transform, warnings, label) {
  if (!transform || transform === 'none') return 0;

  const values = transform
    .match(/^matrix\(([^)]+)\)$/)?.[1]
    .split(',')
    .map((value) => Number.parseFloat(value));

  if (!values || values.length !== 6) {
    warnings.push(`${label}: transform "${transform}" is niet overgenomen`);
    return 0;
  }

  const [a, b, c, d] = values;
  const scale = Math.hypot(a, b);
  const pureRotation =
    Math.abs(scale - 1) < 0.01 &&
    Math.abs(Math.hypot(c, d) - 1) < 0.01 &&
    Math.abs(a - d) < 0.01 &&
    Math.abs(b + c) < 0.01;

  if (!pureRotation) {
    warnings.push(
      `${label}: transform "${transform}" bevat meer dan een rotatie en is niet overgenomen`
    );
    return 0;
  }

  const degrees = (-Math.atan2(b, a) * 180) / Math.PI;
  if (Math.abs(degrees) < 0.01) return 0;
  // A half turn comes out of atan2 as -180. In Figma that is the same as
  // 180, and 180 is what a designer expects to read in the panel.
  if (Math.abs(degrees + 180) < 0.01) return 180;
  return Math.round(degrees * 100) / 100;
}
