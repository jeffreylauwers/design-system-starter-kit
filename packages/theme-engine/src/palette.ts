import {
  makeOklch,
  adjustLForContrast,
  apcaContrast,
  clampToSRGB,
  oklchToHex,
  contrastRatio,
  meetsContrast,
  parseToOklch,
} from './oklch.ts';
import type {
  OklchColor,
  SwatchData,
  TokenMap,
  InverseTokenMap,
  InverseTokenStep,
  ColorGroup,
  ColorMode,
} from './types.ts';

function swatch(
  oklch: OklchColor,
  bgForContrast?: OklchColor,
  required?: number,
  isFallback?: boolean
): SwatchData {
  const clamped = clampToSRGB(oklch);
  const hex = oklchToHex(clamped);
  let contrastVsBgDefault: number | undefined;
  let contrastPass: boolean | undefined;
  let apca: number | undefined;

  if (bgForContrast !== undefined && required !== undefined) {
    contrastVsBgDefault = contrastRatio(clamped, bgForContrast);
    contrastPass = contrastVsBgDefault >= required;
    apca = apcaContrast(clamped, bgForContrast);
  }

  return {
    oklch: clamped,
    hex,
    contrastVsBgDefault,
    contrastRequired: required,
    contrastPass,
    apca,
    isFallback,
  };
}

const INVERSE_TEXT_STEPS: InverseTokenStep[] = [
  'inverse-color-default',
  'inverse-color-subtle',
];

const INVERSE_BG_STEPS: InverseTokenStep[] = [
  'inverse-bg-document',
  'inverse-bg-elevated',
  'inverse-bg-subtle',
  'inverse-bg-default',
  'inverse-bg-hover',
  'inverse-bg-active',
];

const INVERSE_TEXT_MIN_CONTRAST = 4.5;

/**
 * Lightness step from inverse bg-default to bg-hover, and from bg-hover to
 * bg-active. Larger than the step of the light backgrounds, so a hover or
 * press on a strong inverse surface stays clearly visible.
 */
export const INVERSE_BG_STATE_STEP = 0.07;

/**
 * The step for hover and active from a given inverse bg-default. Near black
 * (light mode) or white (dark mode) there is less room than two full steps;
 * the step then shrinks so hover and active stay apart instead of both ending
 * on the edge.
 */
function inverseStateStep(defaultL: number, direction: 'darken' | 'lighten') {
  const room = direction === 'darken' ? defaultL : 1 - defaultL;
  return Math.max(0, Math.min(INVERSE_BG_STATE_STEP, room / 2));
}
const INVERSE_SHIFT_STEP = 0.005;
const INVERSE_SHIFT_MAX_STEPS = 100;

/**
 * True when inverse color-default and color-subtle both reach 4.5:1 on every
 * inverse background. Checked on the swatch as generated and on the rounded
 * value that the oklch() export writes, so the export cannot round a pair
 * below the threshold.
 */
export function inverseTextIsReadable(inverse: InverseTokenMap): boolean {
  return INVERSE_TEXT_STEPS.every((textStep) =>
    INVERSE_BG_STEPS.every((bgStep) => {
      const text = inverse[textStep].oklch;
      const bg = inverse[bgStep].oklch;
      return meetsContrast(text, bg, INVERSE_TEXT_MIN_CONTRAST);
    })
  );
}

/**
 * Moves the inverse background ramp away from the text, one step at a time,
 * until the text is readable on all six backgrounds. Text is only adjusted
 * inside buildInverse; once it is at its darkest (or lightest) the background
 * is the only thing left to move. The six backgrounds shift together, so the
 * order of default, hover and active stays as it was.
 */
function settleInverse(
  buildInverse: (shift: number) => InverseTokenMap
): InverseTokenMap {
  let inverse = buildInverse(0);
  for (
    let i = 1;
    i <= INVERSE_SHIFT_MAX_STEPS && !inverseTextIsReadable(inverse);
    i++
  ) {
    inverse = buildInverse(i * INVERSE_SHIFT_STEP);
  }
  return inverse;
}

