import {
  applyBaseSettings,
  applyColorTokens,
  buildColorGroup,
  checkLock,
  flattenTokens,
  generateColorTokens,
  mergeTokenTrees,
  paletteOptions,
  parseToOklch,
  readFluidViewport,
  TOKEN_STEPS,
} from '@dsn-starter-kit/theme-engine';
import type {
  BaseSettings,
  ColorGroup,
  ColorMode,
  ResolvedToken,
  ThemeConfig,
  TokenTree,
} from '@dsn-starter-kit/theme-engine';
import { START, START_GROUP_NAMES } from './start';
import type { Density } from './start';

export type { ThemeConfig, ResolvedToken, Density };

/** A deep copy, so the configurator never changes Start's own objects. */
function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function defaultConfig(): ThemeConfig {
  return copy(START.config);
}

type ColorNode = Record<string, unknown>;

function isColorGroup(node: unknown): boolean {
  return (
    typeof node === 'object' &&
    node !== null &&
    TOKEN_STEPS.every((step) => step in node)
  );
}

function emptyGroup(): ColorNode {
  return Object.fromEntries(
    TOKEN_STEPS.map((step) => [step, { $value: '', $type: 'color' }])
  );
}

/**
 * Start's color JSON plus an empty group for every group in the config that
 * Start does not have. A new group goes after Start's last group, its
 * inverse group after the last inverse group. Its tokens have no
 * `$description`: that is for whoever adds the group to the repository.
 */
function colorTemplate(config: ThemeConfig, mode: ColorMode): TokenTree {
  const template = copy(START.colors[mode]) as {
    dsn: { color: Record<string, unknown> };
  };
  const extra = Object.keys(config.colors.groups).filter(
    (name) => !(name in template.dsn.color)
  );
  if (extra.length === 0) return template as unknown as TokenTree;

  const entries = Object.entries(template.dsn.color);
  const lastIndex = (inverse: boolean) => {
    let last = -1;
    entries.forEach(([name, node], index) => {
      if (isColorGroup(node) && name.endsWith('-inverse') === inverse) {
        last = index;
      }
    });
    return last;
  };
  const lastRegular = lastIndex(false);
  const lastInverse = lastIndex(true);

  const color: Record<string, unknown> = {};
  entries.forEach(([name, node], index) => {
    color[name] = node;
    if (index === lastRegular) {
      for (const group of extra) color[group] = emptyGroup();
    }
    if (index === lastInverse) {
      for (const group of extra) color[`${group}-inverse`] = emptyGroup();
    }
  });
  template.dsn.color = color;
  return template as unknown as TokenTree;
}

/** The color JSON of one mode: Start's file with the configured groups. */
export function colorTokens(config: ThemeConfig, mode: ColorMode): TokenTree {
  return applyColorTokens(
    colorTemplate(config, mode),
    generateColorTokens(config, mode)
  );
}

/**
 * Typography, viewport and space as the theme has them: what the config
 * sets, and Start's values for what it leaves out.
 */
export function baseSettings(config: ThemeConfig): BaseSettings {
  return {
    typography: config.typography ?? START.settings.typography,
    viewport: config.viewport ?? START.settings.viewport,
    space: config.space ?? START.settings.space,
  };
}

/** The base.json of the theme: Start's file with what the config sets. */
export function baseTokens(config: ThemeConfig): TokenTree {
  const { typography, viewport, space } = config;
  return applyBaseSettings(START.base, { typography, viewport, space });
}

function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (typeof a !== 'object' || typeof b !== 'object' || !a || !b) return false;
  const keysA = Object.keys(a);
  const keysB = Object.keys(b);
  return (
    keysA.length === keysB.length &&
    keysA.every((key) =>
      sameJson(
        (a as Record<string, unknown>)[key],
        (b as Record<string, unknown>)[key]
      )
    )
  );
}

const BASE_KEYS = ['typography', 'viewport', 'space'] as const;

/**
 * The config without the parts that are the same as Start. Changing a
 * setting and changing it back leaves no trace, so the export with Start's
 * settings stays Start's theme.config.json.
 */
export function withoutStartSettings(config: ThemeConfig): ThemeConfig {
  const same = BASE_KEYS.filter(
    (key) =>
      config[key] !== undefined && sameJson(config[key], START.settings[key])
  );
  return same.length ? without(config, ...same) : config;
}

/**
 * Whether the theme has fluid values of its own: another type scale, space
 * or viewport range. The token build cannot write those yet next to a theme
 * that keeps Start's scale (Wireframe): the scoped CSS then has a token that
 * differs per theme and per density, and the build stops (DR-2026-18).
 * Fonts, weights and line heights are not fluid and build fine.
 */
export function hasOwnFluidScale(config: ThemeConfig): boolean {
  const own = withoutStartSettings(config);
  return (
    own.viewport !== undefined ||
    own.space !== undefined ||
    (own.typography !== undefined &&
      !sameJson(own.typography.scale, START.settings.typography.scale))
  );
}

/**
 * Every semantic token of the theme in one mode and density, as the token
 * build writes it to CSS: a reference stays a `var()`, a fluid token is a
 * clamp(). The density is a project type of the build; `default` is the
 * standard configuration.
 *
 * The preview sets these on `:root` of its iframe, over Start's CSS.
 * Component tokens are `var()` references to these tokens, so the
 * components follow. Only set the tokens that differ from Start: Start's CSS
 * also has a `prefers-reduced-motion` block for the durations, and an
 * override on `:root` would win over it.
 */
