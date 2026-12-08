// @vitest-environment node
import { execFileSync } from 'node:child_process';
import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  applyBaseSettings,
  readBaseSettings,
} from '../packages/theme-engine/src/index.ts';

/**
 * Switching at runtime with classes, measured in a real browser.
 *
 * jsdom does not compute custom properties from stylesheets, so this test
 * runs Chromium through Playwright. Per scenario it builds two clean
 * documents:
 *
 * - the reference: the full config of that combination on `:root`, as
 *   `css/dark` does;
 * - the class route from docs/00-getting-started.md: `css` (Start light on
 *   `:root`) plus all scoped files, with the classes on a container.
 *
 * On an element inside the container every custom property must have the
 * same computed value as in the reference, and a real button and a real
 * text field must look the same.
 *
 * Why that does not just work: a custom property is resolved on the element
 * where it is declared. A component token such as
 * `--dsn-button-default-color: var(--dsn-color-action-1-color-default)` that
 * is only set on `:root` is inherited inside a dark container as the already
 * resolved light value. See DR-2026-18.
 *
 * Every scenario runs on two sets of tokens: the build from dist, and a
 * temporary build in which Start has its own fluid scale. In it, a font size
 * differs on both axes: a different clamp() per theme in default, and a
 * var() to the min value in information-dense.
 */

const TOKENS = path.resolve(__dirname, '..', 'packages', 'design-tokens');
const COMPONENTS = path.resolve(
  __dirname,
  '..',
  'packages',
  'components-html',
  'src'
);

const read = (file: string) => readFileSync(file, 'utf8');

const THEME_FILES = [
  'start-light',
  'start-dark',
  'wireframe-light',
  'wireframe-dark',
];
const DENSITY_FILES = ['density-default', 'density-information-dense'];

const COMPONENT_CSS = ['button/button.css', 'text-input/text-input.css']
  .map((file) => read(path.join(COMPONENTS, file)))
  .join('\n');

const PROBE = `
  <div id="probe">
    <button type="button" class="dsn-button dsn-button--default">
      <span class="dsn-button__label">Opslaan</span>
    </button>
    <input type="text" class="dsn-text-input" />
  </div>`;

/** All custom properties a full config sets on :root. */
function declaredNames(css: string): string[] {
  const root = css.slice(0, css.indexOf('@media'));
  return [...root.matchAll(/^\s*(--[\w-]+):/gm)].map((match) => match[1]);
}

/** A document with the given CSS and the probe inside nested containers. */
function htmlDocument(css: string[], containers: string[]): string {
  const body = containers.reduceRight(
    (inner, className) => `<div class="${className}">${inner}</div>`,
    PROBE
  );
  const styles = [...css, COMPONENT_CSS]
    .map((text) => `<style>${text}</style>`)
    .join('\n');
  return `<!doctype html><html><head>${styles}</head><body>${body}</body></html>`;
}

interface Measurement {
  tokens: Record<string, string>;
  components: Record<string, string>;
}

async function measure(
  page: Page,
  html: string,
  names: string[]
): Promise<Measurement> {
  await page.setContent(html);
  return page.evaluate((tokenNames) => {
    const probe = document.getElementById('probe')!;
    const style = getComputedStyle(probe);
    const tokens = Object.fromEntries(
      tokenNames.map((name) => [name, style.getPropertyValue(name).trim()])
    );

    const button = getComputedStyle(probe.querySelector('.dsn-button')!);
    const input = getComputedStyle(probe.querySelector('.dsn-text-input')!);
    const components = {
      'button color': button.color,
      'button background-color': button.backgroundColor,
      'button border-radius': button.borderTopLeftRadius,
      'button font-family': button.fontFamily,
      'button font-size': button.fontSize,
      'button padding-inline-start': button.paddingInlineStart,
      'text-input padding-block-start': input.paddingBlockStart,
      'text-input border-width': input.borderTopWidth,
      'text-input color': input.color,
    };
    return { tokens, components };
  }, names);
}

interface Scenario {
  name: string;
  /** Classes per container, from outside to inside. */
  containers: string[];
  /** The full config that gives the same result on :root. */
  reference: string;
}

/** A full config or scoped file from the dist folder of a set of tokens. */
interface Dist {
  fullConfig: (name: string) => string;
  scoped: (name: string) => string;
}

const distAt = (dist: string): Dist => ({
  fullConfig: (name) => read(path.join(dist, 'css', `${name}.css`)),
  scoped: (name) => read(path.join(dist, 'css', 'scoped', `${name}.css`)),
});