/**
 * color-subtle is a softer version of color-default. When the softer color
 * does not reach 4.5:1 on bg-subtle, color-subtle falls back to color-default.
 */
export function subtleOrFallback(
  candidate: OklchColor,
  fallback: OklchColor,
  bgSubtle: OklchColor
): { color: OklchColor; isFallback: boolean } {
  return meetsContrast(candidate, bgSubtle, 4.5)
    ? { color: candidate, isFallback: false }
    : { color: fallback, isFallback: true };
}

/**
 * The roles a brand color can be locked onto. Light mode puts the base color
 * on them exactly; dark mode puts one lighter version of it on all of them
 * (see darkLockColor).
 */
export type LockRole =
  'color-default' | 'border-default' | 'inverse-bg-default';

export const LOCK_ROLES: LockRole[] = [
  'color-default',
  'border-default',
  'inverse-bg-default',
];

/** How a group's shades deviate from the shared curves. */
export interface ColorCurves {
  /**
   * Moves the whole lightness curve up (lighter) or down, -0.1 to 0.1. Only
   * applies with linked lightness off.
   */
  lightness?: number;
  /** Multiplies the group's chroma, on top of the intensity; 0.3 to 2. */
  chroma?: number;
  /**
   * Hue shift in degrees at the darkest step, -60 to 60; nothing at the
   * lightest step and proportionally in between. Yellow that turns orange in
   * its dark steps, for instance.
   */
  hueShift?: number;
}

export interface PaletteOptions {
  /**
   * Roles the base color is put on: exactly in light mode, as one lighter
   * version with the same hue and chroma in dark mode.
   */
  lock?: LockRole[];
  /**
   * Linked lightness (the default): the same token has the same lightness
   * in every group. Off, `curves.lightness` moves the group's own curve.
   */
  linkedLightness?: boolean;
  curves?: ColorCurves;
}

export const CURVE_RANGES = {
  lightness: { min: -0.1, max: 0.1 },
  chroma: { min: 0.3, max: 2 },
  hueShift: { min: -60, max: 60 },
} as const;

/** 0 for the lightest tokens, 1 for the darkest; drives the hue shift. */
function darkness(l: number): number {
  return Math.min(1, Math.max(0, (0.99 - l) / 0.84));
}

interface PaletteContext {
  base: OklchColor;
  H: number;
  baseC: number;
  /** Chroma with intensity and the group's chroma curve applied. */
  C: (c: number) => number;
  /** A color at lightness l with the group's hue, shifted by darkness. */
  tone: (l: number, c: number) => OklchColor;
  /** Lightness offset of the anchors; 0 with linked lightness. */
  offset: number;
  lock: Set<LockRole>;
}

export function generatePalette(
  _baseHex: string,
  baseOklch: OklchColor,
  mode: ColorMode,
  intensity: number,
  options: PaletteOptions = {}
): { tokens: TokenMap; inverseTokens: InverseTokenMap } {
  const H = baseOklch.h ?? 0;
  const curves = options.curves ?? {};
  const chroma = intensity * (curves.chroma ?? 1);
  const hueShift = curves.hueShift ?? 0;
  const context: PaletteContext = {
    base: baseOklch,
    H,
    baseC: baseOklch.c,
    C: (c) => c * chroma,
    tone: (l, c) =>
      makeOklch(l, c, hueShift === 0 ? H : H + hueShift * darkness(l)),
    offset: options.linkedLightness === false ? (curves.lightness ?? 0) : 0,
    lock: new Set(options.lock ?? []),
  };

  return mode === 'light'
    ? generateLightPalette(context)
    : generateDarkPalette(context);
}

