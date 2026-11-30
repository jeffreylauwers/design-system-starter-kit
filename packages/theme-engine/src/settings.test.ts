import { describe, it, expect } from 'vitest';
import {
  applyBaseSettings,
  applyColorSettings,
  baseTokenValues,
  colorSettingValues,
  readThemeSettings,
} from './base.ts';
import {
  RADIUS_PRESETS,
  radiiFromBase,
  shadowColors,
  shadowValue,
  validateShadow,
  validateShape,
} from './shape.ts';
import {
  isEasing,
  parseBezier,
  validateFocusShape,
  validateMotion,
  validatePointerTarget,
} from './interaction.ts';
import {
  focusSurfaces,
  shadowTintColor,
  validateThemeConfig,
} from './theme.ts';
import type { ThemeConfig } from './theme.ts';
// Start's files, read the way the configurator reads them.
import startBase from '../../design-tokens/src/tokens/themes/start/base.json';
import startLight from '../../design-tokens/src/tokens/themes/start/colors-light.json';
import startDark from '../../design-tokens/src/tokens/themes/start/colors-dark.json';
import startConfig from '../../design-tokens/src/tokens/themes/start/theme.config.json';

const COLORS = { light: startLight, dark: startDark };
const START = readThemeSettings(startBase, COLORS);
const CONFIG = startConfig as ThemeConfig;

function copy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/** As a string, so key order counts too. */
const same = (a: unknown, b: unknown) =>
  expect(JSON.stringify(a, null, 2)).toBe(JSON.stringify(b, null, 2));

describe('readThemeSettings', () => {
  it('leest vorm, schaduw, focus, beweging en klikdoel van Start', () => {
    expect(START.shape).toEqual({
      radius: { sm: 4, md: 8, lg: 16 },
      formControlRadius: 'square',
      borderWidth: { thin: 1, medium: 2, thick: 4 },
    });
    expect(START.shadow).toEqual({ intensity: 1, distance: 1, blur: 1 });
    expect(START.focus).toEqual({
      background: '#ffdd00',
      text: '#0b0c0c',
      outline: { light: '#0b0c0c', dark: '#f4f4f4' },
      inverseOutline: { light: '#ffffff', dark: '#0b0c0c' },
      style: 'dashed',
      width: 2,
      offset: 0,
    });
    expect(START.motion.durations).toEqual({
      fast: 100,
      normal: 200,
      slow: 350,
      slower: 500,
    });
    expect(START.motion.easings.default).toBe(
      'cubic-bezier(0.25, 0.1, 0.25, 1)'
    );
    expect(START.pointerTarget).toBe(48);
  });

  it('weigert een schaduw die niet de vorm van Start heeft', () => {
    const base = copy(startBase) as {
      dsn: { 'box-shadow': Record<string, { $value: string }> };
    };
    base.dsn['box-shadow'].lg.$value = '0 4px 8px 0 black';
    expect(() => readThemeSettings(base, COLORS)).toThrow(
      'niet de drie lagen van Start'
    );
  });
});

