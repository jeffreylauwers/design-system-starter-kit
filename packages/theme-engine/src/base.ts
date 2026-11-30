import {
  findFontByFamily,
  fontFamilyValue,
  getFont,
  parseFontFamily,
} from './fonts.ts';
import { readFluidViewport, toPx } from './fluid.ts';
import type { FluidViewport } from './fluid.ts';
import {
  FIXED_SPACE_MAX_PX,
  SPACE_CONCEPTS,
  SPACE_SIZES,
  isFixedSpace,
} from './space.ts';
import type { SpaceConcept, SpaceConfig } from './space.ts';
import { FONT_SIZES, fontSizes } from './typography.ts';
import type { FontSize, TypographyConfig } from './typography.ts';
import {
  BORDER_WIDTHS,
  FORM_CONTROL_RADII,
  RADIUS_SIZES,
  SHADOW_SIZES,
  shadowColors,
  shadowValue,
} from './shape.ts';
import type { FormControlRadius, ShadowConfig, ShapeConfig } from './shape.ts';
import { DURATIONS, EASINGS } from './interaction.ts';
import type { FocusConfig, FocusStyle, MotionConfig } from './interaction.ts';

/**
 * The settings of a theme outside its color groups, in its base.json and
 * colors-{mode}.json. `readThemeSettings` reads them from the tokens,
 * `applyBaseSettings` and `applyColorSettings` write them back. The values
 * follow the conventions of Start (rem, `calc()` for max = min × factor,
 * `color-mix()` for the shadow), so reading Start and writing it back gives
 * Start byte for byte, and an export that changes only the fonts changes
 * only the font tokens.
 */

export interface BaseSettings {
  typography: TypographyConfig;
  viewport: FluidViewport;
  space: SpaceConfig;
}

export interface ThemeSettings extends BaseSettings {
  shape: ShapeConfig;
  shadow: ShadowConfig;
  focus: FocusConfig;
  motion: MotionConfig;
  /** The smallest pointer target, in px. */
  pointerTarget: number;
}

/** The parts of the settings that live in colors-{mode}.json. */
export type ColorSettings = Pick<ThemeSettings, 'shadow' | 'focus'>;

type Node = { $value?: unknown; [key: string]: unknown };

function tokenAt(tree: unknown, path: string): Node {
  let node = tree as Node | undefined;
  for (const key of path.split('.')) {
    node = node?.[key] as Node | undefined;
  }
  if (!node || typeof node !== 'object' || !('$value' in node)) {
    throw new Error(`${path} ontbreekt in base.json`);
  }
  return node;
}

const value = (tree: unknown, path: string) =>
  String(tokenAt(tree, path).$value);

const round = (number: number, decimals = 5) =>
  Number(number.toFixed(decimals));

/** px as rem, with at most 5 decimals: `14` gives `0.875rem`. */
function rem(px: number): string {
  return `${round(px / 16)}rem`;
}

/**
 * A max font size: `calc(min * factor)` when the factor is a short number
 * that gives exactly max, as Start writes it; otherwise max in rem.
 */
function maxFontSize(min: number, max: number): string {
  const minRem = round(min / 16);
  const maxRem = round(max / 16);
  const factor = round(max / min);
  if (factor !== 1 && Math.abs(minRem * factor - maxRem) < 1e-9) {
    return `calc(${minRem}rem * ${factor})`;
  }
  return `${maxRem}rem`;
}

function readFont(tree: unknown, path: string): string {
  const family = parseFontFamily(value(tree, path));
  const font = findFontByFamily(family);
  if (!font) throw new Error(`${path}: "${family}" staat niet in de fontlijst`);
  return font.id;
}

function readTypography(base: unknown): TypographyConfig {
  const number = (path: string) => Number(value(base, path));
  return {
    fonts: {
      body: {
        font: readFont(base, 'dsn.text.font-family.default'),
        weight: number('dsn.text.font-weight.default'),
        boldWeight: number('dsn.text.font-weight.bold'),
      },
      heading: {
        font: readFont(base, 'dsn.heading.font-family'),
        weight: number('dsn.heading.font-weight'),
      },
      monospace: { font: readFont(base, 'dsn.text.font-family.monospace') },
    },
    scale: {
      type: 'manual',
      sizes: Object.fromEntries(
        FONT_SIZES.map((size) => [
          size,
          {
            min: toPx(value(base, `dsn.text.font-size.min.${size}`)),
            max: toPx(value(base, `dsn.text.font-size.max.${size}`)),
          },
        ])
      ) as Record<FontSize, { min: number; max: number }>,
    },
    lineHeights: Object.fromEntries(
      FONT_SIZES.map((size) => [size, number(`dsn.text.line-height.${size}`)])
    ) as Record<FontSize, number>,
  };
}