/**
 * Builds the tokens again in a temporary folder, with Start having its own
 * fluid scale: a modular typography, a different growth factor for space and
 * a different viewport range. Wireframe keeps the scale from git. That is
 * what an export from the theme configurator with its own font sizes or
 * space looks like.
 *
 * node_modules is a symlink to the one of design-tokens, so the pnpm links
 * keep working.
 */
function buildWithOwnScale(dir: string): string {
  cpSync(path.join(TOKENS, 'src'), path.join(dir, 'src'), { recursive: true });
  cpSync(path.join(TOKENS, 'package.json'), path.join(dir, 'package.json'));
  symlinkSync(
    path.join(TOKENS, 'node_modules'),
    path.join(dir, 'node_modules'),
    'dir'
  );

  const file = path.join(dir, 'src', 'tokens', 'themes', 'start', 'base.json');
  const base: unknown = JSON.parse(read(file));
  const current = readBaseSettings(base);
  const own = applyBaseSettings(base, {
    typography: {
      ...current.typography,
      scale: {
        type: 'modular',
        min: { base: 15, ratio: 1.2 },
        max: { base: 18, ratio: 1.3 },
      },
    },
    space: { ...current.space, growth: 1.4 },
    viewport: { min: 320, max: 1600 },
  });
  writeFileSync(file, `${JSON.stringify(own, null, 2)}\n`);

  execFileSync(process.execPath, ['src/config/build.js'], {
    cwd: dir,
    stdio: 'pipe',
  });
  return path.join(dir, 'dist');
}

const SCENARIOS: Scenario[] = [
  { name: 'geen klassen', containers: [''], reference: 'start-light-default' },
  {
    name: 'Start dark',
    containers: ['dsn-theme-start dsn-mode-dark'],
    reference: 'start-dark-default',
  },
  {
    name: 'Wireframe light',
    containers: ['dsn-theme-wireframe'],
    reference: 'wireframe-light-default',
  },
  {
    name: 'Wireframe dark',
    containers: ['dsn-theme-wireframe dsn-mode-dark'],
    reference: 'wireframe-dark-default',
  },
  {
    name: 'dense',
    containers: ['dsn-density-dense'],
    reference: 'start-light-information-dense',
  },
  {
    name: 'Start dark en dense op één element',
    containers: ['dsn-theme-start dsn-mode-dark dsn-density-dense'],
    reference: 'start-dark-information-dense',
  },
  {
    name: 'Wireframe dark en dense op één element',
    containers: ['dsn-theme-wireframe dsn-mode-dark dsn-density-dense'],
    reference: 'wireframe-dark-information-dense',
  },
  {
    name: 'dense binnen Start dark',
    containers: ['dsn-theme-start dsn-mode-dark', 'dsn-density-dense'],
    reference: 'start-dark-information-dense',
  },
  {
    name: 'dense binnen Wireframe',
    containers: ['dsn-theme-wireframe', 'dsn-density-dense'],
    reference: 'wireframe-light-information-dense',
  },
  {
    name: 'Wireframe binnen dense',
    containers: ['dsn-density-dense', 'dsn-theme-wireframe'],
    reference: 'wireframe-light-information-dense',
  },
  {
    name: 'default binnen dense',
    containers: ['dsn-density-dense', 'dsn-density-default'],
    reference: 'start-light-default',
  },
  {
    name: 'Start binnen Wireframe',
    containers: ['dsn-theme-wireframe', 'dsn-theme-start'],
    reference: 'start-light-default',
  },
  {
    name: 'Wireframe binnen Start dark (mode erft mee)',
    containers: ['dsn-theme-start dsn-mode-dark', 'dsn-theme-wireframe'],
    reference: 'wireframe-dark-default',
  },
  {
    name: 'dark op de ouder, thema op het kind',
    containers: ['dsn-mode-dark', 'dsn-theme-wireframe'],
    reference: 'wireframe-dark-default',
  },
  {
    name: 'Start dark binnen dense',
    containers: ['dsn-density-dense', 'dsn-theme-start dsn-mode-dark'],
    reference: 'start-dark-information-dense',
  },
  {
    name: 'Wireframe en default op één element binnen dense',
    containers: [
      'dsn-density-dense',
      'dsn-theme-wireframe dsn-density-default',
    ],
    reference: 'wireframe-light-default',
  },
  {
    name: 'Wireframe binnen default binnen dense',
    containers: [
      'dsn-density-dense',
      'dsn-density-default',
      'dsn-theme-wireframe',
    ],
    reference: 'wireframe-light-default',
  },
  {
    name: 'default binnen Wireframe binnen dense',
    containers: [
      'dsn-density-dense',
      'dsn-theme-wireframe',
      'dsn-density-default',
    ],
    reference: 'wireframe-light-default',
  },
  {
    name: 'Start binnen dense binnen Wireframe',
    containers: ['dsn-theme-wireframe', 'dsn-density-dense', 'dsn-theme-start'],
    reference: 'start-light-information-dense',
  },
  {
    name: 'dark en dense op de ouder, thema op het kind',
    containers: ['dsn-mode-dark dsn-density-dense', 'dsn-theme-wireframe'],
    reference: 'wireframe-dark-information-dense',
  },
];

