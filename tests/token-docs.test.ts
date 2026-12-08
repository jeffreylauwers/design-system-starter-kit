import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync, readdirSync } from 'fs';
import path from 'path';

/**
 * The token tables in Storybook come from the design tokens, not from the
 * Markdown. A `.docs.md` only contains markers such as
 * `<!-- tokens: checkbox-group -->`; `DocsMarkdown` turns them into a table
 * with the names and descriptions from `token-docs.json` when rendering.
 *
 * This test guards that it stays that way:
 * - every marker points to an existing component or token;
 * - every component with tokens has a marker somewhere, so a new component
 *   does not silently stay without a table;
 * - a token name in the text of a docs page also really exists (as a token
 *   or as a custom property in the component CSS).
 *
 * `token-docs.json` is build output: run `pnpm build` first.
 */

const ROOT = path.resolve(__dirname, '..');
const TOKEN_DOCS = path.join(
  ROOT,
  'packages/design-tokens/dist/json/token-docs.json'
);
const DOCS_DIR = path.join(ROOT, 'packages/storybook/src');
const COMPONENT_TOKENS_DIR = path.join(
  ROOT,
  'packages/design-tokens/src/tokens/components'
);

interface TokenDoc {
  name: string;
  description: string;
  component: string | null;
}

const MARKER = /<!--\s*tokens:\s*(.*?)\s*-->/g;

function readTokens(): TokenDoc[] {
  if (!existsSync(TOKEN_DOCS)) {
    throw new Error(
      `${path.relative(ROOT, TOKEN_DOCS)} ontbreekt: draai eerst pnpm build`
    );
  }
  return JSON.parse(readFileSync(TOKEN_DOCS, 'utf8')).tokens;
}

const docs = readdirSync(DOCS_DIR)
  .filter((file) => file.endsWith('.docs.md'))
  .map((file) => ({
    file,
    text: readFileSync(path.join(DOCS_DIR, file), 'utf8'),
  }));

function markerItems(text: string): string[] {
  return [...text.matchAll(MARKER)].flatMap((match) =>
    match[1].split(/\s+/).filter(Boolean)
  );
}

/** Custom properties a component sets itself, such as `--dsn-stack-space`. */
function declaredCustomProperties(): Set<string> {
  const names = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(css|tsx?)$/.test(entry.name)) {
        const source = readFileSync(full, 'utf8');
        for (const match of source.matchAll(
          /['"]?(--dsn-[a-z0-9-]+)['"]?\??\s*:/g
        )) {
          names.add(match[1]);
        }
      }
    }
  };
  walk(path.join(ROOT, 'packages/components-html/src'));
  walk(path.join(ROOT, 'packages/components-react/src'));
  return names;
}

describe('token-tabellen in Storybook', () => {
  const tokens = readTokens();
  const tokenNames = new Set(tokens.map((token) => token.name));
  const components = new Set(
    tokens.map((token) => token.component).filter(Boolean)
  );

  it('elke marker wijst naar een bestaand component of token', () => {
    const unknown = docs.flatMap(({ file, text }) =>
      markerItems(text)
        .filter((item) =>
          item.startsWith('--') ? !tokenNames.has(item) : !components.has(item)
        )
        .map((item) => `${file}: ${item}`)
    );
    expect(unknown).toEqual([]);
  });

  it('elk component-tokenbestand heeft een tabel in Storybook', () => {
    const documented = new Set(docs.flatMap(({ text }) => markerItems(text)));
    const missing = readdirSync(COMPONENT_TOKENS_DIR)
      .filter((file) => file.endsWith('.json'))
      .map((file) => path.basename(file, '.json'))
      .filter((component) => !documented.has(component));
    expect(missing).toEqual([]);
  });

  it('geen handgeschreven token-tabellen', () => {
    const handWritten = docs
      .filter(({ text }) => /^\|\s*`--dsn-[a-z0-9-]+`/m.test(text))
      .map(({ file }) => file);
    expect(handWritten).toEqual([]);
  });

  it('token-namen in de tekst bestaan', () => {
    const declared = declaredCustomProperties();
    const unknown = docs.flatMap(({ file, text }) =>
      [...text.replace(MARKER, '').matchAll(/`(--dsn-[a-z0-9-]+)`/g)]
        .map((match) => match[1])
        .filter((name) => !tokenNames.has(name) && !declared.has(name))
        .map((name) => `${file}: ${name}`)
    );
    expect([...new Set(unknown)]).toEqual([]);
  });
});
