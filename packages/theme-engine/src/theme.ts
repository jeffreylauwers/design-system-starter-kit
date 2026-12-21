import {
  CURVE_RANGES,
  LOCK_ROLES,
  buildColorGroup,
  checkLock,
} from './palette.ts';
import type { ColorCurves, LockRole, PaletteOptions } from './palette.ts';
import { oklchToCss, parseToOklch } from './oklch.ts';
import { TOKEN_STEPS } from './types.ts';
import type { ColorMode, TokenStep } from './types.ts';
import type { FluidViewport } from './fluid.ts';
import { validateSpace } from './space.ts';
import type { SpaceConfig } from './space.ts';
import { validateTypography, validateViewport } from './typography.ts';
import type { TypographyConfig } from './typography.ts';
import { validateShadow, validateShape } from './shape.ts';
import type { ShadowConfig, ShapeConfig } from './shape.ts';
import {
  checkFocus,
  validateFocusShape,
  validateMotion,
  validatePointerTarget,
} from './interaction.ts';
import type {
  FocusConfig,
  FocusSurfaces,
  MotionConfig,
} from './interaction.ts';
import type { ColorGroup } from './types.ts';

/** A group generated from its own base color. */
export interface ColorGroupSource {
  base: string;
  /** Roles the base color is put on exactly, in light mode. */
  lock?: LockRole[];
  /** Linked lightness, on unless false; see PaletteOptions. */
  linkedLightness?: boolean;
  curves?: ColorCurves;
}

const SOURCE_KEYS = ['base', 'lock', 'linkedLightness', 'curves'];

/**
 * A group that points at another group, token for token. That group may
 * follow another one in turn, as long as the chain ends at a base color.
 */
export interface ColorGroupAlias {
  alias: string;
}

export type ColorGroupConfig = ColorGroupSource | ColorGroupAlias;

export interface ThemeColorsConfig {
  /** Scales the chroma of every group; 1 is the generator's default curve. */
  intensity: number;
  /** Keyed by group name, e.g. `accent-1`. Inverse groups follow automatically. */
  groups: Record<string, ColorGroupConfig>;
}

/**
 * The source of a theme, stored as `themes/{name}/theme.config.json`.
 *
 * Everything but `colors` is optional: without it base.json and the color
 * files keep their own values (see base.ts). Start's config has only `name`
 * and `colors`.
 */
export interface ThemeConfig {
  /**
   * The display name, for instance in the theme toolbar of Storybook. Without
   * it the token build takes the folder name.
   */
  name?: string;
  colors: ThemeColorsConfig;
  /** Fonts, the type scale and line heights. */
  typography?: TypographyConfig;
  /** The range of the fluid scale, in px: text and space grow in between. */
  viewport?: FluidViewport;
  /** The space scale. */
  space?: SpaceConfig;
  /** Corner radius, border widths and the radius of form controls. */
  shape?: ShapeConfig;
  /** Intensity, distance, blur and tint of the three shadows. */
  shadow?: ShadowConfig;
  /** Colors and outline of the focus indicator. */
  focus?: FocusConfig;
  /** Durations and easings. */
  motion?: MotionConfig;
  /** The smallest pointer target in px: 48 (3rem) or more. */
  pointerTarget?: number;
}

const CONFIG_KEYS = [
  'name',
  'colors',
  'typography',
  'viewport',
  'space',
  'shape',
  'shadow',
  'focus',
  'motion',
  'pointerTarget',
];

/**
 * Token values per group, as they go into `$value`: an `oklch()` string for a
 * generated group, a reference such as `{dsn.color.accent-1.bg-default}` for
 * an alias. Inverse groups are listed under `{group}-inverse`.
 */
export type ColorTokenValues = Record<string, Record<TokenStep, string>>;

function isAlias(group: ColorGroupConfig): group is ColorGroupAlias {
  return 'alias' in group;
}

/**
 * The chain of groups a group follows, starting with the group itself:
 * `action-2`, `action-1`, `accent-1`. A group can follow a group that
 * follows another one; the last group in a valid chain has a base color of
 * its own. The chain stops before an unknown group or a group already in it.
 */
