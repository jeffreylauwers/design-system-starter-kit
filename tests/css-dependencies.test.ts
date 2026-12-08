import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Contract test on the CSS dependencies between components.
 *
 * What went wrong here before: a component puts classes of a different
 * component in its markup (the sort button of Table carries `dsn-button`,
 * ButtonLink carries `dsn-button`, MenuLink has an expand button) without
 * anything loading that CSS. As long as all component CSS was in one bundle
 * nobody noticed, because button.css was there anyway. As soon as the bundler
 * makes a CSS chunk per component, that chunk only loads what the module
 * graph points to, and the styling silently disappears. Measured on the
 * published Storybook: ButtonLink then renders with
 * `background-color: rgba(0,0,0,0)` and `padding: 0px`.
 *
 * The HTML/CSS layer is the source of truth. It declares its dependencies
 * with `@dsn-depends-on: <component>` (see
 * packages/components-html/scripts/build.js, which uses it to determine the
 * order in dist/components.css). React is derived from it and must load
 * those same dependencies.
 *
 * This test guards two things:
 *
 * 1. Every `dsn-*` class a React component renders must be defined in CSS
 *    that is reachable from that component.
 * 2. Every `@dsn-depends-on` in the components-html CSS of a component must
 *    also be reachable from the React CSS of that same component.
 */

const ROOT = path.resolve(__dirname, '..');
const HTML_SRC = path.join(ROOT, 'packages/components-html/src');
const REACT_SRC = path.join(ROOT, 'packages/components-react/src');

const BLOCK_COMMENT = /\/\*[\s\S]*?\*\//g;
const LINE_COMMENT = /^[ \t]*\/\/.*$/gm;
const JSX_COMMENT = /\{\s*\/\*[\s\S]*?\*\/\s*\}/g;

/** All component folders in components-html that have a CSS file of the same name. */
const htmlComponents = readdirSync(HTML_SRC, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((name) => existsSync(path.join(HTML_SRC, name, `${name}.css`)))
  .sort();

/** Class -> the components-html CSS files that define it. */
const definedIn = new Map<string, string[]>();
/** Component -> its declared @dsn-depends-on. */
const declaredDependencies = new Map<string, string[]>();

for (const name of htmlComponents) {
  const file = path.join(HTML_SRC, name, `${name}.css`);
  const raw = readFileSync(file, 'utf-8');

  const dependsOn = raw.match(/\/\*\s*@dsn-depends-on:\s*([^*]+?)\s*\*\//);
  declaredDependencies.set(
    name,
    (dependsOn?.[1] ?? '')
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean)
  );

  // Only selectors, not the declaration blocks: otherwise we would also
  // catch custom properties such as --dsn-button-border-width.
  const selectors = raw.replace(BLOCK_COMMENT, '').match(/[^{}]+(?=\{)/g) ?? [];
  for (const selector of selectors) {
    for (const [, className] of selector.matchAll(/\.(dsn-[a-z0-9-]+)/g)) {
      const owners = definedIn.get(className) ?? [];
      if (!owners.includes(file)) owners.push(file);
      definedIn.set(className, owners);
    }
  }
}

/** Follows @import chains and returns every reachable CSS file. */
function reachableCss(entry: string, seen = new Set<string>()): Set<string> {
  if (!existsSync(entry)) return seen;
  const resolved = realpathSync(entry);
  if (seen.has(resolved)) return seen;
  seen.add(resolved);

  const raw = readFileSync(resolved, 'utf-8');
  for (const [, target] of raw.matchAll(/@import\s+'([^']+)'/g)) {
    if (target.startsWith('.')) {
      reachableCss(path.resolve(path.dirname(resolved), target), seen);
    }
  }
  return seen;
}

/** The React components with a .tsx file of the same name. */
const reactComponents = readdirSync(REACT_SRC, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .filter((name) => existsSync(path.join(REACT_SRC, name, `${name}.tsx`)))
  .sort();

/** All CSS a React component pulls in through its imports. */
function cssReachableFrom(component: string): Set<string> {
  const tsx = path.join(REACT_SRC, component, `${component}.tsx`);
  const source = readFileSync(tsx, 'utf-8');
  const reachable = new Set<string>();
  for (const [, target] of source.matchAll(/import\s+'([^']+\.css)'/g)) {
    for (const file of reachableCss(
      path.resolve(REACT_SRC, component, target)
    )) {
      reachable.add(file);
    }
  }
  return reachable;
}

describe('CSS-afhankelijkheden van React-componenten', () => {
  it.each(reactComponents)(
    '%s laadt de CSS van elke klasse die het rendert',
    (component) => {
      const source = readFileSync(
        path.join(REACT_SRC, component, `${component}.tsx`),
        'utf-8'
      )
        .replace(BLOCK_COMMENT, '')
        .replace(JSX_COMMENT, '')
        .replace(LINE_COMMENT, '');

      const reachable = cssReachableFrom(component);
      const missing = new Set<string>();

      for (const [, className] of source.matchAll(/(dsn-[a-z0-9-]+)/g)) {
        const owners = definedIn.get(className);
        if (!owners) continue;
        if (!owners.some((owner) => reachable.has(realpathSync(owner)))) {
          missing.add(`${className} (staat in ${path.basename(owners[0])})`);
        }
      }

      expect([...missing].sort()).toEqual([]);
    }
  );

  it.each(reactComponents)(
    '%s haalt elke @dsn-depends-on uit de HTML/CSS-laag op',
    (component) => {
      const reachable = cssReachableFrom(component);

      // Which components-html CSS is this component's own file?
      const own = [...reachable].filter((file) =>
        file.startsWith(realpathSync(HTML_SRC))
      );

      const missing: string[] = [];
      for (const file of own) {
        const name = path.basename(file, '.css');
        for (const dependency of declaredDependencies.get(name) ?? []) {
          const target = path.join(HTML_SRC, dependency, `${dependency}.css`);
          if (!reachable.has(realpathSync(target))) {
            missing.push(`${name}.css hangt af van ${dependency}.css`);
          }
        }
      }

      expect(missing.sort()).toEqual([]);
    }
  );
});

describe('@dsn-depends-on in de HTML/CSS-laag', () => {
  it('verwijst alleen naar bestaande componenten', () => {
    const unknown: string[] = [];
    for (const [name, dependencies] of declaredDependencies) {
      for (const dependency of dependencies) {
        if (!htmlComponents.includes(dependency)) {
          unknown.push(`${name}.css -> ${dependency}`);
        }
      }
    }
    expect(unknown).toEqual([]);
  });
});
