import StyleDictionary from 'style-dictionary';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  densitySelectors,
  isFluidValue,
  readFluidViewport as readFluidViewportFromBase,
  resolveFluid,
  themeModeSelector,
} from '@dsn-starter-kit/theme-engine';
import { DEFAULT_THEME, discoverThemes } from './themes.js';

const packageRoot = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..'
);

// =============================================================================
// FLUID SCALE
// =============================================================================

// You write a fluid token in JSON as `fluid({min-token}, {max-token})`.
// Style Dictionary resolves the two references, after which the transform
// below turns them into a clamp(): the min value at the smallest viewport,
// the max value at the largest, and a straight line in between.
//
// We compute this during the build and not in the browser (as the
// tan(atan2()) trick allows): the result is the same, but a plain clamp()
// can be converted by the Figma export into fixed values per viewport.
//
// The calculation itself lives in @dsn-starter-kit/theme-engine, so the theme
// configurator computes exactly the same clamp() in its preview.

function isFluid(token) {
  return isFluidValue(token.original?.$value ?? token.original?.value);
}

/**
 * Reads the viewport range of the fluid scale from the theme.
 * These tokens must be fixed px values: the build calculates with them.
 */
function readFluidViewport(theme) {
  const file = path.join(packageRoot, `src/tokens/themes/${theme}/base.json`);
  try {
    return readFluidViewportFromBase(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch (error) {
    throw new Error(`${theme}: ${error.message}`);
  }
}

StyleDictionary.registerTransform({
  name: 'dsn/fluid',
  type: 'value',
  transitive: true,
  filter: isFluid,
  transform: (token, platform) => {
    const viewport = platform.fluidViewport;
    if (!viewport) {
      throw new Error(`${token.name}: platform mist fluidViewport`);
    }
    try {
      return resolveFluid(String(token.$value ?? token.value), viewport);
    } catch (error) {
      throw new Error(`${token.name}: ${error.message}`);
    }
  },
});

// The default groups plus the fluid transform.
for (const group of ['css', 'scss', 'js']) {
  StyleDictionary.registerTransformGroup({
    name: `dsn/${group}`,
    transforms: [...StyleDictionary.hooks.transformGroups[group], 'dsn/fluid'],
  });
}

// A fluid token keeps no var() references in the CSS: the clamp() is the
// result, the min and max tokens sit next to it as separate custom properties.
const outputReferences = (token) => !isFluid(token);

// =============================================================================
// CUSTOM FORMATS
// =============================================================================

// Custom format for class-scoped CSS variables
// Generates CSS variables under a custom selector instead of :root
// When outputReferences is true, keeps var(--token) references for unresolved tokens
StyleDictionary.registerFormat({
  name: 'css/variables-scoped',
  format: function ({ dictionary, options }) {
    const selector = options.selector || ':root';
    const outputReferences = options.outputReferences || false;

    const lines = dictionary.allTokens.map((token) => {
      const comment = token.description ? ` /* ${token.description} */` : '';
      let value = token.value ?? token.$value;

      // If outputReferences is enabled and the original value had references,
      // convert them to CSS custom property references
      const keepReferences =
        typeof outputReferences === 'function'
          ? outputReferences(token)
          : outputReferences;
      if (keepReferences && token.original && token.original.$value) {
        const originalValue = token.original.$value;
        // Check if the original value contains Style Dictionary references like {dsn.color.x}
        if (typeof originalValue === 'string' && originalValue.includes('{')) {
          // Convert {dsn.token.path} to var(--dsn-token-path)
          value = originalValue.replace(
            /\{([^}]+)\}/g,
            (match, tokenPath) => `var(--${tokenPath.replace(/\./g, '-')})`
          );
        }
      }

      return `  --${token.name}: ${value};${comment}`;
    });
    return `/**\n * Do not edit directly\n * Generated on ${new Date().toUTCString()}\n */\n\n${selector} {\n${lines.join('\n')}\n}\n`;
  },
});

// Token name to PascalCase constant: dsn-text-font-family-default -> DsnTextFontFamilyDefault
function toConstantName(tokenName) {
  return tokenName
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

// JavaScript output: the nested default export of javascript/esm, plus a flat
// named constant per token.
//
// The .d.ts always promised those named exports, but javascript/esm only
// provides a default export. Whoever wrote `import { DsnTextFontFamilyDefault }
// from '@dsn-starter-kit/design-tokens'` passed the type check and got
// `undefined` at runtime. Both forms really exist now.
StyleDictionary.registerFormat({
  name: 'javascript/esm-with-named',
  format: async function (args) {
    const nested = await StyleDictionary.hooks.formats['javascript/esm'](args);
    const named = args.dictionary.allTokens.map((token) => {
      const value = token.$value ?? token.value;
      return `export const ${toConstantName(token.name)} = ${JSON.stringify(String(value))};`;
    });
    return `${nested.trimEnd()}\n\n${named.join('\n')}\n`;
  },
});

// Custom format for TypeScript declarations
// Describes both export forms of javascript/esm-with-named
StyleDictionary.registerFormat({
  name: 'typescript/declarations',
  format: function ({ dictionary }) {
    const lines = dictionary.allTokens.map((token) => {
      const comment = token.description ? ` // ${token.description}` : '';
      return `export declare const ${toConstantName(token.name)}: string;${comment}`;
    });
    // The default export is the nested Style Dictionary structure, with per
    // token an object that carries $description and filePath next to $value.
    const defaultExport = [
      '',
      'export interface DesignToken {',
      '  $value: string;',
      '  $description?: string;',
      '  filePath?: string;',
      '  [key: string]: unknown;',
      '}',
      '',
      'export type DesignTokenGroup = {',
      '  [key: string]: DesignToken | DesignTokenGroup;',
      '};',
      '',
      'declare const tokens: DesignTokenGroup;',
      'export default tokens;',
    ];
    return [...lines, ...defaultExport].join('\n') + '\n';
  },
});

// Documentation output: per token the real CSS name, the description and the
// component it belongs to. Storybook builds the token tables of the component
// pages from it, so names and descriptions only live in the JSON.
//
// The component follows from the source file (src/tokens/components/{name}.json).
// A token that a project type overrides (such as the grid gutter) comes from
// another file; then the second path segment decides.
const componentNames = new Set(
  fs
    .readdirSync(path.join(packageRoot, 'src/tokens/components'))
    .filter((file) => file.endsWith('.json'))
    .map((file) => path.basename(file, '.json'))
);

function componentOf(token) {
  const file = token.filePath?.replace(/\\/g, '/') ?? '';
  const match = file.match(/(?:^|\/)tokens\/components\/([^/]+)\.json$/);
  if (match) return match[1];
  return componentNames.has(token.path[1]) ? token.path[1] : null;
}

StyleDictionary.registerFormat({
  name: 'json/token-docs',
  format: function ({ dictionary }) {
    const tokens = dictionary.allTokens.map((token) => ({
      name: `--${token.name}`,
      description: token.$description ?? token.description ?? '',
      component: componentOf(token),
    }));
    return `${JSON.stringify({ tokens }, null, 2)}\n`;
  },
});

// =============================================================================
// CONFIGURATION AXES
// =============================================================================

// Themes (branding/visual identity): every folder in src/tokens/themes/, with
// Start first. See themes.js.
const themeList = discoverThemes(path.join(packageRoot, 'src/tokens/themes'));
const themes = themeList.map((theme) => theme.id);

// Available modes (light/dark - affects only colors)
const modes = ['light', 'dark'];

// Available project types (density: which scales grow with the viewport)
// - default:           fluid text + fluid space
// - information-dense: fixed text and fixed space (the min values)
const projectTypes = ['default', 'information-dense'];

// Bronbestanden per project type.
const projectTypeSources = {
  default: ['src/tokens/project-types/default/*.json'],
  'information-dense': ['src/tokens/project-types/information-dense/*.json'],
};

// Classes that select theme, mode and density at runtime
// (densitySelectors, themeModeSelector): the scoped files in
// dist/css/scoped/ use them as selectors. They live in the theme-engine, so
// the theme configurator's CSS export uses the same ones.

// =============================================================================
// CONFIGURATION GENERATORS
// =============================================================================

/**
 * Creates a Style Dictionary configuration for a specific Theme × Mode × Project Type combination
 */
function createFullConfig(theme, mode, projectType) {
  const configName = `${theme}-${mode}-${projectType}`;
  const fluidViewport = readFluidViewport(theme);

  return {
    source: [
      // Theme base tokens (typography excl font-size, spacing, sizing, borders, focus)
      `src/tokens/themes/${theme}/base.json`,
      // Theme color tokens for this mode
      `src/tokens/themes/${theme}/colors-${mode}.json`,
      // Component tokens (reference core tokens)
      'src/tokens/components/*.json',
      // Project type overrides (font-sizes, fluid spacing + component overrides, e.g. grid gutter)
      // Must come AFTER components so project-type values win over component defaults
      ...projectTypeSources[projectType],
    ],
    platforms: {
      css: {
        transformGroup: 'dsn/css',
        fluidViewport,
        buildPath: 'dist/css/',
        files: [
          {
            destination: `${configName}.css`,
            format: 'css/variables',
            options: { outputReferences },
          },
        ],
      },
      scss: {
        transformGroup: 'dsn/scss',
        fluidViewport,
        buildPath: 'dist/scss/',
        files: [
          {
            destination: `_${configName}.scss`,
            format: 'scss/variables',
            options: { outputReferences },
          },
        ],
      },
      js: {
        transformGroup: 'dsn/js',
        fluidViewport,
        buildPath: 'dist/js/',
        files: [
          {
            destination: `${configName}.js`,
            format: 'javascript/esm-with-named',
          },
          {
            destination: `${configName}.d.ts`,
            format: 'typescript/declarations',
          },
        ],
      },
      json: {
        transformGroup: 'dsn/js',
        fluidViewport,
        buildPath: 'dist/json/',
        files: [
          {
            destination: `${configName}.json`,
            format: 'json/flat',
          },
        ],
      },
      // Names and descriptions do not differ per configuration: one
      // documentation file, from the default configuration, is enough.
      ...(configName === `${DEFAULT_THEME}-light-default` && {
        docs: {
          transformGroup: 'dsn/css',
          fluidViewport,
          buildPath: 'dist/json/',
          files: [
            { destination: 'token-docs.json', format: 'json/token-docs' },
          ],
        },
      }),
    },
  };
}

/**
 * Creates a scoped CSS file per theme with light-mode colour values scoped to .dsn-hero--image.
 * This makes the image/image-blend Hero always render in light-mode colours,
 * whether or not the page is in dark mode. The :root dark-mode values are
 * overridden locally — in light mode the values are identical to :root (no effect).
 *
 * CSS inheritance note: component tokens such as --dsn-hero-color-inverse inherit from
 * :root as resolved values (#000000 in dark mode). By declaring them explicitly on the
 * element, var() references resolve again with the local light colour values.
 */
function createHeroImageForceLightConfigForTheme(theme) {
  return {
    source: [
      `src/tokens/themes/${theme}/base.json`,
      `src/tokens/themes/${theme}/colors-light.json`,
      'src/tokens/components/*.json',
      ...projectTypeSources.default,
    ],
    platforms: {
      css: {
        transformGroup: 'dsn/css',
        fluidViewport: readFluidViewport(theme),
        buildPath: 'dist/css/scoped/',
        files: [
          {
            destination: `${theme}-light-hero-image.css`,
            format: 'css/variables-scoped',
            // Primitive colour scale (dsn.color.*) + hero-specific tokens (dsn.hero.*).
            // Generic component tokens such as --dsn-heading-* and --dsn-button-* are
            // excluded — hero.css manages those itself through var(--dsn-hero-color-*).
            filter: (token) =>
              token.$type === 'color' &&
              (token.name.startsWith('dsn-color-') ||
                token.name.startsWith('dsn-hero-')),
            options: {
              selector: `.dsn-theme-${theme} .dsn-hero--image`,
              outputReferences: false,
            },
          },
        ],
      },
    },
  };
}

export function createHeroImageForceLightConfigs() {
  return themes.map((theme) => createHeroImageForceLightConfigForTheme(theme));
}

// =============================================================================
// BACKWARD COMPATIBILITY ALIASES
// =============================================================================

// For backward compatibility, create aliases to the default configuration
// These match the old file names (variables.css, variables-dark-scoped.css, etc.)
function createLegacyConfig() {
  return {
    // Legacy "light" = start-light-default
    light: createFullConfig(DEFAULT_THEME, 'light', 'default'),
    // Legacy "dark" = start-dark-default
    dark: createFullConfig(DEFAULT_THEME, 'dark', 'default'),
  };
}

// =============================================================================
// EXPORTS
// =============================================================================

// Generate all full configurations (Theme × Mode × Project Type)
const fullConfigs = {};
themes.forEach((theme) => {
  modes.forEach((mode) => {
    projectTypes.forEach((projectType) => {
      const name = `${theme}-${mode}-${projectType}`;
      fullConfigs[name] = createFullConfig(theme, mode, projectType);
    });
  });
});

// Legacy aliases for backward compatibility
const legacyConfigs = createLegacyConfig();

export {
  // Configuration axes (for build script)
  themes,
  themeList,
  modes,
  projectTypes,
  projectTypeSources,
  readFluidViewport,
  densitySelectors,
  themeModeSelector,

  // All configurations
  fullConfigs,

  // Legacy aliases (backward compatibility)
  createFullConfig,
};

export const light = legacyConfigs.light;
export const dark = legacyConfigs.dark;
