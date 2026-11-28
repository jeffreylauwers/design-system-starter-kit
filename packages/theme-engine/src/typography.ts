import { getFont } from './fonts.ts';
import type { FluidViewport } from './fluid.ts';

/**
 * Typography of a theme: a font per role, the type scale at the smallest and
 * the largest viewport, and a line height per size. Sizes are in px here,
 * as people think of them; base.json gets rem (see base.ts).
 */

export const FONT_SIZES = [
  'sm',
  'md',
  'lg',
  'xl',
  '2xl',
  '3xl',
  '4xl',
] as const;
export type FontSize = (typeof FONT_SIZES)[number];

/** The step of each size on a modular scale: md is the base. */
export const FONT_SIZE_STEPS: Record<FontSize, number> = {
  sm: -1,
  md: 0,
  lg: 1,
  xl: 2,
  '2xl': 3,
  '3xl': 4,
  '4xl': 5,
};

/** The sizes of running text: a line height below 1.5 deserves a hint. */
export const BODY_FONT_SIZES: FontSize[] = ['sm', 'md'];

/** The common ratios of a modular scale, as Utopia lists them. */
export const SCALE_RATIOS: { ratio: number; label: string }[] = [
  { ratio: 1.067, label: 'Kleine secunde' },
  { ratio: 1.125, label: 'Grote secunde' },
  { ratio: 1.2, label: 'Kleine terts' },
  { ratio: 1.25, label: 'Grote terts' },
  { ratio: 1.333, label: 'Reine kwart' },
  { ratio: 1.414, label: 'Overmatige kwart' },
  { ratio: 1.5, label: 'Reine kwint' },
  { ratio: 1.618, label: 'Gulden snede' },
];

export const LIMITS = {
  /** Font sizes in px. */
  fontSize: { min: 8, max: 160 },
  ratio: { min: 1, max: 2 },
  lineHeight: { min: 1, max: 3 },
  /** Viewport widths in px. */
  viewport: { min: 240, max: 3840 },
} as const;

export interface FontRoles {
  /** Running text and the interface. */
  body: { font: string; weight: number; boldWeight: number };
  heading: { font: string; weight: number };
  monospace: { font: string };
}

export interface ModularStep {
  /** Size of md, in px. */
  base: number;
  ratio: number;
}

export interface ManualScale {
  type: 'manual';
  /** Size at the smallest and at the largest viewport, in px. */
  sizes: Record<FontSize, { min: number; max: number }>;
}

export interface ModularScale {
  type: 'modular';
  /** Base and ratio at the smallest viewport. */
  min: ModularStep;
  /** Base and ratio at the largest viewport. */
  max: ModularStep;
}

export type TypeScale = ManualScale | ModularScale;

export interface TypographyConfig {
  fonts: FontRoles;
  scale: TypeScale;
  lineHeights: Record<FontSize, number>;
}

/** A size at the smallest and the largest viewport, in px. */
export interface SizeRange {
  min: number;
  max: number;
}

/**
 * Rounds px so its rem value has at most 5 decimals: the value base.json
 * gets, so the configurator shows what the build computes with.
 */
export function roundPx(px: number): number {
  return Number((px / 16).toFixed(5)) * 16;
}

/** The size of each step, in px, at both ends of the viewport range. */
export function fontSizes(scale: TypeScale): Record<FontSize, SizeRange> {
  if (scale.type === 'manual') {
    return Object.fromEntries(
      FONT_SIZES.map((size) => [
        size,
        {
          min: roundPx(scale.sizes[size].min),
          max: roundPx(scale.sizes[size].max),
        },
      ])
    ) as Record<FontSize, SizeRange>;
  }
  const at = ({ base, ratio }: ModularStep, size: FontSize) =>
    roundPx(base * ratio ** FONT_SIZE_STEPS[size]);
  return Object.fromEntries(
    FONT_SIZES.map((size) => [
      size,
      { min: at(scale.min, size), max: at(scale.max, size) },
    ])
  ) as Record<FontSize, SizeRange>;
}

