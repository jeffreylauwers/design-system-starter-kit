import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import path from 'path';

/**
 * Links between docs pages in a `.docs.md` must have the form
 * `[Link](?path=/docs/components-link--docs)`.
 *
 * A root-relative link such as `/docs/components-link--docs` does not work:
 * the docs render inside the preview iframe, and Storybook on GitHub Pages
 * runs under `/design-system-starter-kit/`. The `?path=` form is handed to
 * the manager by Storybook's `AnchorMdx` (see `DocsMarkdown`).
 *
 * This test also checks that a `--docs` link points to an existing page.
 */

const DOCS_DIR = path.resolve(__dirname, '../packages/storybook/src');

function sanitize(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function docsPageIds(): Set<string> {
  const ids = new Set<string>();
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const file = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(file);
      else if (/\.(stories\.tsx|mdx)$/.test(entry.name)) {
        const source = readFileSync(file, 'utf8');
        for (const match of source.matchAll(
          /title[:=]\s*["'`]([^"'`]+)["'`]/g
        )) {
          ids.add(`${sanitize(match[1])}--docs`);
        }
      }
    }
  };
  walk(DOCS_DIR);
  return ids;
}

const docsFiles = readdirSync(DOCS_DIR).filter((f) => f.endsWith('.docs.md'));
const LINK = /\]\(([^)\s]+)\)/g;

describe('links in .docs.md', () => {
  it('has docs files to check', () => {
    expect(docsFiles.length).toBeGreaterThan(0);
  });

  it('never uses a root-relative /docs/ link', () => {
    const wrong = docsFiles.flatMap((file) =>
      [...readFileSync(path.join(DOCS_DIR, file), 'utf8').matchAll(LINK)]
        .map((m) => m[1])
        .filter(
          (href) => href.startsWith('/docs/') || href.startsWith('/?path=')
        )
        .map((href) => `${file}: ${href}`)
    );
    expect(wrong).toEqual([]);
  });

  it('only links to docs pages that exist', () => {
    const ids = docsPageIds();
    const missing = docsFiles.flatMap((file) =>
      [...readFileSync(path.join(DOCS_DIR, file), 'utf8').matchAll(LINK)]
        .map((m) => m[1].match(/^\?path=\/docs\/([^#)]+--docs)/)?.[1])
        .filter((id): id is string => Boolean(id) && !ids.has(id!))
        .map((id) => `${file}: ${id}`)
    );
    expect(missing).toEqual([]);
  });
});
