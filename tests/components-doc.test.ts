// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

import manifest from '../packages/components-html/manifest';
import type { Category } from '../packages/components-html/manifest';

/**
 * The overview in docs/03-components.md lists every component from the
 * manifest once, in the table of its category, with links that exist.
 *
 * The document only points to sources; without this test a new component or a
 * renamed file would go unnoticed.
 */

const ROOT = path.resolve(__dirname, '..');
const DOC = 'docs/03-components.md';
const STORIES = path.join(ROOT, 'packages/storybook/src');
const doc = readFileSync(path.join(ROOT, DOC), 'utf-8');

const HEADINGS: Record<Category, string> = {
  layout: 'Layout',
  section: 'Layout',
  content: 'Content',
  'display-feedback': 'Weergave en feedback',
  navigation: 'Navigatie en paginastructuur',
  branding: 'Branding en toegankelijkheid',
  accessibility: 'Branding en toegankelijkheid',
  'form-input': 'Formulieren: invoer',
  'form-option': 'Formulieren: keuzes',
  'form-field': 'Formulieren: veldopbouw',
};

/** Components documented on the docs page of another component. */
const DOCS_PAGE: Record<string, string> = { FormFieldLegend: 'FormFieldset' };

const kebab = (name: string) =>
  name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();

interface Row {
  heading: string;
  name: string;
  docsPage: string;
  files: string;
}

function readRows(): Row[] {
  const rows: Row[] = [];
  let heading = '';
  for (const line of doc.split('\n')) {
    if (line.startsWith('#')) heading = line.replace(/^#+ /, '');
    const match = line.match(
      /^\| \[(\w+)\]\(\S+\?path=\/docs\/(\S+)\)\s*\|.*\|(.*)\|$/
    );
    if (match) {
      const [, name, docsPage, files] = match;
      rows.push({ heading, name, docsPage, files });
    }
  }
  return rows;
}

function docsPageId(name: string): string {
  const file = path.join(STORIES, `${DOCS_PAGE[name] ?? name}.stories.tsx`);
  const title = readFileSync(file, 'utf-8').match(/^ {2}title: '(.+)'/m)![1];
  return `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}--docs`;
}

const rows = readRows();

describe('overview in docs/03-components.md', () => {
  it('lists every component once, under the heading of its category', () => {
    const actual = rows.map((row) => `${row.heading}: ${row.name}`).sort();
    const expected = manifest.components
      .map(({ category, name }) => `${HEADINGS[category]}: ${name}`)
      .sort();
    expect(actual).toEqual(expected);
  });

  it.each(rows)('$name links to its own sources', (row) => {
    expect(row.docsPage).toBe(docsPageId(row.name));
    expect(row.files).toContain(
      `(../packages/components-react/src/${row.name})`
    );

    const own = [
      `packages/components-html/src/${kebab(row.name)}`,
      `packages/design-tokens/src/tokens/components/${kebab(row.name)}.json`,
    ].filter((file) => existsSync(path.join(ROOT, file)));
    for (const file of own) expect(row.files).toContain(`(../${file})`);
  });

  it('only has relative links to files that exist', () => {
    const missing = [...doc.matchAll(/\]\((\.[^)#\s]+)/g)]
      .map((match) => match[1])
      .filter((href) => !existsSync(path.resolve(ROOT, 'docs', href)));
    expect(missing).toEqual([]);
  });
});
