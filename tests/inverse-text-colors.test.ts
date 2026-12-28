// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * A container with an inverse background has to override the colour of every
 * text component it can hold (rule 8 in CLAUDE.md). A forgotten one keeps its
 * normal colour, which can be exactly the colour of the background.
 *
 * axe only sees what a story renders, and never the hover or active state of
 * a link. This test checks the override lists themselves.
 *
 * New text component with its own colour: add its token here.
 */

const SRC = path.resolve(__dirname, '../packages/components-html/src');

const TEXT_COLORS = [
  '--dsn-pre-heading-color',
  ...[1, 2, 3, 4, 5, 6].map((level) => `--dsn-heading-level-${level}-color`),
  '--dsn-paragraph-color',
  '--dsn-link-color',
  '--dsn-link-text-decoration-color',
  '--dsn-link-hover-color',
  '--dsn-link-active-color',
  '--dsn-unordered-list-color',
  '--dsn-unordered-list-marker-color',
  '--dsn-ordered-list-color',
  '--dsn-ordered-list-marker-color',
  '--dsn-icon-list-color',
  '--dsn-icon-list-icon-color',
];

const CONTAINERS = [
  { file: 'hero/hero.css', selector: '.dsn-hero--inverse' },
  { file: 'hero/hero.css', selector: '.dsn-hero--image' },
  {
    file: 'page-footer/page-footer.css',
    selector: '.dsn-page-footer--inverse',
  },
];

/** Custom properties set in all rules with exactly this selector. */
function overrides(file: string, selector: string): string[] {
  const css = readFileSync(path.join(SRC, file), 'utf-8').replace(
    /\/\*[\s\S]*?\*\//g,
    ''
  );
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter(([, rule]) => rule.trim() === selector)
    .flatMap(([, , body]) =>
      [...body.matchAll(/(--dsn-[a-z0-9-]+)\s*:/g)].map((match) => match[1])
    );
}

describe('text colours on an inverse background', () => {
  it.each(CONTAINERS)(
    '$selector overrides every text colour',
    ({ file, selector }) => {
      const set = overrides(file, selector);
      expect(TEXT_COLORS.filter((token) => !set.includes(token))).toEqual([]);
    }
  );
});
