import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * docs/02-design-tokens-reference.md explains the semantic tokens and leaves
 * the values to Storybook. This test keeps its lists of groups complete.
 */

const ROOT = join(import.meta.dirname, '..');
const START = join(ROOT, 'packages/design-tokens/src/tokens/themes/start');

const doc = readFileSync(
  join(ROOT, 'docs/02-design-tokens-reference.md'),
  'utf8'
);

type TokenTree = Record<string, unknown>;

function tokens(file: string): TokenTree {
  return JSON.parse(readFileSync(join(START, file), 'utf8')).dsn;
}

function sorted(values: Iterable<string>): string[] {
  return [...new Set(values)].sort();
}

const base = tokens('base.json');
const colors = tokens('colors-light.json');
const colorTree = colors.color as Record<string, TokenTree>;

describe('docs/02-design-tokens-reference.md', () => {
  it('lists exactly the semantic groups that exist', () => {
    const listed = [...doc.matchAll(/^\| `dsn\.([a-z-]+)\.\*`/gm)].map(
      (match) => match[1]
    );
    expect(sorted(listed)).toEqual(
      sorted([...Object.keys(base), ...Object.keys(colors)])
    );
  });

  it('lists exactly the color groups that exist, with their inverse', () => {
    const listed = [
      ...doc.matchAll(/^\| `([a-z0-9-]+)` *\| `([a-z0-9-]+-inverse)`/gm),
    ].flatMap((match) => [match[1], match[2]]);
    const existing = Object.keys(colorTree).filter(
      (group) => 'bg-default' in colorTree[group]
    );
    expect(sorted(listed)).toEqual(sorted(existing));
  });

  it('lists exactly the properties of a color group', () => {
    const section = doc
      .split('### Eigenschappen per kleurgroep')[1]
      .split('```')[0];
    const listed = [...section.matchAll(/`((?:bg|border|color)-[a-z]+)`/g)].map(
      (match) => match[1]
    );
    expect(sorted(listed)).toEqual(sorted(Object.keys(colorTree.neutral)));
  });
});
