import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import path from 'path';

/**
 * Every `var(--dsn-...)` in the component CSS points to something that exists.
 *
 * What went wrong here: the `::backdrop` of ModalDialog and Drawer read
 * `var(--dsn-backdrop-background, rgba(0, 0, 0, 0.5))`. That token does not
 * exist (it is called `--dsn-backdrop-background-color`), so the hardcoded
 * fallback applied in every theme and every mode, and no check noticed. A
 * `var()` to an unknown name fails silently in the browser: with a fallback,
 * the fallback wins; without one, the declaration is invalid and the
 * property falls back to its initial value.
 *
 * `component-tokens-used.test.ts` guards the other direction (every
 * component token is read). This test guards:
 *
 * 1. Every `var(--dsn-...)` in components-html and in the shadow CSS of
 *    components-web is a token, a custom property the component CSS sets
 *    itself (such as `--dsn-stack-space` or `--dsn-alert-color`), or is in
 *    `NOT_A_TOKEN` with a reason.
 * 2. Every custom property the component CSS sets that is not a token is
 *    also read somewhere. Otherwise a typo in an override list (see rule 8
 *    in CLAUDE.md, inverse context) silently does nothing.
 *
 * Tokens come from the source JSON, not from the build: this test does not
 * need to run after `pnpm build`. Prettier sometimes puts `var(` and the name
 * on separate lines; that is why there is `\s*` in between.
 */

const ROOT = path.resolve(__dirname, '..');
const TOKENS_DIR = path.join(ROOT, 'packages/design-tokens/src/tokens');
const CSS_DIRS = [
  'packages/components-html/src',
  'packages/components-web/src',
].map((dir) => path.join(ROOT, dir));

/**
 * Custom properties that are deliberately not a token: you set them per
 * instance, in a `style` attribute or through a React prop.
 */
const NOT_A_TOKEN: Record<string, string> = {
  '--dsn-hero-bg-image':
    'achtergrondafbeelding per Hero, via style of de backgroundImage-prop',
  '--dsn-color-swatch-color':
    'de kleur die een ColorSwatch toont, via style of de color-prop',
};

type TokenTree = { [key: string]: TokenTree | string };

function files(dir: string, pattern: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return files(full, pattern);
    return pattern.test(entry.name) ? [full] : [];
  });
}

/** All tokens as CSS name: `dsn.backdrop.blur` → `--dsn-backdrop-blur`. */
function tokenNames(): Set<string> {
  const names = new Set<string>();
  const walk = (node: TokenTree, trail: string[]) => {
    if ('$value' in node) {
      names.add(`--${trail.join('-')}`);
      return;
    }
    for (const [name, child] of Object.entries(node)) {
      if (typeof child === 'object') walk(child, [...trail, name]);
    }
  };
  for (const file of files(TOKENS_DIR, /\.json$/)) {
    walk(JSON.parse(readFileSync(file, 'utf8')), []);
  }
  return names;
}

const tokens = tokenNames();

/** Name → the files in which it is read (`var()`) or set (`--name:`). */
const read = new Map<string, Set<string>>();
const declared = new Map<string, Set<string>>();

function add(into: Map<string, Set<string>>, name: string, file: string) {
  if (!into.has(name)) into.set(name, new Set());
  into.get(name)!.add(path.relative(ROOT, file));
}

for (const file of CSS_DIRS.flatMap((dir) => files(dir, /\.css$/))) {
  const css = readFileSync(file, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  for (const [, name] of css.matchAll(/var\(\s*(--dsn-[a-z0-9-]+)/g)) {
    add(read, name, file);
  }
  for (const [, name] of css.matchAll(/(--dsn-[a-z0-9-]+)\s*:/g)) {
    add(declared, name, file);
  }
}

const where = (entries: [string, Set<string>][]) =>
  entries.map(([name, in_]) => `${name} (${[...in_].join(', ')})`);

describe('custom properties in de component-CSS', () => {
  it('lezen alleen tokens, eigen custom properties of bekende uitzonderingen', () => {
    const unknown = [...read].filter(
      ([name]) =>
        !tokens.has(name) && !declared.has(name) && !(name in NOT_A_TOKEN)
    );
    expect(where(unknown)).toEqual([]);
  });

  it('die de CSS zelf zet en geen token zijn, worden ook gelezen', () => {
    const unread = [...declared].filter(
      ([name]) => !tokens.has(name) && !read.has(name)
    );
    expect(where(unread)).toEqual([]);
  });

  it('NOT_A_TOKEN bevat alleen namen die nog gelezen worden en geen token zijn', () => {
    const stale = Object.keys(NOT_A_TOKEN).filter(
      (name) => !read.has(name) || tokens.has(name)
    );
    expect(stale).toEqual([]);
  });
});
