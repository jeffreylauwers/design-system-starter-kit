import {
  meetsContrast,
  contrastRatio,
  parseToOklch,
  isValidColor,
} from './oklch.ts';
import type { OklchColor } from './types.ts';
import { checkKeys } from './typography.ts';

/**
 * Focus, motion and the pointer target of a theme.
 *
 * The focus indicator of the components is a yellow block with dark text, a
 * dashed outline around it and a ring in the inverse outline color behind
 * that (see button.css). The outline has to stand out against the page, the
 * inverse ring against an inverse surface.
 */

export const FOCUS_STYLES = ['solid', 'dashed', 'dotted', 'double'] as const;
export type FocusStyle = (typeof FOCUS_STYLES)[number];

export interface FocusConfig {
  /** Background of the focused element. */
  background: string;
  /** Text on that background. */
  text: string;
  /** Outline color per mode: 3:1 on the page. */
  outline: { light: string; dark: string };
  /** The ring behind the outline per mode: 3:1 on an inverse surface. */
  inverseOutline: { light: string; dark: string };
  style: FocusStyle;
  /** Outline width in px; at least 2 (WCAG 2.4.13). */
  width: number;
  /** Space between the element and its outline, in px. */
  offset: number;
}

export const FOCUS_LIMITS = {
  width: { min: 2, max: 6 },
  offset: { min: 0, max: 6 },
} as const;

/** A contrast pair of the focus indicator, as the configurator shows it. */
export interface FocusCheck {
  id:
    | 'text'
    | 'outline-light'
    | 'outline-dark'
    | 'inverse-light'
    | 'inverse-dark';
  label: string;
  ratio: number;
  required: number;
  ok: boolean;
}

/** The surfaces the focus colors are checked against, per mode. */
export interface FocusSurfaces {
  light: { page: OklchColor; inverse: OklchColor };
  dark: { page: OklchColor; inverse: OklchColor };
}

/**
 * The contrast of every pair: text 4.5:1 on the focus background, the
 * outline 3:1 on the page (neutral bg-document), the inverse ring 3:1 on an
 * inverse surface (neutral-inverse bg-document). An invalid color gives
 * ratio 0.
 */
export function checkFocus(
  focus: FocusConfig,
  surfaces: FocusSurfaces
): FocusCheck[] {
  const pair = (
    id: FocusCheck['id'],
    label: string,
    color: string,
    background: OklchColor | null,
    required: number
  ): FocusCheck => {
    const fg = parseToOklch(color);
    const ok = !!fg && !!background && meetsContrast(fg, background, required);
    const ratio = fg && background ? contrastRatio(fg, background) : 0;
    return { id, label, ratio, required, ok };
  };
  return [
    pair(
      'text',
      'Tekst op de focusachtergrond',
      focus.text,
      parseToOklch(focus.background),
      4.5
    ),
    pair(
      'outline-light',
      'Outline op de pagina, light',
      focus.outline.light,
      surfaces.light.page,
      3
    ),
    pair(
      'outline-dark',
      'Outline op de pagina, dark',
      focus.outline.dark,
      surfaces.dark.page,
      3
    ),
    pair(
      'inverse-light',
      'Inverse ring op een inverse vlak, light',
      focus.inverseOutline.light,
      surfaces.light.inverse,
      3
    ),
    pair(
      'inverse-dark',
      'Inverse ring op een inverse vlak, dark',
      focus.inverseOutline.dark,
      surfaces.dark.inverse,
      3
    ),
  ];
}

// ---------------------------------------------------------------------------
// Motion
// ---------------------------------------------------------------------------

export const DURATIONS = ['fast', 'normal', 'slow', 'slower'] as const;
export type Duration = (typeof DURATIONS)[number];

export const EASINGS = ['default', 'enter', 'exit', 'move'] as const;
export type Easing = (typeof EASINGS)[number];

export interface MotionConfig {
  /** In ms. `instant` stays 0ms. */
  durations: Record<Duration, number>;
  /** `cubic-bezier(x1, y1, x2, y2)` or `linear`. `linear` stays linear. */
  easings: Record<Easing, string>;
}

export const MOTION_LIMITS = { duration: { min: 0, max: 2000 } } as const;

/** Common curves to pick from; Start's four are among them. */
export const EASING_PRESETS: { label: string; value: string }[] = [
  { label: 'Standaard (Start)', value: 'cubic-bezier(0.25, 0.1, 0.25, 1)' },
  { label: 'Binnenkomen (Start)', value: 'cubic-bezier(0, 0, 0.2, 1)' },
  { label: 'Weggaan (Start)', value: 'cubic-bezier(0.4, 0, 1, 1)' },
  { label: 'Verplaatsen (Start)', value: 'cubic-bezier(0.4, 0, 0.2, 1)' },
  { label: 'Rustig in en uit', value: 'cubic-bezier(0.65, 0, 0.35, 1)' },
  { label: 'Snel afremmen', value: 'cubic-bezier(0.16, 1, 0.3, 1)' },
  { label: 'Verende uitloop', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)' },
  { label: 'Lineair', value: 'linear' },
];

