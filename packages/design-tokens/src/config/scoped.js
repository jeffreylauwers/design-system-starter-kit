/**
 * Scoped CSS voor runtime omschakelen met klassen (dist/css/scoped/).
 *
 * De regels staan in @dsn-starter-kit/theme-engine (src/scoped.ts), met de
 * uitleg en DR-2026-18: elk scoped bestand herhaalt de tokens die op zijn as
 * verschillen plus alles wat ernaar verwijst. Hier leest de build de
 * declaraties uit de volledige configs in dist/css en schrijft hij de
 * bestanden. De theme configurator maakt met dezelfde regels de CSS-export
 * van een thema.
 */

import fs from 'fs';
import path from 'path';
import { readDeclarations, scopedFiles } from '@dsn-starter-kit/theme-engine';

export { readDeclarations };

/**
 * Schrijft de scoped bestanden voor thema x mode en dichtheid naar
 * dist/css/scoped/, op basis van de volledige configs in dist/css/.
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
