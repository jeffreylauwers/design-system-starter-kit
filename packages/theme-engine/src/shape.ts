import { checkKeys } from './typography.ts';

/**
 * Shape of a theme: corner radius, border widths and the radius of form
 * controls, plus the shadow. Lengths are px. `square` (0) and `round` (999px)
 * are fixed; so is `none` for the widths.
 */

export const RADIUS_SIZES = ['sm', 'md', 'lg'] as const;
export type RadiusSize = (typeof RADIUS_SIZES)[number];

/** The radius tokens a form control can point at. */
export const FORM_CONTROL_RADII = [
  'square',
  'sm',
  'md',
  'lg',
  'round',
] as const;
export type FormControlRadius = (typeof FORM_CONTROL_RADII)[number];

export const BORDER_WIDTHS = ['thin', 'medium', 'thick'] as const;
export type BorderWidth = (typeof BORDER_WIDTHS)[number];

/**
 * Presets as a base radius (md); sm is half of it, lg twice. Zacht is Start.
 */
export const RADIUS_PRESETS: { id: string; label: string; base: number }[] = [
  { id: 'sharp', label: 'Hoekig', base: 0 },
  { id: 'subtle', label: 'Subtiel', base: 4 },
  { id: 'soft', label: 'Zacht', base: 8 },
  { id: 'round', label: 'Rond', base: 16 },
];

/** sm, md and lg from a base radius: half, the base, twice. */
export function radiiFromBase(base: number): Record<RadiusSize, number> {
  return { sm: base / 2, md: base, lg: base * 2 };
}

export interface ShapeConfig {
  /** Corner radius in px. */
  radius: Record<RadiusSize, number>;
  /** The radius token form controls use. */
  formControlRadius: FormControlRadius;
  /** Border widths in px, from thin to thick. */
  borderWidth: Record<BorderWidth, number>;
}

export const SHAPE_LIMITS = {
  radius: { min: 0, max: 64 },
  borderWidth: { min: 1, max: 8 },
} as const;

// ---------------------------------------------------------------------------
// Shadow
// ---------------------------------------------------------------------------

export const SHADOW_SIZES = ['sm', 'md', 'lg'] as const;
export type ShadowSize = (typeof SHADOW_SIZES)[number];

/**
 * Start's geometry: per size the vertical offset and the blur of the direct
 * (sharp, close) and the ambient (diffuse, further away) layer, in px. The
 * third layer, the highlight, is always `0 0 0 1px`. Distance and blur scale
 * these; every shadow keeps the three layers, so `shadow.js` and the Figma
 * effect styles (DR-2026-15) can read it.
 */
export const SHADOW_GEOMETRY: Record<
  ShadowSize,
  { direct: [number, number]; ambient: [number, number] }
> = {
  sm: { direct: [1, 2], ambient: [2, 4] },
  md: { direct: [2, 4], ambient: [8, 16] },
  lg: { direct: [4, 8], ambient: [16, 32] },
};

/**
 * Start's shadow colors at intensity 1, as % of the tint mixed with
 * transparent. Dark mode is stronger: on a dark surface a light shadow is
 * invisible. The highlight gives raised surfaces an edge in dark mode only.
 */
export const SHADOW_ALPHA = {
  light: { direct: 12, ambient: 6, highlight: 0 },
  dark: { direct: 60, ambient: 40, highlight: 8 },
} as const;

export interface ShadowConfig {
  /** 1 is Start; 0 draws no shadow (transparent colors, like Wireframe). */
  intensity: number;
  /** Scales the offsets; 1 is Start. */
  distance: number;
  /** Scales the blur; 1 is Start. */
  blur: number;
  /** A color group whose darkest text color tints the shadow; black without. */
  tint?: string;
}

export const SHADOW_LIMITS = {
  intensity: { min: 0, max: 3 },
  distance: { min: 0.5, max: 3 },
  blur: { min: 0.5, max: 3 },
} as const;

const round = (number: number, decimals = 2) =>
  Number(number.toFixed(decimals));

const length = (px: number) => (px === 0 ? '0' : `${round(px)}px`);

/** The box-shadow token of a size, with its three color references. */
export function shadowValue(
  size: ShadowSize,
  shadow: Pick<ShadowConfig, 'distance' | 'blur'>
): string {
  const { direct, ambient } = SHADOW_GEOMETRY[size];
  const layer = ([y, blur]: [number, number], color: string) =>
    `0 ${length(y * shadow.distance)} ${length(blur * shadow.blur)} 0 {dsn.color.shadow.${color}}`;
  return [
    layer(direct, 'direct'),
    layer(ambient, 'ambient'),
    '0 0 0 1px {dsn.color.shadow.highlight}',
  ].join(', ');
}

