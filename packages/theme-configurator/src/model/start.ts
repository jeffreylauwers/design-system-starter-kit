import { readThemeSettings } from '@dsn-starter-kit/theme-engine';
import type {
  ColorMode,
  ThemeConfig,
  TokenTree,
} from '@dsn-starter-kit/theme-engine';
import baseJson from '../../../design-tokens/src/tokens/themes/start/base.json';
import colorsLightJson from '../../../design-tokens/src/tokens/themes/start/colors-light.json';
import colorsDarkJson from '../../../design-tokens/src/tokens/themes/start/colors-dark.json';
import themeConfigJson from '../../../design-tokens/src/tokens/themes/start/theme.config.json';

/**
 * The Start theme as it is in the repository. The configurator starts from
 * it, and its files are the template for the export: whatever the
 * configurator does not set goes along unchanged.
 */

/**
 * The densities the preview offers, as project types of the token build:
 * `default` has fluid text and space, `information-dense` keeps them at
 * their min value.
 */
export type Density = 'default' | 'information-dense';

// Globbed, so a new file in a project type is picked up.
const projectTypeModules = import.meta.glob<TokenTree>(
  '../../../design-tokens/src/tokens/project-types/{default,information-dense}/*.json',
  { eager: true, import: 'default' }
);

/** The files of a project type, sorted by name: Style Dictionary's order. */
function projectType(density: Density): TokenTree[] {
  return Object.keys(projectTypeModules)
    .filter((file) => file.includes(`/project-types/${density}/`))
    .sort()
    .map((file) => projectTypeModules[file]);
}

export const START = {
  base: baseJson as unknown as TokenTree,
  colors: {
    light: colorsLightJson as unknown as TokenTree,
    dark: colorsDarkJson as unknown as TokenTree,
  } satisfies Record<ColorMode, TokenTree>,
  config: themeConfigJson as ThemeConfig,
  projectTypes: {
    default: projectType('default'),
    'information-dense': projectType('information-dense'),
  } satisfies Record<Density, TokenTree[]>,
  /** Every setting outside the color groups, as Start's files have them. */
  settings: readThemeSettings(baseJson, {
    light: colorsLightJson,
    dark: colorsDarkJson,
  }),
};

/** The color groups that exist in Start's token structure. */
export const START_GROUP_NAMES = Object.keys(START.config.colors.groups);

// Every theme in the repository and every component token file, for the CSS
// export: it writes what the token build would write for the theme next to
// these themes. Globbed, so a theme folder that is added is picked up (#523).
const themeFiles = import.meta.glob<TokenTree>(
  '../../../design-tokens/src/tokens/themes/*/{base,colors-light,colors-dark}.json',
  { eager: true, import: 'default' }
);
const componentFiles = import.meta.glob<TokenTree>(
  '../../../design-tokens/src/tokens/components/*.json',
  { eager: true, import: 'default' }
);

/** The token files of a theme in the repository. */
export interface RepoTheme {
  base: TokenTree;
  colors: Record<ColorMode, TokenTree>;
}

function themeFile(id: string, file: string): TokenTree {
  const tree =
    themeFiles[`../../../design-tokens/src/tokens/themes/${id}/${file}.json`];
  if (!tree) throw new Error(`themes/${id}/${file}.json ontbreekt`);
  return tree;
}

/** The theme folders in the repository, Start first, like the token build. */
export const REPO_THEME_IDS = [
  ...new Set(
    Object.keys(themeFiles).map(
      (file) => /\/themes\/([^/]+)\//.exec(file)?.[1] ?? ''
    )
  ),
].sort((a, b) => {
  // Code-unit order, like Array.prototype.sort() in the build.
  if (a === 'start' || b === 'start') return a === 'start' ? -1 : 1;
  return a < b ? -1 : a > b ? 1 : 0;
});

export const REPO_THEMES: Record<string, RepoTheme> = Object.fromEntries(
  REPO_THEME_IDS.map((id) => [
    id,
    {
      base: themeFile(id, 'base'),
      colors: {
        light: themeFile(id, 'colors-light'),
        dark: themeFile(id, 'colors-dark'),
      },
    },
  ])
);

/** The component token files, sorted by name: Style Dictionary's order. */
export const COMPONENT_TOKENS: TokenTree[] = Object.keys(componentFiles)
  .sort()
  .map((file) => componentFiles[file]);
