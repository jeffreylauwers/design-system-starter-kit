import { strToU8, zipSync } from 'fflate';
import {
  flattenTokens,
  mergeTokenTrees,
  readFluidViewport,
  scopedFiles,
} from '@dsn-starter-kit/theme-engine';
import type {
  ColorMode,
  Declarations,
  ResolvedToken,
  ThemeConfig,
  TokenTree,
} from '@dsn-starter-kit/theme-engine';
import tokensPackage from '@dsn-starter-kit/design-tokens/package.json';
import { fontInstructions } from './fonts';
import type { FontInstruction } from './fonts';
import { COMPONENT_TOKENS, REPO_THEME_IDS, REPO_THEMES, START } from './start';
import type { Density } from './start';
import { baseTokens, colorTokens, exportTheme, themeSettings } from './theme';

/**
 * The theme on its way out: as a zip that fits the starter kit, or as one
 * CSS file for a project that installs the packages from npm.
 */

/** The version of the token package the export belongs to. */
export const TOKENS_VERSION: string = tokensPackage.version;

const MODES: ColorMode[] = ['light', 'dark'];
const DENSITIES: Density[] = ['default', 'information-dense'];

// =============================================================================
// NAME
// =============================================================================

/**
 * Themes that fit in Figma: Figma Professional allows 10 modes per
 * collection, and dsn/Density has three per theme (DR-2026-14).
 */
export const FIGMA_THEME_LIMIT = 3;

/**
 * The longest Figma mode name is `{id}-information-dense`, and Figma refuses
 * names over 40 characters.
 */
export const THEME_ID_MAX_LENGTH = 40 - '-information-dense'.length;

