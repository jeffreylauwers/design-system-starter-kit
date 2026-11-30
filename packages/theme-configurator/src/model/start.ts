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
