import { describe, it, expect } from 'vitest';
import {
  LOCK_ROLES,
  buildColorGroup,
  checkLock,
  suggestLockColor,
} from './palette.ts';
import type { LockRole, PaletteOptions } from './palette.ts';
import {
  apcaContrast,
  clampToSRGB,
  oklchToCss,
  oklchToHex,
  parseToOklch,
} from './oklch.ts';
import { generateColorTokens, validateThemeConfig } from './theme.ts';
import type { ThemeConfig } from './theme.ts';
import type { ColorGroup, ColorMode, OklchColor } from './types.ts';

function color(input: string): OklchColor {
  const parsed = parseToOklch(input);
  if (!parsed) throw new Error(`Geen kleur: ${input}`);
  return parsed;
}

/** WCAG 2 contrast of two `#rrggbb` values, independent of the engine. */
function contrast(hexA: string, hexB: string): number {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((start) => {
      const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
      return channel <= 0.04045
        ? channel / 12.92
        : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(hexA), luminance(hexB)].sort(
    (a, b) => b - a
  );
  return (light + 0.05) / (dark + 0.05);
}

/** The value as the oklch() export writes it, back to hex. */
function exported(c: OklchColor): string {
  return oklchToHex(color(oklchToCss(c)));
}

/** Every contrast rule of a group, checked on the exported values. */
function contrastFailures(group: ColorGroup): string[] {
  const all = { ...group.tokens, ...group.inverseTokens } as Record<
    string,
    { oklch: OklchColor }
  >;
  const failures: string[] = [];
  const check = (fg: string, bg: string, min: number) => {
    const ratio = contrast(exported(all[fg].oklch), exported(all[bg].oklch));
    if (ratio < min) failures.push(`${fg} op ${bg}: ${ratio.toFixed(2)}`);
  };
  // On bg-hover and bg-active, color-hover and color-active take over.
  for (const bg of ['bg-default', 'bg-subtle', 'bg-document']) {
    check('color-default', bg, 4.5);
  }
  check('color-hover', 'bg-hover', 4.5);
  check('color-active', 'bg-active', 4.5);
  check('color-subtle', 'bg-subtle', 4.5);
  check('color-document', 'bg-subtle', 4.5);
  check('border-default', 'bg-default', 3);
  check('border-hover', 'bg-hover', 3);
  check('border-active', 'bg-active', 3);
  for (const text of ['inverse-color-default', 'inverse-color-subtle']) {
    for (const bg of [
      'document',
      'elevated',
      'subtle',
      'default',
      'hover',
      'active',
    ]) {
      check(text, `inverse-bg-${bg}`, 4.5);
    }
  }
  check('inverse-border-default', 'inverse-bg-default', 3);
  check('inverse-border-hover', 'inverse-bg-hover', 3);
  check('inverse-border-active', 'inverse-bg-active', 3);
  return failures;
}

function group(
  base: string,
  mode: ColorMode,
  options: PaletteOptions = {},
  intensity = 1
): ColorGroup {
  return buildColorGroup('g', 'g', base, color(base), mode, intensity, options);
}

describe('apcaContrast', () => {
  it('volgt de APCA-W3-waarden voor zwart en wit', () => {
    expect(apcaContrast(color('#000000'), color('#ffffff'))).toBeCloseTo(
      106.04,
      1
    );
    expect(apcaContrast(color('#ffffff'), color('#000000'))).toBeCloseTo(
      -107.88,
      1
    );
    expect(apcaContrast(color('#777777'), color('#777777'))).toBe(0);
  });
});

describe('vastzetten', () => {
  it('kan een donkere huisstijlkleur op alle drie de rollen tegelijk zetten', () => {
    for (const role of LOCK_ROLES) {
      expect(checkLock(color('#0057b0'), role, 1).ok, role).toBe(true);
    }
    const locked = group('#0057b0', 'light', { lock: [...LOCK_ROLES] });
    const exact = oklchToCss(clampToSRGB(color('#0057b0')));
    expect(oklchToCss(locked.tokens['color-default'].oklch)).toBe(exact);
    expect(oklchToCss(locked.tokens['border-default'].oklch)).toBe(exact);
    expect(oklchToCss(locked.inverseTokens['inverse-bg-default'].oklch)).toBe(
      exact
    );
    expect(contrastFailures(locked)).toEqual([]);
  });

  it('leidt hover en active af van de vastgezette waarde, met hun eigen eisen', () => {
    const locked = group('#0057b0', 'light', { lock: ['color-default'] });
    const l = (step: 'color-default' | 'color-hover' | 'color-active') =>
      locked.tokens[step].oklch.l;
    expect(l('color-hover')).toBeLessThan(l('color-default'));
    expect(l('color-active')).toBeLessThan(l('color-hover'));
    expect(contrastFailures(locked)).toEqual([]);
  });

  it('puts one lighter version of the brand color on every locked role in dark mode', () => {
    const base = clampToSRGB(color('#0057b0'));
    const locked = group('#0057b0', 'dark', { lock: [...LOCK_ROLES] });
    const value = oklchToCss(locked.tokens['color-default'].oklch);
    expect(oklchToCss(locked.tokens['border-default'].oklch)).toBe(value);
    expect(oklchToCss(locked.inverseTokens['inverse-bg-default'].oklch)).toBe(
      value
    );
    // Same hue and chroma in OKLCH, only lighter.
    const { oklch } = locked.tokens['color-default'];
    expect(oklch.l).toBeGreaterThan(base.l);
    expect(oklch.h).toBeCloseTo(base.h ?? 0, 0);
    expect(oklch.c).toBeCloseTo(base.c, 2);
    expect(contrastFailures(locked)).toEqual([]);
  });

  it('makes the dark brand color no lighter than its strictest locked role needs', () => {
    const l = (lock: LockRole[]) =>
      group('#0057b0', 'dark', { lock }).tokens['border-default'].oklch.l;
    // A border needs 3:1, text 4.5:1: locked together, the border gets the
    // lighter text color.
    expect(l(['border-default'])).toBeLessThan(
      l(['border-default', 'color-default'])
    );
    // One step darker no longer reaches 3:1 on bg-default.
    const dark = group('#0057b0', 'dark', { lock: ['border-default'] });
    const darker = {
      ...dark.tokens['border-default'].oklch,
      l: l(['border-default']) - 0.005,
    };
    expect(
      contrast(exported(darker), exported(dark.tokens['bg-default'].oklch))
    ).toBeLessThan(3);
  });

  it('uses a brand color that already passes in dark mode as is', () => {
    const light = '#7fb8ff';
    const locked = group(light, 'dark', { lock: ['color-default'] });
    expect(oklchToCss(locked.tokens['color-default'].oklch)).toBe(
      oklchToCss(clampToSRGB(color(light)))
    );
  });

  it('leaves unlocked roles in dark mode as they were', () => {
    const plain = group('#0057b0', 'dark');
    const locked = group('#0057b0', 'dark', { lock: ['border-default'] });
    expect(locked.tokens['color-default']).toEqual(
      plain.tokens['color-default']
    );
    expect(locked.inverseTokens).toEqual(plain.inverseTokens);
  });

  it('weigert een te lichte kleur en geeft per rol de eis en de gehaalde ratio', () => {
    const yellow = color('#ffdd00');
    for (const role of LOCK_ROLES) {
      const check = checkLock(yellow, role, 1);
      expect(check.ok, role).toBe(false);
      for (const item of check.requirements) {
        expect(item.ratio).toBeGreaterThan(0);
        expect(item.required).toBeGreaterThanOrEqual(3);
        expect(typeof item.apca).toBe('number');
      }
    }
    expect(checkLock(yellow, 'color-default', 1).requirements).toEqual([
      expect.objectContaining({
        label: 'op bg-default',
        required: 4.5,
        pass: false,
      }),
    ]);
  });

  it.each(LOCK_ROLES)(
    'stelt voor %s de dichtstbijzijnde kleur voor die wel voldoet',
    (role: LockRole) => {
      const suggestion = suggestLockColor(color('#ffdd00'), role, 1);
      expect(suggestion).toMatch(/^#[0-9a-f]{6}$/);
      expect(checkLock(color(suggestion!), role, 1).ok).toBe(true);
      // Darker, same hue family.
      expect(color(suggestion!).l).toBeLessThan(color('#ffdd00').l);
    }
  );

  it('stelt de kleur zelf voor als die al voldoet', () => {
    expect(suggestLockColor(color('#0057b0'), 'color-default', 1)).toBe(
      '#0057b0'
    );
  });
});

describe('curves', () => {
  it('verschuift de tint naar de donkere stappen toe', () => {
    const shifted = group('#e8c400', 'light', { curves: { hueShift: -30 } });
    const plain = group('#e8c400', 'light');
    const hue = (g: ColorGroup, step: 'bg-document' | 'color-document') =>
      g.tokens[step].oklch.h;
    expect(hue(shifted, 'bg-document')).toBeCloseTo(
      hue(plain, 'bg-document'),
      0
    );
    expect(hue(shifted, 'color-document')).toBeLessThan(
      hue(plain, 'color-document') - 15
    );
  });

  it('vermenigvuldigt de chroma van de groep', () => {
    const base = '#0057b0';
    const double = group(base, 'light', { curves: { chroma: 2 } });
    const plain = group(base, 'light');
    expect(double.tokens['bg-default'].oklch.c).toBeCloseTo(
      plain.tokens['bg-default'].oklch.c * 2,
      2
    );
  });

  it('gebruikt de lichtheid van de groep alleen als die losgekoppeld is', () => {
    const curves = { lightness: -0.05 };
    const linked = group('#0057b0', 'light', { curves });
    const unlinked = group('#0057b0', 'light', {
      curves,
      linkedLightness: false,
    });
    const plain = group('#0057b0', 'light');
    expect(linked).toEqual(plain);
    expect(unlinked.tokens['bg-default'].oklch.l).toBeCloseTo(0.865, 3);
  });
});

describe('validateThemeConfig met opties', () => {
  const config = (groups: ThemeConfig['colors']['groups']): ThemeConfig => ({
    colors: { intensity: 1, groups },
  });

  it('keurt vastzetten en curves binnen de grenzen goed', () => {
    expect(
      validateThemeConfig(
        config({
          brand: {
            base: '#0057b0',
            lock: ['color-default', 'inverse-bg-default'],
            linkedLightness: false,
            curves: { lightness: 0.05, chroma: 1.5, hueShift: -20 },
          },
        })
      )
    ).toEqual([]);
  });

  it('weigert wat de export een contrastfout zou geven of niet bestaat', () => {
    expect(
      validateThemeConfig(
        config({
          a: { base: '#ffdd00', lock: ['color-default'] },
          b: { base: '#0057b0', lock: ['bg-default' as LockRole] },
          c: { base: '#0057b0', curves: { lightness: 0.05 } },
          d: { base: '#0057b0', curves: { chroma: 3 } },
          e: { base: '#0057b0', curves: { glans: 1 } as never },
          f: { alias: 'b', lock: [] } as never,
        })
      )
    ).toEqual([
      'a: #ffdd00 haalt de contrasteis van color-default niet en kan daar niet op vastgezet worden',
      'b: `lock` is een lijst met color-default, border-default, inverse-bg-default, elk hooguit één keer',
      'c: curves.lightness werkt alleen met `linkedLightness: false`',
      'd: curves.chroma moet een getal van 0.3 tot en met 2 zijn',
      'e: onbekende curve "glans"',
      'f: een verwijzing heeft alleen `alias`, niets anders',
    ]);
  });
});

describe('geen enkele instelling levert een contrastfout op', () => {
  const BASES = [
    '#0057b0',
    '#595959',
    '#b70000',
    '#19923f',
    '#d97600',
    '#ffdd00',
    '#7c3aed',
    '#00ffff',
    '#ff00ff',
    '#101020',
    '#f0f0ff',
    '#e6194b',
  ];
  const CURVES: PaletteOptions[] = [
    {},
    { linkedLightness: false, curves: { lightness: 0.1 } },
    { linkedLightness: false, curves: { lightness: -0.1 } },
    { curves: { chroma: 2, hueShift: 60 } },
    { curves: { chroma: 0.3, hueShift: -60 } },
  ];

  it.each(BASES)(
    '%s: met elke curve, intensiteit en elke mogelijke vastzetting',
    (base) => {
      for (const options of CURVES) {
        for (const intensity of [0.3, 1, 2]) {
          const lock = LOCK_ROLES.filter(
            (role) => checkLock(color(base), role, intensity, options).ok
          );
          for (const mode of ['light', 'dark'] as const) {
            const label = `${mode} ${intensity}× ${JSON.stringify(options)} lock=${lock}`;
            expect(
              contrastFailures(
                group(base, mode, { ...options, lock }, intensity)
              ),
              label
            ).toEqual([]);
          }
        }
      }
    }
  );

  it('de export van een geldige config heeft geen contrastfouten', () => {
    const themeConfig: ThemeConfig = {
      colors: {
        intensity: 1.4,
        groups: {
          brand: {
            base: '#0057b0',
            lock: ['color-default', 'border-default', 'inverse-bg-default'],
            curves: { hueShift: 20 },
          },
          sun: {
            base: '#ffdd00',
            linkedLightness: false,
            curves: { lightness: -0.05, chroma: 1.2, hueShift: -40 },
          },
          info: { alias: 'brand' },
        },
      },
    };
    expect(validateThemeConfig(themeConfig)).toEqual([]);
    for (const mode of ['light', 'dark'] as const) {
      const values = generateColorTokens(themeConfig, mode);
      expect(values.info['bg-default']).toBe('{dsn.color.brand.bg-default}');
      expect(values['info-inverse']['bg-default']).toBe(
        '{dsn.color.brand-inverse.bg-default}'
      );
      // Rebuild the groups from the exported strings and check every rule.
      for (const name of ['brand', 'sun']) {
        const tokens = Object.fromEntries(
          Object.entries(values[name]).map(([step, value]) => [
            step,
            { oklch: color(value) },
          ])
        );
        const inverseTokens = Object.fromEntries(
          Object.entries(values[`${name}-inverse`]).map(([step, value]) => [
            `inverse-${step}`,
            { oklch: color(value) },
          ])
        );
        expect(
          contrastFailures({ tokens, inverseTokens } as unknown as ColorGroup),
          `${mode} ${name}`
        ).toEqual([]);
      }
    }
  });
});
