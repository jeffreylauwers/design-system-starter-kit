import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveOptions, transforms } from '../packages/codemods/src/index.ts';
import type { Transform } from '../packages/codemods/src/index.ts';
import { densitySelectors } from '../packages/theme-engine/src/index.ts';

/**
 * A codemod is only useful if it rewrites to names the kit still has. These
 * tests hold every transform against the current source, so a later rename
 * of a target breaks here and not at a consumer.
 */

/** Every combination of option values a transform can run with. */
function optionSets(transform: Transform): Record<string, string>[] {
  let sets: Record<string, string>[] = [{}];
  for (const option of transform.options ?? []) {
    sets = sets.flatMap((set) =>
      option.values.map((value) => ({ ...set, [option.name]: value }))
    );
  }
  return sets.map((set) => resolveOptions(transform, set));
}

/** The project types (densities) the token build has. */
const projectTypes = readdirSync(
  path.resolve(
    __dirname,
    '..',
    'packages',
    'design-tokens',
    'src',
    'tokens',
    'project-types'
  )
);

/** The class selectors that select a density at runtime. */
const densityClasses = Object.values(densitySelectors)
  .flatMap((selector) => selector.split(','))
  .map((selector) => selector.trim())
  .filter((selector) => selector.startsWith('.'))
  .map((selector) => selector.slice(1));

describe('codemods', () => {
  it('have unique names that start with their major', () => {
    const names = transforms.map((transform) => transform.name);
    expect(new Set(names).size).toBe(names.length);
    for (const transform of transforms) {
      expect(transform.name).toMatch(/^v\d+\/[a-z0-9-]+$/);
      expect(transform.version).toBe(
        `${transform.name.slice(1).split('/')[0]}.0.0`
      );
    }
  });

  it('are named in the changelog', () => {
    const changelog = readFileSync(
      path.resolve(__dirname, '..', 'docs', 'changelog.md'),
      'utf8'
    );
    for (const transform of transforms) {
      expect(changelog).toContain(transform.name);
    }
  });
});

describe('v7/default-fixed-space', () => {
  const transform = transforms.find(
    (candidate) => candidate.name === 'v7/default-fixed-space'
  )!;

  it('rewrites to project types and density classes that exist', () => {
    for (const options of optionSets(transform)) {
      expect(projectTypes).toContain(options.density);
      for (const rule of transform.rules(options)) {
        if (rule.kind === 'class') {
          expect(densityClasses).toContain(rule.to);
        } else {
          expect(rule.to).toMatch(
            new RegExp(`(^|density-)${options.density}$`)
          );
        }
      }
    }
  });

  it('rewrites from names the kit no longer has', () => {
    expect(projectTypes).not.toContain('default-fixed-space');
    expect(densityClasses).not.toContain('dsn-density-fixed-space');
  });
});

describe('v8/heading-elements', () => {
  const transform = transforms.find(
    (candidate) => candidate.name === 'v8/heading-elements'
  )!;

  const css = (component: string) =>
    readFileSync(
      path.resolve(
        __dirname,
        '..',
        'packages',
        'components-html',
        'src',
        component,
        `${component}.css`
      ),
      'utf8'
    );

  it('rewrites to heading elements the components define', () => {
    for (const rule of transform.rules({})) {
      const component = String(rule.to)
        .replace(/^dsn-/, '')
        .replace(/__heading$/, '');
      expect(css(component)).toMatch(
        new RegExp(`^\\.${String(rule.to)}[ ,]`, 'm')
      );
    }
  });

  it('rewrites from names that are marked deprecated until 8.0.0', () => {
    for (const rule of transform.rules({})) {
      const component = String(rule.from)
        .replace(/^dsn-/, '')
        .replace(/-heading$/, '');
      expect(css(component)).toContain(
        `Deprecated since 7.2.0, removed in 8.0.0: use .${String(rule.to)} instead of .${String(rule.from)}`
      );
    }
  });
});
