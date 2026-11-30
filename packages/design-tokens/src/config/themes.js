/**
 * De thema's van de token-build, gevonden in src/tokens/themes/.
 *
 * Elke map daar is een thema. Er hoeft niets geregistreerd te worden: de
 * volledige configs, de scoped bestanden, de hero-bestanden, de exports-map
 * (met wildcards) en de lijst in dist/json/themes.json volgen vanzelf.
 *
 * De volgorde ligt vast: Start voorop, daarna de rest op naam. Het eerste
 * thema staat op :root en zit achter de standaardexports (`css`, `css/dark`,
 * `scss`, de JavaScript-tokens), dus een nieuw thema mag niet toevallig voor
 * Start belanden omdat zijn naam eerder in het alfabet komt.
 */

import fs from 'fs';
import path from 'path';

/** Het thema op :root en achter de standaardexports. */
export const DEFAULT_THEME = 'start';

/** De bestanden die elk thema heeft; theme.config.json is optioneel. */
export const THEME_FILES = [
  'base.json',
  'colors-light.json',
  'colors-dark.json',
];

/**
 * Een themanaam komt terug in klassen (`dsn-theme-{naam}`), bestandsnamen,
 * exportpaden en Figma-modes: kleine letters, cijfers en losse streepjes.
 */
const THEME_ID = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/;

/** `gemeente-utrecht` wordt `Gemeente utrecht`. */
function nameFromId(id) {
  const words = id.replace(/-/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * De weergavenaam: `name` uit theme.config.json, of anders de mapnaam met een
 * hoofdletter.
 */
export function themeName(themesDir, id) {
  const file = path.join(themesDir, id, 'theme.config.json');
  if (!fs.existsSync(file)) return nameFromId(id);
  const { name } = JSON.parse(fs.readFileSync(file, 'utf8'));
  return typeof name === 'string' && name.trim() ? name.trim() : nameFromId(id);
}

/**
 * Leest de thema's uit een map met themamappen.
 *
 * @param {string} themesDir
 * @returns {{ id: string, name: string }[]} Start voorop, de rest op naam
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