function generateLightPalette({
  base,
  baseC,
  C,
  tone,
  offset,
  lock,
}: PaletteContext): { tokens: TokenMap; inverseTokens: InverseTokenMap } {
  // Track 1: Backgrounds (very light, barely tinted)
  const bgDocument = tone(0.99 + offset, C(baseC * 0.06));
  const bgElevated = tone(0.99 + offset, C(baseC * 0.06));
  const bgSubtle = tone(0.955 + offset, C(baseC * 0.1));
  const bgDefault = tone(0.915 + offset, C(baseC * 0.14));
  const bgHover = tone(0.895 + offset, C(baseC * 0.18));
  const bgActive = tone(0.875 + offset, C(baseC * 0.22));

  // Track 2: Borders (mid-range L, higher C)
  // Anchor at L=0.52 for cross-group visual alignment; adjust only if needed.
  const borderSubtle = tone(0.77 + offset, C(baseC * 0.45));
  // A locked border-default is the base color itself (checked by
  // checkLock); otherwise it is anchored and darkened until it reaches 3:1.
  const borderDefault = lock.has('border-default')
    ? clampToSRGB(base)
    : adjustLForContrast(tone(0.52 + offset, C(baseC)), bgDefault, 3, 'darken');
  let borderHover = tone(borderDefault.l - 0.04, C(borderDefault.c));
  borderHover = adjustLForContrast(borderHover, bgHover, 3, 'darken');
  let borderActive = tone(borderHover.l - 0.04, C(borderHover.c));
  borderActive = adjustLForContrast(borderActive, bgActive, 3, 'darken');

  // Track 3: Text/icons (high contrast)
  // Anchor at L=0.40 for cross-group visual alignment; adjust only if needed.
  // color-default reaches 4.5:1 on bg-default; the lighter bg-subtle and
  // bg-document give more. On bg-hover and bg-active, color-hover and
  // color-active take over.
  const colorDefault = lock.has('color-default')
    ? clampToSRGB(base)
    : adjustLForContrast(
        tone(0.4 + offset, C(baseC)),
        bgDefault,
        4.5,
        'darken'
      );
  let colorHover = tone(colorDefault.l - 0.04, C(colorDefault.c));
  colorHover = adjustLForContrast(colorHover, bgHover, 4.5, 'darken');
  let colorActive = tone(colorHover.l - 0.04, C(colorHover.c));
  colorActive = adjustLForContrast(colorActive, bgActive, 4.5, 'darken');

  // color-subtle: try lightening color-default, fall back if fails
  const { color: colorSubtle, isFallback: colorSubtleFallback } =
    subtleOrFallback(
      tone(colorDefault.l + 0.05, C(colorDefault.c * 0.9)),
      colorDefault,
      bgSubtle
    );

  // color-document: very dark tint
  let colorDocument = tone(0.18 + offset, C(baseC * 0.6));
  colorDocument = adjustLForContrast(colorDocument, bgSubtle, 4.5, 'darken');

  // Inverse track: dark backgrounds. `shift` darkens the whole background
  // ramp; see settleInverse.
  const buildInverse = (shift: number): InverseTokenMap => {
    // A locked inverse-bg-default is the base color itself and never moves;
    // checkLock makes sure the inverse text is readable on it.
    let invBgDefault: OklchColor;
    if (lock.has('inverse-bg-default')) {
      invBgDefault = clampToSRGB(base);
    } else {
      invBgDefault = tone(base.l, C(baseC));
      invBgDefault = adjustLForContrast(invBgDefault, bgDefault, 3, 'darken');
      // Ensure inverse-bg-default is sufficiently dark to look "inverse"
      if (invBgDefault.l > 0.55) invBgDefault = tone(0.45, C(baseC * 0.85));
      invBgDefault = tone(invBgDefault.l - shift, invBgDefault.c);
    }

    const invBgSubtle = tone(invBgDefault.l - 0.08, C(baseC * 0.7));
    const invBgDocument = tone(invBgSubtle.l + 0.04, C(baseC * 0.6));
    const invBgElevated = invBgDocument;
    const stateStep = inverseStateStep(invBgDefault.l, 'darken');
    const invBgHover = tone(invBgDefault.l - stateStep, C(invBgDefault.c));
    const invBgActive = tone(invBgHover.l - stateStep, C(invBgHover.c));

    // Inverse borders (lighter = more visible on dark bg)
    let invBorderDefault = tone(invBgDefault.l + 0.25, C(baseC * 0.55));
    invBorderDefault = adjustLForContrast(
      invBorderDefault,
      invBgDefault,
      3,
      'lighten'
    );
    const invBorderSubtle = tone(
      invBorderDefault.l - 0.08,
      C(invBorderDefault.c)
    );
    let invBorderHover = tone(invBorderDefault.l + 0.05, C(invBorderDefault.c));
    invBorderHover = adjustLForContrast(
      invBorderHover,
      invBgHover,
      3,
      'lighten'
    );
    let invBorderActive = tone(invBorderHover.l + 0.05, C(invBorderHover.c));
    invBorderActive = adjustLForContrast(
      invBorderActive,
      invBgActive,
      3,
      'lighten'
    );

    // Inverse text: try bg-document value; fall back to white
    const bgDocumentAsText = clampToSRGB(bgDocument);
    let invColorDefault: OklchColor;
    if (meetsContrast(bgDocumentAsText, invBgDefault, 4.5)) {
      invColorDefault = bgDocumentAsText;
    } else {
      invColorDefault = tone(0.99, 0);
    }

    let invColorHover: OklchColor;
    if (meetsContrast(bgDocumentAsText, invBgHover, 4.5)) {
      invColorHover = bgDocumentAsText;
    } else {
      invColorHover = tone(0.99, 0);
    }

    let invColorActive: OklchColor;
    if (meetsContrast(bgDocumentAsText, invBgActive, 4.5)) {
      invColorActive = bgDocumentAsText;
    } else {
      invColorActive = tone(0.99, 0);
    }

    let invColorSubtle = tone(invColorDefault.l - 0.05, C(baseC * 0.4));
    if (!meetsContrast(invColorSubtle, invBgDocument, 4.5)) {
      invColorSubtle = invColorDefault;
    }

    let invColorDocument: OklchColor;
    if (meetsContrast(bgDocumentAsText, invBgDefault, 4.5)) {
      invColorDocument = bgDocumentAsText;
    } else {
      invColorDocument = tone(0.99, 0);
    }

    return {
      'inverse-bg-document': swatch(invBgDocument),
      'inverse-bg-elevated': swatch(invBgElevated),
      'inverse-bg-subtle': swatch(invBgSubtle),
      'inverse-bg-default': swatch(invBgDefault, bgDefault, 3),
      'inverse-bg-hover': swatch(invBgHover),
      'inverse-bg-active': swatch(invBgActive),
      'inverse-border-subtle': swatch(invBorderSubtle),
      'inverse-border-default': swatch(invBorderDefault, invBgDefault, 3),
      'inverse-border-hover': swatch(invBorderHover, invBgHover, 3),
      'inverse-border-active': swatch(invBorderActive, invBgActive, 3),
      'inverse-color-subtle': swatch(invColorSubtle, invBgDocument, 4.5),
      'inverse-color-default': swatch(invColorDefault, invBgDefault, 4.5),
      'inverse-color-hover': swatch(invColorHover, invBgHover, 4.5),
      'inverse-color-active': swatch(invColorActive, invBgActive, 4.5),
      'inverse-color-document': swatch(invColorDocument, invBgDefault, 4.5),
    };
  };

  return {
    tokens: {
      'bg-document': swatch(bgDocument),
      'bg-elevated': swatch(bgElevated),
      'bg-subtle': swatch(bgSubtle),
      'bg-default': swatch(bgDefault),
      'bg-hover': swatch(bgHover),
      'bg-active': swatch(bgActive),
      'border-subtle': swatch(borderSubtle, bgDefault, 3),
      'border-default': swatch(borderDefault, bgDefault, 3),
      'border-hover': swatch(borderHover, bgHover, 3),
      'border-active': swatch(borderActive, bgActive, 3),
      'color-subtle': swatch(colorSubtle, bgSubtle, 4.5, colorSubtleFallback),
      'color-default': swatch(colorDefault, bgDefault, 4.5),
      'color-hover': swatch(colorHover, bgHover, 4.5),
      'color-active': swatch(colorActive, bgActive, 4.5),
      'color-document': swatch(colorDocument, bgSubtle, 4.5),
    },
    inverseTokens: lock.has('inverse-bg-default')
      ? buildInverse(0)
      : settleInverse(buildInverse),
  };
}

