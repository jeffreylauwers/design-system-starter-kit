import { describe, it, expect } from 'vitest';
import {
  applyBaseSettings,
  baseTokenValues,
  readBaseSettings,
} from './base.ts';
import { resolveFluid } from './fluid.ts';
import {
  FIXED_SPACE_MAX_PX,
  SPACE_CONCEPTS,
  spaceSizes,
  validateSpace,
} from './space.ts';
import type { SpaceConfig } from './space.ts';
import {
  FONT_SIZES,
  fontSizes,
  sizeAt,
  validateTypography,
  validateViewport,
} from './typography.ts';
import type { TypographyConfig } from './typography.ts';
import { validateThemeConfig } from './theme.ts';
// Start's base.json, read the way the configurator reads it.
import startBase from '../../design-tokens/src/tokens/themes/start/base.json';

const START = readBaseSettings(startBase);

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

describe('readBaseSettings', () => {
  it('leest de typografie van Start', () => {
    expect(START.typography.fonts).toEqual({
      body: { font: 'fira-sans', weight: 400, boldWeight: 700 },
      heading: { font: 'fira-sans', weight: 700 },
      monospace: { font: 'fira-mono' },
    });
    expect(START.typography.scale.type).toBe('manual');
    expect(fontSizes(START.typography.scale)).toMatchObject({
      sm: { min: 14, max: 17.5 },
      md: { min: 16, max: 20 },
      '4xl': { min: 48, max: 60 },
    });
    expect(START.typography.lineHeights).toEqual({
      sm: 1.5,
      md: 1.5,
      lg: 1.25,
      xl: 1.25,
      '2xl': 1.25,
      '3xl': 1.25,
      '4xl': 1.1,
    });
  });

  it('leest het viewportbereik en de ruimte van Start', () => {
    expect(START.viewport).toEqual({ min: 360, max: 1440 });
    expect(START.space.base).toBe(8);
    expect(START.space.growth).toBe(1.25);
    expect(START.space.multipliers.block).toMatchObject({
      '2xs': 0.125,
      md: 1,
      '6xl': 8,
    });
    expect(START.space.multipliers.column['6xl']).toBe(20);
    expect(Object.keys(START.space.multipliers.text)).toHaveLength(9);
  });

  it('weigert een font buiten de lijst en een groei die per maat verschilt', () => {
    const base = copy(startBase) as {
      dsn: {
        text: { 'font-family': { default: { $value: string } } };
        space: { row: { max: Record<string, { $value: string }> } };
      };
    };
    base.dsn.text['font-family'].default.$value = 'Comic Neue, sans-serif';
    expect(() => readBaseSettings(base)).toThrow('staat niet in de fontlijst');

    const space = copy(startBase) as typeof base;
    space.dsn.space.row.max.md.$value = 'calc(0.5rem * 1 * 1.5)';
    expect(() => readBaseSettings(space)).toThrow('groeifactor verschilt');
  });
});