const BEZIER =
  /^cubic-bezier\(\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*\)$/;

/** The four numbers of a cubic-bezier(), or null when it is not one. */
export function parseBezier(
  value: string
): [number, number, number, number] | null {
  const match = BEZIER.exec(value.trim());
  if (!match) return null;
  const numbers = match.slice(1).map(Number) as [
    number,
    number,
    number,
    number,
  ];
  if (!numbers.every(Number.isFinite)) return null;
  // x1 and x2 are time: CSS only accepts them from 0 to 1.
  if (numbers[0] < 0 || numbers[0] > 1 || numbers[2] < 0 || numbers[2] > 1) {
    return null;
  }
  return numbers;
}

export function isEasing(value: unknown): boolean {
  return (
    typeof value === 'string' && (value === 'linear' || !!parseBezier(value))
  );
}

// ---------------------------------------------------------------------------
// Pointer target
// ---------------------------------------------------------------------------

/** The smallest pointer target, in px: the theme can only make it larger. */
export const POINTER_TARGET_MIN = 48;
export const POINTER_TARGET_MAX = 72;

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

/** The shape and colors of `focus`; contrast needs the theme, see theme.ts. */
export function validateFocusShape(value: unknown): string[] {
  if (!isObject(value)) return ['`focus` is een object'];
  const errors = checkKeys('focus', value, [
    'background',
    'text',
    'outline',
    'inverseOutline',
    'style',
    'width',
    'offset',
  ]);
  if (errors.length) return errors;
  for (const key of ['background', 'text'] as const) {
    if (typeof value[key] !== 'string' || !isValidColor(value[key] as string)) {
      errors.push(
        `focus.${key}: "${String(value[key])}" is geen geldige kleur`
      );
    }
  }
  for (const key of ['outline', 'inverseOutline'] as const) {
    const modes = value[key];
    if (!isObject(modes)) {
      errors.push(`focus.${key} heeft \`light\` en \`dark\``);
      continue;
    }
    const keyErrors = checkKeys(`focus.${key}`, modes, ['light', 'dark']);
    errors.push(...keyErrors);
    if (keyErrors.length) continue;
    for (const mode of ['light', 'dark'] as const) {
      if (
        typeof modes[mode] !== 'string' ||
        !isValidColor(modes[mode] as string)
      ) {
        errors.push(
          `focus.${key}.${mode}: "${String(modes[mode])}" is geen geldige kleur`
        );
      }
    }
  }
  if (!FOCUS_STYLES.includes(value.style as FocusStyle)) {
    errors.push(
      `focus.style is ${FOCUS_STYLES.map((style) => `"${style}"`).join(', ')}`
    );
  }
  for (const key of ['width', 'offset'] as const) {
    const { min, max } = FOCUS_LIMITS[key];
    if (
      !Number.isInteger(value[key]) ||
      !inRange(value[key], FOCUS_LIMITS[key])
    ) {
      errors.push(
        `focus.${key} moet een geheel getal van ${min} tot en met ${max} (px) zijn`
      );
    }
  }
  return errors;
}

export function validateMotion(value: unknown): string[] {
  if (!isObject(value)) return ['`motion` is een object'];
  const errors = checkKeys('motion', value, ['durations', 'easings']);
  if (errors.length) return errors;
  const { durations, easings } = value;
  if (!isObject(durations)) {
    errors.push('motion.durations is een object');
  } else {
    const keyErrors = checkKeys('motion.durations', durations, DURATIONS);
    errors.push(...keyErrors);
    if (!keyErrors.length) {
      const { min, max } = MOTION_LIMITS.duration;
      for (const key of DURATIONS) {
        if (
          !Number.isInteger(durations[key]) ||
          !inRange(durations[key], MOTION_LIMITS.duration)
        ) {
          errors.push(
            `motion.durations.${key} moet een geheel getal van ${min} tot en met ${max} (ms) zijn`
          );
        }
      }
    }
  }
  if (!isObject(easings)) {
    errors.push('motion.easings is een object');
  } else {
    const keyErrors = checkKeys('motion.easings', easings, EASINGS);
    errors.push(...keyErrors);
    if (!keyErrors.length) {
      for (const key of EASINGS) {
        if (!isEasing(easings[key])) {
          errors.push(
            `motion.easings.${key}: "${String(easings[key])}" is geen cubic-bezier() met x1 en x2 van 0 tot en met 1, en niet linear`
          );
        }
      }
    }
  }
  return errors;
}

export function validatePointerTarget(value: unknown): string[] {
  return Number.isInteger(value) &&
    inRange(value, { min: POINTER_TARGET_MIN, max: POINTER_TARGET_MAX })
    ? []
    : [
        `pointerTarget moet een geheel getal van ${POINTER_TARGET_MIN} tot en met ${POINTER_TARGET_MAX} (px) zijn; kleiner dan 3rem kan niet`,
      ];
}
