import {
  applyBaseSettings,
  applyColorSettings,
  applyColorTokens,
  buildColorGroup,
  checkLock,
  flattenTokens,
  generateColorTokens,
  mergeTokenTrees,
  paletteOptions,
  parseToOklch,
  resolveAlias,
  aliasChain,
  checkFocus,
  focusSurfaces,
  readFluidViewport,
  shadowTintColor,
  TOKEN_STEPS,
} from '@dsn-starter-kit/theme-engine';
import type {
  ColorGroup,
  ColorGroupSource,
  ColorMode,
  ResolvedToken,
  ThemeConfig,
  ThemeSettings,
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

/**
 * The color JSON of one mode: Start's file with the configured groups, and
 * the shadow and focus colors when the config sets them.
 */
export function colorTokens(config: ThemeConfig, mode: ColorMode): TokenTree {
  const groups = applyColorTokens(
    colorTemplate(config, mode),
    generateColorTokens(config, mode)
  );
  const { shadow, focus } = config;
  return shadow || focus
    ? applyColorSettings(
        groups,
        mode,
        { shadow, focus },
        shadowTintColor(config)
      )
    : groups;
}

/** The settings outside the color groups, in the order of ThemeConfig. */
const SETTING_KEYS = [
  'typography',
  'viewport',
  'space',
  'shape',
  'shadow',
  'focus',
  'motion',
  'pointerTarget',
] as const satisfies readonly (keyof ThemeSettings)[];

/**
 * Every setting outside the color groups as the theme has it: what the
 * config sets, and Start's values for what it leaves out.
 */
export function themeSettings(config: ThemeConfig): ThemeSettings {
  return Object.fromEntries(
    SETTING_KEYS.map((key) => [key, config[key] ?? START.settings[key]])
  ) as unknown as ThemeSettings;
}

/** The base.json of the theme: Start's file with what the config sets. */
export function baseTokens(config: ThemeConfig): TokenTree {
  return applyBaseSettings(
    START.base,
    Object.fromEntries(SETTING_KEYS.map((key) => [key, config[key]]))
  );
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

/**
 * The config without the parts that are the same as Start. Changing a
 * setting and changing it back leaves no trace, so the export with Start's
 * settings stays Start's theme.config.json.
 */
/** Whether the config is Start's own, setting for setting. */
export function isStartConfig(config: ThemeConfig): boolean {
  return sameJson(config, START.config);
}

export function withoutStartSettings(config: ThemeConfig): ThemeConfig {
  const same = SETTING_KEYS.filter(
    (key) =>
      config[key] !== undefined && sameJson(config[key], START.settings[key])
  );
  return same.length ? without(config, ...same) : config;
}

/** The focus pairs that miss their contrast, in words. */
function failingFocusChecks(config: ThemeConfig): string[] {
  if (!config.focus) return [];
  try {
    return checkFocus(config.focus, focusSurfaces(config))
      .filter((check) => !check.ok)
      .map((check) => check.label.toLowerCase());
  } catch {
    return ['de neutrale kleurgroep'];
  }
}

/**
 * Removes settings that no longer hold after another change: focus colors
 * that lose their contrast when the neutral group changes, and a shadow
 * tint whose group is gone. Like sanitizeLocks, so the config stays valid
 * and the export never has an error; the caller announces what went.
 */
export function sanitizeSettings(config: ThemeConfig): {
  config: ThemeConfig;
  dropped: string[];
} {
  const dropped: string[] = [];
  let next = config;
  const tint = next.shadow?.tint;
  if (tint && !(tint in next.colors.groups)) {
    next = { ...next, shadow: without(next.shadow!, 'tint') };
    dropped.push(`de schaduwtint (${tint} bestaat niet meer)`);
  }
  if (next.focus) {
    const failing = failingFocusChecks(next);
    if (failing.length) {
      next = without(next, 'focus');
      dropped.push(
        `de focuskleuren (${failing.join(', ')} haalt het contrast niet meer)`
      );
    }
  }
  return {
    config: dropped.length ? withoutStartSettings(next) : config,
    dropped,
  };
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

/** Prettier's print width, which the files in the repo are checked against. */
const PRINT_WIDTH = 80;

/**
 * JSON as Prettier writes it: two spaces, and a list of plain values on one
 * line when that line fits, such as a group's `lock`. The exported files can
 * then go into the repo as they are and pass `pnpm format:check`.
 */
function toJson(value: unknown): string {
  const json = JSON.stringify(value, null, 2).replace(
    /^( *)([^\n]*)\[\n((?: *(?:"(?:[^"\\\n]|\\.)*"|-?[\d.eE+-]+|true|false|null),?\n)+) *\](,?)$/gm,
    (match, indent: string, key: string, items: string, comma: string) => {
      const line = `${indent}${key}[${items
        .split('\n')
        .map((item) => item.trim().replace(/,$/, ''))
        .filter(Boolean)
        .join(', ')}]${comma}`;
      return line.length <= PRINT_WIDTH ? line : match;
    }
  );
  return `${json}\n`;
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
      const sourceName = resolveAlias(groups, name);
      const target = sourceName === null ? undefined : built.get(sourceName);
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

/**
 * Groups another group can refer to: every group that ends at a base color
 * without passing through this one, so following it cannot go round.
 */
export function aliasTargets(config: ThemeConfig, name: string): string[] {
  const { groups } = config.colors;
  return Object.keys(groups).filter(
    (key) =>
      key !== name &&
      resolveAlias(groups, key) !== null &&
      !aliasChain(groups, key).includes(name)
  );
}

/**
 * The settings a group ends up with, following every alias: base color,
 * locks and curves. A group that stops following starts from these, so
 * nothing changes until it is edited. Null when the chain does not resolve.
 */
export function followedSource(
  config: ThemeConfig,
  name: string
): ColorGroupSource | null {
  const { groups } = config.colors;
  const sourceName = resolveAlias(groups, name);
  const group = sourceName === null ? undefined : groups[sourceName];
  return group && 'base' in group ? structuredClone(group) : null;
}
