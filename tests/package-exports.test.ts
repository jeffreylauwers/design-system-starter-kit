import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * Contract test on the published package shape.
 *
 * Two things went wrong here before, and both only surfaced at a consumer,
 * not in the monorepo:
 *
 * 1. A CSS or SCSS export as a bare string. TypeScript cannot resolve such a
 *    side-effect import and reports TS2882 as soon as the consumer turns on
 *    `noUncheckedSideEffectImports`.
 * 2. `"sideEffects": false` in a package that exports CSS. Webpack may then
 *    drop `import '.../css'`, so the styling silently disappears in a
 *    production build.
 *
 * See CLAUDE.md and docs/decisions/ for the publishing contract.
 */

const PACKAGES_DIR = path.resolve(__dirname, '..', 'packages');
const STYLESHEET = /\.(css|scss)$/;

type Exports = Record<string, unknown>;

interface StyleEntry {
  /** The subpath as a consumer imports it, for example './css'. */
  subpath: string;
  /** The condition object, or null when the entry is a bare string. */
  conditions: Record<string, unknown> | null;
  target: string;
}

/** Collects every export entry that points to a stylesheet. */
function collectStyleEntries(exportsMap: Exports): StyleEntry[] {
  const entries: StyleEntry[] = [];

  for (const [subpath, value] of Object.entries(exportsMap)) {
    if (typeof value === 'string') {
      if (STYLESHEET.test(value)) {
        entries.push({ subpath, conditions: null, target: value });
      }
      continue;
    }

    if (value && typeof value === 'object') {
      const conditions = value as Record<string, unknown>;
      for (const conditionValue of Object.values(conditions)) {
        if (
          typeof conditionValue === 'string' &&
          STYLESHEET.test(conditionValue)
        ) {
          entries.push({ subpath, conditions, target: conditionValue });
          break;
        }
      }
    }
  }

  return entries;
}

