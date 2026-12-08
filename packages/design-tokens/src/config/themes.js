/**
 * The themes of the token build, found in src/tokens/themes/.
 *
 * Every folder there is a theme. Nothing needs to be registered: the full
 * configs, the scoped files, the hero files, the exports map (with
 * wildcards) and the list in dist/json/themes.json follow automatically.
 *
 * The order is fixed: Start first, then the rest by name. The first theme is
 * on :root and is behind the default exports (`css`, `css/dark`, `scss`,
 * the JavaScript tokens), so a new theme must not end up before Start by
 * accident because its name comes earlier in the alphabet.
 */

import fs from 'fs';
import path from 'path';

/** The theme on :root and behind the default exports. */
export const DEFAULT_THEME = 'start';

/** The files every theme has; theme.config.json is optional. */
export const THEME_FILES = [
  'base.json',
  'colors-light.json',
  'colors-dark.json',
];

/**
 * A theme name comes back in classes (`dsn-theme-{name}`), file names,
 * export paths and Figma modes: lower case letters, digits and single hyphens.
 */
const THEME_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** `gemeente-utrecht` becomes `Gemeente utrecht`. */
function nameFromId(id) {
  const words = id.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * The display name: `name` from theme.config.json, or otherwise the folder
 * name with a capital letter.
 */
export function themeName(themesDir, id) {
  const file = path.join(themesDir, id, 'theme.config.json');
  if (!fs.existsSync(file)) return nameFromId(id);
  const { name } = JSON.parse(fs.readFileSync(file, 'utf8'));
  return typeof name === 'string' && name.trim() ? name.trim() : nameFromId(id);
}

/**
 * Reads the themes from a folder of theme folders.
 *
 * @param {string} themesDir
 * @returns {{ id: string, name: string }[]} Start first, the rest by name
 */
export function discoverThemes(themesDir) {
  const ids = fs
    .readdirSync(themesDir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);

  const errors = [];
  for (const id of ids) {
    if (!THEME_ID.test(id)) {
      errors.push(
        `${id}: een themanaam bestaat uit kleine letters, cijfers en losse streepjes, en begint met een letter`
      );
    }
    const missing = THEME_FILES.filter(
      (file) => !fs.existsSync(path.join(themesDir, id, file))
    );
    if (missing.length) {
      errors.push(`${id}: ${missing.join(', ')} ontbreekt`);
    }
  }
  if (!ids.includes(DEFAULT_THEME)) {
    errors.push(
      `${DEFAULT_THEME} ontbreekt: dat thema staat op :root en achter de standaardexports. Vervang Start door de bestanden in themes/${DEFAULT_THEME}/ aan te passen, niet door de map te hernoemen.`
    );
  }
  if (errors.length) {
    throw new Error(
      `Thema's in ${themesDir}:\n${errors.map((error) => `  ${error}`).join('\n')}`
    );
  }

  return [
    DEFAULT_THEME,
    ...ids.filter((id) => id !== DEFAULT_THEME).sort(),
  ].map((id) => ({ id, name: themeName(themesDir, id) }));
}