export function resolveTheme(
  config: ThemeConfig,
  mode: ColorMode,
  density: Density = 'default'
): ResolvedToken[] {
  const base = baseTokens(config);
  const tree = mergeTokenTrees(
    base,
    colorTokens(config, mode),
    ...START.projectTypes[density]
  );
  const viewport = readFluidViewport(
    base as unknown as Parameters<typeof readFluidViewport>[0]
  );
  return flattenTokens(tree, viewport);
}

// Start's own tokens never change: worked out once per mode and density.
const startTokens = new Map<string, Map<string, string>>();

function startValues(mode: ColorMode, density: Density): Map<string, string> {
  const key = `${mode}-${density}`;
  let values = startTokens.get(key);
  if (!values) {
    values = new Map(
      resolveTheme(START.config, mode, density).map((token) => [
        token.name,
        token.value,
      ])
    );
    startTokens.set(key, values);
  }
  return values;
}

/** The tokens of `resolveTheme` whose value differs from Start. */
export function changedTokens(
  config: ThemeConfig,
  mode: ColorMode,
  density: Density = 'default'
): ResolvedToken[] {
  const start = startValues(mode, density);
  return resolveTheme(config, mode, density).filter(
    (token) => start.get(token.name) !== token.value
  );
}

function toJson(value: unknown): string {
  return `${JSON.stringify(value, null, 2)}\n`;
}

export type ExportFile =
  'base.json' | 'colors-light.json' | 'colors-dark.json' | 'theme.config.json';

/**
 * The files of the theme, for `packages/design-tokens/src/tokens/themes/`.
 * Start's files are the template: only what the configurator sets changes.
 * With Start's own config the files are identical to Start's.
 */
export function exportTheme(config: ThemeConfig): Record<ExportFile, string> {
  return {
    'base.json': toJson(baseTokens(config)),
    'colors-light.json': toJson(colorTokens(config, 'light')),
    'colors-dark.json': toJson(colorTokens(config, 'dark')),
    'theme.config.json': toJson(config),
  };
}

export interface GroupView extends ColorGroup {
  /** The group this one refers to, token for token. */
  aliasOf?: string;
  /** Part of Start's token structure: cannot be renamed or deleted. */
  standard: boolean;
}

/** The color groups of one mode, for the palette grid. */
export function groupViews(config: ThemeConfig, mode: ColorMode): GroupView[] {
  const { groups, intensity } = config.colors;
  const built = new Map<string, ColorGroup>();
  for (const [name, group] of Object.entries(groups)) {
    if (!('base' in group)) continue;
    const oklch = parseToOklch(group.base);
    if (oklch) {
      built.set(
        name,
        buildColorGroup(
          name,
          name,
          group.base,
          oklch,
          mode,
          intensity,
          paletteOptions(group)
        )
      );
    }
  }

  return Object.entries(groups).flatMap(([name, group]): GroupView[] => {
    const standard = START_GROUP_NAMES.includes(name);
    if ('alias' in group) {
      const target = built.get(group.alias);
      return target
        ? [{ ...target, id: name, name, aliasOf: group.alias, standard }]
        : [];
    }
    const own = built.get(name);
    return own ? [{ ...own, standard }] : [];
  });
}

const GROUP_NAME = /^[a-z][a-z0-9]*(-[a-z0-9]+)*$/;

/** Why a name cannot be used for a new or renamed group, or null. */
export function groupNameProblem(
  config: ThemeConfig,
  name: string
): string | null {
  if (!GROUP_NAME.test(name)) {
    return 'Gebruik kleine letters, cijfers en streepjes, bijvoorbeeld "brand-2".';
  }
  if (name.endsWith('-inverse')) {
    return 'Een naam mag niet op "-inverse" eindigen.';
  }
  if (name in config.colors.groups) return `"${name}" bestaat al.`;
  return null;
}

/** A copy of the object without the given keys. */
export function without<T extends object, K extends keyof T>(
  object: T,
  ...keys: K[]
): Omit<T, K> {
  return Object.fromEntries(
    Object.entries(object).filter(([key]) => !keys.includes(key as K))
  ) as Omit<T, K>;
}

export interface DroppedLock {
  group: string;
  role: string;
}

/**
 * Removes every lock that no longer passes: after a new base color,
 * intensity or curve, a role can stop reaching its requirement. The config
 * stays valid, so the export never has a contrast error.
 */
export function sanitizeLocks(config: ThemeConfig): {
  config: ThemeConfig;
  dropped: DroppedLock[];
} {
  const dropped: DroppedLock[] = [];
  const groups = Object.fromEntries(
    Object.entries(config.colors.groups).map(([name, group]) => {
      if (!('base' in group) || !group.lock?.length) return [name, group];
      const base = parseToOklch(group.base);
      const keep = group.lock.filter((role) => {
        const ok =
          !!base &&
          checkLock(base, role, config.colors.intensity, paletteOptions(group))
            .ok;
        if (!ok) dropped.push({ group: name, role });
        return ok;
      });
      if (keep.length === group.lock.length) return [name, group];
      const rest = without(group, 'lock');
      return [name, keep.length ? { ...rest, lock: keep } : rest];
    })
  );
  return dropped.length
    ? { config: { ...config, colors: { ...config.colors, groups } }, dropped }
    : { config, dropped };
}

/** Names of the groups that refer to `name`. */
export function dependents(config: ThemeConfig, name: string): string[] {
  return Object.entries(config.colors.groups)
    .filter(([, group]) => 'alias' in group && group.alias === name)
    .map(([key]) => key);
}

/** Groups another group can refer to: with a base color of their own. */
export function aliasTargets(config: ThemeConfig, name: string): string[] {
  return Object.entries(config.colors.groups)
    .filter(([key, group]) => key !== name && 'base' in group)
    .map(([key]) => key);
}
