// @vitest-environment node
import { describe, it, expect, afterAll } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import StyleDictionary from 'style-dictionary';
import { readFluidViewport } from '@dsn-starter-kit/theme-engine';
// @ts-expect-error - build-script zonder type-declaraties
import { createFullConfig } from '../../../design-tokens/src/config/config.js';
import {
  baseSettings,
  defaultConfig,
  exportTheme,
  resolveTheme,
} from './theme';
import type { Density, ThemeConfig } from './theme';

/**
 * De export van de theme configurator moet direct in de starter kit passen.
 * Deze test zet de geëxporteerde bestanden in een tijdelijke themamap en
 * bouwt ze met de Style Dictionary-config van design-tokens, zoals
 * `pnpm build:tokens` dat doet voor Start.
 */

const DESIGN_TOKENS = path.resolve(__dirname, '../../../design-tokens');
const MODES = ['light', 'dark'] as const;
const tempDirs: string[] = [];

afterAll(() => {
  for (const dir of tempDirs) fs.rmSync(dir, { recursive: true, force: true });
});

/** Bouwt de export en geeft de CSS per mode terug. */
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

  // config.js leest het viewportbereik uit base.json van het thema in de
  // repo; hier komt het uit de export.
  const fluidViewport = readFluidViewport(
    JSON.parse(fs.readFileSync(path.join(themeDir, 'base.json'), 'utf-8'))
  );

  const css: Record<string, string> = {};
  for (const mode of MODES) {
    const config = createFullConfig('start', mode, density);
    const buildPath = path.join(dir, 'dist', mode) + path.sep;
    const sd = new StyleDictionary({
      ...config,
      // De themabestanden uit de export; componenten en project type uit de repo.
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
 * Wat Style Dictionary schrijft: zonder de regel met de bouwtijd, en zonder
 * het prefers-reduced-motion-blok dat build.js er daarna achter zet.
 */
function styleDictionaryPart(css: string): string {
  const reducedMotion = css.indexOf('\n@media (prefers-reduced-motion');
  return (reducedMotion === -1 ? css : css.slice(0, reducedMotion)).replace(
    /^ \* Generated on .*$/m,
    ''
  );
}

/** De custom properties in het :root-blok van de gebouwde CSS. */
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
      const settings = structuredClone(baseSettings(config));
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
});