function readSpace(base: unknown): SpaceConfig {
  const unit = toPx(value(base, 'dsn.space.base'));
  const growths = new Set<number>();
  const multipliers = {} as Record<SpaceConcept, Record<string, number>>;
  for (const concept of SPACE_CONCEPTS) {
    multipliers[concept] = {};
    for (const size of SPACE_SIZES[concept]) {
      const path = `dsn.space.${concept}`;
      const min = toPx(value(base, `${path}.min.${size}`));
      const max = toPx(value(base, `${path}.max.${size}`));
      multipliers[concept][size] = round(min / unit, 6);
      if (min <= FIXED_SPACE_MAX_PX) {
        if (max !== min) {
          throw new Error(
            `${path}.max.${size}: maten tot en met ${FIXED_SPACE_MAX_PX}px groeien niet mee`
          );
        }
      } else {
        growths.add(round(max / min, 6));
      }
    }
  }
  if (growths.size > 1) {
    throw new Error(
      `dsn.space: de groeifactor verschilt per maat (${[...growths].join(', ')}); dat kan de configurator niet lezen`
    );
  }
  return { base: unit, growth: [...growths][0] ?? 1, multipliers };
}

function readShape(base: unknown): ShapeConfig {
  const radius = Object.fromEntries(
    RADIUS_SIZES.map((size) => [
      size,
      toPx(value(base, `dsn.border.radius.${size}`)),
    ])
  ) as ShapeConfig['radius'];
  const formControl = /^\{dsn\.border\.radius\.([a-z]+)\}$/.exec(
    value(base, 'dsn.form-control.border-radius')
  )?.[1];
  if (!FORM_CONTROL_RADII.includes(formControl as FormControlRadius)) {
    throw new Error(
      'dsn.form-control.border-radius: verwijst niet naar een dsn.border.radius-token'
    );
  }
  const borderWidth = Object.fromEntries(
    BORDER_WIDTHS.map((width) => [
      width,
      toPx(value(base, `dsn.border.width.${width}`)),
    ])
  ) as ShapeConfig['borderWidth'];
  return {
    radius,
    formControlRadius: formControl as FormControlRadius,
    borderWidth,
  };
}

const MIX = /^color-mix\(in srgb, (.+) ([\d.]+)%, transparent\)$/;

function readShadow(
  base: unknown,
  colors: Record<'light' | 'dark', unknown>
): ShadowConfig {
  // md's direct layer gives distance and blur; every size must then match.
  const md = /^0 ([\d.]+)px ([\d.]+)px 0 /.exec(
    value(base, 'dsn.box-shadow.md')
  );
  if (!md)
    throw new Error('dsn.box-shadow.md: geen schaduw in de vorm van Start');
  const geometry = { distance: Number(md[1]) / 2, blur: Number(md[2]) / 4 };
  for (const size of SHADOW_SIZES) {
    if (value(base, `dsn.box-shadow.${size}`) !== shadowValue(size, geometry)) {
      throw new Error(
        `dsn.box-shadow.${size}: niet de drie lagen van Start met dezelfde verhoudingen`
      );
    }
  }

  const direct = value(colors.light, 'dsn.color.shadow.direct');
  const mix = MIX.exec(direct);
  const tint = mix?.[1] ?? 'black';
  const intensity = direct === 'transparent' ? 0 : Number(mix?.[2]) / 12;
  if (tint !== 'black') {
    throw new Error(
      'dsn.color.shadow: een getinte schaduw is niet terug te lezen'
    );
  }
  for (const mode of ['light', 'dark'] as const) {
    const expected = shadowColors({ intensity }, mode);
    for (const [layer, color] of Object.entries(expected)) {
      if (value(colors[mode], `dsn.color.shadow.${layer}`) !== color) {
        throw new Error(
          `dsn.color.shadow.${layer} (${mode}): niet de verhouding van Start bij intensiteit ${intensity}`
        );
      }
    }
  }
  return { intensity, ...geometry };
}