/** Lightness step of the search in darkLockColor. */
const DARK_LOCK_STEP = 0.0025;

/**
 * The brand color on the locked roles in dark mode: the hue and chroma of the
 * base color, made lighter until every locked role meets its requirement.
 * Once a color is lighter than bg-default, more OKLCH lightness only adds
 * contrast on it (also after mapping to sRGB), so the first lightness that
 * passes gives the color nearest to the brand. A base color that already
 * passes is used as is.
 *
 * - color-default: 4.5:1 on bg-default
 * - border-default and inverse-bg-default: 3:1 on bg-default
 * - inverse-bg-default: the dark inverse text also reaches 4.5:1 on all six
 *   inverse backgrounds (`inverseIsReadable`)
 *
 * Near white always passes, so the search cannot fail.
 */
function darkLockColor(
  base: OklchColor,
  lock: Set<LockRole>,
  bgDefault: OklchColor,
  inverseIsReadable: (inverseBg: OklchColor) => boolean
): OklchColor {
  const start = clampToSRGB(base);
  const required = lock.has('color-default') ? 4.5 : 3;
  const passes = (candidate: OklchColor) =>
    meetsContrast(candidate, bgDefault, required) &&
    (!lock.has('inverse-bg-default') || inverseIsReadable(candidate));

  const steps = Math.ceil((1 - start.l) / DARK_LOCK_STEP);
  for (let i = 0; i < steps; i++) {
    const candidate =
      i === 0
        ? start
        : clampToSRGB(
            makeOklch(start.l + i * DARK_LOCK_STEP, start.c, start.h ?? 0)
          );
    if (passes(candidate)) return candidate;
  }
  return clampToSRGB(makeOklch(1, start.c, start.h ?? 0));
}