describe('applyBaseSettings', () => {
  it('geeft met de instellingen van Start precies base.json van Start', () => {
    // As a string, so key order counts too. The configurator's export test
    // compares the file itself.
    const written = applyBaseSettings(startBase, START);
    expect(JSON.stringify(written, null, 2)).toBe(
      JSON.stringify(startBase, null, 2)
    );
  });

  it('laat delen zonder instellingen ongemoeid', () => {
    expect(applyBaseSettings(startBase, {})).toEqual(startBase);
    const typography = copy(START.typography);
    typography.fonts.body.font = 'inter';
    const written = applyBaseSettings(startBase, { typography }) as {
      dsn: Record<string, unknown>;
    };
    const original = startBase as { dsn: Record<string, unknown> };
    expect(written.dsn.space).toEqual(original.dsn.space);
    expect(written.dsn.viewport).toEqual(original.dsn.viewport);
  });

  it('laat het sjabloon zelf ongemoeid', () => {
    const template = copy(startBase);
    const settings = copy(START);
    settings.viewport = { min: 320, max: 1280 };
    applyBaseSettings(template, settings);
    expect(template).toEqual(startBase);
  });

  it('schrijft fonts, een modulaire schaal en ruimte zoals de build ze leest', () => {
    const typography: TypographyConfig = {
      fonts: {
        body: { font: 'source-sans-3', weight: 300, boldWeight: 600 },
        heading: { font: 'lora', weight: 700 },
        monospace: { font: 'jetbrains-mono' },
      },
      scale: {
        type: 'modular',
        min: { base: 16, ratio: 1.2 },
        max: { base: 18, ratio: 1.25 },
      },
      lineHeights: { ...START.typography.lineHeights, md: 1.6 },
    };
    const values = baseTokenValues({
      typography,
      space: { ...START.space, base: 4, growth: 1.5 },
    });
    expect(values.get('dsn.text.font-family.default')).toBe(
      "'Source Sans 3', sans-serif"
    );
    expect(values.get('dsn.heading.font-family')).toBe('Lora, serif');
    expect(values.get('dsn.text.font-weight.default')).toBe('300');
    expect(values.get('dsn.text.font-weight.bold')).toBe('600');
    expect(values.get('dsn.text.line-height.md')).toBe('1.6');
    // 16 / 1.2 = 13.333px = 0.83333rem
    expect(values.get('dsn.text.font-size.min.sm')).toBe('0.83333rem');
    // Een modulaire schaal schrijft elke maat als waarde.
    expect(values.get('dsn.text.font-size.max.md')).toBe('1.125rem');
    expect(values.get('dsn.text.font-size.max.lg')).toBe('1.40625rem');
    expect(values.get('dsn.space.base')).toBe('0.25rem');
    expect(values.get('dsn.space.block.min.md')).toBe('calc(0.25rem * 1)');
    expect(values.get('dsn.space.block.max.md')).toBe(
      'calc(0.25rem * 1 * 1.5)'
    );
    // 4px × 0.25 = 1px: groeit niet mee.
    expect(values.get('dsn.space.block.max.xs')).toBe('calc(0.25rem * 0.25)');
  });

  it('schrijft bij een handmatige schaal max als min × factor waar dat precies kan', () => {
    const typography = copy(START.typography);
    if (typography.scale.type !== 'manual') throw new Error('handmatig');
    typography.scale.sizes.lg = { min: 20, max: 26 };
    typography.scale.sizes.xl = { min: 24, max: 31 };
    typography.scale.sizes['2xl'] = { min: 32, max: 32 };
    const values = baseTokenValues({ typography });
    expect(values.get('dsn.text.font-size.max.lg')).toBe('calc(1.25rem * 1.3)');
    // 31 / 24 = 1,291666…: geen korte factor.
    expect(values.get('dsn.text.font-size.max.xl')).toBe('1.9375rem');
    expect(values.get('dsn.text.font-size.max.2xl')).toBe('2rem');
  });

  it('weigert een sjabloon zonder de tokens', () => {
    expect(() =>
      applyBaseSettings({ dsn: {} }, { viewport: { min: 320, max: 1280 } })
    ).toThrow('dsn.viewport.min-inline-size ontbreekt');
  });
});

describe('fontSizes', () => {
  it('rekent een modulaire schaal per stap uit, md is de basis', () => {
    const sizes = fontSizes({
      type: 'modular',
      min: { base: 16, ratio: 1.25 },
      max: { base: 20, ratio: 1.5 },
    });
    expect(sizes.md).toEqual({ min: 16, max: 20 });
    expect(sizes.sm).toEqual({ min: 12.8, max: 13.33328 });
    expect(sizes.lg).toEqual({ min: 20, max: 30 });
    expect(sizes['4xl'].min).toBeCloseTo(16 * 1.25 ** 5, 3);
  });

  it('geeft dezelfde clamp() als de build voor de geschreven waarden', () => {
    const values = baseTokenValues({ typography: START.typography });
    const sizes = fontSizes(START.typography.scale);
    for (const size of FONT_SIZES) {
      const clamp = resolveFluid(
        `fluid(${values.get(`dsn.text.font-size.min.${size}`)}, ${values.get(`dsn.text.font-size.max.${size}`)})`,
        START.viewport
      );
      expect(clamp).toContain(`${sizes[size].min / 16}rem`);
    }
  });
});

describe('sizeAt', () => {
  it('volgt de lijn tussen min en max, en staat daarbuiten vast', () => {
    const range = { min: 16, max: 20 };
    const viewport = { min: 360, max: 1440 };
    expect(sizeAt(range, viewport, 320)).toBe(16);
    expect(sizeAt(range, viewport, 900)).toBe(18);
    expect(sizeAt(range, viewport, 1920)).toBe(20);
  });
});

