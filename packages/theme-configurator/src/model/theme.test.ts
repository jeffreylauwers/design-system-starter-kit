import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { TOKEN_STEPS } from '@dsn-starter-kit/theme-engine';
import {
  aliasTargets,
  followedSource,
  themeSettings,
  changedTokens,
  defaultConfig,
  exportTheme,
  groupNameProblem,
  groupViews,
  resolveTheme,
  sanitizeSettings,
  withoutStartSettings,
} from './theme';
import type { Density, ThemeConfig } from './theme';

const DESIGN_TOKENS = path.resolve(__dirname, '../../../design-tokens');
const START_DIR = path.join(DESIGN_TOKENS, 'src/tokens/themes/start');
const MODES = ['light', 'dark'] as const;
const DENSITIES: Density[] = ['default', 'information-dense'];
const COMBINATIONS = MODES.flatMap((mode) =>
  DENSITIES.map((density) => [mode, density] as const)
);

/** Start with other fonts: Inter for text, Lora for headings. */
function withFonts(): ThemeConfig {
  const config = defaultConfig();
  const typography = structuredClone(themeSettings(config).typography);
  typography.fonts.body = { font: 'inter', weight: 400, boldWeight: 600 };
  typography.fonts.heading = { font: 'lora', weight: 700 };
  return { ...config, typography };
}

function withGroups(
  groups: ThemeConfig['colors']['groups'],
  config = defaultConfig()
): ThemeConfig {
  return {
    ...config,
    colors: {
      ...config.colors,
      groups: { ...config.colors.groups, ...groups },
    },
  };
}

type ColorJson = { dsn: { color: Record<string, unknown> } & object };

