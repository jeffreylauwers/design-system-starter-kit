/**
 * Scoped CSS for switching at runtime with classes (dist/css/scoped/).
 *
 * The rules live in @dsn-starter-kit/theme-engine (src/scoped.ts), with the
 * explanation and DR-2026-18: every scoped file repeats the tokens that
 * differ on its axis plus everything that refers to them. Here the build
 * reads the declarations from the full configs in dist/css and writes the
 * files. The theme configurator uses the same rules for a theme's CSS export.
 */

import fs from 'fs';
import path from 'path';
import { readDeclarations, scopedFiles } from '@dsn-starter-kit/theme-engine';

export { readDeclarations };

/**
 * Writes the scoped files for theme x mode and density to dist/css/scoped/,
 * based on the full configs in dist/css/.
 */
export function buildScopedFiles({
  distDir,
  themes,
  modes,
  projectTypes,
  themeModeSelector,
  densitySelectors,
}) {
  const cache = new Map();
  const declarations = (theme, mode, projectType) => {
    const name = `${theme}-${mode}-${projectType}`;
    if (!cache.has(name)) {
      const file = path.join(distDir, `${name}.css`);
      cache.set(name, readDeclarations(fs.readFileSync(file, 'utf8'), file));
    }
    return cache.get(name);
  };

  const results = scopedFiles({
    declarations,
    themes,
    modes,
    projectTypes,
    themeModeSelector,
    densitySelectors,
  });

  const header = `/**\n * Do not edit directly\n * Generated on ${new Date().toUTCString()}\n */\n\n`;
  const outDir = path.join(distDir, 'scoped');
  fs.mkdirSync(outDir, { recursive: true });
  for (const result of results) {
    fs.writeFileSync(path.join(outDir, result.file), header + result.css);
  }
  return results;
}