describe('spaceSizes', () => {
  it('houdt maten tot en met 2px vast, de rest groeit met de groeifactor', () => {
    const sizes = spaceSizes(START.space, 'block');
    expect(sizes['2xs']).toEqual({ min: 1, max: 1 });
    expect(sizes.xs).toEqual({
      min: FIXED_SPACE_MAX_PX,
      max: FIXED_SPACE_MAX_PX,
    });
    expect(sizes.md).toEqual({ min: 8, max: 10 });
    expect(spaceSizes({ ...START.space, growth: 1 }, 'block').md).toEqual({
      min: 8,
      max: 8,
    });
  });
});

describe('validatie', () => {
  it('keurt de instellingen van Start goed', () => {
    expect(validateTypography(START.typography)).toEqual([]);
    expect(validateViewport(START.viewport)).toEqual([]);
    expect(validateSpace(START.space)).toEqual([]);
    expect(
      validateThemeConfig({
        colors: { intensity: 1, groups: { neutral: { base: '#595959' } } },
        ...START,
      })
    ).toEqual([]);
  });

  it('weigert een gewicht dat de font niet heeft, en een onbekende font', () => {
    const typography = copy(START.typography);
    typography.fonts.body.weight = 300;
    typography.fonts.monospace.font = 'courier';
    typography.fonts.heading = { font: 'atkinson-hyperlegible', weight: 600 };
    expect(validateTypography(typography)).toEqual([
      'typography.fonts.heading.weight: Atkinson Hyperlegible heeft gewicht 600 niet, wel 400, 700',
      'typography.fonts.monospace.font: "courier" staat niet in de fontlijst',
    ]);
    // Fira Sans heeft 300 wel.
  });

  it('weigert maten, ratio en regelhoogte buiten het bereik', () => {
    const manual = copy(START.typography);
    if (manual.scale.type !== 'manual') throw new Error('handmatig verwacht');
    manual.scale.sizes.sm.min = 4;
    manual.lineHeights.md = 0.9;
    expect(validateTypography(manual)).toEqual([
      'typography.scale.sizes.sm.min moet een getal van 8 tot en met 160 (px) zijn',
      'typography.lineHeights.md moet een getal van 1 tot en met 3 zijn',
    ]);

    const modular = copy(START.typography);
    modular.scale = {
      type: 'modular',
      min: { base: 16, ratio: 2.5 },
      max: { base: 40, ratio: 2 },
    };
    const errors = validateTypography(modular);
    expect(errors).toEqual([
      'typography.scale.min.ratio moet een getal van 1 tot en met 2 zijn',
    ]);
    modular.scale.min.ratio = 2;
    expect(validateTypography(modular)).toContain(
      'typography.scale: 4xl wordt 512px bij min; houd elke maat tussen 8 en 160px'
    );
  });

  it('weigert ontbrekende en onbekende sleutels', () => {
    const typography = copy(START.typography) as unknown as Record<
      string,
      unknown
    >;
    delete typography.lineHeights;
    typography.letterSpacing = 0;
    expect(validateTypography(typography)).toEqual([
      'typography: `lineHeights` ontbreekt',
      'typography: onbekend: `letterSpacing`',
    ]);
    expect(
      validateThemeConfig({
        colors: { intensity: 1, groups: {} },
        typograhpy: {},
      })
    ).toEqual([
      'onbekend: `typograhpy`; een themaconfig heeft `name`, `colors`, `typography`, `viewport`, `space`, `shape`, `shadow`, `focus`, `motion`, `pointerTarget`',
    ]);
  });

  it('weigert een viewport waarvan min niet kleiner is dan max', () => {
    expect(validateViewport({ min: 1440, max: 1440 })).toEqual([
      'viewport.min moet kleiner zijn dan viewport.max',
    ]);
    expect(validateViewport({ min: 360.5, max: 1440 })).toEqual([
      'viewport.min moet een geheel getal van 240 tot en met 3840 (px) zijn',
    ]);
  });

  it('weigert een ruimteschaal met ontbrekende maten of waarden buiten het bereik', () => {
    const space = copy(START.space) as SpaceConfig;
    space.growth = 3;
    delete (space.multipliers.text as Record<string, number>)['3xs'];
    space.multipliers.row.md = -1;
    expect(validateSpace(space)).toEqual([
      'space.growth moet een getal van 1 tot en met 2 zijn',
      'space.multipliers.text: `3xs` ontbreekt',
      'space.multipliers.row.md moet een getal van 0 tot en met 100 zijn',
    ]);
    expect(SPACE_CONCEPTS).toEqual([
      'block',
      'inline',
      'text',
      'column',
      'row',
    ]);
  });
});