/** The size in px at a viewport width, as the clamp() computes it. */
export function sizeAt(
  range: SizeRange,
  viewport: FluidViewport,
  width: number
): number {
  const progress = Math.min(
    1,
    Math.max(0, (width - viewport.min) / (viewport.max - viewport.min))
  );
  return range.min + (range.max - range.min) * progress;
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

/** Lists keys that are missing or extra, as an error, or nothing. */
export function checkKeys(
  path: string,
  value: Record<string, unknown>,
  keys: readonly string[]
): string[] {
  const missing = keys.filter((key) => !(key in value));
  const extra = Object.keys(value).filter((key) => !keys.includes(key));
  return [
    ...(missing.length
      ? [`${path}: ${missing.map((key) => `\`${key}\``).join(', ')} ontbreekt`]
      : []),
    ...(extra.length
      ? [`${path}: onbekend: ${extra.map((key) => `\`${key}\``).join(', ')}`]
      : []),
  ];
}

function validateFont(
  path: string,
  value: unknown,
  weightKeys: string[]
): string[] {
  if (!isObject(value)) return [`${path} is een object`];
  const errors = checkKeys(path, value, ['font', ...weightKeys]);
  if (errors.length) return errors;
  const font = getFont(String(value.font));
  if (!font) {
    return [`${path}.font: "${String(value.font)}" staat niet in de fontlijst`];
  }
  for (const key of weightKeys) {
    if (!font.weights.includes(value[key] as number)) {
      errors.push(
        `${path}.${key}: ${font.family} heeft gewicht ${String(value[key])} niet, wel ${font.weights.join(', ')}`
      );
    }
  }
  return errors;
}

function validateScale(value: unknown): string[] {
  const path = 'typography.scale';
  if (!isObject(value)) return [`${path} is een object`];
  const { fontSize, ratio } = LIMITS;
  const sizeError = (where: string) =>
    `${where} moet een getal van ${fontSize.min} tot en met ${fontSize.max} (px) zijn`;

  if (value.type === 'manual') {
    const errors = checkKeys(path, value, ['type', 'sizes']);
    if (errors.length) return errors;
    if (!isObject(value.sizes)) return [`${path}.sizes is een object`];
    const sizes = value.sizes;
    const keyErrors = checkKeys(`${path}.sizes`, sizes, FONT_SIZES);
    if (keyErrors.length) return keyErrors;
    for (const size of FONT_SIZES) {
      const range = sizes[size];
      if (!isObject(range)) {
        errors.push(`${path}.sizes.${size} heeft \`min\` en \`max\``);
        continue;
      }
      errors.push(...checkKeys(`${path}.sizes.${size}`, range, ['min', 'max']));
      for (const end of ['min', 'max'] as const) {
        if (end in range && !inRange(range[end], fontSize)) {
          errors.push(sizeError(`${path}.sizes.${size}.${end}`));
        }
      }
    }
    return errors;
  }

  if (value.type === 'modular') {
    const errors = checkKeys(path, value, ['type', 'min', 'max']);
    if (errors.length) return errors;
    for (const end of ['min', 'max'] as const) {
      const step = value[end];
      if (!isObject(step)) {
        errors.push(`${path}.${end} heeft \`base\` en \`ratio\``);
        continue;
      }
      errors.push(...checkKeys(`${path}.${end}`, step, ['base', 'ratio']));
      if ('base' in step && !inRange(step.base, fontSize)) {
        errors.push(sizeError(`${path}.${end}.base`));
      }
      if ('ratio' in step && !inRange(step.ratio, ratio)) {
        errors.push(
          `${path}.${end}.ratio moet een getal van ${ratio.min} tot en met ${ratio.max} zijn`
        );
      }
    }
    if (errors.length) return errors;
    // The largest step must stay a size the build accepts.
    const sizes = fontSizes(value as unknown as ModularScale);
    for (const size of FONT_SIZES) {
      for (const end of ['min', 'max'] as const) {
        if (!inRange(sizes[size][end], fontSize)) {
          errors.push(
            `${path}: ${size} wordt ${Math.round(sizes[size][end] * 10) / 10}px bij ${end}; houd elke maat tussen ${fontSize.min} en ${fontSize.max}px`
          );
        }
      }
    }
    return errors;
  }

  return [`${path}.type is "manual" of "modular"`];
}

export function validateTypography(value: unknown): string[] {
  if (!isObject(value)) return ['`typography` is een object'];
  const errors = checkKeys('typography', value, [
    'fonts',
    'scale',
    'lineHeights',
  ]);
  if (errors.length) return errors;

  const fonts = value.fonts;
  if (!isObject(fonts)) {
    errors.push('typography.fonts is een object');
  } else {
    const keyErrors = checkKeys('typography.fonts', fonts, [
      'body',
      'heading',
      'monospace',
    ]);
    errors.push(...keyErrors);
    if (!keyErrors.length) {
      errors.push(
        ...validateFont('typography.fonts.body', fonts.body, [
          'weight',
          'boldWeight',
        ]),
        ...validateFont('typography.fonts.heading', fonts.heading, ['weight']),
        ...validateFont('typography.fonts.monospace', fonts.monospace, [])
      );
    }
  }

  errors.push(...validateScale(value.scale));

  const lineHeights = value.lineHeights;
  if (!isObject(lineHeights)) {
    errors.push('typography.lineHeights is een object');
  } else {
    const keyErrors = checkKeys(
      'typography.lineHeights',
      lineHeights,
      FONT_SIZES
    );
    errors.push(...keyErrors);
    if (!keyErrors.length) {
      const { min, max } = LIMITS.lineHeight;
      for (const size of FONT_SIZES) {
        if (!inRange(lineHeights[size], LIMITS.lineHeight)) {
          errors.push(
            `typography.lineHeights.${size} moet een getal van ${min} tot en met ${max} zijn`
          );
        }
      }
    }
  }
  return errors;
}

export function validateViewport(value: unknown): string[] {
  if (!isObject(value)) return ['`viewport` is een object'];
  const errors = checkKeys('viewport', value, ['min', 'max']);
  if (errors.length) return errors;
  const { min, max } = LIMITS.viewport;
  for (const end of ['min', 'max'] as const) {
    if (
      !Number.isInteger(value[end]) ||
      !inRange(value[end], LIMITS.viewport)
    ) {
      errors.push(
        `viewport.${end} moet een geheel getal van ${min} tot en met ${max} (px) zijn`
      );
    }
  }
  if (!errors.length && !((value.max as number) > (value.min as number))) {
    errors.push('viewport.min moet kleiner zijn dan viewport.max');
  }
  return errors;
}