function generateDarkPalette({
  base,
  baseC,
  C,
  tone,
  offset,
  lock,
}: PaletteContext): { tokens: TokenMap; inverseTokens: InverseTokenMap } {
  // Dark mode: backgrounds go from very dark to slightly less dark
  const bgDocument = tone(0.12 + offset, C(baseC * 0.12));
  const bgElevated = tone(0.155 + offset, C(baseC * 0.14)); // lighter for elevation
  const bgSubtle = tone(0.175 + offset, C(baseC * 0.16));
  const bgDefault = tone(0.23 + offset, C(baseC * 0.18));
  const bgHover = tone(0.26 + offset, C(baseC * 0.2));
  const bgActive = tone(0.29 + offset, C(baseC * 0.22));

  // Dark mode inverse: light backgrounds (flipped from light mode). `shift`
  // lightens the whole background ramp; see settleInverse.
  // A locked inverse-bg-default (`lockedBg`) is used as is and never moves.
  const buildInverse = (
    shift: number,
    lockedBg?: OklchColor
  ): InverseTokenMap => {
    let invBgDefault: OklchColor;
    if (lockedBg) {
      invBgDefault = lockedBg;
    } else {
      invBgDefault = tone(base.l, C(baseC));
      if (invBgDefault.l < 0.5) invBgDefault = tone(0.58, C(baseC * 0.9));
      invBgDefault = adjustLForContrast(invBgDefault, bgDefault, 3, 'lighten');
      invBgDefault = tone(invBgDefault.l + shift, invBgDefault.c);
    }

    const invBgSubtle = tone(invBgDefault.l + 0.06, C(baseC * 0.75));
    const invBgDocument = tone(invBgSubtle.l - 0.03, C(baseC * 0.65));
    const invBgElevated = tone(invBgDocument.l + 0.04, C(baseC * 0.6));
    const stateStep = inverseStateStep(invBgDefault.l, 'lighten');
    const invBgHover = tone(invBgDefault.l + stateStep, C(invBgDefault.c));
    const invBgActive = tone(invBgHover.l + stateStep, C(invBgHover.c));

    // Inverse borders on light inverse backgrounds
    let invBorderDefault = tone(invBgDefault.l - 0.25, C(baseC * 0.6));
    invBorderDefault = adjustLForContrast(
      invBorderDefault,
      invBgDefault,
      3,
      'darken'
    );
    const invBorderSubtle = tone(
      invBorderDefault.l + 0.06,
      C(invBorderDefault.c)
    );
    let invBorderHover = tone(invBorderDefault.l - 0.04, C(invBorderDefault.c));
    invBorderHover = adjustLForContrast(
      invBorderHover,
      invBgHover,
      3,
      'darken'
    );
    let invBorderActive = tone(invBorderHover.l - 0.04, C(invBorderHover.c));
    invBorderActive = adjustLForContrast(
      invBorderActive,
      invBgActive,
      3,
      'darken'
    );

    // Inverse text on light inverse backgrounds: dark text
    let invColorDefault = tone(bgDocument.l, bgDocument.c);
    if (!meetsContrast(invColorDefault, invBgDefault, 4.5)) {
      invColorDefault = tone(0.15, C(baseC * 0.3));
      invColorDefault = adjustLForContrast(
        invColorDefault,
        invBgDefault,
        4.5,
        'darken'
      );
    }

    let invColorHover = tone(invColorDefault.l - 0.02, invColorDefault.c);
    if (!meetsContrast(invColorHover, invBgHover, 4.5))
      invColorHover = invColorDefault;

    let invColorActive = tone(invColorDefault.l - 0.04, invColorDefault.c);
    if (!meetsContrast(invColorActive, invBgActive, 4.5))
      invColorActive = invColorDefault;

    let invColorSubtle = tone(invColorDefault.l + 0.05, C(baseC * 0.4));
    if (!meetsContrast(invColorSubtle, invBgDocument, 4.5))
      invColorSubtle = invColorDefault;

    const invColorDocument = invColorDefault;

    return {
      'inverse-bg-document': swatch(invBgDocument),
      'inverse-bg-elevated': swatch(invBgElevated),
      'inverse-bg-subtle': swatch(invBgSubtle),
      'inverse-bg-default': swatch(invBgDefault, bgDefault, 3),
      'inverse-bg-hover': swatch(invBgHover),
      'inverse-bg-active': swatch(invBgActive),
      'inverse-border-subtle': swatch(invBorderSubtle),
      'inverse-border-default': swatch(invBorderDefault, invBgDefault, 3),
      'inverse-border-hover': swatch(invBorderHover, invBgHover, 3),
      'inverse-border-active': swatch(invBorderActive, invBgActive, 3),
      'inverse-color-subtle': swatch(invColorSubtle, invBgDocument, 4.5),
      'inverse-color-default': swatch(invColorDefault, invBgDefault, 4.5),
      'inverse-color-hover': swatch(invColorHover, invBgHover, 4.5),
      'inverse-color-active': swatch(invColorActive, invBgActive, 4.5),
      'inverse-color-document': swatch(invColorDocument, invBgDefault, 4.5),
    };
  };

  // One lighter version of the brand color goes on every locked role.
  const locked =
    lock.size > 0
      ? darkLockColor(base, lock, bgDefault, (inverseBg) =>
          inverseTextIsReadable(buildInverse(0, inverseBg))
        )
      : null;

  // Borders: mid-range, visible on dark bg
  // Anchor at L=0.52 for cross-group visual alignment; adjust only if needed.
  const borderSubtle = tone(0.38 + offset, C(baseC * 0.45));
  const borderDefault =
    locked && lock.has('border-default')
      ? locked
      : adjustLForContrast(
          tone(0.52 + offset, C(baseC)),
          bgDefault,
          3,
          'lighten'
        );
  let borderHover = tone(borderDefault.l + 0.04, C(borderDefault.c));
  borderHover = adjustLForContrast(borderHover, bgHover, 3, 'lighten');
  let borderActive = tone(borderHover.l + 0.04, C(borderHover.c));
  borderActive = adjustLForContrast(borderActive, bgActive, 3, 'lighten');

  // Text: light on dark bg
  // Anchor at L=0.72 for cross-group visual alignment; adjust only if needed.
  const colorDefault =
    locked && lock.has('color-default')
      ? locked
      : adjustLForContrast(
          tone(0.72 + offset, C(baseC * 0.8)),
          bgDefault,
          4.5,
          'lighten'
        );

  let colorHover = tone(colorDefault.l + 0.04, C(colorDefault.c * 0.9));
  colorHover = adjustLForContrast(colorHover, bgHover, 4.5, 'lighten');
  let colorActive = tone(colorHover.l + 0.04, C(colorHover.c * 0.9));
  colorActive = adjustLForContrast(colorActive, bgActive, 4.5, 'lighten');

  const { color: colorSubtle, isFallback: colorSubtleFallback } =
    subtleOrFallback(
      tone(colorDefault.l - 0.04, C(colorDefault.c * 0.85)),
      colorDefault,
      bgSubtle
    );

  let colorDocument = tone(0.93 + offset, C(baseC * 0.15));
  colorDocument = adjustLForContrast(colorDocument, bgSubtle, 4.5, 'lighten');

  return {
    tokens: {
      'bg-document': swatch(bgDocument),
      'bg-elevated': swatch(bgElevated),
      'bg-subtle': swatch(bgSubtle),
      'bg-default': swatch(bgDefault),
      'bg-hover': swatch(bgHover),
      'bg-active': swatch(bgActive),
      'border-subtle': swatch(borderSubtle, bgDefault, 3),
      'border-default': swatch(borderDefault, bgDefault, 3),
      'border-hover': swatch(borderHover, bgHover, 3),
      'border-active': swatch(borderActive, bgActive, 3),
      'color-subtle': swatch(colorSubtle, bgSubtle, 4.5, colorSubtleFallback),
      'color-default': swatch(colorDefault, bgDefault, 4.5),
      'color-hover': swatch(colorHover, bgHover, 4.5),
      'color-active': swatch(colorActive, bgActive, 4.5),
      'color-document': swatch(colorDocument, bgSubtle, 4.5),
    },
    inverseTokens:
      locked && lock.has('inverse-bg-default')
        ? buildInverse(0, locked)
        : settleInverse(buildInverse),
  };
}

