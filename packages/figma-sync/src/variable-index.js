/**
 * Lookup from CSS custom property to Figma variable.
 *
 * After measuring, the generator only knows the name of the custom property
 * (`--dsn-button-strong-background-color`); the plugin needs the name of the
 * variable (`button/strong/background-color` in `dsn/Components`). Those
 * two are the same token in a different notation:
 *
 *   token path   dsn . button . strong . background-color
 *   css          --dsn-button-strong-background-color      (path.join('-'))
 *   figma        button/strong/background-color            (path.slice(1).join('/'))
 *
 * The translation is therefore a text conversion, but the *list* comes from
 * `variables.json`: only tokens that made it to a Figma variable
 * may be bound. What was dropped there (shadows, transitions)
 * must keep a fixed value.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(__dirname, '..', '..', '..');

export const VARIABLES_FILE =
  'packages/design-tokens/dist/figma/variables.json';

/** `button/strong/background-color` -> `dsn-button-strong-background-color`. */
export function cssNameFor(variableName) {
  return `dsn-${variableName.split('/').join('-')}`;
}

/**
 * Chooses per collection the mode in which the generator measures.
 *
 * The verification compares the value of the token with the measured value, so
 * both must come from the same angle: the same theme, the same light/dark
 * setting and the same viewport. The matrix says which token CSS it renders with
 * (`start-light-default.css`) and at which width (360px), and that is exactly
 * enough to choose the modes.
 */
export function modesForMatrix(matrix, collections, width) {
  const source = (matrix.css ?? []).find((file) =>
    /dist\/css\/[a-z0-9-]+\.css$/.test(file)
  );
  const parsed = source
    ? path.basename(source, '.css').match(/^(.+?)-(light|dark)-(.+)$/)
    : null;

  const [, theme = 'start', appearance = 'light', density = 'default'] =
    parsed ?? [];

  // The Density collection has a mode per theme x project type, plus a
  // viewport suffix as soon as a project type is fluid (#328). If it is
  // not, there is one mode without viewport.
  //
  // The width comes in as an argument, because a matrix can have variants at
  // different viewports (PageHeader measures small at 360 and large at
  // 1440). Without an argument the viewport of the matrix as a whole applies.
  const measured = width ?? matrix.viewport?.width ?? 360;
  const viewport = measured > 360 ? 'vp-large' : 'vp-small';

  const modesOf = (name) =>
    collections.find((collection) => collection.name === name)?.modes ?? [];
  const pick = (name, ...candidates) => {
    const available = modesOf(name);
    return candidates.find((mode) => available.includes(mode)) ?? available[0];
  };

  return {
    'dsn/Primitives': pick('dsn/Primitives', `${theme}-${appearance}`),
    'dsn/Density': pick(
      'dsn/Density',
      `${theme}-${density}-${viewport}`,
      `${theme}-${density}`
    ),
    'dsn/Components': pick('dsn/Components', 'default'),
  };
}

/**
 * Builds the index from a `variables.json` payload.
 *
 * @param {object} payload
 * @param {Record<string, string>} modes mode per collection, for the verification
 */
export function createVariableIndex(payload, modes) {
  const byKey = new Map();
  const byCssName = new Map();
  const ambiguous = new Set();

  for (const collection of payload.collections) {
    for (const variable of collection.variables) {
      const entry = {
        collection: collection.name,
        name: variable.name,
        type: variable.type,
        alias: variable.alias,
        valuesByMode: variable.valuesByMode,
      };
      byKey.set(`${collection.name}|${variable.name}`, entry);

      const cssName = cssNameFor(variable.name);
      // Two variables that resolve to the same custom property would be a
      // guess; better to bind nothing then.
      if (byCssName.has(cssName)) ambiguous.add(cssName);
      byCssName.set(cssName, entry);
    }
  }

  for (const cssName of ambiguous) byCssName.delete(cssName);

  /** Follows the alias chain to the variable that actually carries the value. */
  const sourceOf = (entry, depth = 0) => {
    if (depth > 10) return undefined;
    if (!entry.alias) return entry;
    const target = byKey.get(`${entry.alias.collection}|${entry.alias.name}`);
    return target ? sourceOf(target, depth + 1) : undefined;
  };

  /** The value in the mode in which the generator measures. */
  const valueOf = (entry) => {
    const source = sourceOf(entry);
    if (!source) return undefined;
    const values = source.valuesByMode ?? {};
    const mode = modes[source.collection];
    return mode in values ? values[mode] : undefined;
  };

  // Effect styles the same way: `box-shadow/md` is `--dsn-box-shadow-md`.
  const effectStyles = new Map(
    (payload.effectStyles ?? []).map((style) => [cssNameFor(style.name), style])
  );

  return {
    modes,
    ambiguous: [...ambiguous],
    size: byCssName.size,
    /**
     * An effect style, with the color of each layer as the bound variable
     * yields it in the measurement mode. That way effects.js compares the style with the
     * measured shadow in the same theme and light/dark setting.
     */
    effectStyle(cssName) {
      const style = effectStyles.get(cssName);
      if (!style) return undefined;
      return {
        name: style.name,
        effects: style.effects.map((effect) => {
          const reference = effect.boundVariables?.color;
          if (!reference) return effect;
          const entry = byKey.get(`${reference.collection}|${reference.name}`);
          return { ...effect, color: entry ? valueOf(entry) : undefined };
        }),
      };
    },
    /** @returns {{collection: string, name: string, type: string, value: unknown}|undefined} */
    lookup(cssName) {
      const entry = byCssName.get(cssName);
      if (!entry) return undefined;
      return {
        collection: entry.collection,
        name: entry.name,
        type: entry.type,
        value: valueOf(entry),
      };
    },
  };
}

/**
 * Reads `variables.json` from disk.
 * Returns null if the file does not exist yet; the component build must then
 * continue without bindings instead of falling over.
 */
export function loadVariablesPayload() {
  const file = path.join(monorepoRoot, VARIABLES_FILE);
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
