import { checkKeys, roundPx } from './typography.ts';
import type { SizeRange } from './typography.ts';

/**
 * The space scale of a theme: one base unit, a multiplier per size and
 * concept, and one growth factor from the smallest to the largest viewport.
 * Min is base × multiplier, max is min × growth (DR-2026-13).
 */

/** The concepts and their sizes, as base.json has them. */
export const SPACE_SIZES = {
  block: [
    '2xs',
    'xs',
    'sm',
    'md',
    'lg',
    'xl',
    '2xl',
    '3xl',
    '4xl',
    '5xl',
    '6xl',
  ],
  inline: [
    '2xs',
    'xs',
    'sm',
    'md',
    'lg',
    'xl',
    '2xl',
    '3xl',
    '4xl',
    '5xl',
    '6xl',
  ],
  text: ['3xs', '2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'],
  column: [
    '2xs',
    'xs',
    'sm',
    'md',
    'lg',
    'xl',
    '2xl',
    '3xl',
    '4xl',
    '5xl',
    '6xl',
  ],
  row: ['2xs', 'xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl', '4xl', '5xl', '6xl'],
} as const;

export type SpaceConcept = keyof typeof SPACE_SIZES;
export const SPACE_CONCEPTS = Object.keys(SPACE_SIZES) as SpaceConcept[];

/**
 * Sizes up to 2px do not grow: a hairline of 1.25px is blurred, and these
 * small gaps are about alignment, not about breathing room (DR-2026-13).
 */
export const FIXED_SPACE_MAX_PX = 2;

export const SPACE_LIMITS = {
  /** The base unit in px. */
  base: { min: 2, max: 32 },
  growth: { min: 1, max: 2 },
  multiplier: { min: 0, max: 100 },
} as const;

export interface SpaceConfig {
  /** The base unit, in px. */
  base: number;
  /** Max is min × growth; 1 keeps the space fixed. */
  growth: number;
  /** Per concept, per size: the multiplier of the base unit. */
  multipliers: Record<SpaceConcept, Record<string, number>>;
}

/** Whether a size stays the same at every viewport. */
export function isFixedSpace(minPx: number, growth: number): boolean {
  return growth === 1 || minPx <= FIXED_SPACE_MAX_PX;
}

/** Min and max in px of every size of a concept. */
export function spaceSizes(
  space: SpaceConfig,
  concept: SpaceConcept
): Record<string, SizeRange> {
  const base = roundPx(space.base);
  return Object.fromEntries(
    SPACE_SIZES[concept].map((size) => {
      const min = base * space.multipliers[concept][size];
      return [
        size,
        {
          min,
          max: isFixedSpace(min, space.growth) ? min : min * space.growth,
        },
      ];
    })
  );
}

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const inRange = (value: unknown, { min, max }: { min: number; max: number }) =>
  typeof value === 'number' &&
  Number.isFinite(value) &&
  value >= min &&
  value <= max;

export function validateSpace(value: unknown): string[] {
  if (!isObject(value)) return ['`space` is een object'];
  const errors = checkKeys('space', value, ['base', 'growth', 'multipliers']);
  if (errors.length) return errors;
  const { base, growth, multiplier } = SPACE_LIMITS;
  if (!inRange(value.base, base)) {
    errors.push(
      `space.base moet een getal van ${base.min} tot en met ${base.max} (px) zijn`
    );
  }
  if (!inRange(value.growth, growth)) {
    errors.push(
      `space.growth moet een getal van ${growth.min} tot en met ${growth.max} zijn`
    );
  }
  const multipliers = value.multipliers;
  if (!isObject(multipliers)) {
    errors.push('space.multipliers is een object');
    return errors;
  }
  const conceptErrors = checkKeys(
    'space.multipliers',
    multipliers,
    SPACE_CONCEPTS
  );
  if (conceptErrors.length) return [...errors, ...conceptErrors];
  for (const concept of SPACE_CONCEPTS) {
    const sizes = multipliers[concept];
    const path = `space.multipliers.${concept}`;
    if (!isObject(sizes)) {
      errors.push(`${path} is een object`);
      continue;
    }
    const keyErrors = checkKeys(path, sizes, SPACE_SIZES[concept]);
    errors.push(...keyErrors);
    if (keyErrors.length) continue;
    for (const size of SPACE_SIZES[concept]) {
      if (!inRange(sizes[size], multiplier)) {
        errors.push(
          `${path}.${size} moet een getal van ${multiplier.min} tot en met ${multiplier.max} zijn`
        );
      }
    }
  }
  return errors;
}