/** One requirement of a lock role: the ratio reached and the ratio needed. */
export interface LockRequirement {
  /** What is measured, e.g. "op bg-default". */
  label: string;
  ratio: number;
  required: number;
  /** APCA Lc of the same pair, as extra information. */
  apca: number;
  pass: boolean;
}

export interface LockCheck {
  role: LockRole;
  /** True when the base color can be locked onto this role. */
  ok: boolean;
  requirements: LockRequirement[];
}

function requirement(
  label: string,
  fg: OklchColor,
  bg: OklchColor,
  required: number
): LockRequirement {
  return {
    label,
    ratio: contrastRatio(fg, bg),
    required,
    apca: apcaContrast(fg, bg),
    pass: meetsContrast(fg, bg, required),
  };
}

/**
 * Whether the base color can be put exactly on a role in light mode, with
 * the requirements behind it:
 *
 * - color-default: 4.5:1 on bg-default
 * - border-default: 3:1 on bg-default
 * - inverse-bg-default: the inverse text reaches 4.5:1 on all six inverse
 *   backgrounds, and the base color itself 3:1 on bg-default
 *
 * Hover and active are derived from the locked value and adjusted to their
 * own requirements, so they never block a lock.
 */
export function checkLock(
  baseOklch: OklchColor,
  role: LockRole,
  intensity: number,
  options: PaletteOptions = {}
): LockCheck {
  const color = clampToSRGB(baseOklch);
  const light = (lock: LockRole[]) =>
    generatePalette('', baseOklch, 'light', intensity, { ...options, lock });
  const bgDefault = light([]).tokens['bg-default'].oklch;

  let requirements: LockRequirement[];
  if (role === 'inverse-bg-default') {
    const inverse = light(['inverse-bg-default']).inverseTokens;
    // The weakest pair of inverse text and inverse background.
    const pairs = INVERSE_TEXT_STEPS.flatMap((text) =>
      INVERSE_BG_STEPS.map((bg) =>
        requirement(
          'inverse tekst erop',
          inverse[text].oklch,
          inverse[bg].oklch,
          INVERSE_TEXT_MIN_CONTRAST
        )
      )
    );
    const weakest = pairs.reduce((a, b) => (b.ratio < a.ratio ? b : a));
    requirements = [
      { ...weakest, pass: pairs.every((pair) => pair.pass) },
      requirement('op bg-default', color, bgDefault, 3),
    ];
  } else {
    requirements = [
      requirement(
        'op bg-default',
        color,
        bgDefault,
        role === 'color-default' ? 4.5 : 3
      ),
    ];
  }
  return {
    role,
    ok: requirements.every((item) => item.pass),
    requirements,
  };
}

