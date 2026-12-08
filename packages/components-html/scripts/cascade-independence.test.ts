import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Guards that a component override does not depend on source order.
 *
 * Some elements carry two component classes at once, for example
 * `class="dsn-button ... dsn-date-input__button"`. If both classes set the
 * same CSS property, then with one class each they have the same specificity
 * (0,1,0) and source order decides who wins.
 *
 * That order is not a property of this package. Bundlers split CSS per
 * component chunk, and every chunk that brings along a base component (Table
 * and MenuLink import button.css) can land after the override. Then the
 * outcome flips, without anything having changed in the CSS.
 *
 * The rule is therefore: if you override a property of a base component,
 * make the selector heavier with the class of that base component, so the
 * outcome is decided by specificity. So
 * `.dsn-button.dsn-date-input__button` instead of `.dsn-date-input__button`.
 *
 * This test reads the source CSS and the markup from the repo, finds the
 * elements that carry two component classes, and reports every override that
 * only holds up because of order. It is set up as a safety net for new cases:
 * DateInput (`position`), TimeInput (`position`) and MenuLink (`align-self`)
 * all broke on this before, and table.css carries the same lesson about the
 * sort icons in its comments.
 */

/**
 * Cases that today only work because of source order, and that deliberately
 * have not been made heavier yet. They are listed here so the test does catch
 * new cases without the known debt keeping it permanently red.
 *
 * Why not fixed yet: for these rules the accompanying rules must be made
 * heavier too, otherwise those lose in turn. `.dsn-details__icon` and
 * `.dsn-file__status-icon`, for example, are overridden from
 * `@media (forced-colors: active)` and `@media (prefers-reduced-motion)`, and
 * a media query does not raise specificity. Make only the base rule heavier
 * and high contrast or the reduced-motion exception breaks. That needs its own
 * round with its own verification.
 *
 * If you resolve such a case, remove it from here.
 */
const KNOWN_ORDER_DEPENDENT = new Set([
  'dsn-progress-bar__description',
  'dsn-breadcrumb-navigation__separator',
  'dsn-breadcrumb-navigation__back-icon',
  'dsn-checkbox__icon',
  'dsn-details__icon',
  'dsn-file__status-icon',
]);

const SRC = join(import.meta.dirname, '..', 'src');
const REPO = join(import.meta.dirname, '..', '..', '..');

/** Folders with markup in which two component classes can be combined. */
const MARKUP_DIRS = [
  'packages/components-react/src',
  'packages/storybook/src',
  'packages/figma-sync/src/matrices',
];

/** Reads all files under a folder, recursively. */
function readFilesUnder(dir: string, extensions: string[]): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...readFilesUnder(path, extensions));
    } else if (extensions.some((e) => entry.name.endsWith(e))) {
      out.push(readFileSync(path, 'utf8'));
    }
  }
  return out;
}

