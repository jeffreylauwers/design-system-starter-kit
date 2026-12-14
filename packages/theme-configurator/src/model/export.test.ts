// @vitest-environment node
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { strFromU8, unzipSync } from 'fflate';
import { readDeclarations } from '@dsn-starter-kit/theme-engine';
import {
  FIGMA_THEME_LIMIT,
  figmaNote,
  fullTokens,
  previewHeroCss,
  themeCss,
  themeId,
  themeIdProblem,
  themeZip,
  TOKENS_VERSION,
} from './export';
import { REPO_THEME_IDS, REPO_THEMES } from './start';
import { defaultConfig, themeSettings } from './theme';
import type { Density, ThemeConfig } from './theme';

const DESIGN_TOKENS = path.resolve(__dirname, '../../../design-tokens');
const START_DIR = path.join(DESIGN_TOKENS, 'src/tokens/themes/start');
const LINK = 'https://example.test/configurator/#thema=abc';
const MODES = ['light', 'dark'] as const;
const DENSITIES: Density[] = ['default', 'information-dense'];

const read = (file: string) =>
  fs.readFileSync(path.join(DESIGN_TOKENS, file), 'utf-8');

/** The rules of a stylesheet: selector to declarations. */
function rules(css: string): Map<string, Map<string, string>> {
  const result = new Map<string, Map<string, string>>();
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const declarations = new Map(
      [...match[2].matchAll(/(--[\w-]+):\s*([^;]*);/g)].map((item) => [
        item[1],
        item[2].trim(),
      ])
    );
    result.set(match[1].trim(), declarations);
  }
  return result;
}

describe('naam en mapnaam', () => {
  it('maakt van een weergavenaam een mapnaam', () => {
    expect(themeId('Gemeente Utrecht')).toBe('gemeente-utrecht');
    expect(themeId('  Één   thema! ')).toBe('een-thema');
    expect(themeId('***')).toBe('');
  });

  it('meldt waarom een naam geen eigen thema kan zijn', () => {
    expect(themeIdProblem('', 'folder')).toBe('Geef het thema een naam.');
    expect(themeIdProblem('2026-thema', 'class')).toMatch(
      /^Begin de naam met een letter/
    );
    expect(themeIdProblem('start', 'folder')).toMatch(
      /start is al een thema van de starter kit/
    );
    expect(themeIdProblem('a'.repeat(23), 'folder')).toMatch(/Figma/);
    expect(themeIdProblem('a'.repeat(23), 'class')).toBeNull();
    expect(themeIdProblem('gemeente-utrecht', 'folder')).toBeNull();
  });

  it('zegt bij een nieuw thema hoeveel thema’s Figma aankan', () => {
    expect(FIGMA_THEME_LIMIT).toBe(3);
    expect(figmaNote()).toContain('DR-2026-14');
    expect(figmaNote()).toContain(`zijn het er ${REPO_THEME_IDS.length + 1}`);
  });
});

describe('zip', () => {
  it('geeft met "vervang Start" en de standaardinstellingen geen diff in de repo', () => {
    const { fileName, data } = themeZip(
      defaultConfig(),
      'replace-start',
      'start',
      LINK
    );
    expect(fileName).toBe('start.zip');
    const entries = unzipSync(data);
    expect(Object.keys(entries).sort()).toEqual([
      'README.md',
      'start/base.json',
      'start/colors-dark.json',
      'start/colors-light.json',
      'start/theme.config.json',
    ]);
    for (const file of fs.readdirSync(START_DIR)) {
      expect(strFromU8(entries[`start/${file}`]), file).toBe(
        fs.readFileSync(path.join(START_DIR, file), 'utf-8')
      );
    }
    const readme = strFromU8(entries['README.md']);
    expect(readme).toContain('# Thema Start');
    expect(readme).toContain(LINK);
    expect(readme).toContain('`pnpm build`');
    expect(readme).toContain('themes/start/');
    expect(readme).not.toContain('## Figma');
  });

  it('zet een nieuw thema in een eigen map, met de Figma-limiet en de fonts in de README', () => {
    const config: ThemeConfig = { ...defaultConfig(), name: 'Gemeente' };
    const typography = structuredClone(themeSettings(config).typography);
    typography.fonts.body = { font: 'inter', weight: 400, boldWeight: 600 };
    const { fileName, data } = themeZip(
      { ...config, typography },
      'new-theme',
      'gemeente',
      LINK
    );
    expect(fileName).toBe('gemeente.zip');
    const entries = unzipSync(data);
    expect(Object.keys(entries)).toContain('gemeente/theme.config.json');
    expect(
      JSON.parse(strFromU8(entries['gemeente/theme.config.json'])).name
    ).toBe('Gemeente');
    const readme = strFromU8(entries['README.md']);
    expect(readme).toContain('`dsn-theme-gemeente`');
    expect(readme).toContain('## Figma');
    expect(readme).toContain('pnpm add @fontsource/inter');
  });
});