// The import order must not matter: with equal specificity the last rule
// wins, so both orders must give the same result.
const ORDERS = {
  'thema eerst': [...THEME_FILES, ...DENSITY_FILES],
  'dichtheid eerst': [...DENSITY_FILES, ...THEME_FILES],
};

interface TokenSet {
  name: string;
  /** Returns the dist folder, and what needs to be cleaned up afterwards. */
  prepare: () => { dist: string; cleanup?: () => void };
  ownScale?: boolean;
}

const TOKEN_SETS: TokenSet[] = [
  {
    name: 'tokens uit dist',
    prepare: () => ({ dist: path.join(TOKENS, 'dist') }),
  },
  {
    name: 'Start met een eigen fluid schaal',
    ownScale: true,
    prepare: () => {
      const dir = mkdtempSync(path.join(os.tmpdir(), 'dsn-own-scale-'));
      const cleanup = () => rmSync(dir, { recursive: true, force: true });
      try {
        return { dist: buildWithOwnScale(dir), cleanup };
      } catch (error) {
        cleanup();
        throw error;
      }
    },
  },
];

/** The declaration of a token in a full config. */
function declaration(css: string, name: string): string | undefined {
  return css.match(new RegExp(`^\\s*${name}:\\s*(.*?);`, 'm'))?.[1];
}

describe('scoped tokens: klassen geven dezelfde waarden als de volledige config', () => {
  let browser: Browser;
  let page: Page;

  beforeAll(async () => {
    browser = await chromium.launch();
    page = await browser.newPage();
  }, 60_000);

  afterAll(async () => {
    await browser?.close();
  });

  for (const set of TOKEN_SETS) {
    describe(set.name, () => {
      let dist: Dist;
      let cleanup: (() => void) | undefined;

      beforeAll(() => {
        const prepared = set.prepare();
        dist = distAt(prepared.dist);
        cleanup = prepared.cleanup;
      }, 120_000);

      afterAll(() => cleanup?.());

      if (set.ownScale) {
        // Without this difference this set tests nothing new.
        it('verschilt de declaratie van een lettergrootte op beide assen', () => {
          const md = (config: string) =>
            declaration(dist.fullConfig(config), '--dsn-text-font-size-md');
          expect(md('start-light-default')).toMatch(/^clamp\(/);
          expect(md('wireframe-light-default')).toMatch(/^clamp\(/);
          expect(md('start-light-default')).not.toBe(
            md('wireframe-light-default')
          );
          expect(md('start-light-information-dense')).toBe(
            'var(--dsn-text-font-size-min-md)'
          );
        });
      }

      for (const [order, files] of Object.entries(ORDERS)) {
        describe(order, () => {
          for (const scenario of SCENARIOS) {
            it(scenario.name, { timeout: 30_000 }, async () => {
              const referenceCss = dist.fullConfig(scenario.reference);
              const names = declaredNames(referenceCss);

              const expected = await measure(
                page,
                htmlDocument([referenceCss], ['']),
                names
              );
              const actual = await measure(
                page,
                htmlDocument(
                  [dist.fullConfig('variables'), ...files.map(dist.scoped)],
                  scenario.containers
                ),
                names
              );

              const mismatches = names.filter(
                (name) => actual.tokens[name] !== expected.tokens[name]
              );
              const sample = mismatches
                .slice(0, 8)
                .map(
                  (name) =>
                    `  ${name}: ${actual.tokens[name] || '(leeg)'}, verwacht ${expected.tokens[name]}`
                )
                .join('\n');
              expect
                .soft(
                  mismatches.length,
                  `${mismatches.length} van ${names.length} tokens wijken af van ${scenario.reference}:\n${sample}`
                )
                .toBe(0);
              expect.soft(actual.components).toEqual(expected.components);
            });
          }
        });
      }
    });
  }
});
