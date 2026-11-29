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

/**
 * Typography, viewport and space in a theme's base.json. `readBaseSettings`
 * reads them from the tokens, `applyBaseSettings` writes them back. The
 * values follow the conventions of Start (rem, `calc()` for max = min ×
 * factor), so reading Start and writing it back gives Start byte for byte,
 * and an export that changes only the fonts changes only the font tokens.
 */

export interface BaseSettings {
  typography: TypographyConfig;
  viewport: FluidViewport;
  space: SpaceConfig;
}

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
  settings: Partial<BaseSettings>
): Map<string, string> {
  const values = new Map<string, string>();
  const { typography, viewport, space } = settings;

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
  return values;
}

/**
 * Writes settings into a base.json. Only `$value` changes, and only of the
 * parts that are given: without `typography` the font tokens stay as they
 * are. Key order, `$type` and `$description` stay. Throws when a token is
 * missing from the template.
 */
export function applyBaseSettings<T>(
  template: T,
  settings: Partial<BaseSettings>
): T {
  // The template is JSON, so a JSON round trip is a complete deep copy.
  const result = JSON.parse(JSON.stringify(template)) as T;
  for (const [path, tokenValue] of baseTokenValues(settings)) {
    tokenAt(result, path).$value = tokenValue;
  }
  return result;
}
