// @vitest-environment node
import { describe, it, expect, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import StyleDictionary from 'style-dictionary';
import { readFluidViewport } from '@dsn-starter-kit/theme-engine';
// @ts-expect-error - build script without type declarations
import { createFullConfig } from '../../../design-tokens/src/config/config.js';
// @ts-expect-error - build script without type declarations
import { parseBoxShadow } from '../../../design-tokens/src/config/shadow.js';
// @ts-expect-error - build script without type declarations
import { parseColor } from '../../../design-tokens/src/config/color.js';
// @ts-expect-error - build script without type declarations
import { buildScopedFiles } from '../../../design-tokens/src/config/scoped.js';
import { themeCss } from './export';
import { REPO_THEME_IDS } from './start';
import {
  themeSettings,
  defaultConfig,
  exportTheme,
  resolveTheme,
} from './theme';
import type { Density, ThemeConfig } from './theme';

/**
 * The theme configurator's export must fit the starter kit directly. This
 * test puts the exported files in a temporary theme folder and builds them
 * with the Style Dictionary config of design-tokens, as 
> design-system-starter-kit@7.0.0 build:tokens /home/user/design-system-starter-kit
> pnpm --filter @dsn-starter-kit/design-tokens build


> @dsn-starter-kit/design-tokens@7.0.0 build /home/user/design-system-starter-kit/packages/design-tokens
> node src/config/generate-colors.js && node src/config/build.js && tsdown

Theme colors are up to date.
🎨 Building design tokens...

📊 Configuration matrix:
   Themes: start (Start), wireframe (Wireframe)
   Modes: light, dark
   Project Types: default, information-dense
   Total combinations: 8

🔨 Building full configurations (Theme × Mode × Project Type)...

   [1/8] Building start-light-default...

Token collisions detected (53):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

json
✔︎ dist/json/start-light-default.json

docs
✔︎ dist/json/token-docs.json

css
✔︎ dist/css/start-light-default.css

scss
✔︎ dist/scss/_start-light-default.scss

js
✔︎ dist/js/start-light-default.js
✔︎ dist/js/start-light-default.d.ts
   [2/8] Building start-light-information-dense...

Token collisions detected (2):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

Some token transformations (4) could not be applied correctly.
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/


json
✔︎ dist/json/start-light-information-dense.json

css
✔︎ dist/css/start-light-information-dense.css

scss
✔︎ dist/scss/_start-light-information-dense.scss

js
✔︎ dist/js/start-light-information-dense.js
✔︎ dist/js/start-light-information-dense.d.ts
   [3/8] Building start-dark-default...

Token collisions detected (53):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

json
✔︎ dist/json/start-dark-default.json

css
✔︎ dist/css/start-dark-default.css

scss
✔︎ dist/scss/_start-dark-default.scss

js
✔︎ dist/js/start-dark-default.js
✔︎ dist/js/start-dark-default.d.ts
   [4/8] Building start-dark-information-dense...

Token collisions detected (2):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

Some token transformations (4) could not be applied correctly.
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/


json
✔︎ dist/json/start-dark-information-dense.json

css
✔︎ dist/css/start-dark-information-dense.css

scss
✔︎ dist/scss/_start-dark-information-dense.scss

js
✔︎ dist/js/start-dark-information-dense.js
✔︎ dist/js/start-dark-information-dense.d.ts
   [5/8] Building wireframe-light-default...

Token collisions detected (53):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

json
✔︎ dist/json/wireframe-light-default.json

css
✔︎ dist/css/wireframe-light-default.css

scss
✔︎ dist/scss/_wireframe-light-default.scss

js
✔︎ dist/js/wireframe-light-default.js
✔︎ dist/js/wireframe-light-default.d.ts
   [6/8] Building wireframe-light-information-dense...

Token collisions detected (2):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

Some token transformations (4) could not be applied correctly.
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/


json
✔︎ dist/json/wireframe-light-information-dense.json

css
✔︎ dist/css/wireframe-light-information-dense.css

scss
✔︎ dist/scss/_wireframe-light-information-dense.scss

js
✔︎ dist/js/wireframe-light-information-dense.js
✔︎ dist/js/wireframe-light-information-dense.d.ts
   [7/8] Building wireframe-dark-default...

Token collisions detected (53):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

json
✔︎ dist/json/wireframe-dark-default.json

css
✔︎ dist/css/wireframe-dark-default.css

scss
✔︎ dist/scss/_wireframe-dark-default.scss

js
✔︎ dist/js/wireframe-dark-default.js
✔︎ dist/js/wireframe-dark-default.d.ts
   [8/8] Building wireframe-dark-information-dense...

Token collisions detected (2):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

Some token transformations (4) could not be applied correctly.
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/


json
✔︎ dist/json/wireframe-dark-information-dense.json

css
✔︎ dist/css/wireframe-dark-information-dense.css

scss
✔︎ dist/scss/_wireframe-dark-information-dense.scss

js
✔︎ dist/js/wireframe-dark-information-dense.js
✔︎ dist/js/wireframe-dark-information-dense.d.ts

🎬 Appending prefers-reduced-motion media query to CSS files...

   ✅ dist/css/start-light-default.css
   ✅ dist/css/start-light-information-dense.css
   ✅ dist/css/start-dark-default.css
   ✅ dist/css/start-dark-information-dense.css
   ✅ dist/css/wireframe-light-default.css
   ✅ dist/css/wireframe-light-information-dense.css
   ✅ dist/css/wireframe-dark-default.css
   ✅ dist/css/wireframe-dark-information-dense.css

✅ prefers-reduced-motion media query appended

🔨 Building scoped files (for runtime theme/mode/density switching)...

   ✅ dist/css/scoped/start-light.css (918 tokens)
   ✅ dist/css/scoped/start-dark.css (918 tokens)
   ✅ dist/css/scoped/wireframe-light.css (918 tokens)
   ✅ dist/css/scoped/wireframe-dark.css (918 tokens)
   ✅ dist/css/scoped/density-default.css (343 tokens)
   ✅ dist/css/scoped/density-information-dense.css (343 tokens)

🦸 Building hero image force-light configs (light-mode colors scoped to .dsn-hero--image per theme)...


Token collisions detected (53):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

css
✔︎ dist/css/scoped/start-light-hero-image.css
   ✅ dist/css/scoped/start-light-hero-image.css

Token collisions detected (53):
Use log.verbosity "verbose" or use CLI option --verbose for more details.
Refer to: https://styledictionary.com/reference/logging/

css
✔︎ dist/css/scoped/wireframe-light-hero-image.css
   ✅ dist/css/scoped/wireframe-light-hero-image.css
   ✅ dist/css/scoped/hero-image.css (alle thema's)

📋 dist/json/themes.json

🔗 Creating backward compatibility aliases...

   dist/css/variables.css → dist/css/start-light-default.css
   dist/css/variables-dark.css → dist/css/start-dark-default.css
   dist/scss/_variables.scss → dist/scss/_start-light-default.scss
   dist/scss/_variables-dark.scss → dist/scss/_start-dark-default.scss
   dist/js/tokens.js → dist/js/start-light-default.js
   dist/js/tokens.d.ts → dist/js/start-light-default.d.ts
   dist/js/tokens-dark.js → dist/js/start-dark-default.js
   dist/js/tokens-dark.d.ts → dist/js/start-dark-default.d.ts
   dist/json/tokens.json → dist/json/start-light-default.json
   dist/json/tokens-dark.json → dist/json/start-dark-default.json
   dist/css/variables-dark-scoped.css → dist/css/scoped/start-dark.css

✅ Backward compatibility aliases created

📁 Generated files:

   Full configurations (CSS + SCSS + JS + JSON):
   - start-light-default
   - start-light-information-dense
   - start-dark-default
   - start-dark-information-dense
   - wireframe-light-default
   - wireframe-light-information-dense
   - wireframe-dark-default
   - wireframe-dark-information-dense

   Scoped configurations (CSS only, for runtime switching):
   - dist/css/scoped/{theme}-{mode}.css (theme and mode tokens + dependents)
   - dist/css/scoped/density-*.css (font-size and space tokens + dependents)
   - dist/css/scoped/*-hero-image.css (light colors in a hero, per theme and all themes)

   Theme list: dist/json/themes.json

   Backward compatibility aliases:
   - dist/css/variables.css
   - dist/css/variables-dark.css
   - dist/css/variables-dark-scoped.css
   - dist/scss/_variables.scss, _variables-dark.scss
   - dist/js/tokens.js, tokens-dark.js
   - dist/json/tokens.json, tokens-dark.json

🎉 Build complete!

ℹ tsdown v0.23.5 powered by rolldown v1.2.16
ℹ config file: /home/user/design-system-starter-kit/packages/design-tokens/tsdown.config.ts 
ℹ entry: dist/js/tokens.js, dist/js/tokens-dark.js
ℹ tsconfig: ../../tsconfig.json
ℹ Build start
ℹ dist/js/tokens-dark.cjs  1.33 MB
ℹ dist/js/tokens.cjs       1.33 MB
ℹ 2 files, total: 2.65 MB
✔ Build complete in 112ms
 * does for Start.
 */

const DESIGN_TOKENS = path.resolve(__dirname, '../../../design-tokens');
const MODES = ['light', 'dark'] as const;
const tempDirs: string[] = [];

afterAll(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

/** Builds the export and returns the CSS per mode. */
async function buildExport(
  config: ThemeConfig,
  density: Density = 'default'
): Promise<Record<string, string>> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsn-theme-export-'));
  tempDirs.push(dir);
  const themeDir = path.join(dir, 'theme');
  fs.mkdirSync(themeDir);
  for (const [file, content] of Object.entries(exportTheme(config))) {
    fs.writeFileSync(path.join(themeDir, file), content);
  }

  // config.js reads the viewport range from the base.json of the theme in
  // the repo; here it comes from the export.
  const fluidViewport = readFluidViewport(
    JSON.parse(fs.readFileSync(path.join(themeDir, 'base.json'), 'utf-8'))
  );

  const css: Record<string, string> = {};
  for (const mode of MODES) {
    const config = createFullConfig('start', mode, density);
    const buildPath = path.join(dir, 'dist', mode) + path.sep;
    const sd = new StyleDictionary({
      ...config,
      // The theme files from the export; components and project type from the repo.
      source: config.source.map((source: string) =>
        source.startsWith('src/tokens/themes/start/')
          ? path.join(themeDir, path.basename(source))
          : path.join(DESIGN_TOKENS, source)
      ),
      platforms: {
        css: { ...config.platforms.css, buildPath, fluidViewport },
      },
      log: { verbosity: 'silent', warnings: 'disabled' },
    });
    await sd.buildAllPlatforms();
    css[mode] = fs.readFileSync(
      path.join(buildPath, `start-${mode}-${density}.css`),
      'utf-8'
    );
  }
  return css;
}

/**
 * What Style Dictionary writes: without the line with the build time, and
 * without the prefers-reduced-motion block that build.js appends afterwards.
 */
function styleDictionaryPart(css: string): string {
  const reducedMotion = css.indexOf('\n@media (prefers-reduced-motion');
  return (reducedMotion === -1 ? css : css.slice(0, reducedMotion)).replace(
    /^ \* Generated on .*$/m,
    ''
  );
}

/** The custom properties in the :root block of the built CSS. */
function rootTokens(css: string): Map<string, string> {
  const root = styleDictionaryPart(css);
  return new Map(
    [...root.matchAll(/^\s*(--[\w-]+):\s*(.*?);(?:\s*\/\*.*\*\/)?\s*$/gm)].map(
      (match) => [match[1], match[2]]
    )
  );
}

describe('export van de theme configurator', () => {
  it('bouwt met de standaardconfig precies de CSS van Start', async () => {
    const css = await buildExport(defaultConfig());
    for (const mode of MODES) {
      const start = fs.readFileSync(
        path.join(DESIGN_TOKENS, `dist/css/start-${mode}-default.css`),
        'utf-8'
      );
      expect(styleDictionaryPart(css[mode])).toBe(styleDictionaryPart(start));
    }
  });

  it('bouwt zonder fouten met een andere kleur en een eigen groep', async () => {
    const config = defaultConfig();
    config.colors.intensity = 1.4;
    config.colors.groups['accent-1'] = { base: '#7c3aed' };
    config.colors.groups.info = { base: '#0284c7' };
    config.colors.groups.brand = { base: '#e6194b' };
    const css = await buildExport(config);
    for (const mode of MODES) {
      expect(css[mode]).toMatch(/--dsn-color-brand-bg-default: oklch\(/);
      expect(css[mode]).toMatch(/--dsn-color-info-inverse-bg-default: oklch\(/);
    }
  });

  it.each(['default', 'information-dense'] as Density[])(
    'bouwt eigen fonts, schaal, viewport en ruimte tot precies wat het voorbeeld toont (%s)',
    async (density) => {
      const config = defaultConfig();
      const settings = structuredClone(themeSettings(config));
      settings.typography.fonts.body = {
        font: 'source-sans-3',
        weight: 400,
        boldWeight: 600,
      };
      settings.typography.scale = {
        type: 'modular',
        min: { base: 16, ratio: 1.2 },
        max: { base: 19, ratio: 1.333 },
      };
      settings.space.base = 6;
      settings.space.growth = 1.5;
      Object.assign(config, settings, { viewport: { min: 320, max: 1280 } });

      const css = await buildExport(config, density);
      for (const mode of MODES) {
        const built = rootTokens(css[mode]);
        const resolved = resolveTheme(config, mode, density);
        expect(resolved.length).toBeGreaterThan(500);
        for (const token of resolved) {
          expect(built.get(token.name), token.name).toBe(token.value);
        }
        expect(built.get('--dsn-text-font-family-default')).toBe(
          "'Source Sans 3', sans-serif"
        );
      }
    }
  );

  it.each(['default', 'information-dense'] as Density[])(
    'bouwt vorm, schaduw met tint, focus, beweging en klikdoel tot wat het voorbeeld toont (%s)',
    async (density) => {
      const config: ThemeConfig = {
        ...defaultConfig(),
        shape: {
          radius: { sm: 2, md: 4, lg: 8 },
          formControlRadius: 'md',
          borderWidth: { thin: 2, medium: 3, thick: 6 },
        },
        shadow: { intensity: 1.5, distance: 1.5, blur: 2, tint: 'accent-1' },
        focus: {
          ...themeSettings(defaultConfig()).focus,
          background: '#ffbf47',
          style: 'solid',
          width: 3,
          offset: 2,
        },
        motion: {
          durations: { fast: 80, normal: 160, slow: 300, slower: 450 },
          easings: {
            ...themeSettings(defaultConfig()).motion.easings,
            enter: 'cubic-bezier(0.16, 1, 0.3, 1)',
          },
        },
        pointerTarget: 56,
      };
      const css = await buildExport(config, density);
      for (const mode of MODES) {
        const built = rootTokens(css[mode]);
        for (const token of resolveTheme(config, mode, density)) {
          expect(built.get(token.name), token.name).toBe(token.value);
        }
        expect(built.get('--dsn-form-control-border-radius')).toBe(
          'var(--dsn-border-radius-md)'
        );
        expect(built.get('--dsn-pointer-target-min-block-size')).toBe('3.5rem');
      }
    }
  );

  it('houdt elke schaduw leesbaar voor shadow.js en de Figma-build', () => {
    const config: ThemeConfig = {
      ...defaultConfig(),
      shadow: { intensity: 2, distance: 0.5, blur: 3, tint: 'positive' },
    };
    const files = exportTheme(config);
    const base = JSON.parse(files['base.json']) as {
      dsn: { 'box-shadow': Record<string, { $value: string }> };
    };
    for (const size of ['sm', 'md', 'lg']) {
      const layers = parseBoxShadow(base.dsn['box-shadow'][size].$value) as {
        color: string;
      }[];
      expect(layers.map((layer) => layer.color)).toEqual([
        '{dsn.color.shadow.direct}',
        '{dsn.color.shadow.ambient}',
        '{dsn.color.shadow.highlight}',
      ]);
    }
    for (const mode of MODES) {
      const colors = JSON.parse(files[`colors-${mode}.json`]) as {
        dsn: { color: { shadow: Record<string, { $value: string }> } };
      };
      for (const layer of ['direct', 'ambient', 'highlight']) {
        // The Figma build converts color-mix() to a colour variable.
        expect(
          parseColor(colors.dsn.color.shadow[layer].$value),
          `${mode} ${layer}`
        ).not.toBeNull();
      }
    }
  });
});

/** The rules of a stylesheet without comments: selector to declarations. */
function rules(css: string): Map<string, Map<string, string>> {
  const result = new Map<string, Map<string, string>>();
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const match of withoutComments.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    result.set(
      match[1].trim(),
      new Map(
        [...match[2].matchAll(/(--[\w-]+):\s*([^;]*);/g)].map((item) => [
          item[1],
          item[2].trim(),
        ])
      )
    );
  }
  return result;
}

describe('CSS-export', () => {
  // Two builds with Style Dictionary plus the scoped algorithm over all full
  // configs: only about 1.3 s, but next to the rest of the suite it went
  // over the default limit of 5 s.
  it('is wat de build schrijft als het thema een map naast de thema’s van de starter kit is', async () => {
    // A custom scale (differs per theme and density), a different accent
    // colour and rounded corners.
    const config = defaultConfig();
    config.colors.groups['accent-1'] = { base: '#7c3aed' };
    const settings = themeSettings(config);
    const typography = structuredClone(settings.typography);
    typography.scale = {
      type: 'modular',
      min: { base: 17, ratio: 1.2 },
      max: { base: 20, ratio: 1.25 },
    };
    const shape = structuredClone(settings.shape);
    shape.radius = { sm: 8, md: 16, lg: 32 };
    const theme: ThemeConfig = { ...config, typography, shape };

    // The full configs: the repo's themes from dist, the new theme built
    // with Style Dictionary.
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsn-theme-css-'));
    tempDirs.push(dir);
    const densities: Density[] = ['default', 'information-dense'];
    for (const id of REPO_THEME_IDS) {
      for (const mode of MODES) {
        for (const density of densities) {
          const file = `${id}-${mode}-${density}.css`;
          fs.copyFileSync(
            path.join(DESIGN_TOKENS, 'dist/css', file),
            path.join(dir, file)
          );
        }
      }
    }
    for (const density of densities) {
      const css = await buildExport(theme, density);
      for (const mode of MODES) {
        fs.writeFileSync(
          path.join(dir, `eigen-${mode}-${density}.css`),
          css[mode]
        );
      }
    }
    buildScopedFiles({
      distDir: dir,
      themes: [...REPO_THEME_IDS, 'eigen'],
      modes: [...MODES],
      projectTypes: densities,
    });

    const built = new Map([
      ...rules(
        fs.readFileSync(path.join(dir, 'scoped/eigen-light.css'), 'utf-8')
      ),
      ...rules(
        fs.readFileSync(path.join(dir, 'scoped/eigen-dark.css'), 'utf-8')
      ),
    ]);
    const exported = rules(themeCss(theme, 'eigen', 'https://example.test'));
    exported.delete('.dsn-theme-eigen .dsn-hero--image');
    // A custom scale gives rules per density.
    expect(built.size).toBeGreaterThan(2);
    expect([...exported.keys()]).toEqual([...built.keys()]);
    for (const [selector, declarations] of built) {
      expect(exported.get(selector), selector).toEqual(declarations);
    }
  }, 30_000);
});