describe('applyBaseSettings en applyColorSettings', () => {
  it('geven met de instellingen van Start precies de bestanden van Start', () => {
    same(applyBaseSettings(startBase, START), startBase);
    for (const mode of ['light', 'dark'] as const) {
      same(applyColorSettings(COLORS[mode], mode, START), COLORS[mode]);
    }
  });

  it('schrijven vorm, schaduw, focus, beweging en klikdoel', () => {
    const values = baseTokenValues({
      shape: {
        radius: radiiFromBase(4),
        formControlRadius: 'sm',
        borderWidth: { thin: 2, medium: 3, thick: 6 },
      },
      shadow: { intensity: 1, distance: 1.5, blur: 2 },
      focus: { ...START.focus, style: 'solid', width: 3, offset: 2 },
      motion: {
        durations: { fast: 80, normal: 160, slow: 300, slower: 450 },
        easings: { ...START.motion.easings, enter: 'linear' },
      },
      pointerTarget: 56,
    });
    expect(values.get('dsn.border.radius.sm')).toBe('2px');
    expect(values.get('dsn.border.radius.lg')).toBe('8px');
    expect(values.get('dsn.border.width.thick')).toBe('6px');
    expect(values.get('dsn.form-control.border-radius')).toBe(
      '{dsn.border.radius.sm}'
    );
    expect(values.get('dsn.box-shadow.md')).toBe(
      '0 3px 8px 0 {dsn.color.shadow.direct}, 0 12px 32px 0 {dsn.color.shadow.ambient}, 0 0 0 1px {dsn.color.shadow.highlight}'
    );
    expect(values.get('dsn.focus.outline-style')).toBe('solid');
    expect(values.get('dsn.focus.outline-offset')).toBe('2px');
    expect(values.get('dsn.transition.duration.fast')).toBe('80ms');
    expect(values.get('dsn.transition.easing.enter')).toBe('linear');
    expect(values.get('dsn.pointer-target.min-inline-size')).toBe('3.5rem');
  });

  it('schrijven de schaduw- en focuskleuren per mode', () => {
    const focus = {
      ...START.focus,
      outline: { light: '#1a1a1a', dark: '#eeeeee' },
    };
    const light = colorSettingValues(
      { shadow: { intensity: 2, distance: 1, blur: 1 }, focus },
      'light',
      'oklch(0.2 0.03 256)'
    );
    expect(light.get('dsn.color.shadow.direct')).toBe(
      'color-mix(in srgb, oklch(0.2 0.03 256) 24%, transparent)'
    );
    expect(light.get('dsn.color.shadow.highlight')).toBe('transparent');
    expect(light.get('dsn.focus.outline-color')).toBe('#1a1a1a');
    const dark = colorSettingValues({ focus }, 'dark');
    expect(dark.get('dsn.focus.outline-color')).toBe('#eeeeee');
    expect(dark.has('dsn.color.shadow.direct')).toBe(false);
  });
});

