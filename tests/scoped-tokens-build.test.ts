// @vitest-environment node
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error: JavaScript module without types
import { buildScopedFiles } from '../packages/design-tokens/src/config/scoped.js';

/**
 * The derivation of the scoped files, on small made-up configs.
 * tests/scoped-tokens.test.ts checks the real output in a browser; this test
 * pins down the rules (see DR-2026-18).
 */

type Configs = Record<string, Record<string, string>>;

let dir: string;

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

/** Writes a full config per theme x mode x density and builds the scoped files. */
function build(configs: Configs) {
  dir = mkdtempSync(path.join(os.tmpdir(), 'dsn-scoped-'));
  for (const [name, tokens] of Object.entries(configs)) {
    const lines = Object.entries(tokens).map(
      ([token, value]) => `  ${token}: ${value}; /** Beschrijving. */`
    );
    writeFileSync(
      path.join(dir, `${name}.css`),
      `/**\n * Do not edit directly\n */\n\n:root {\n${lines.join('\n')}\n}\n`
    );
  }
  return buildScopedFiles({
    distDir: dir,
    themes: ['a', 'b'],
    modes: ['light', 'dark'],
    projectTypes: ['default', 'dense'],
    themeModeSelector: (theme: string, mode: string) =>
      mode === 'light' ? `.t-${theme}` : `.t-${theme}.m-dark`,
    densitySelectors: { default: ':root, .d-default', dense: '.d-dense' },
  });
}

const read = (file: string) =>
  readFileSync(path.join(dir, 'scoped', file), 'utf8');

/** A set of configs in which every kind of token occurs once. */
function configs(
  overrides: (name: string) => Record<string, string> = () => ({})
) {
  const result: Configs = {};
  for (const theme of ['a', 'b']) {
    for (const mode of ['light', 'dark']) {
      for (const density of ['default', 'dense']) {
        const name = `${theme}-${mode}-${density}`;
        result[name] = {
          '--static': '4px',
          '--color': mode === 'dark' ? 'black' : 'white',
          '--button': 'var(--color)',
          '--space': density === 'dense' ? '1rem' : '2rem',
          '--space-lg': density === 'dense' ? '2rem' : '3rem',
          '--card': 'var(--space)',
          // A different size per theme, and that size differs per density.
          '--padding': theme === 'b' ? 'var(--space-lg)' : 'var(--space)',
          ...overrides(name),
        };
      }
    }
  }
  return result;
}

describe('buildScopedFiles', () => {
  it('neemt een token op die naar een verschillende token verwijst', () => {
    build(configs());
    const dark = read('a-dark.css');
    expect(dark).toContain('.t-a.m-dark {');
    expect(dark).toContain('  --color: black;');
    expect(dark).toContain('  --button: var(--color);');
    expect(dark).not.toMatch(/^\s*--static:/m);
    expect(dark).not.toMatch(/^\s*--space:/m);
    // Descriptions are already in the full config.
    expect(dark).not.toContain('Beschrijving');
  });

  it('geeft elk thema x mode-bestand dezelfde set tokens', () => {
    build(configs());
    const names = (file: string) =>
      [...read(file).matchAll(/^\s*(--[\w-]+):/gm)].map((m) => m[1]).sort();
    expect(names('a-light.css')).toEqual(names('b-dark.css'));
    expect(names('a-light.css')).toEqual(['--button', '--color', '--padding']);
  });

  it('zet een declaratie die per thema verschilt met specificiteit 0 in het density-bestand', () => {
    build(configs());
    const dense = read('density-dense.css');
    expect(dense).toMatch(/^\.d-dense \{\n {2}--space: 1rem;/m);
    expect(dense).toContain('  --card: var(--space);');
    expect(dense).toMatch(
      /^:where\(\.d-dense\) \{\n {2}--padding: var\(--space\);\n\}/m
    );
    // Theme b differs from :root; its dark variant does not differ from its light variant.
    expect(dense).toMatch(
      /^:where\(\.t-b\) :where\(\.d-dense\) \{\n {2}--padding: var\(--space-lg\);\n\}/m
    );
    expect(dense).not.toContain(':where(.t-b.m-dark)');
    expect(dense).not.toContain(':where(.t-a');
    // In the theme file --padding does not differ per density: plain rule.
    expect(read('b-light.css')).toContain('  --padding: var(--space-lg);');
    expect(read('b-light.css')).not.toContain(':where');
  });

  it('meldt een token die in een config ontbreekt', () => {
    const results = build(
      configs((name) => (name.startsWith('a-') ? { '--backdrop': 'grey' } : {}))
    );
    const b = results.find((r: { file: string }) => r.file === 'b-light.css');
    expect(b.missing).toEqual(['--backdrop']);
    expect(read('a-light.css')).toContain('  --backdrop: grey;');
  });

  describe('een declaratie die op beide assen verschilt', () => {
    // Like a fluid size when theme b has its own scale: in default a
    // different clamp() per theme, in dense a reference to the min value.
    const ownScale = (name: string) => ({
      '--size-min': name.startsWith('b-') ? '2rem' : '1rem',
      '--size': name.endsWith('dense')
        ? 'var(--size-min)'
        : name.startsWith('b-')
          ? 'clamp(2rem, 3vw, 4rem)'
          : 'clamp(1rem, 2vw, 3rem)',
      // Only differs per density, but is in the theme file because in
      // default it refers to --size.
      '--gap': name.endsWith('dense') ? '1px' : 'var(--size)',
    });

    it('krijgt in het themabestand een regel per density', () => {
      build(configs(ownScale));
      const b = read('b-light.css');
      expect(b).toMatch(
        /^\.t-b \{\n[^}]*\n {2}--size: clamp\(2rem, 3vw, 4rem\);/m
      );
      expect(b).toMatch(/^\.t-b \{\n[^}]*\n {2}--gap: var\(--size\);/m);
      expect(b).toMatch(
        /^:where\(\.d-dense\) \.t-b \{\n {2}--size: var\(--size-min\);\n {2}--gap: 1px;\n\}/m
      );
      expect(b).toMatch(
        /^:where\(\.d-dense\) :where\(\.d-default\) \.t-b, \.t-b:where\(\.d-default\) \{\n {2}--size: clamp\(2rem, 3vw, 4rem\);\n {2}--gap: var\(--size\);\n\}/m
      );
      expect(b).toMatch(
        /^\.t-b:where\(\.d-dense\) \{\n {2}--size: var\(--size-min\);\n {2}--gap: 1px;\n\}/m
      );
      // The theme file wins on a single element, so no specificity 0.
      expect(b).not.toMatch(/^:where\(\.t-b\)/m);
    });

    it('staat in het density-bestand met specificiteit 0 als hij per thema verschilt', () => {
      build(configs(ownScale));
      // In dense the declaration is the same for every theme: plain rule.
      expect(read('density-dense.css')).toMatch(
        /^\.d-dense \{\n[^}]*\n {2}--size: var\(--size-min\);/m
      );
      const def = read('density-default.css');
      expect(def).not.toMatch(/^:root, \.d-default \{\n[^}]*--size:/m);
      expect(def).toMatch(
        /^:where\(:root, \.d-default\) \{\n[^}]*\n {2}--size: clamp\(1rem, 2vw, 3rem\);/m
      );
      expect(def).toMatch(
        /^:where\(\.t-b\) :where\(:root, \.d-default\) \{\n[^}]*\n {2}--size: clamp\(2rem, 3vw, 4rem\);/m
      );
    });
  });
});