export function aliasChain(
  groups: Record<string, ColorGroupConfig>,
  name: string
): string[] {
  const chain: string[] = [];
  let current: string | undefined = name;
  while (
    current !== undefined &&
    current in groups &&
    !chain.includes(current)
  ) {
    chain.push(current);
    const group: ColorGroupConfig = groups[current];
    current = isAlias(group) ? group.alias : undefined;
  }
  return chain;
}

/**
 * The name of the group whose base color a group ends up with, following
 * every alias; null when the chain hits an unknown group or goes round.
 */
export function resolveAlias(
  groups: Record<string, ColorGroupConfig>,
  name: string
): string | null {
  const chain = aliasChain(groups, name);
  const last = chain[chain.length - 1];
  return last !== undefined && !isAlias(groups[last]) ? last : null;
}

/** Returns every problem in the config; an empty list means it is usable. */
export function validateThemeConfig(config: unknown): string[] {
  const errors: string[] = [];
  const partial = config as Partial<ThemeConfig> | null;
  const colors = partial?.colors;
  if (!colors || typeof colors !== 'object') {
    return ['`colors` ontbreekt'];
  }
  const unknown = Object.keys(partial).filter(
    (key) => !CONFIG_KEYS.includes(key)
  );
  if (unknown.length) {
    errors.push(
      `onbekend: ${unknown.map((key) => `\`${key}\``).join(', ')}; een themaconfig heeft ${CONFIG_KEYS.map((key) => `\`${key}\``).join(', ')}`
    );
  }
  if (
    partial.name !== undefined &&
    (typeof partial.name !== 'string' || !partial.name.trim())
  ) {
    errors.push('`name` is een tekst die niet leeg is');
  }
  if (partial.typography !== undefined) {
    errors.push(...validateTypography(partial.typography));
  }
  if (partial.viewport !== undefined) {
    errors.push(...validateViewport(partial.viewport));
  }
  if (partial.space !== undefined) {
    errors.push(...validateSpace(partial.space));
  }
  if (partial.shape !== undefined) {
    errors.push(...validateShape(partial.shape));
  }
  if (partial.motion !== undefined) {
    errors.push(...validateMotion(partial.motion));
  }
  if (partial.pointerTarget !== undefined) {
    errors.push(...validatePointerTarget(partial.pointerTarget));
  }
  if (typeof colors.intensity !== 'number' || !(colors.intensity > 0)) {
    errors.push('`colors.intensity` moet een getal groter dan 0 zijn');
  }
  const groups = colors.groups;
  if (!groups || typeof groups !== 'object') {
    errors.push('`colors.groups` ontbreekt');
    return errors;
  }

  for (const [name, group] of Object.entries(groups)) {
    const keys = Object.keys(group ?? {});
    const isAliasGroup = keys.includes('alias');
    if (
      isAliasGroup
        ? keys.length !== 1
        : !keys.includes('base') ||
          keys.some((key) => !SOURCE_KEYS.includes(key))
    ) {
      errors.push(
        isAliasGroup
          ? `${name}: een verwijzing heeft alleen \`alias\`, niets anders`
          : `${name}: geef \`base\` op, met eventueel ${SOURCE_KEYS.slice(1)
              .map((key) => `\`${key}\``)
              .join(', ')}`
      );
      continue;
    }
    if (isAlias(group)) {
      const target = groups[group.alias];
      if (group.alias === name) {
        errors.push(`${name}: verwijst naar zichzelf`);
      } else if (!target) {
        errors.push(`${name}: verwijst naar onbekende groep "${group.alias}"`);
      } else if (isAlias(target) && resolveAlias(groups, name) === null) {
        // Unknown groups further down the chain are reported at their own
        // alias; what is left is a chain that goes round.
        const chain = aliasChain(groups, name);
        const last = groups[chain[chain.length - 1]];
        if (isAlias(last) && last.alias in groups) {
          errors.push(
            `${name}: de verwijzingen gaan rond (${[...chain, last.alias].join(' → ')})`
          );
        }
      }
      continue;
    }
    const base = parseToOklch(group.base);
    if (!base) {
      errors.push(`${name}: "${group.base}" is geen geldige kleur`);
      continue;
    }
    const optionErrors = validateOptions(name, group);
    errors.push(...optionErrors);
    if (optionErrors.length > 0 || typeof colors.intensity !== 'number') {
      continue;
    }
    for (const role of group.lock ?? []) {
      if (!checkLock(base, role, colors.intensity, paletteOptions(group)).ok) {
        errors.push(
          `${name}: ${group.base} haalt de contrasteis van ${role} niet en kan daar niet op vastgezet worden`
        );
      }
    }
  }

  if (partial.shadow !== undefined) {
    errors.push(...validateShadow(partial.shadow, Object.keys(groups)));
  }
  if (partial.focus !== undefined) {
    const focusErrors = validateFocusShape(partial.focus);
    errors.push(...focusErrors);
    // The contrast needs the neutral group, so valid colors first.
    if (!focusErrors.length && !errors.length) {
      for (const check of checkFocus(
        partial.focus,
        focusSurfaces(partial as ThemeConfig)
      )) {
        if (!check.ok) {
          errors.push(
            `focus: ${check.label} haalt ${check.required}:1 niet (${check.ratio.toFixed(2)}:1)`
          );
        }
      }
    }
  }
  return errors;
}

/** The group a group's colors come from: itself, or the group it follows. */
function sourceGroup(
  config: ThemeConfig,
  name: string
): { name: string; group: ColorGroupSource } | null {
  const sourceName = resolveAlias(config.colors.groups, name);
  if (sourceName === null) return null;
  const group = config.colors.groups[sourceName];
  return isAlias(group) ? null : { name: sourceName, group };
}

function builtGroup(
  config: ThemeConfig,
  name: string,
  mode: ColorMode
): ColorGroup | null {
  const source = sourceGroup(config, name);
  const base = source && parseToOklch(source.group.base);
  if (!source || !base) return null;
  return buildColorGroup(
    source.name,
    source.name,
    source.group.base,
    base,
    mode,
    config.colors.intensity,
    paletteOptions(source.group)
  );
}

/**
 * The surfaces the focus colors are checked against: the page (neutral
 * bg-document) and an inverse surface (neutral-inverse bg-document), per
 * mode, as the export rounds them.
 */
export function focusSurfaces(config: ThemeConfig): FocusSurfaces {
  const surfaces = (mode: ColorMode) => {
    const neutral = builtGroup(config, 'neutral', mode);
    if (!neutral) throw new Error('De config heeft geen groep neutral');
    return {
      page: neutral.tokens['bg-document'].oklch,
      inverse: neutral.inverseTokens['inverse-bg-document'].oklch,
    };
  };
  return { light: surfaces('light'), dark: surfaces('dark') };
}

/**
 * The color that tints the shadow: the darkest text color (color-document,
 * light mode) of the chosen group, the same in both modes. Undefined for a
 * black shadow.
 */
export function shadowTintColor(config: ThemeConfig): string | undefined {
  const tint = config.shadow?.tint;
  if (!tint) return undefined;
  const group = builtGroup(config, tint, 'light');
  return group ? oklchToCss(group.tokens['color-document'].oklch) : undefined;
}

/** The palette options of a group, as the engine takes them. */
export function paletteOptions(group: ColorGroupSource): PaletteOptions {
  return {
    lock: group.lock,
    linkedLightness: group.linkedLightness,
    curves: group.curves,
  };
}

function validateOptions(name: string, group: ColorGroupSource): string[] {
  const errors: string[] = [];
  const { lock, linkedLightness, curves } = group;
  if (lock !== undefined) {
    if (
      !Array.isArray(lock) ||
      lock.some((role) => !LOCK_ROLES.includes(role)) ||
      new Set(lock).size !== lock.length
    ) {
      errors.push(
        `${name}: \`lock\` is een lijst met ${LOCK_ROLES.join(', ')}, elk hooguit één keer`
      );
    }
  }
  if (linkedLightness !== undefined && typeof linkedLightness !== 'boolean') {
    errors.push(`${name}: \`linkedLightness\` is true of false`);
  }
  if (curves !== undefined) {
    if (typeof curves !== 'object' || curves === null) {
      errors.push(`${name}: \`curves\` is een object`);
      return errors;
    }
    for (const [key, value] of Object.entries(curves)) {
      const range = CURVE_RANGES[key as keyof typeof CURVE_RANGES];
      if (!range) {
        errors.push(`${name}: onbekende curve "${key}"`);
      } else if (
        typeof value !== 'number' ||
        value < range.min ||
        value > range.max
      ) {
        errors.push(
          `${name}: curves.${key} moet een getal van ${range.min} tot en met ${range.max} zijn`
        );
      }
    }
    if ((curves.lightness ?? 0) !== 0 && linkedLightness !== false) {
      errors.push(
        `${name}: curves.lightness werkt alleen met \`linkedLightness: false\``
      );
    }
  }
  return errors;
}