/**
 * The nearest color that can be locked onto the role: the base color made
 * darker, hue and chroma kept. Darker only ever adds contrast for these
 * roles in light mode, so a binary search on lightness finds the lightest
 * color that passes; the result is checked again after rounding to hex.
 * Returned as #rrggbb, or null when even black does not pass.
 */
export function suggestLockColor(
  baseOklch: OklchColor,
  role: LockRole,
  intensity: number,
  options: PaletteOptions = {}
): string | null {
  const base = clampToSRGB(baseOklch);
  const at = (l: number) => makeOklch(l, base.c, base.h);
  const passes = (candidate: OklchColor) =>
    checkLock(candidate, role, intensity, options).ok;
  const asHex = (candidate: OklchColor) => {
    const hex = oklchToHex(candidate);
    const parsed = parseToOklch(hex);
    return parsed && passes(parsed) ? hex : null;
  };

  if (passes(base)) {
    const hex = asHex(base);
    if (hex) return hex;
  }
  if (!passes(at(0))) return null;

  // Invariant: `low` passes, `high` does not.
  let low = 0;
  let high = base.l;
  for (let step = 0; step < 14; step++) {
    const middle = (low + high) / 2;
    if (passes(at(middle))) low = middle;
    else high = middle;
  }
  // Rounding to hex can cost a little contrast: step down until it holds.
  for (let l = low; l >= 0; l -= 0.005) {
    const hex = asHex(at(l));
    if (hex) return hex;
  }
  return null;
}

export function buildColorGroup(
  id: string,
  name: string,
  baseColor: string,
  baseOklch: OklchColor,
  mode: ColorMode,
  intensity: number,
  options: PaletteOptions = {}
): ColorGroup {
  const { tokens, inverseTokens } = generatePalette(
    baseColor,
    baseOklch,
    mode,
    intensity,
    options
  );
  return { id, name, baseColor, tokens, inverseTokens };
}
