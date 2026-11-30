import StyleDictionary from 'style-dictionary';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  isFluidValue,
  readFluidViewport as readFluidViewportFromBase,
  resolveFluid,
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

// Een fluid token schrijf je in JSON als `fluid({min-token}, {max-token})`.
// Style Dictionary lost de twee referenties op, waarna de transform hieronder
// er een clamp() van maakt: de min-waarde op de kleinste viewport, de
// max-waarde op de grootste, en daartussen een rechte lijn.
//
// We rekenen dit tijdens de build uit en niet in de browser (zoals met de
// tan(atan2())-truc kan): het resultaat is hetzelfde, maar een gewone clamp()
// kan de Figma-export omrekenen naar vaste waarden per viewport.
//
// De berekening zelf staat in @dsn-starter-kit/theme-engine, zodat de theme
// configurator in zijn preview precies dezelfde clamp() uitrekent.

function isFluid(token) {
  return isFluidValue(token.original?.$value ?? token.original?.value);
}

/**
 * Leest het viewport-bereik van de fluid schaal uit het thema.
 * Deze tokens moeten vaste px-waarden zijn: de build rekent ermee.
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

// De standaardgroepen plus de fluid transform.
for (const group of ['css', 'scss', 'js']) {
  StyleDictionary.registerTransformGroup({
    name: `dsn/${group}`,
    transforms: [...StyleDictionary.hooks.transformGroups[group], 'dsn/fluid'],
  });
}

// Een fluid token houdt in de CSS geen var()-referenties: de clamp() is het
// resultaat, de min- en max-tokens staan er als losse custom properties naast.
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

// Token-naam naar PascalCase constante: dsn-text-font-family-default -> DsnTextFontFamilyDefault
function toConstantName(tokenName) {
  return tokenName
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

// JavaScript-output: de geneste default export van javascript/esm, plus een platte
// benoemde constante per token.
//
// De .d.ts beloofde altijd al die benoemde exports, maar javascript/esm levert
// alleen een default export. Wie `import { DsnTextFontFamilyDefault } from
// '@dsn-starter-kit/design-tokens'` schreef, kwam door de type-check en kreeg
// op runtime `undefined`. Beide vormen bestaan nu echt.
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
// Beschrijft beide exportvormen van javascript/esm-with-named
StyleDictionary.registerFormat({
  name: 'typescript/declarations',
  format: function ({ dictionary }) {
    const lines = dictionary.allTokens.map((token) => {
      const comment = token.description ? ` // ${token.description}` : '';
      return `export declare const ${toConstantName(token.name)}: string;${comment}`;
    });
    // De default export is de geneste Style Dictionary-structuur, met per token
    // een object dat naast $value ook $description en filePath draagt.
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

// Documentatie-output: per token de echte CSS-naam, de description en het
// component waar het bij hoort. Storybook bouwt hier de token-tabellen van de
// componentpagina's uit, zodat namen en descriptions alleen in de JSON staan.
//
// Het component volgt uit het bronbestand (src/tokens/components/{naam}.json).
// Een token dat een project type overschrijft (zoals de grid-gutter) komt uit
// een ander bestand; dan geeft het tweede padsegment de doorslag.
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

// Thema's (branding/visual identity): elke map in src/tokens/themes/, met
// Start voorop. Zie themes.js.
const themeList = discoverThemes(path.join(packageRoot, 'src/tokens/themes'));
const themes = themeList.map((theme) => theme.id);

// Available modes (light/dark - affects only colors)
const modes = ['light', 'dark'];

// Available project types (density: welke schalen meegroeien met de viewport)
// - default:           fluid tekst + fluid ruimte
// - information-dense: vaste tekst en vaste ruimte (de min-waarden)
const projectTypes = ['default', 'information-dense'];

// Bronbestanden per project type.
const projectTypeSources = {
  default: ['src/tokens/project-types/default/*.json'],
  'information-dense': ['src/tokens/project-types/information-dense/*.json'],
};

// Klassen waarmee thema, mode en density op runtime gekozen worden. De scoped
// bestanden in dist/css/scoped/ gebruiken ze als selector (zie scoped.js).
// De eerste waarde van elke as staat al op :root.
const densitySelectors = {
  default: ':root, .dsn-density-default',
  'information-dense': '.dsn-density-dense',
};

// Dark geldt ook voor een thema-container binnen een dsn-mode-dark ouder.
function themeModeSelector(theme, mode) {
  return mode === 'light'
    ? `.dsn-theme-${theme}`
    : `.dsn-theme-${theme}.dsn-mode-${mode}, .dsn-mode-${mode} .dsn-theme-${theme}`;
}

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
      // Namen en descriptions verschillen niet per configuratie: één
      // documentatiebestand, uit de standaardconfiguratie, is genoeg.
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
 * Creates a scoped CSS file per thema met light-mode kleurwaarden gescoopt op .dsn-hero--image.
 * Dit zorgt dat de image/image-blend Hero altijd in light-mode kleuren rendert,
 * ongeacht of de pagina in dark mode staat. De :root dark-mode waarden worden
 * lokaal overschreven — in light mode zijn de waarden identiek aan :root (geen effect).
 *
 * CSS-erfenis-toelichting: component-tokens zoals --dsn-hero-color-inverse erven van
 * :root als resolved waarden (#000000 in dark mode). Door ze expliciet op het element
 * te declareren, resolven var()-referenties opnieuw met de lokale lichte kleurwaarden.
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
            // Primitieve kleurschaal (dsn.color.*) + hero-specifieke tokens (dsn.hero.*).
            // Generieke component-tokens zoals --dsn-heading-* en --dsn-button-* zijn
            // uitgesloten — die beheert hero.css zelf via var(--dsn-hero-color-*).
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
