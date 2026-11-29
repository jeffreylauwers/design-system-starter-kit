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

/** A group that points at another group, token for token. */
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
 * `typography`, `viewport` and `space` are optional: without them base.json
 * keeps its own values (see base.ts). Start's config has only `colors`.
 */
export interface ThemeConfig {
  colors: ThemeColorsConfig;
  /** Fonts, the type scale and line heights. */
  typography?: TypographyConfig;
  /** The range of the fluid scale, in px: text and space grow in between. */
  viewport?: FluidViewport;
  /** The space scale. */
  space?: SpaceConfig;
}

const CONFIG_KEYS = ['colors', 'typography', 'viewport', 'space'];

/**
 * Token values per group, as they go into `$value`: an `oklch()` string for a
 * generated group, a reference such as `{dsn.color.accent-1.bg-default}` for
 * an alias. Inverse groups are listed under `{group}-inverse`.
 */
export type ColorTokenValues = Record<string, Record<TokenStep, string>>;

function isAlias(group: ColorGroupConfig): group is ColorGroupAlias {
  return 'alias' in group;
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
  if (partial.typography !== undefined) {
    errors.push(...validateTypography(partial.typography));
  }
  if (partial.viewport !== undefined) {
    errors.push(...validateViewport(partial.viewport));
  }
  if (partial.space !== undefined) {
    errors.push(...validateSpace(partial.space));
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
      } else if (isAlias(target)) {
        errors.push(
          `${name}: verwijst naar "${group.alias}", die zelf ook een verwijzing is`
        );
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
  return errors;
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