function assertValid(config: ThemeConfig): void {
  const errors = validateThemeConfig(config);
  if (errors.length > 0) {
    throw new Error(`Ongeldige themaconfig:\n  ${errors.join('\n  ')}`);
  }
}

function reference(group: string, step: TokenStep): string {
  return `{dsn.color.${group}.${step}}`;
}

/** Generates the color token values of one mode from a theme config. */
export function generateColorTokens(
  config: ThemeConfig,
  mode: ColorMode
): ColorTokenValues {
  assertValid(config);
  const { intensity, groups } = config.colors;
  const values: ColorTokenValues = {};
  const inverseValues: ColorTokenValues = {};

  for (const [name, group] of Object.entries(groups)) {
    const regular = {} as Record<TokenStep, string>;
    const inverse = {} as Record<TokenStep, string>;

    if (isAlias(group)) {
      for (const step of TOKEN_STEPS) {
        regular[step] = reference(group.alias, step);
        inverse[step] = reference(`${group.alias}-inverse`, step);
      }
    } else {
      const base = parseToOklch(group.base);
      if (!base) throw new Error(`${name}: ongeldige kleur`);
      const generated = buildColorGroup(
        name,
        name,
        group.base,
        base,
        mode,
        intensity,
        paletteOptions(group)
      );
      for (const step of TOKEN_STEPS) {
        regular[step] = oklchToCss(generated.tokens[step].oklch);
        inverse[step] = oklchToCss(
          generated.inverseTokens[`inverse-${step}`].oklch
        );
      }
    }

    values[name] = regular;
    inverseValues[`${name}-inverse`] = inverse;
  }

  return { ...values, ...inverseValues };
}

