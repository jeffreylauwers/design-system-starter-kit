// @vitest-environment node
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The install instructions load the design tokens before the component CSS.
 *
 * No other stylesheet contains the tokens: not core/css and not the CSS of the
 * components. Without them every component renders unstyled, and nothing
 * reports an error, so an example that forgets them looks fine in review.
 */

const ROOT = path.resolve(__dirname, '..');

const FILES = [
  'README.md',
  'docs/04-development-workflow.md',
  'docs/00-getting-started.md',
  'packages/storybook/src/Introduction.code.ts',
  ...readdirSync(path.join(ROOT, 'packages'))
    .filter((name) => name === 'core' || name.startsWith('components-'))
    .map((name) => `packages/${name}/README.md`),
];

const TOKENS_CSS =
  /@dsn-starter-kit\/design-tokens\/(css'|dist\/css\/variables\.css)/;
const NEEDS_TOKENS =
  /@dsn-starter-kit\/(core\/css'|components-react\/css'|core\/dist\/core\.css|components-html\/dist\/components\.css)/;
const INSTALL =
  /^(?:npm install|pnpm add) .*@dsn-starter-kit\/components-(?:react|html)\b.*$/gm;

/** Fenced blocks in Markdown, template literals in the Storybook code file. */
function codeBlocks(file: string): string[] {
  const text = readFileSync(path.join(ROOT, file), 'utf-8');
  const pattern = file.endsWith('.ts')
    ? /= `\n([\s\S]*?)`;/g
    : /^```\w*\n([\s\S]*?)^```/gm;
  return [...text.matchAll(pattern)].map((match) => match[1]);
}

describe('install instructions', () => {
  it.each(['core/src/styles/reset.css', 'core/src/styles/utilities.css'])(
    '%s defines no design tokens, so the examples have to import them',
    (file) => {
      const css = readFileSync(path.join(ROOT, 'packages', file), 'utf-8');
      expect(css).not.toMatch(/^\s*--dsn-[\w-]+:/m);
    }
  );

  it.each([
    'README.md',
    'docs/00-getting-started.md',
    'packages/storybook/src/Introduction.code.ts',
    'packages/components-react/README.md',
    'packages/components-html/README.md',
  ])('%s has an example that loads the component CSS', (file) => {
    expect(codeBlocks(file).some((code) => NEEDS_TOKENS.test(code))).toBe(true);
  });

  it.each(FILES)('%s loads the tokens before the other CSS', (file) => {
    for (const code of codeBlocks(file)) {
      const other = code.search(NEEDS_TOKENS);
      if (other === -1) continue;
      // The workflow doc shows what core exports, not how to install it.
      if (code.includes('no design tokens')) continue;
      const tokens = code.search(TOKENS_CSS);
      expect(tokens, `no design-tokens CSS in:\n${code}`).not.toBe(-1);
      expect(tokens, `tokens come too late in:\n${code}`).toBeLessThan(other);
    }
  });

  it.each(FILES)('%s installs design-tokens with the components', (file) => {
    for (const code of codeBlocks(file)) {
      for (const [command] of code.matchAll(INSTALL)) {
        expect(command).toContain('@dsn-starter-kit/design-tokens');
      }
    }
  });
});