/** Like the token build: lowercase letters, digits and single hyphens. */
const THEME_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** The folder and class name for a display name: `Gemeente Utrecht` becomes `gemeente-utrecht`. */
export function themeId(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Why this id cannot be a theme of its own, next to the themes of the
 * starter kit: as a folder (`folder`, which also has to fit Figma) or as a
 * class for the CSS export (`class`). Null when it can.
 */
export function themeIdProblem(
  id: string,
  use: 'folder' | 'class'
): string | null {
  if (!id) return 'Geef het thema een naam.';
  if (!THEME_ID.test(id)) {
    return `Begin de naam met een letter: ${id} kan geen ${use === 'folder' ? 'map' : 'klasse'} worden.`;
  }
  if (REPO_THEME_IDS.includes(id)) {
    return `${id} is al een thema van de starter kit. Kies een andere naam.`;
  }
  if (use === 'folder' && id.length > THEME_ID_MAX_LENGTH) {
    return `Houd de mapnaam op ${THEME_ID_MAX_LENGTH} tekens of minder: Figma weigert langere mode-namen.`;
  }
  return null;
}

/** What a new theme means for Figma, in one or two sentences. */
export function figmaNote(): string {
  const total = REPO_THEME_IDS.length + 1;
  const fits = total <= FIGMA_THEME_LIMIT;
  return [
    `In Figma passen ${FIGMA_THEME_LIMIT} thema's: elk thema krijgt drie Density-modes en Figma Professional staat er 10 toe (DR-2026-14).`,
    fits
      ? `Met dit thema zijn het er ${total}; dat past.`
      : `Met dit thema zijn het er ${total}: \`pnpm build:figma\` stopt dan met een uitleg. CSS, SCSS en JavaScript bouwen gewoon.`,
  ].join(' ');
}

// =============================================================================
// ZIP
// =============================================================================

export type ExportTarget = 'replace-start' | 'new-theme';

/** Escapes text for inside a Markdown code span or a CSS comment. */
const plain = (text: string) => text.replace(/\*\//g, '* /').trim();

function fontLines(fonts: FontInstruction[]): string[] {
  return fonts.length
    ? [
        `pnpm add ${fonts.map((font) => font.package).join(' ')}`,
        ...fonts.flatMap((font) =>
          font.imports.map((file) => `import '${file}';`)
        ),
      ]
    : [];
}

/** The README in the zip: what is in it and the steps to apply it. */
export function readme(
  config: ThemeConfig,
  target: ExportTarget,
  id: string,
  link: string
): string {
  const name = plain(
    config.name ?? (target === 'replace-start' ? 'Start' : id)
  );
  const folder = target === 'replace-start' ? 'start' : id;
  const fonts = fontInstructions(themeSettings(config).typography);
  return [
    `# Thema ${name}`,
    '',
    `Gemaakt met de theme configurator van de Design System Starter Kit, voor \`@dsn-starter-kit/design-tokens\` ${TOKENS_VERSION}.`,
    '',
    'Verder werken aan dit thema:',
    '',
    link,
    '',
    '## In de starter kit zetten',
    '',
    '1. Pak de zip uit.',
    target === 'replace-start'
      ? '2. Vervang de bestanden in `packages/design-tokens/src/tokens/themes/start/` door de vier bestanden uit `start/`.'
      : `2. Zet de map \`${folder}/\` in \`packages/design-tokens/src/tokens/themes/\`.`,
    '3. Draai `pnpm build` in de root van de starter kit.',
    '',
    target === 'replace-start'
      ? `Start staat op \`:root\` en achter de standaardexports (\`css\`, \`css/dark\`, \`scss\`, de JavaScript-tokens): het hele design system krijgt dit thema. In Storybook heet het "${name}".`
      : `De build vindt de map zelf. Het thema heeft de klasse \`dsn-theme-${id}\` en staat als "${name}" in de themakeuze van Storybook.`,
    ...(target === 'new-theme' ? ['', '## Figma', '', figmaNote()] : []),
    ...(fonts.length
      ? [
          '',
          '## Lettertypen',
          '',
          'Het thema gebruikt fonts die `@dsn-starter-kit/core` niet laadt. Installeer ze van Fontsource en importeer de gewichten:',
          '',
          '```sh',
          ...fontLines(fonts),
          '```',
        ]
      : []),
    '',
  ].join('\n');
}

/**
 * The zip: the four files of the theme in a folder (`start/` or the new
 * theme's folder), with a README at the top.
 */
export function themeZip(
  config: ThemeConfig,
  target: ExportTarget,
  id: string,
  link: string
): { fileName: string; data: Uint8Array } {
  const folder = target === 'replace-start' ? 'start' : id;
  const files = exportTheme(config);
  const entries: Record<string, Uint8Array> = {
    'README.md': strToU8(readme(config, target, id, link)),
  };
  for (const file of [
    'theme.config.json',
    'base.json',
    'colors-light.json',
    'colors-dark.json',
  ] as const) {
    entries[`${folder}/${file}`] = strToU8(files[file]);
  }
  return { fileName: `${folder}.zip`, data: zipSync(entries) };
}

// =============================================================================
// CSS
// =============================================================================

/**
 * Every custom property of a full config, as the token build writes it in
 * dist/css/{theme}-{mode}-{density}.css: theme, colors, component tokens and
 * the project type.
 */
export function fullTokens(
  base: TokenTree,
  colors: TokenTree,
  density: Density
): ResolvedToken[] {
  return flattenTokens(
    mergeTokenTrees(
      base,
      colors,
      ...COMPONENT_TOKENS,
      ...START.projectTypes[density]
    ),
    readFluidViewport(
      base as unknown as Parameters<typeof readFluidViewport>[0]
    )
  );
}

const asDeclarations = (tokens: ResolvedToken[]): Declarations =>
  new Map(tokens.map((token) => [token.name, token.value]));

/** Follows var() until only values are left, like `outputReferences: false`. */
function resolveVars(
  value: string,
  declarations: Declarations,
  seen: string[] = []
): string {
  return value.replace(/var\((--[\w-]+)\)/g, (_, name: string) => {
    const target = declarations.get(name);
    if (target === undefined || seen.includes(name)) {
      throw new Error(`${name} is niet op te lossen`);
    }
    return resolveVars(target, declarations, [...seen, name]);
  });
}

/**
 * Light colors in a Hero with an image, also in dark mode: what the build
 * writes per theme in css/scoped/{theme}-light-hero-image.css.
 */
function heroRule(selector: string, light: ResolvedToken[]): string {
  const declarations = asDeclarations(light);
  const lines = light
    .filter(
      (token) =>
        token.type === 'color' &&
        (token.name.startsWith('--dsn-color-') ||
          token.name.startsWith('--dsn-hero-'))
    )
    .map(
      (token) => `  ${token.name}: ${resolveVars(token.value, declarations)};`
    );
  return `/* Light-kleuren in een Hero met een afbeelding, ook in dark mode. */\n${selector} {\n${lines.join('\n')}\n}\n`;
}

/**
 * The same rule for the preview. Its document has no theme class (it loads
 * one theme on :root), so the rule needs no theme in its selector, and it
 * holds the light colors of the config being edited, not those of Start.
 */
export function previewHeroCss(config: ThemeConfig): string {
  return heroRule(
    '.dsn-hero--image',
    fullTokens(baseTokens(config), colorTokens(config, 'light'), 'default')
  );
}

/**
 * The package sets the durations to 0ms on :root when the user prefers
 * reduced motion. A theme class that declares durations itself would win
 * from that, so the export repeats the rule for its own selectors.
 */
function reducedMotionRule(id: string, names: string[]): string {
  const durations = names.filter((name) =>
    name.startsWith('--dsn-transition-duration-')
  );
  if (!durations.length) return '';
  const selector = `.dsn-theme-${id}, .dsn-theme-${id}.dsn-mode-dark, .dsn-mode-dark .dsn-theme-${id}`;
  return `\n@media (prefers-reduced-motion: reduce) {\n  ${selector} {\n${durations
    .map((name) => `    ${name}: 0ms;`)
    .join('\n')}\n  }\n}\n`;
}

/**
 * The theme as one CSS file, for a project that installs the packages from
 * npm: light under `dsn-theme-{id}`, dark with `dsn-mode-dark` as well. It
 * holds exactly the rules the token build would write in
 * css/scoped/{id}-light.css and -dark.css if the theme were a folder next
 * to the themes of the starter kit: every token that differs between the
 * themes, component tokens included, plus the rules per density when the
 * theme has a fluid scale of its own (DR-2026-18). Tokens that are the same
 * everywhere come from the package's `css` on :root.
 */
export function themeCss(
  config: ThemeConfig,
  id: string,
  link: string
): string {
  if (REPO_THEME_IDS.includes(id)) {
    throw new Error(`${id} is al een thema van de starter kit`);
  }
  const own = {
    base: baseTokens(config),
    colors: {
      light: colorTokens(config, 'light'),
      dark: colorTokens(config, 'dark'),
    },
  };
  const cache = new Map<string, ResolvedToken[]>();
  const tokensOf = (theme: string, mode: ColorMode, density: Density) => {
    const key = `${theme}-${mode}-${density}`;
    if (!cache.has(key)) {
      const source = theme === id ? own : REPO_THEMES[theme];
      cache.set(key, fullTokens(source.base, source.colors[mode], density));
    }
    return cache.get(key) ?? [];
  };

  const files = scopedFiles({
    declarations: (theme, mode, density) =>
      asDeclarations(tokensOf(theme, mode as ColorMode, density as Density)),
    themes: [...REPO_THEME_IDS, id],
    modes: MODES,
    projectTypes: DENSITIES,
  });
  const fileOf = (mode: ColorMode) => {
    const file = files.find((item) => item.file === `${id}-${mode}.css`);
    if (!file) throw new Error(`${id}-${mode}.css ontbreekt`);
    return file;
  };
  const light = fileOf('light');
  const names = [...light.css.matchAll(/^\s*(--[\w-]+):/gm)].map(
    (match) => match[1]
  );

  const name = plain(config.name ?? id);
  const fonts = fontLines(fontInstructions(themeSettings(config).typography));
  const header = [
    '/**',
    ` * Thema ${name} voor @dsn-starter-kit/design-tokens ${TOKENS_VERSION}: light en`,
    ` * dark onder de klasse dsn-theme-${id}.`,
    ' *',
    ' * Gemaakt met de theme configurator:',
    ` * ${link}`,
    ' *',
    ' * Gebruik, naast de tokens van het package:',
    " *   import '@dsn-starter-kit/design-tokens/css';",
    ` *   import './${id}.css';`,
    ` * en zet dsn-theme-${id} op <body> of een container, met dsn-mode-dark`,
    ' * voor dark mode.',
    ...(fonts.length
      ? [
          ' *',
          ' * Het thema gebruikt fonts van Fontsource:',
          ...fonts.map((line) => ` *   ${line}`),
        ]
      : []),
    ' *',
    ' * Tokens die een latere versie van het package toevoegt, houden hier de',
    ' * waarde van Start.',
    ' */',
    '',
  ].join('\n');

  return (
    [
      header,
      light.css,
      fileOf('dark').css,
      heroRule(
        `.dsn-theme-${id} .dsn-hero--image`,
        tokensOf(id, 'light', 'default')
      ),
    ].join('\n') + reducedMotionRule(id, names)
  );
}