function readFocus(
  base: unknown,
  colors: Record<'light' | 'dark', unknown>
): FocusConfig {
  const shared = (path: string) => {
    const light = value(colors.light, path);
    if (value(colors.dark, path) !== light) {
      throw new Error(
        `${path}: verschilt per mode; de configurator kent er één`
      );
    }
    return light;
  };
  const perMode = (path: string) => ({
    light: value(colors.light, path),
    dark: value(colors.dark, path),
  });
  return {
    background: shared('dsn.focus.background-color'),
    text: shared('dsn.focus.color'),
    outline: perMode('dsn.focus.outline-color'),
    inverseOutline: perMode('dsn.focus.inverse.outline-color'),
    style: value(base, 'dsn.focus.outline-style') as FocusStyle,
    width: toPx(value(base, 'dsn.focus.outline-width')),
    offset: toPx(value(base, 'dsn.focus.outline-offset')),
  };
}

function readMotion(base: unknown): MotionConfig {
  const ms = (path: string) => {
    const match = /^(\d+)ms$/.exec(value(base, path));
    if (!match) throw new Error(`${path}: geen duur in ms`);
    return Number(match[1]);
  };
  return {
    durations: Object.fromEntries(
      DURATIONS.map((key) => [key, ms(`dsn.transition.duration.${key}`)])
    ) as MotionConfig['durations'],
    easings: Object.fromEntries(
      EASINGS.map((key) => [key, value(base, `dsn.transition.easing.${key}`)])
    ) as MotionConfig['easings'],
  };
}

function readPointerTarget(base: unknown): number {
  const block = toPx(value(base, 'dsn.pointer-target.min-block-size'));
  if (toPx(value(base, 'dsn.pointer-target.min-inline-size')) !== block) {
    throw new Error('dsn.pointer-target: hoogte en breedte verschillen');
  }
  return block;
}

/** Every setting of a theme, read from its base.json and color files. */
export function readThemeSettings(
  base: unknown,
  colors: Record<'light' | 'dark', unknown>
): ThemeSettings {
  return {
    ...readBaseSettings(base),
    shape: readShape(base),
    shadow: readShadow(base, colors),
    focus: readFocus(base, colors),
    motion: readMotion(base),
    pointerTarget: readPointerTarget(base),
  };
}

/** The typography, viewport and space of a theme, read from its base.json. */
export function readBaseSettings(base: unknown): BaseSettings {
  return {
    typography: readTypography(base),
    viewport: readFluidViewport(
      base as Parameters<typeof readFluidViewport>[0]
    ),
    space: readSpace(base),
  };
}