describe('volledige config', () => {
  it.each(
    REPO_THEME_IDS.flatMap((theme) =>
      MODES.flatMap((mode) =>
        DENSITIES.map((density) => [theme, mode, density] as const)
      )
    )
  )(
    'rekent %s %s %s precies zo uit als de token-build, componenttokens inbegrepen',
    (theme, mode, density) => {
      const file = `dist/css/${theme}-${mode}-${density}.css`;
      const built = readDeclarations(read(file), file);
      const tokens = fullTokens(
        REPO_THEMES[theme].base,
        REPO_THEMES[theme].colors[mode],
        density
      );
      expect(tokens).toHaveLength(built.size);
      for (const token of tokens) {
        expect(token.value, token.name).toBe(built.get(token.name));
      }
    }
  );
});

describe('CSS-export', () => {
  const css = themeCss(defaultConfig(), 'mijn-thema', LINK);
  const exported = rules(css);
  const scoped = (file: string) =>
    [...rules(read(`dist/css/scoped/${file}`)).values()][0];

  it('heeft een kop met de packageversie en een link naar de configurator', () => {
    expect(css.startsWith('/**')).toBe(true);
    expect(css).toContain(`@dsn-starter-kit/design-tokens ${TOKENS_VERSION}`);
    expect(css).toContain(LINK);
    expect(css).toContain("import './mijn-thema.css';");
  });

  it('bevat met de standaardinstellingen dezelfde tokens en waarden als start-light.css en start-dark.css', () => {
    expect([...exported.keys()]).toEqual([
      '.dsn-theme-mijn-thema',
      '.dsn-theme-mijn-thema.dsn-mode-dark, .dsn-mode-dark .dsn-theme-mijn-thema',
      '.dsn-theme-mijn-thema .dsn-hero--image',
    ]);
    const [light, dark, hero] = [...exported.values()];
    expect(light).toEqual(scoped('start-light.css'));
    expect(dark).toEqual(scoped('start-dark.css'));
    expect(hero).toEqual(scoped('start-light-hero-image.css'));
  });

  it('geeft een eigen fluid schaal een regel per dichtheid', () => {
    const config = defaultConfig();
    const typography = structuredClone(themeSettings(config).typography);
    typography.scale = {
      type: 'modular',
      min: { base: 17, ratio: 1.2 },
      max: { base: 20, ratio: 1.25 },
    };
    const selectors = [
      ...rules(themeCss({ ...config, typography }, 'eigen', LINK)).keys(),
    ];
    expect(selectors).toContain('.dsn-theme-eigen:where(.dsn-density-dense)');
  });

  it('geeft de preview dezelfde Hero-regel zonder themaklasse, met de kleuren van de config', () => {
    const preview = rules(previewHeroCss(defaultConfig()));
    expect([...preview.keys()]).toEqual(['.dsn-hero--image']);
    expect([...preview.values()][0]).toEqual(
      scoped('start-light-hero-image.css')
    );
  });

  it('weigert een thema van de starter kit als naam', () => {
    expect(() => themeCss(defaultConfig(), 'start', LINK)).toThrow(
      'al een thema'
    );
  });
});
