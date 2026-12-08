/**
 * Converting colour values to Figma's RGBA object (sRGB, channels 0..1).
 *
 * The tokens store colours in OKLCH. CSS understands that directly, Figma
 * does not: a variable there is always sRGB. This module is the only place
 * where that conversion happens, for both the variables build (`figma.js`)
 * and the measured component specs in `figma-sync`. Two conversions that
 * each round slightly differently would break the verification in
 * `figma-sync/src/bindings.js`.
 *
 * Deliberately without a dependency: the maths is small and fixed (CSS Color 4).
 */

const clamp01 = (value) => Math.min(1, Math.max(0, value));

/** Margin within which a channel still counts as "in gamut" (rounding noise). */
const GAMUT_EPSILON = 1e-4;

/** Lineair-licht sRGB -> gamma-gecodeerd sRGB. */
function gammaEncode(channel) {
  const abs = Math.abs(channel);
  const encoded =
    abs <= 0.0031308 ? 12.92 * abs : 1.055 * Math.pow(abs, 1 / 2.4) - 0.055;
  return Math.sign(channel) * encoded;
}

/** OKLCH -> sRGB without gamut correction; channels can fall outside 0..1. */
function oklchToSrgbUnclamped(l, c, h) {
  const hue = (h * Math.PI) / 180;
  const a = c * Math.cos(hue);
  const b = c * Math.sin(hue);

  const lRoot = l + 0.3963377774 * a + 0.2158037573 * b;
  const mRoot = l - 0.1055613458 * a - 0.0638541728 * b;
  const sRoot = l - 0.0894841775 * a - 1.291485548 * b;

  const lCone = lRoot ** 3;
  const mCone = mRoot ** 3;
  const sCone = sRoot ** 3;

  return [
    4.0767416621 * lCone - 3.3077115913 * mCone + 0.2309699292 * sCone,
    -1.2684380046 * lCone + 2.6097574011 * mCone - 0.3413193965 * sCone,
    -0.0041960863 * lCone - 0.7034186147 * mCone + 1.707614701 * sCone,
  ].map(gammaEncode);
}

const inGamut = (channels) =>
  channels.every(
    (channel) => channel >= -GAMUT_EPSILON && channel <= 1 + GAMUT_EPSILON
  );

/**
 * OKLCH -> sRGB (channels 0..1).
 *
 * If the colour falls outside sRGB, the chroma is reduced until it fits, at
 * equal lightness and hue. That is the same choice the theme configurator
 * makes for its hex preview (`clampChroma`), so Figma shows what the
 * generator showed. Clipping channels separately would shift the hue.
 */
export function oklchToSrgb(l, c, h) {
  let channels = oklchToSrgbUnclamped(l, c, h);

  if (!inGamut(channels)) {
    let low = 0;
    let high = c;
    for (let step = 0; step < 24; step++) {
      const mid = (low + high) / 2;
      if (inGamut(oklchToSrgbUnclamped(l, mid, h))) low = mid;
      else high = mid;
    }
    channels = oklchToSrgbUnclamped(l, low, h);
  }

  const [r, g, b] = channels.map(clamp01);
  return { r, g, b };
}

/** `50%` -> 0.5 (maal `percentReference`), `0.5` -> 0.5, `none` -> 0. */
function component(raw, percentReference = 1) {
  if (raw === 'none') return 0;
  if (raw.endsWith('%'))
    return (Number(raw.slice(0, -1)) / 100) * percentReference;
  return Number(raw);
}

/** `#RGB`, `#RGBA`, `#RRGGBB` of `#RRGGBBAA`. */
function parseHex(value) {
  let hex = value.slice(1);
  if (hex.length === 3 || hex.length === 4) {
    hex = hex
      .split('')
      .map((char) => char + char)
      .join('');
  }
  if (hex.length !== 6 && hex.length !== 8) return null;
  if (!/^[0-9a-fA-F]+$/.test(hex)) return null;

  const channel = (offset) => parseInt(hex.slice(offset, offset + 2), 16) / 255;
  return {
    r: channel(0),
    g: channel(2),
    b: channel(4),
    a: hex.length === 8 ? channel(6) : 1,
  };
}

/** `oklch(L C H)` or `oklch(L C H / A)`; L and C may be a percentage. */
function parseOklch(value) {
  const match = value.match(
    /^oklch\(\s*([^\s/]+)\s+([^\s/]+)\s+([^\s/]+?)(?:deg)?\s*(?:\/\s*([^\s/]+)\s*)?\)$/i
  );
  if (!match) return null;

  const l = clamp01(component(match[1]));
  // 100% chroma is defined in CSS as 0.4.
  const c = Math.max(0, component(match[2], 0.4));
  const h = component(match[3]);
  const a = match[4] === undefined ? 1 : clamp01(component(match[4]));
  if (![l, c, h, a].every(Number.isFinite)) return null;

  return { ...oklchToSrgb(l, c, h), a };
}