/** Every token value the settings set, keyed by token path. */
export function baseTokenValues(
  settings: Partial<ThemeSettings>
): Map<string, string> {
  const values = new Map<string, string>();
  const { typography, viewport, space, shape, shadow, focus, motion } =
    settings;

  if (typography) {
    const font = (id: string) => {
      const info = getFont(id);
      if (!info) throw new Error(`Onbekend lettertype "${id}"`);
      return fontFamilyValue(info);
    };
    const { body, heading, monospace } = typography.fonts;
    values.set('dsn.text.font-family.default', font(body.font));
    values.set('dsn.text.font-family.monospace', font(monospace.font));
    values.set('dsn.text.font-weight.default', String(body.weight));
    values.set('dsn.text.font-weight.bold', String(body.boldWeight));
    for (const size of FONT_SIZES) {
      values.set(
        `dsn.text.line-height.${size}`,
        String(typography.lineHeights[size])
      );
    }
    // A manual scale writes max as min × factor where it can, like Start;
    // a modular scale is a computed value per size anyway.
    const manual = typography.scale.type === 'manual';
    const sizes = fontSizes(typography.scale);
    for (const size of FONT_SIZES) {
      const { min, max } = sizes[size];
      values.set(`dsn.text.font-size.min.${size}`, rem(min));
      values.set(
        `dsn.text.font-size.max.${size}`,
        manual && min !== max ? maxFontSize(min, max) : rem(max)
      );
    }
    values.set('dsn.heading.font-family', font(heading.font));
    values.set('dsn.heading.font-weight', String(heading.weight));
  }

  if (space) {
    const unit = rem(space.base);
    values.set('dsn.space.base', unit);
    for (const concept of SPACE_CONCEPTS) {
      for (const size of SPACE_SIZES[concept]) {
        const multiplier = space.multipliers[concept][size];
        const min = `calc(${unit} * ${multiplier})`;
        const minPx = toPx(min);
        values.set(`dsn.space.${concept}.min.${size}`, min);
        values.set(
          `dsn.space.${concept}.max.${size}`,
          isFixedSpace(minPx, space.growth)
            ? min
            : `calc(${unit} * ${multiplier} * ${space.growth})`
        );
      }
    }
  }

  if (viewport) {
    values.set('dsn.viewport.min-inline-size', `${viewport.min}px`);
    values.set('dsn.viewport.max-inline-size', `${viewport.max}px`);
  }

  if (shape) {
    for (const size of RADIUS_SIZES) {
      values.set(`dsn.border.radius.${size}`, px(shape.radius[size]));
    }
    for (const width of BORDER_WIDTHS) {
      values.set(`dsn.border.width.${width}`, px(shape.borderWidth[width]));
    }
    values.set(
      'dsn.form-control.border-radius',
      `{dsn.border.radius.${shape.formControlRadius}}`
    );
  }

  if (shadow) {
    for (const size of SHADOW_SIZES) {
      values.set(`dsn.box-shadow.${size}`, shadowValue(size, shadow));
    }
  }

  if (focus) {
    values.set('dsn.focus.outline-offset', px(focus.offset));
    values.set('dsn.focus.outline-style', focus.style);
    values.set('dsn.focus.outline-width', px(focus.width));
  }

  if (motion) {
    for (const key of DURATIONS) {
      values.set(
        `dsn.transition.duration.${key}`,
        `${motion.durations[key]}ms`
      );
    }
    for (const key of EASINGS) {
      values.set(`dsn.transition.easing.${key}`, motion.easings[key]);
    }
  }

  if (settings.pointerTarget !== undefined) {
    const size = rem(settings.pointerTarget);
    values.set('dsn.pointer-target.min-block-size', size);
    values.set('dsn.pointer-target.min-inline-size', size);
  }
  return values;
}

/** A length in px, at most two decimals: `4px`, `0px`. */
function px(number: number): string {
  return `${round(number, 2)}px`;
}

/**
 * Every token value of colors-{mode}.json the settings set: the shadow
 * colors and the focus colors. `tintColor` is the CSS color that tints the
 * shadow; black without.
 */
export function colorSettingValues(
  settings: Partial<ColorSettings>,
  mode: 'light' | 'dark',
  tintColor?: string
): Map<string, string> {
  const values = new Map<string, string>();
  const { shadow, focus } = settings;
  if (shadow) {
    for (const [layer, color] of Object.entries(
      shadowColors(shadow, mode, tintColor)
    )) {
      values.set(`dsn.color.shadow.${layer}`, color);
    }
  }
  if (focus) {
    values.set('dsn.focus.background-color', focus.background);
    values.set('dsn.focus.color', focus.text);
    values.set('dsn.focus.outline-color', focus.outline[mode]);
    values.set('dsn.focus.inverse.outline-color', focus.inverseOutline[mode]);
  }
  return values;
}

/**
 * Writes the shadow and focus colors into a colors-{mode}.json, like
 * applyBaseSettings: only `$value`, only the parts that are given.
 */
export function applyColorSettings<T>(
  template: T,
  mode: 'light' | 'dark',
  settings: Partial<ColorSettings>,
  tintColor?: string
): T {
  const result = JSON.parse(JSON.stringify(template)) as T;
  for (const [path, tokenValue] of colorSettingValues(
    settings,
    mode,
    tintColor
  )) {
    tokenAt(result, path).$value = tokenValue;
  }
  return result;
}

/**
 * Writes settings into a base.json. Only `$value` changes, and only of the
 * parts that are given: without `typography` the font tokens stay as they
 * are. Key order, `$type` and `$description` stay. Throws when a token is
 * missing from the template.
 */
export function applyBaseSettings<T>(
  template: T,
  settings: Partial<ThemeSettings>
): T {
  // The template is JSON, so a JSON round trip is a complete deep copy.
  const result = JSON.parse(JSON.stringify(template)) as T;
  for (const [path, tokenValue] of baseTokenValues(settings)) {
    tokenAt(result, path).$value = tokenValue;
  }
  return result;
}