/** Removes comments, so examples in comments do not count. */
function stripComments(css: string): string {
  return css.replace(/\/\*[\s\S]*?\*\//g, '');
}

/**
 * The component names of this package, as class names: `dsn-button`,
 * `dsn-date-input`, and so on. This is deliberately the folder name and not
 * every class that occurs in the CSS, so utility classes such as `dsn-col-6`
 * (which by definition clash with each other, and may) stay out of view.
 */
function componentClassNames(): string[] {
  return readdirSync(SRC, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => `dsn-${e.name}`);
}

/** All source CSS of this package, concatenated and without comments. */
function readAllCss(): string {
  return readdirSync(SRC, { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) =>
      stripComments(readFileSync(join(SRC, e.name, `${e.name}.css`), 'utf8'))
    )
    .join('\n');
}

/**
 * Returns the declarations a rule with exactly this bare selector sets, as
 * property to value. Only the bare selector counts: `.dsn-button` does,
 * `.dsn-button:hover` does not, because a pseudo-class already raises specificity.
 */
function declarations(css: string, className: string): Map<string, string> {
  const found = new Map<string, string>();
  const rule = new RegExp(
    `(?:^|\\}|;)\\s*\\.${className.replace(/-/g, '\\-')}\\s*\\{([^}]*)\\}`,
    'g'
  );
  for (const match of css.matchAll(rule)) {
    for (const declaration of match[1].split(';')) {
      const colon = declaration.indexOf(':');
      if (colon === -1) continue;
      const property = declaration.slice(0, colon).trim();
      const value = declaration
        .slice(colon + 1)
        .trim()
        .replace(/\s+/g, ' ');
      if (/^[a-z-]+$/.test(property) && !property.startsWith('--')) {
        found.set(property, value);
      }
    }
  }
  return found;
}

/**
 * Searches the markup for class attributes that combine a component class
 * with a class of a different component, and returns those pairs.
 */
function findCoAppliedPairs(components: string[]): Map<string, Set<string>> {
  const sources = MARKUP_DIRS.flatMap((rel) =>
    readFilesUnder(join(REPO, rel), ['.tsx', '.ts', '.js', '.md', '.mdx'])
  );

  const pairs = new Map<string, Set<string>>();
  // Both class="..." (HTML) and className="..." (JSX).
  const attribute = /class(?:Name)?=["'`]([^"'`]*dsn-[^"'`]*)["'`]/g;

  for (const source of sources) {
    for (const [, value] of source.matchAll(attribute)) {
      const classes = [
        ...new Set(
          value.split(/\s+/).filter((c) => /^dsn-[a-z0-9_-]+$/.test(c))
        ),
      ];
      const bases = classes.filter((c) => components.includes(c));

      for (const base of bases) {
        for (const other of classes) {
          // Only classes of a different component. The component's own
          // modifiers and elements (`dsn-button--subtle`, `dsn-button__label`)
          // are by definition meant to override the base component, and they
          // are in the same file, so the order is known there.
          if (other === base) continue;
          if (other.startsWith(`${base}__`) || other.startsWith(`${base}--`)) {
            continue;
          }
          if (!pairs.has(base)) pairs.set(base, new Set());
          pairs.get(base)!.add(other);
        }
      }
    }
  }
  return pairs;
}

describe('CSS-overrides winnen op specificiteit, niet op bronvolgorde', () => {
  const css = readAllCss();
  const components = componentClassNames();
  const pairs = findCoAppliedPairs(components);

  it('vindt de knoppen die naast dsn-button een tweede componentklasse dragen', () => {
    // Without these findings the test below checks nothing. If this fails,
    // the markup scan is broken, not the CSS.
    const others = pairs.get('dsn-button');
    expect(others).toBeDefined();
    expect([...others!]).toEqual(
      expect.arrayContaining([
        'dsn-date-input__button',
        'dsn-time-input__button',
        'dsn-menu-link__expand-button',
      ])
    );
  });

  it('leest de declaraties van een kale regel, niet die van een variant', () => {
    const button = declarations(css, 'dsn-button');
    expect(button.get('position')).toBe('relative');
    expect(button.get('align-self')).toBe('flex-start');
    // `background-color` is only set on the variants (`--primary` and
    // such), not on the bare `.dsn-button`.
    expect(button.has('background-color')).toBe(false);
  });

  it('verzwaart elke override van een basiscomponent met diens klasse', () => {
    const problems: string[] = [];

    for (const [base, others] of pairs) {
      const baseDeclarations = declarations(css, base);
      if (baseDeclarations.size === 0) continue;

      for (const other of others) {
        if (KNOWN_ORDER_DEPENDENT.has(other)) continue;

        // Only a different value is a problem. If the override sets the same
        // value as the base component (button-link, for example, deliberately
        // repeats `text-decoration: none` as a safety net), the order cannot
        // change the outcome.
        const clashes = [...declarations(css, other)]
          .filter(([property, value]) => {
            const baseValue = baseDeclarations.get(property);
            return baseValue !== undefined && baseValue !== value;
          })
          .map(([property]) => property);
        if (clashes.length === 0) continue;

        problems.push(
          `.${other} zet ${clashes.join(', ')}, en .${base} doet dat ook. ` +
            'Beide selectors hebben specificiteit (0,1,0), dus de bronvolgorde ' +
            `beslist. Schrijf de regel als .${base}.${other} { ... }.`
        );
      }
    }

    expect(problems).toEqual([]);
  });

  it('houdt de lijst met bekende gevallen actueel', () => {
    // A name that no longer clashes should be removed from KNOWN_ORDER_DEPENDENT,
    // otherwise the list silently covers a case that was fixed long ago.
    const stale: string[] = [];

    for (const known of KNOWN_ORDER_DEPENDENT) {
      const base = [...pairs.entries()].find(([, others]) => others.has(known));
      if (!base) {
        stale.push(`${known} komt niet meer voor naast een basiscomponent`);
        continue;
      }
      const baseDeclarations = declarations(css, base[0]);
      const clashes = [...declarations(css, known)].filter(
        ([property, value]) => {
          const baseValue = baseDeclarations.get(property);
          return baseValue !== undefined && baseValue !== value;
        }
      );
      if (clashes.length === 0) {
        stale.push(`${known} botst niet meer met .${base[0]}`);
      }
    }

    expect(stale).toEqual([]);
  });
});