/**
 * The colour keywords that occur in the tokens, as an argument of
 * `color-mix()`. Deliberately not a full list of CSS names: an unknown word
 * must produce `null` and end up in the report, not silently become a wrong
 * colour.
 */
const KEYWORDS = {
  transparent: { r: 0, g: 0, b: 0, a: 0 },
  black: { r: 0, g: 0, b: 0, a: 1 },
  white: { r: 1, g: 1, b: 1, a: 1 },
};

/**
 * `color(srgb R G B)` or `color(srgb R G B / A)`, channels 0..1.
 *
 * This is how Chrome serialises the result of `color-mix(in srgb, ...)` in
 * `getComputedStyle`. The measured shadow colour therefore comes in this form.
 */
function parseColorFunction(value) {
  const match = value.match(
    /^color\(\s*srgb\s+([^\s/]+)\s+([^\s/]+)\s+([^\s/)]+)\s*(?:\/\s*([^\s/)]+)\s*)?\)$/i
  );
  if (!match) return null;
  const [r, g, b] = [match[1], match[2], match[3]].map((raw) =>
    clamp01(component(raw))
  );
  const a = match[4] === undefined ? 1 : clamp01(component(match[4]));
  if (![r, g, b, a].every(Number.isFinite)) return null;
  return { r, g, b, a };
}

/** Splits on commas outside parentheses. */
function splitTopLevel(input) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of input) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current.trim());
  return parts;
}

/** `black 12%` or `12% black` -> colour and (optional) percentage. */
function parseMixArgument(raw) {
  const percentage = raw.match(/(?:^|\s)(-?[\d.]+)%(?=\s|$)/);
  const color = parseColor(
    percentage ? raw.replace(percentage[0], ' ').trim() : raw
  );
  if (!color) return null;
  return {
    color,
    weight: percentage ? Number(percentage[1]) / 100 : undefined,
  };
}

/**
 * `color-mix(in srgb, A p%, B q%)` according to CSS Color 5.
 *
 * The shadow colours mix black with `transparent`
 * (`color-mix(in srgb, black 12%, transparent)`), and that is black with
 * alpha 0.12. That only holds because CSS mixes with *premultiplied* alpha:
 * `transparent` is black with alpha 0 and therefore does not pull the colour
 * towards its channels. Naively mixing channel by channel gives a grey
 * instead of white for `white 8%, transparent`.
 *
 * Only `in srgb`: a different interpolation space (oklab, oklch) needs
 * different maths, and that produces `null` here instead of an approximation.
 */
function parseColorMix(value) {
  const match = value.match(/^color-mix\(\s*in\s+srgb\s*,([\s\S]*)\)$/i);
  if (!match) return null;
  const args = splitTopLevel(match[1]);
  if (args.length !== 2) return null;

  const [first, second] = args.map(parseMixArgument);
  if (!first || !second) return null;

  // Missing percentages complement each other to 100%; both missing is 50/50.
  let p1 = first.weight;
  let p2 = second.weight;
  if (p1 === undefined && p2 === undefined) p1 = p2 = 0.5;
  else if (p1 === undefined) p1 = 1 - p2;
  else if (p2 === undefined) p2 = 1 - p1;
  if (p1 < 0 || p2 < 0) return null;

  const sum = p1 + p2;
  if (sum === 0) return null;
  // Together less than 100% makes the result more transparent.
  const alphaMultiplier = Math.min(sum, 1);
  const w1 = p1 / sum;
  const w2 = p2 / sum;

  const a1 = first.color.a ?? 1;
  const a2 = second.color.a ?? 1;
  const alpha = a1 * w1 + a2 * w2;

  const channel = (name) =>
    alpha === 0
      ? 0
      : (first.color[name] * a1 * w1 + second.color[name] * a2 * w2) / alpha;

  return {
    r: clamp01(channel('r')),
    g: clamp01(channel('g')),
    b: clamp01(channel('b')),
    a: clamp01(alpha * alphaMultiplier),
  };
}

/**
 * Converts a token value to Figma's RGBA object.
 * Supports hex, `oklch()`, `color(srgb ...)`, `color-mix(in srgb, ...)` and
 * the words `transparent`, `black` and `white`. Everything else returns
 * `null`: it cannot be statically reduced to a single colour.
 */
export function parseColor(input) {
  const value = String(input).trim();
  if (value.startsWith('#')) return parseHex(value);
  if (/^oklch\(/i.test(value)) return parseOklch(value);
  if (/^color\(/i.test(value)) return parseColorFunction(value);
  if (/^color-mix\(/i.test(value)) return parseColorMix(value);
  const keyword = KEYWORDS[value.toLowerCase()];
  return keyword ? { ...keyword } : null;
}