describe('schaduw', () => {
  it('houdt elke maat op drie lagen, met de highlight als laatste', () => {
    for (const size of ['sm', 'md', 'lg'] as const) {
      const layers = shadowValue(size, { distance: 2, blur: 0.5 }).split(', ');
      expect(layers).toHaveLength(3);
      expect(layers[2]).toBe('0 0 0 1px {dsn.color.shadow.highlight}');
    }
  });

  it('is in dark mode sterker, en tekent bij intensiteit 0 niets', () => {
    expect(shadowColors({ intensity: 1 }, 'dark')).toEqual({
      direct: 'color-mix(in srgb, black 60%, transparent)',
      ambient: 'color-mix(in srgb, black 40%, transparent)',
      highlight: 'color-mix(in srgb, white 8%, transparent)',
    });
    expect(shadowColors({ intensity: 3 }, 'dark').direct).toBe(
      'color-mix(in srgb, black 100%, transparent)'
    );
    expect(shadowColors({ intensity: 0 }, 'dark')).toEqual({
      direct: 'transparent',
      ambient: 'transparent',
      highlight: 'transparent',
    });
  });

  it('tint met de donkerste tekstkleur van een groep, ook als die verwijst', () => {
    const tinted = { ...CONFIG, shadow: { ...START.shadow, tint: 'info' } };
    expect(shadowTintColor(tinted)).toMatch(/^oklch\(0\.\d+ /);
    expect(shadowTintColor(tinted)).toBe(
      shadowTintColor({
        ...tinted,
        shadow: { ...START.shadow, tint: 'accent-1' },
      })
    );
    expect(shadowTintColor(CONFIG)).toBeUndefined();
  });
});

describe('focus', () => {
  it('vergelijkt met de pagina en een inverse vlak van het thema', () => {
    const surfaces = focusSurfaces(CONFIG);
    expect(surfaces.light.page.l).toBeGreaterThan(0.9);
    expect(surfaces.dark.page.l).toBeLessThan(0.3);
    expect(surfaces.light.inverse.l).toBeLessThan(0.5);
  });

  it('keurt de focus van Start goed, en weigert te weinig contrast', () => {
    expect(validateThemeConfig({ ...CONFIG, focus: START.focus })).toEqual([]);
    const errors = validateThemeConfig({
      ...CONFIG,
      focus: {
        ...START.focus,
        text: '#888888',
        outline: { light: '#dddddd', dark: '#f4f4f4' },
      },
    });
    expect(errors).toHaveLength(2);
    expect(errors[0]).toMatch(
      /^focus: Tekst op de focusachtergrond haalt 4.5:1 niet/
    );
    expect(errors[1]).toMatch(
      /^focus: Outline op de pagina, light haalt 3:1 niet/
    );
  });

  it('weigert een ongeldige kleur, stijl, en een outline dunner dan 2px', () => {
    expect(
      validateFocusShape({
        ...START.focus,
        background: 'geel',
        style: 'wavy',
        width: 1,
      })
    ).toEqual([
      'focus.background: "geel" is geen geldige kleur',
      'focus.style is "solid", "dashed", "dotted", "double"',
      'focus.width moet een geheel getal van 2 tot en met 6 (px) zijn',
    ]);
  });
});

describe('validatie van vorm, beweging en klikdoel', () => {
  it('keurt Start goed', () => {
    expect(validateShape(START.shape)).toEqual([]);
    expect(validateShadow(START.shadow, ['neutral'])).toEqual([]);
    expect(validateMotion(START.motion)).toEqual([]);
    expect(validatePointerTarget(START.pointerTarget)).toEqual([]);
    expect(validateThemeConfig({ ...CONFIG, ...START })).toEqual([]);
  });

  it('weigert lijndiktes die niet oplopen en een onbekende formulierradius', () => {
    expect(
      validateShape({
        ...START.shape,
        formControlRadius: 'xl',
        borderWidth: { thin: 3, medium: 2, thick: 4 },
      })
    ).toEqual([
      'shape.formControlRadius is "square", "sm", "md", "lg", "round"',
      'shape.borderWidth: thin ≤ medium ≤ thick',
    ]);
  });

  it('weigert een schaduw buiten het bereik en een onbekende tint', () => {
    expect(
      validateShadow({ intensity: 4, distance: 1, blur: 1, tint: 'brand' }, [
        'neutral',
      ])
    ).toEqual([
      'shadow.intensity moet een getal van 0 tot en met 3 zijn',
      'shadow.tint: onbekende kleurgroep "brand"',
    ]);
  });

  it('kent cubic-bezier() en linear, met x1 en x2 van 0 tot en met 1', () => {
    expect(parseBezier('cubic-bezier(0.34, 1.56, 0.64, 1)')).toEqual([
      0.34, 1.56, 0.64, 1,
    ]);
    expect(isEasing('linear')).toBe(true);
    expect(isEasing('cubic-bezier(1.2, 0, 0.2, 1)')).toBe(false);
    expect(isEasing('ease-in')).toBe(false);
  });

  it('laat het klikdoel alleen groter worden dan 3rem', () => {
    expect(validatePointerTarget(56)).toEqual([]);
    expect(validatePointerTarget(44)[0]).toMatch(/kleiner dan 3rem kan niet/);
  });

  it('heeft de presets van het issue, met Zacht als Start', () => {
    expect(RADIUS_PRESETS.map((preset) => preset.label)).toEqual([
      'Hoekig',
      'Subtiel',
      'Zacht',
      'Rond',
    ]);
    const soft = RADIUS_PRESETS.find((preset) => preset.id === 'soft');
    expect(radiiFromBase(soft?.base ?? 0)).toEqual(START.shape.radius);
  });
});