describe('exportTheme', () => {
  it('geeft met de standaardconfig precies de bestanden van Start', () => {
    const files = exportTheme(defaultConfig());
    for (const [file, content] of Object.entries(files)) {
      expect(content, file).toBe(
        fs.readFileSync(path.join(START_DIR, file), 'utf-8')
      );
    }
  });

  it('verandert alleen de kleurgroepen als een basiskleur verandert', () => {
    const config = withGroups({ 'accent-1': { base: '#7c3aed' } });
    const files = exportTheme(config);
    const start = exportTheme(defaultConfig());

    expect(files['base.json']).toBe(start['base.json']);
    for (const mode of MODES) {
      const file = `colors-${mode}.json` as const;
      const exported = JSON.parse(files[file]) as ColorJson;
      const original = JSON.parse(start[file]) as ColorJson;
      expect(exported.dsn.color['accent-1']).not.toEqual(
        original.dsn.color['accent-1']
      );
      // A reference stays a reference.
      expect(exported.dsn.color['accent-2']).toEqual(
        original.dsn.color['accent-2']
      );
      // Tokens without a control pass through unchanged.
      const { color: exportedColor, ...exportedRest } = exported.dsn;
      const { color: originalColor, ...originalRest } = original.dsn;
      expect(exportedRest).toEqual(originalRest);
      expect(exportedColor.shadow).toEqual(originalColor.shadow);
      expect(exportedColor.transparent).toEqual(originalColor.transparent);
    }
    expect(JSON.parse(files['theme.config.json'])).toEqual(config);
  });

  it('vult base.json van Start in met typografie, viewport en ruimte', () => {
    const config = withFonts();
    config.viewport = { min: 320, max: 1280 };
    config.space = { ...themeSettings(config).space, base: 6 };
    const files = exportTheme(config);
    const base = JSON.parse(files['base.json']) as {
      dsn: {
        text: Record<string, Record<string, { $value: string }>>;
        heading: Record<string, { $value: string; $description: string }>;
        viewport: Record<string, { $value: string }>;
        space: Record<string, { $value: string }>;
      };
    };
    expect(base.dsn.text['font-family'].default.$value).toBe(
      'Inter, sans-serif'
    );
    expect(base.dsn.text['font-weight'].bold.$value).toBe('600');
    expect(base.dsn.heading['font-family'].$value).toBe('Lora, serif');
    expect(base.dsn.heading['font-family'].$description).toBeTruthy();
    expect(base.dsn.viewport['min-inline-size'].$value).toBe('320px');
    expect(base.dsn.space.base.$value).toBe('0.375rem');
    // Colours and the rest of base.json stay Start's.
    const start = exportTheme(defaultConfig());
    expect(files['colors-light.json']).toBe(start['colors-light.json']);
    expect(JSON.parse(files['theme.config.json'])).toEqual(config);
  });

  it('zet een eigen groep na de laatste groep van Start, en de inverse groep na de laatste inverse groep', () => {
    const files = exportTheme(withGroups({ brand: { base: '#e6194b' } }));
    const color = (JSON.parse(files['colors-light.json']) as ColorJson).dsn
      .color;
    const names = Object.keys(color);
    expect(names.indexOf('brand')).toBe(names.indexOf('warning') + 1);
    expect(names.indexOf('brand-inverse')).toBe(
      names.indexOf('warning-inverse') + 1
    );
    const brand = color.brand as Record<string, Record<string, string>>;
    expect(Object.keys(brand)).toEqual(TOKEN_STEPS);
    expect(brand['bg-default'].$type).toBe('color');
    expect(brand['bg-default'].$value).toMatch(/^oklch\(/);
    expect(brand['bg-default']).not.toHaveProperty('$description');
  });
});

describe('resolveTheme', () => {
  const docs = JSON.parse(
    fs.readFileSync(
      path.join(DESIGN_TOKENS, 'dist/json/token-docs.json'),
      'utf-8'
    )
  ) as { tokens: { name: string; component: string | null }[] };
  const semantic = docs.tokens
    .filter((token) => token.component === null)
    .map((token) => token.name);

  /** The custom properties in the :root block of the built CSS. */
  function builtTokens(mode: string, density: Density): Map<string, string> {
    const css = fs.readFileSync(
      path.join(DESIGN_TOKENS, `dist/css/start-${mode}-${density}.css`),
      'utf-8'
    );
    const root = css.slice(0, css.indexOf('@media'));
    return new Map(
      [
        ...root.matchAll(/^\s*(--[\w-]+):\s*(.*?);(?:\s*\/\*\*.*\*\/)?\s*$/gm),
      ].map((match) => [match[1], match[2]])
    );
  }

  it.each(COMBINATIONS)(
    'geeft met de standaardconfig dezelfde waarden als de token-build (%s, %s)',
    (mode, density) => {
      const built = builtTokens(mode, density);
      const resolved = resolveTheme(defaultConfig(), mode, density);
      // Every semantic token is in it. token-docs.json counts a few tokens
      // from base.json (such as dsn.heading.*) as a component; those belong
      // in it too.
      const names = new Set(resolved.map((token) => token.name));
      expect(semantic.filter((name) => !names.has(name))).toEqual([]);
      for (const token of resolved) {
        expect(token.value, token.name).toBe(built.get(token.name));
      }
    }
  );

  it('verandert alleen de tokens van de groep die verandert; verwijzingen volgen via var()', () => {
    const changed = changedTokens(
      withGroups({ 'accent-1': { base: '#7c3aed' } }),
      'light'
    ).map((token) => token.name);
    expect(changed.length).toBeGreaterThan(0);
    expect(
      changed.every((name) => name.startsWith('--dsn-color-accent-1-'))
    ).toBe(true);
    expect(changedTokens(defaultConfig(), 'light')).toEqual([]);
  });

  it.each(DENSITIES)(
    'verandert met andere fonts alleen de font-tokens (%s)',
    (density) => {
      const changed = changedTokens(withFonts(), 'light', density);
      expect(Object.fromEntries(changed.map((t) => [t.name, t.value]))).toEqual(
        {
          '--dsn-text-font-family-default': 'Inter, sans-serif',
          '--dsn-text-font-weight-bold': '600',
          '--dsn-heading-font-family': 'Lora, serif',
        }
      );
    }
  );

  it('rekent een andere schaal per dichtheid: fluid in default, vast in information-dense', () => {
    const config = defaultConfig();
    const typography = structuredClone(themeSettings(config).typography);
    typography.scale = {
      type: 'modular',
      min: { base: 16, ratio: 1.2 },
      max: { base: 20, ratio: 1.333 },
    };
    const values = (density: Density) =>
      new Map(
        changedTokens({ ...config, typography }, 'light', density).map((t) => [
          t.name,
          t.value,
        ])
      );
    const fluid = values('default');
    expect(fluid.get('--dsn-text-font-size-lg')).toMatch(/^clamp\(1\.2rem, /);
    expect(fluid.get('--dsn-text-font-size-min-lg')).toBe('1.2rem');
    // md is 16 and 20 px in both scales: no difference from Start.
    expect(fluid.has('--dsn-text-font-size-md')).toBe(false);

    const dense = values('information-dense');
    // In information-dense the size refers to the min value; that changes.
    expect(dense.has('--dsn-text-font-size-lg')).toBe(false);
    expect(dense.get('--dsn-text-font-size-min-lg')).toBe('1.2rem');
  });
});

describe('vorm, schaduw, focus en beweging in de export', () => {
  it('schrijft de schaduw- en focuskleuren in de kleurbestanden, de rest in base.json', () => {
    const config: ThemeConfig = {
      ...defaultConfig(),
      shadow: { intensity: 0, distance: 1, blur: 1 },
      focus: {
        ...themeSettings(defaultConfig()).focus,
        outline: { light: '#1d1d1b', dark: '#ffffff' },
      },
      pointerTarget: 52,
    };
    const files = exportTheme(config);
    const light = JSON.parse(files['colors-light.json']);
    const dark = JSON.parse(files['colors-dark.json']);
    // Intensity 0: no shadow, like Wireframe.
    expect(light.dsn.color.shadow.direct.$value).toBe('transparent');
    expect(dark.dsn.color.shadow.highlight.$value).toBe('transparent');
    expect(light.dsn.color.shadow.scroll.$value).toBe('rgba(0, 0, 0, 0.15)');
    expect(light.dsn.focus['outline-color'].$value).toBe('#1d1d1b');
    expect(dark.dsn.focus['outline-color'].$value).toBe('#ffffff');
    const base = JSON.parse(files['base.json']);
    expect(base.dsn['pointer-target']['min-block-size'].$value).toBe('3.25rem');
    // What is not set stays Start's.
    expect(base.dsn.border).toEqual(
      JSON.parse(exportTheme(defaultConfig())['base.json']).dsn.border
    );
  });
});

describe('sanitizeSettings', () => {
  it('haalt een schaduwtint weg waarvan de groep niet meer bestaat', () => {
    const config: ThemeConfig = {
      ...withGroups({}),
      shadow: { intensity: 1, distance: 1, blur: 2, tint: 'brand' },
    };
    const { config: next, dropped } = sanitizeSettings(config);
    expect(next.shadow).toEqual({ intensity: 1, distance: 1, blur: 2 });
    expect(dropped[0]).toMatch(/schaduwtint/);
  });

  it('haalt focuskleuren weg die hun contrast verliezen', () => {
    const focus = {
      ...themeSettings(defaultConfig()).focus,
      outline: { light: '#8a8a8a', dark: '#f4f4f4' },
    };
    // On Start's page #8a8a8a reaches 3.36:1.
    expect(sanitizeSettings({ ...defaultConfig(), focus }).dropped).toEqual([]);
    // With a neutral page that is darker, only 2.49:1.
    const darker = withGroups({
      neutral: {
        base: '#595959',
        linkedLightness: false,
        curves: { lightness: -0.1 },
      },
    });
    const { config: next, dropped } = sanitizeSettings({ ...darker, focus });
    expect(next.focus).toBeUndefined();
    expect(dropped[0]).toMatch(/focuskleuren \(outline op de pagina, light/);
  });
});

describe('withoutStartSettings', () => {
  it('laat typografie, viewport en ruimte weg als ze gelijk zijn aan Start', () => {
    const settings = themeSettings(defaultConfig());
    const config = { ...defaultConfig(), ...structuredClone(settings) };
    expect(withoutStartSettings(config)).toEqual(defaultConfig());
  });

  it('houdt een deel dat afwijkt', () => {
    const config = {
      ...defaultConfig(),
      viewport: { min: 320, max: 1440 },
      space: structuredClone(themeSettings(defaultConfig()).space),
    };
    expect(withoutStartSettings(config)).toEqual({
      ...defaultConfig(),
      viewport: { min: 320, max: 1440 },
    });
  });
});

describe('groupViews', () => {
  it('toont een verwijzing met de schakeringen van de groep waar hij naar verwijst', () => {
    const views = groupViews(defaultConfig(), 'light');
    const accent1 = views.find((view) => view.name === 'accent-1');
    const accent2 = views.find((view) => view.name === 'accent-2');
    expect(accent2?.aliasOf).toBe('accent-1');
    expect(accent2?.tokens).toEqual(accent1?.tokens);
    expect(accent2?.standard).toBe(true);
  });

  it('toont een verwijzing naar een verwijzing met de schakeringen aan het eind van de keten', () => {
    const views = groupViews(defaultConfig(), 'light');
    const accent1 = views.find((view) => view.name === 'accent-1');
    const action2 = views.find((view) => view.name === 'action-2');
    expect(action2?.aliasOf).toBe('action-1');
    expect(action2?.tokens).toEqual(accent1?.tokens);
  });

  it('markeert eigen groepen als niet-standaard', () => {
    const views = groupViews(
      withGroups({ brand: { base: '#e6194b' } }),
      'dark'
    );
    expect(views.find((view) => view.name === 'brand')?.standard).toBe(false);
  });
});

describe('groupNameProblem', () => {
  const config = defaultConfig();

  it('accepteert een nieuwe naam in kleine letters met streepjes', () => {
    expect(groupNameProblem(config, 'brand-2')).toBeNull();
  });

  it('weigert ongeldige, inverse en bestaande namen', () => {
    expect(groupNameProblem(config, 'Brand')).toMatch(/kleine letters/);
    expect(groupNameProblem(config, 'brand-')).toMatch(/kleine letters/);
    expect(groupNameProblem(config, 'brand-inverse')).toMatch(/-inverse/);
    expect(groupNameProblem(config, 'accent-1')).toMatch(/bestaat al/);
  });
});

describe('aliasTargets', () => {
  it('biedt ook groepen aan die zelf een andere groep volgen', () => {
    expect(aliasTargets(defaultConfig(), 'accent-2')).toContain('action-1');
  });

  it('laat geen groep kiezen die via de keten deze groep volgt', () => {
    const targets = aliasTargets(defaultConfig(), 'action-1');
    expect(targets).not.toContain('action-1');
    expect(targets).not.toContain('action-2');
    expect(targets).toContain('accent-1');
  });
});

describe('followedSource', () => {
  it('geeft de basiskleur en vergrendelingen aan het eind van de keten', () => {
    expect(followedSource(defaultConfig(), 'action-2')).toEqual({
      base: 'oklch(0.468 0.164 255.8)',
      lock: ['color-default', 'border-default', 'inverse-bg-default'],
    });
  });

  it('geeft null bij een keten die nergens uitkomt', () => {
    expect(
      followedSource(withGroups({ brand: { alias: 'onbekend' } }), 'brand')
    ).toBeNull();
  });
});