/** Does a path fall within the `files` list, so npm publishes it? */
function isPublished(files: string[], target: string): boolean {
  const relative = target.replace(/^\.\//, '');
  return files.some(
    (entry) =>
      entry === relative || relative.startsWith(`${entry.replace(/\/$/, '')}/`)
  );
}

const packages = readdirSync(PACKAGES_DIR)
  .map((name) => ({ name, dir: path.join(PACKAGES_DIR, name) }))
  .filter(({ dir }) => existsSync(path.join(dir, 'package.json')))
  .map(({ name, dir }) => ({
    name,
    dir,
    json: JSON.parse(
      readFileSync(path.join(dir, 'package.json'), 'utf8')
    ) as Record<string, unknown>,
  }))
  .filter(({ json }) => json.private !== true);

describe('package exports: stylesheets', () => {
  it('vindt de packages die stylesheets exporteren', () => {
    const withStyles = packages.filter(
      ({ json }) =>
        collectStyleEntries((json.exports ?? {}) as Exports).length > 0
    );

    expect(withStyles.map((p) => p.name).sort()).toEqual([
      'components-html',
      'components-react',
      'core',
      'design-tokens',
    ]);
  });

  for (const { name, dir, json } of packages) {
    const styleEntries = collectStyleEntries((json.exports ?? {}) as Exports);
    if (styleEntries.length === 0) continue;

    describe(name, () => {
      const files = (json.files ?? []) as string[];
      const distDir = path.join(dir, 'dist');

      it.each(styleEntries.map((entry) => [entry.subpath, entry] as const))(
        '%s heeft een types-conditie die naar een bestaande stub wijst',
        (_subpath, entry) => {
          expect(entry.conditions).not.toBeNull();

          const conditions = entry.conditions as Record<string, unknown>;
          const types = conditions.types;

          expect(typeof types).toBe('string');
          expect(types as string).toMatch(/\.d\.ts$/);
          expect(existsSync(path.join(dir, types as string))).toBe(true);

          // Conditions are checked in order: if `default` comes first,
          // TypeScript picks the CSS file anyway and nothing changes.
          expect(Object.keys(conditions)[0]).toBe('types');
        }
      );

      it.each(styleEntries.map((entry) => [entry.subpath, entry] as const))(
        '%s publiceert zowel de stub als het stylesheet',
        (_subpath, entry) => {
          const types = (entry.conditions?.types ?? '') as string;
          expect(isPublished(files, types)).toBe(true);
          expect(isPublished(files, entry.target)).toBe(true);
        }
      );

      it.each(styleEntries.map((entry) => [entry.subpath, entry] as const))(
        '%s wijst naar een bestand dat de build daadwerkelijk maakt',
        (_subpath, entry) => {
          // Only meaningful after a build: `dist/` does not exist on a fresh
          // checkout. Without this check an export to a file the build never
          // makes is invisible until a consumer trips over it. That is how
          // `./css/dark-scoped` was a dead path in 3.2.0 and 3.3.0: it fell
          // neatly within `files`, only the file did not exist.
          const target = path.join(dir, entry.target);
          if (entry.target.startsWith('./dist/') && !existsSync(distDir)) {
            return;
          }
          if (entry.target.includes('*')) {
            // A wildcard (`./css/scoped/*`): at least one file matches it.
            expect(path.dirname(target)).not.toContain('*');
            const [before, after] = path.basename(target).split('*');
            const matches = readdirSync(path.dirname(target)).filter(
              (file) =>
                file.length > before.length + after.length &&
                file.startsWith(before) &&
                file.endsWith(after)
            );
            expect(matches.length).toBeGreaterThan(0);
            return;
          }
          expect(existsSync(target)).toBe(true);
        }
      );

      it('markeert stylesheets niet als side-effect-vrij', () => {
        expect(json.sideEffects).not.toBe(false);

        if (Array.isArray(json.sideEffects)) {
          const patterns = json.sideEffects as string[];
          const extensions = new Set(
            styleEntries.map((entry) => path.extname(entry.target))
          );

          for (const extension of extensions) {
            expect(patterns).toContain(`**/*${extension}`);
          }
        }
      });
    });
  }
});

describe('package exports: scoped tokens per thema', () => {
  // The exports map has wildcards, so a new theme needs no entries of its
  // own. Node resolves the paths here as it would for a consumer, from a
  // package that has design-tokens as a dependency.
  const tokensDir = path.join(PACKAGES_DIR, 'design-tokens');
  const themesFile = path.join(tokensDir, 'dist/json/themes.json');
  const resolve = createRequire(
    path.join(PACKAGES_DIR, 'components-html', 'package.json')
  ).resolve;
  const scoped = (file: string) =>
    path.join(tokensDir, 'dist/css/scoped', file);

  it.skipIf(!existsSync(themesFile))(
    'geeft elk thema zijn scoped bestanden, ook onder de oude hero-namen',
    () => {
      const { themes } = JSON.parse(readFileSync(themesFile, 'utf8')) as {
        themes: { id: string; name: string }[];
      };
      expect(themes[0].id).toBe('start');

      const expected: Record<string, string> = {
        'hero-image': scoped('hero-image.css'),
        'density-default': scoped('density-default.css'),
        'density-information-dense': scoped('density-information-dense.css'),
      };
      for (const { id } of themes) {
        expected[`${id}-light`] = scoped(`${id}-light.css`);
        expected[`${id}-dark`] = scoped(`${id}-dark.css`);
        // The export name differs from the file name here.
        expected[`${id}-hero-image-light`] = scoped(
          `${id}-light-hero-image.css`
        );
      }

      for (const [subpath, file] of Object.entries(expected)) {
        expect(
          resolve(`@dsn-starter-kit/design-tokens/css/scoped/${subpath}`),
          subpath
        ).toBe(file);
      }
    }
  );
});