interface TokenNode {
  $value?: unknown;
  [key: string]: unknown;
}

function isColorGroup(node: unknown): boolean {
  return (
    typeof node === 'object' &&
    node !== null &&
    TOKEN_STEPS.every((step) => step in node)
  );
}

/**
 * Writes generated values into a theme's color JSON. Only `$value` changes:
 * key order, `$type`, `$description` and every token outside the color groups
 * (shadow, transparent, focus, form-control, heading, backdrop) stay as they
 * are. Throws when the JSON and the values do not describe the same groups.
 */
export function applyColorTokens<T>(template: T, values: ColorTokenValues): T {
  // The template is JSON, so a JSON round trip is a complete deep copy.
  const result = JSON.parse(JSON.stringify(template)) as T;
  const color = (result as { dsn?: { color?: Record<string, unknown> } }).dsn
    ?.color;
  if (!color) throw new Error('De JSON heeft geen `dsn.color`');

  const errors: string[] = [];
  for (const [group, steps] of Object.entries(values)) {
    const node = color[group] as Record<string, TokenNode> | undefined;
    if (!node) {
      errors.push(`groep ${group} ontbreekt in de JSON`);
      continue;
    }
    for (const step of TOKEN_STEPS) {
      const token = node[step];
      if (!token || !('$value' in token)) {
        errors.push(`${group}.${step} ontbreekt in de JSON`);
        continue;
      }
      token.$value = steps[step];
    }
    const extra = Object.keys(node).filter(
      (key) => !(TOKEN_STEPS as string[]).includes(key)
    );
    for (const key of extra) {
      errors.push(`${group}.${key} staat in de JSON maar niet in de generator`);
    }
  }
  for (const [group, node] of Object.entries(color)) {
    if (isColorGroup(node) && !(group in values)) {
      errors.push(`groep ${group} staat in de JSON maar niet in de config`);
    }
  }

  if (errors.length > 0) {
    throw new Error(
      `De kleuren passen niet op de JSON:\n  ${errors.join('\n  ')}`
    );
  }
  return result;
}