/** `color-mix(in srgb, black 12%, transparent)`, or `transparent` at 0. */
function mix(color: string, percent: number): string {
  const value = Math.min(100, round(percent, 1));
  return value > 0
    ? `color-mix(in srgb, ${color} ${value}%, transparent)`
    : 'transparent';
}

/**
 * The shadow colors of one mode. `tintColor` is a CSS color; without it the
 * shadow is black. The highlight is always white.
 */
export function shadowColors(
  shadow: Pick<ShadowConfig, 'intensity'>,
  mode: 'light' | 'dark',
  tintColor = 'black'
): Record<'direct' | 'ambient' | 'highlight', string> {
  const alpha = SHADOW_ALPHA[mode];
  return {
    direct: mix(tintColor, alpha.direct * shadow.intensity),
    ambient: mix(tintColor, alpha.ambient * shadow.intensity),
    highlight: mix('white', alpha.highlight * shadow.intensity),
  };
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const inRange = (value: unknown, { min, max }: { min: number; max: number }) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max;

export function validateShape(value: unknown): string[] {
  if (!isObject(value)) return ['`shape` is een object'];
  const errors = checkKeys('shape', value, [
    'radius',
    'formControlRadius',
    'borderWidth',
  ]);
  if (errors.length) return errors;

  const radius = value.radius;
  if (!isObject(radius)) {
    errors.push('shape.radius is een object');
  } else {
    const keyErrors = checkKeys('shape.radius', radius, RADIUS_SIZES);
    errors.push(...keyErrors);
    if (!keyErrors.length) {
      for (const size of RADIUS_SIZES) {
        if (!inRange(radius[size], SHAPE_LIMITS.radius)) {
          errors.push(
            `shape.radius.${size} moet een getal van ${SHAPE_LIMITS.radius.min} tot en met ${SHAPE_LIMITS.radius.max} (px) zijn`
          );
        }
      }
    }
  }

  if (
    !FORM_CONTROL_RADII.includes(value.formControlRadius as FormControlRadius)
  ) {
    errors.push(
      `shape.formControlRadius is ${FORM_CONTROL_RADII.map((radius) => `"${radius}"`).join(', ')}`
    );
  }

  const widths = value.borderWidth;
  if (!isObject(widths)) {
    errors.push('shape.borderWidth is een object');
  } else {
    const keyErrors = checkKeys('shape.borderWidth', widths, BORDER_WIDTHS);
    errors.push(...keyErrors);
    if (!keyErrors.length) {
      const { min, max } = SHAPE_LIMITS.borderWidth;
      for (const width of BORDER_WIDTHS) {
        if (
          !Number.isInteger(widths[width]) ||
          !inRange(widths[width], SHAPE_LIMITS.borderWidth)
        ) {
          errors.push(
            `shape.borderWidth.${width} moet een geheel getal van ${min} tot en met ${max} (px) zijn`
          );
        }
      }
      const [thin, medium, thick] = BORDER_WIDTHS.map(
        (width) => widths[width] as number
      );
      const valid = [thin, medium, thick].every((width) =>
        inRange(width, SHAPE_LIMITS.borderWidth)
      );
      if (valid && !(thin <= medium && medium <= thick)) {
        errors.push('shape.borderWidth: thin ≤ medium ≤ thick');
      }
    }
  }
  return errors;
}

export function validateShadow(value: unknown, groups: string[]): string[] {
  if (!isObject(value)) return ['`shadow` is een object'];
  const keys = Object.keys(value);
  const required = ['intensity', 'distance', 'blur'];
  const errors = [
    ...required
      .filter((key) => !keys.includes(key))
      .map((key) => `shadow: \`${key}\` ontbreekt`),
    ...keys
      .filter((key) => ![...required, 'tint'].includes(key))
      .map((key) => `shadow: onbekend: \`${key}\``),
  ];
  if (errors.length) return errors;
  for (const key of required as (keyof typeof SHADOW_LIMITS)[]) {
    const { min, max } = SHADOW_LIMITS[key];
    if (!inRange(value[key], SHADOW_LIMITS[key])) {
      errors.push(
        `shadow.${key} moet een getal van ${min} tot en met ${max} zijn`
      );
    }
  }
  if (value.tint !== undefined && !groups.includes(value.tint as string)) {
    errors.push(`shadow.tint: onbekende kleurgroep "${String(value.tint)}"`);
  }
  return errors;
}
