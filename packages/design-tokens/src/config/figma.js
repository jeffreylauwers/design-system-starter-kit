/**
 * Figma Variables platform
 *
 * Converts the Style Dictionary tokens to a JSON that a Figma plugin can read
 * directly to create/update variable collections.
 *
 * Why a separate platform and not a Style Dictionary format?
 * Figma variables are not flat: they live in collections with modes, and a
 * component token becomes an *alias* to a semantic variable. That requires
 * multiple builds (one per theme x mode x density) that are merged
 * afterwards, and that does not fit in a single format callback.
 *
 * Figma knows only four variable types: COLOR, FLOAT, STRING and BOOLEAN.
 * Everything that does not fit (transitions, easings, breakpoints) is skipped
 * and accounted for in the report file. Shadows do not fit either, but they
 * become an effect style; see `buildEffectStyles`.
 */

import { parseColor } from './color.js';
import { parseBoxShadow } from './shadow.js';
// The format the Figma plugin reads. Build-time only: this file is not
// included in the npm package.
import { SCHEMAS } from '../../../figma-plugin/src/contract.js';

// =============================================================================
// CONSTANTS
// =============================================================================

/** Base for rem -> px conversion. */
const ROOT_FONT_SIZE = 16;

/**
 * Viewports at which fluid values (clamp with vw) are computed.
 *
 * A Figma variable is static, so a clamp() must be pinned to a width.
 * Instead of picking one arbitrary width, the typography scale gets a mode
 * per viewport: the designer switches the artboard and the whole scale
 * follows. The two widths equal dsn.viewport.min- and max-inline-size, so the
 * modes contain exactly the designed min and max values.
 */
export const VIEWPORTS = { 'vp-small': 360, 'vp-large': 1440 };

/**
 * What the viewports were called in the mode names before #328. Only needed
 * to rename modes in an existing Figma file (see `renamedModes`).
 */
const LEGACY_VIEWPORT_NAMES = {
  'vp-small': 'mobile',
  'vp-large': 'desktop',
};

/**
 * Viewport for values outside the Density collection. Those live in
 * collections without a viewport axis. Every fluid value should end up in
 * Density; whatever is still pinned here is listed as `viewportPinned` in
 * the report.
 */
const DEFAULT_VIEWPORT = VIEWPORTS['vp-large'];

/**
 * Maximum number of modes per collection on Figma Professional. Above that
 * Figma refuses `addMode`, and a half-imported collection is worse than a
 * build that stops.
 */
export const FIGMA_MODE_LIMIT = 10;

/**
 * Maximum length of a mode name in Figma. Figma refuses a longer name on
 * `addMode` and `renameMode`; the plugin only reports that during the import.
 */
export const FIGMA_MODE_NAME_LIMIT = 40;

export const COLLECTIONS = {
  // The dsn.* tokens are the semantic level of the token architecture (see
  // docs/01-architecture.md): there is no primitive level.
  semantic: 'dsn/Semantic',
  density: 'dsn/Density',
  components: 'dsn/Components',
};

// =============================================================================
// VALUE CONVERSION
// =============================================================================

/**
 * Replaces CSS units with pixel values so the rest becomes a bare sum.
 * vw is computed at the given viewport; ch has no reliable conversion
 * (it depends on the font) and therefore yields null.
 */
function unitsToPixels(expression, viewport) {
  if (/[\d.]ch\b/.test(expression)) return null;
  if (/[\d.]e[m]\b/.test(expression)) return null;

  return expression
    .replace(/(-?[\d.]+)rem\b/g, (_, n) => String(Number(n) * ROOT_FONT_SIZE))
    .replace(/(-?[\d.]+)vw\b/g, (_, n) => String((Number(n) / 100) * viewport))
    .replace(/(-?[\d.]+)px\b/g, (_, n) => String(Number(n)));
}

/**
 * Evaluates a bare arithmetic expression.
 * It first checks that it contains only digits and operators, so nothing
 * other than arithmetic can be executed.
 */
function evaluateArithmetic(expression) {
  if (!/^[\d\s.+\-*/()]+$/.test(expression)) return null;
  try {
    const result = Function(`"use strict"; return (${expression});`)();
    return Number.isFinite(result) ? result : null;
  } catch {
    return null;
  }
}

/** Splits the arguments of a function on commas at the outermost level. */
function splitArguments(input) {
  const parts = [];
  let depth = 0;
  let current = '';

  for (const char of input) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += char;
  }
  parts.push(current);
  return parts;
}

/**
 * Resolves clamp() and calc() from the inside out until a number remains.
 * The vw units have already been replaced by unitsToPixels at that point.
 */
function resolveFunctions(expression) {
  // calc() is pure arithmetic, so the keyword can go: the parentheses that
  // remain are exactly the grouping the sum needs. That makes nested calcs
  // with their own parenthesis groups solvable automatically.
  let current = expression.replace(/\bcalc\b/g, '');

  // Always resolve the innermost function call first.
  for (let guard = 0; guard < 20; guard += 1) {
    const match = current.match(/(clamp|min|max)\(([^()]*)\)/);
    if (!match) break;

    const [full, name, rawArgs] = match;
    const args = splitArguments(rawArgs).map((part) =>
      evaluateArithmetic(part.trim())
    );
    if (args.some((value) => value === null)) return null;

    let resolved;
    if (name === 'clamp') {
      const [minimum, preferred, maximum] = args;
      resolved = Math.min(Math.max(preferred, minimum), maximum);
    } else if (name === 'min') {
      resolved = Math.min(...args);
    } else {
      resolved = Math.max(...args);
    }

    current = current.replace(full, String(resolved));
  }

  return evaluateArithmetic(current);
}

/**
 * Converts a length-like token value to a number in pixels.
 * Returns null if the value cannot be reliably derived.
 */
function toPixels(input, viewport = DEFAULT_VIEWPORT) {
  const value = String(input).trim();

  if (/^-?[\d.]+$/.test(value)) return Number(value);

  const withPixels = unitsToPixels(value, viewport);
  if (withPixels === null) return null;

  return resolveFunctions(withPixels);
}

// =============================================================================
// TOKEN -> FIGMA VARIABLE
// =============================================================================

/** Token groups that have no meaningful counterpart in Figma. */
const UNSUPPORTED_GROUPS = new Set([
  'transition', // Figma has no duration/easing variables
  'box-shadow', // becomes a Figma effect style, not a variable
  'breakpoint', // a design-time concept, not something to bind to a layer
  'z-index', // Figma determines stacking order through layer order
]);

/** Token names that must stay a STRING. */
const STRING_TYPES = new Set(['fontFamily', 'string', 'other']);

/**
 * Path segments that indicate a STRING when the token has no $type.
 * base.json often omits $type, so font-family would otherwise be
 * interpreted as a number and be dropped.
 */
const STRING_PATH_SEGMENTS = new Set(['font-family']);

/**
 * CSS keywords in a font stack that are not a font but a category. Figma
 * looks up a variable value literally as a family name, so `sans-serif` or
 * `ui-monospace` produces a missing font there.
 */
const GENERIC_FONT_FAMILIES = new Set([
  'serif',
  'sans-serif',
  'monospace',
  'cursive',
  'fantasy',
  'math',
  'emoji',
  'fangsong',
  'system-ui',
  'ui-serif',
  'ui-sans-serif',
  'ui-monospace',
  'ui-rounded',
  '-apple-system',
  'blinkmacsystemfont',
]);

/**
 * The one family name Figma can use, from a CSS font stack.
 *
 * A Figma variable for `fontFamily` is a single family name, not a stack:
 * `Fira Sans, sans-serif` does not exist as a font in Figma. That is the
 * first real family from the stack, without quotes. The fallbacks after it
 * are for the browser; in Figma there is no fallback.
 */
export function figmaFontFamily(stack) {
  const families = String(stack)
    .split(',')
    .map((family) => family.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
  return (
    families.find(
      (family) => !GENERIC_FONT_FAMILIES.has(family.toLowerCase())
    ) ??
    families[0] ??
    String(stack)
  );
}

/** Duration units do not exist as a Figma variable. */
const DURATION_PATTERN = /^-?[\d.]+m?s$/;

/**
 * Determines type and value for Figma.
 * Returns `{ skip: reason }` if the token cannot be mapped.
 *
 * @param {object} token Style Dictionary token
 */
export function mapTokenValue(token, viewport) {
  const type = token.$type ?? token.type;
  const raw = token.$value ?? token.value;
  // Match on every path segment, not only on the group: `dsn.backdrop.z-index`
  // is just as much a z-index as `dsn.z-index.400`.
  const unsupported = token.path.find((segment) =>
    UNSUPPORTED_GROUPS.has(segment)
  );
  // A shadow becomes an effect style (see `buildEffectStyles`). On the type
  // and not only on the group: `card.box-shadow-hover` has a different name,
  // and `text-input.focus.box-shadow-spread` is a plain number.
  if (unsupported === 'box-shadow' || type === 'shadow') {
    return {
      skip: 'een schaduw wordt een Figma effect style, geen variable',
    };
  }
  if (unsupported) {
    return { skip: `"${unsupported}" heeft geen Figma-variable equivalent` };
  }

  // Not every colour token carries `$type: color`; the value itself gives it away then.
  if (
    type === 'color' ||
    (typeof raw === 'string' && /^(#|oklch\()/i.test(raw))
  ) {
    const color = parseColor(raw);
    if (!color) {
      return {
        skip: `kleurwaarde "${raw}" is geen hex of oklch (color-mix of keyword)`,
      };
    }
    return { figmaType: 'COLOR', value: color };
  }

  if (
    STRING_TYPES.has(type) ||
    token.path.some((segment) => STRING_PATH_SEGMENTS.has(segment))
  ) {
    const isFontFamily =
      type === 'fontFamily' || token.path.includes('font-family');
    return {
      figmaType: 'STRING',
      value: isFontFamily ? figmaFontFamily(raw) : String(raw),
    };
  }

  if (DURATION_PATTERN.test(String(raw).trim())) {
    return { skip: `duur "${raw}" heeft geen Figma-variable equivalent` };
  }

  // Percentages only make sense when they express a ratio.
  // A layout percentage (flex-basis, width) has no variable equivalent in
  // Figma and should be a constraint.
  const percentage = String(raw)
    .trim()
    .match(/^([\d.]+)%$/);
  if (percentage) {
    if (type === 'opacity' || token.path.includes('opacity')) {
      return { figmaType: 'FLOAT', value: Number(percentage[1]) / 100 };
    }
    return {
      skip: `percentage "${raw}" is layout-gedrag, geen variable (gebruik een constraint)`,
    };
  }

  // Everything that is left we try to read as a number.
  const pixels = toPixels(raw, viewport);
  if (pixels === null) {
    return { skip: `waarde "${raw}" is niet naar een getal te herleiden` };
  }

  // Do not round unitless ratios (line-height, opacity), but do round
  // pixel sizes to 3 decimals to avoid floating-point noise.
  const isRatio = type === 'lineHeight' || type === 'opacity';
  return {
    figmaType: 'FLOAT',
    value: isRatio ? pixels : Math.round(pixels * 1000) / 1000,
    // Keep the source expression so a designer can see in Figma that the
    // value is pinned to a reference viewport.
    fluidSource: /clamp|vw/.test(String(raw)) ? String(raw) : undefined,
  };
}

/** `dsn.color.neutral.bg-default` -> `color/neutral/bg-default` */
export function toVariableName(token) {
  return token.path.slice(1).join('/');
}

/**
 * Converts a token reference `{dsn.border.radius.md}` to a variable name.
 * Returns null if the value is not a single reference.
 */
export function referenceToVariableName(originalValue) {
  if (typeof originalValue !== 'string') return null;
  const match = originalValue.trim().match(/^\{([^}]+)\}$/);
  if (!match) return null;
  return match[1].split('.').slice(1).join('/');
}

// =============================================================================
// SCHADUW -> FIGMA EFFECT STYLE
// =============================================================================

/**
 * A semantic shadow token (`dsn.box-shadow.md`). The component tokens
 * (`dsn.card.box-shadow-hover`) only refer to it; an effect style cannot refer
 * to another style in Figma, so a separate style per component token would be
 * a copy that does not change along. The generator follows the var() chain of
 * a component down to these semantic tokens.
 */
function isShadowToken(token) {
  return token.path[1] === 'box-shadow' && token.path.length === 3;
}

/** An effect style specifies the colour per layer; 0..1, to 4 decimals. */
function sameColor(a, b) {
  return ['r', 'g', 'b', 'a'].every(
    (channel) => Math.abs((a[channel] ?? 1) - (b[channel] ?? 1)) < 0.0005
  );
}

/**
 * Converts the semantic shadow tokens to Figma effect styles.
 *
 * An effect style has no modes, a variable does. The colour of every layer is
 * therefore bound to the Semantic variable the token refers to
 * (`color/shadow/direct`), and that follows the theme and light/dark switch.
 * What cannot vary is the geometry: offset, blur and spread are numbers in
 * the style. They must therefore be the same in every mode, otherwise the
 * style would draw a different shadow than the CSS in one of the modes.
 *
 * A mode in which the shadow is `none` (the wireframe theme) is only possible
 * if every bound colour is fully transparent there: then the same layers draw
 * nothing. That too is checked, not assumed; the same asymmetry as with the
 * variable bindings in figma-sync: a style that does not reproduce the CSS in
 * every mode is not created.
 */
export function buildEffectStyles({ shadows, modes, semantic }) {
  const effectStyles = [];
  const skipped = [];
  const skip = (name, reason) => skipped.push({ style: name, reason });

  for (const [name, { description, byMode }] of shadows) {
    const missing = modes.filter((mode) => !byMode[mode]);
    if (missing.length) {
      skip(name, `ontbreekt in ${missing.join(', ')}`);
      continue;
    }

    const parsed = Object.fromEntries(
      modes.map((mode) => [
        mode,
        {
          resolved: parseBoxShadow(byMode[mode].value),
          original: parseBoxShadow(byMode[mode].original),
        },
      ])
    );
    const unreadable = modes.filter(
      (mode) => !parsed[mode].resolved || !parsed[mode].original
    );
    if (unreadable.length) {
      skip(name, `niet als schaduw te lezen in ${unreadable.join(', ')}`);
      continue;
    }

    const visible = modes.filter((mode) => parsed[mode].resolved.length);
    if (!visible.length) {
      // `box-shadow/none`: nothing to make a style of.
      skip(name, 'tekent in geen enkele mode een schaduw');
      continue;
    }

    // The geometry in pixels, per layer.
    const geometryOf = (layers) =>
      layers.map((layer) => {
        const [x, y, blur = '0', spread = '0'] = layer.lengths.map((part) =>
          toPixels(part)
        );
        return { inset: layer.inset, x, y, blur, spread };
      });
    const reference = geometryOf(parsed[visible[0]].resolved);
    if (reference.some((layer) => [layer.x, layer.y].includes(null))) {
      skip(name, 'een lengte is niet naar pixels te herleiden');
      continue;
    }
    const geometryKey = (geometry) => JSON.stringify(geometry);
    const differs = visible.filter(
      (mode) =>
        geometryKey(geometryOf(parsed[mode].resolved)) !==
        geometryKey(reference)
    );
    if (differs.length) {
      skip(
        name,
        `offset, blur of spread verschilt per mode (${differs.join(', ')}); een effect style kan alleen de kleur laten meeschakelen`
      );
      continue;
    }

    // Per layer: the variable the colour hangs on, or a fixed colour.
    const effects = [];
    let failure = null;
    for (const [index, layer] of reference.entries()) {
      const references = new Set(
        visible.map((mode) =>
          referenceToVariableName(parsed[mode].original[index].color)
        )
      );
      const [variableName] = references;
      const variable =
        references.size === 1 && variableName
          ? semantic.get(variableName)
          : undefined;

      const colorIn = (mode) => {
        if (parsed[mode].resolved.length) {
          return parseColor(parsed[mode].resolved[index].color);
        }
        // A mode without shadow: only the bound variable can draw anything
        // there, so it must be transparent there.
        return variable ? variable.valuesByMode[mode] : null;
      };

      for (const mode of modes) {
        const color = colorIn(mode);
        if (!color) {
          failure = `laag ${index + 1}: kleur in ${mode} is niet te herleiden`;
          break;
        }
        if (!parsed[mode].resolved.length && (color.a ?? 1) !== 0) {
          failure = `laag ${index + 1}: in ${mode} is de schaduw none, maar ${variableName ?? 'de kleur'} is daar niet transparant`;
          break;
        }
        if (variable && parsed[mode].resolved.length) {
          // The variable must produce the colour of the CSS in every mode.
          const value = variable.valuesByMode[mode];
          if (!value || !sameColor(value, color)) {
            failure = `laag ${index + 1}: ${variableName} wijkt in ${mode} af van de schaduwkleur`;
            break;
          }
        }
      }
      if (failure) break;

      if (!variable) {
        // Without a variable the colour is fixed, and then it must be the same everywhere.
        const colors = modes.map(colorIn);
        if (!colors.every((color) => sameColor(color, colors[0]))) {
          failure = `laag ${index + 1}: de kleur verschilt per mode maar is geen Semantic-variable${variableName ? ` (${variableName} bestaat niet in Figma)` : ''}`;
          break;
        }
      }

      effects.push({
        type: layer.inset ? 'INNER_SHADOW' : 'DROP_SHADOW',
        offset: { x: layer.x, y: layer.y },
        radius: layer.blur,
        spread: layer.spread,
        // The value in the first mode; the binding determines the rest.
        color: colorIn(modes[0]),
        ...(variable && {
          boundVariables: {
            color: { collection: COLLECTIONS.semantic, name: variableName },
          },
        }),
      });
    }
    if (failure) {
      skip(name, failure);
      continue;
    }

    effectStyles.push({ name, description, effects });
  }

  return { effectStyles, skipped };
}

// =============================================================================
// COLLECTION ASSEMBLY
// =============================================================================

/**
 * Determines which collection a token belongs to based on the source file.
 * The source file is more reliable than the token name: `dsn.grid.*` is in
 * both components/grid.json and a project-type override.
 */
function collectionForToken(token) {
  const file = token.filePath.replace(/\\/g, '/');
  if (file.includes('/tokens/project-types/')) return COLLECTIONS.density;
  if (file.includes('/tokens/components/')) return COLLECTIONS.components;
  return COLLECTIONS.semantic;
}

/** Where the modes of a collection come from per theme. */
const MODES_PER_THEME = {
  [COLLECTIONS.semantic]: 'een per light/dark',
  [COLLECTIONS.density]:
    'een per density en viewport, zie DR-2026-14 in docs/decisions/',
};

/**
 * Stops the build if a collection gets more modes than Figma Professional
 * allows, or a mode name Figma finds too long. Figma only refuses either
 * during the import, and a half-imported collection is worse than a build
 * that stops.
 *
 * The token build finds themes by itself, the Figma layout does not: every
 * theme gets a fixed number of modes per collection, and with too many
 * themes the layout itself has to change. The message says so, instead of
 * only giving the number.
 *
 * @param {[string, string[]][]} collections name and mode names
 * @param {number} themeCount
 */
export function checkModes(collections, themeCount) {
  for (const [name, modeNames] of collections) {
    if (modeNames.length > FIGMA_MODE_LIMIT) {
      const perTheme = modeNames.length / themeCount;
      const fits = Math.floor(FIGMA_MODE_LIMIT / perTheme);
      const why = MODES_PER_THEME[name] ? ` (${MODES_PER_THEME[name]})` : '';
      throw new Error(
        [
          `${name} krijgt ${modeNames.length} modes, Figma Professional staat er ${FIGMA_MODE_LIMIT} toe: ${modeNames.join(', ')}.`,
          `Elk thema krijgt hier ${perTheme} modes${why}, dus er passen ${fits} thema's in en er zijn er ${themeCount}.`,
          `Een extra thema vraagt een andere indeling van de Figma-collections, bijvoorbeeld per thema een eigen Density-collection, of het Organization-plan (20 modes); dat besluit hoort bij DR-2026-14.`,
          `CSS, SCSS en JavaScript van het thema bouwen gewoon; alleen de Figma-export stopt.`,
        ].join('\n')
      );
    }
    const tooLong = modeNames.filter(
      (modeName) => modeName.length > FIGMA_MODE_NAME_LIMIT
    );
    if (tooLong.length) {
      throw new Error(
        `${name}: mode-namen langer dan ${FIGMA_MODE_NAME_LIMIT} tekens weigert Figma: ${tooLong
          .map((modeName) => `${modeName} (${modeName.length})`)
          .join(', ')}`
      );
    }
  }
}

/**
 * Bouwt de volledige Figma-variables payload.
 *
 * @param {object} deps
 * @param {Function} deps.loadTokens async (theme, mode, density) => allTokens[]
 * @param {string[]} deps.themes
 * @param {string[]} deps.modes
 * @param {string[]} deps.densities
 */
export async function buildFigmaVariables({
  loadTokens,
  themes,
  modes,
  densities,
}) {
  const skipped = [];
  const noteSkip = (token, reason) => {
    skipped.push({ token: token.path.join('.'), reason });
  };

  // Fluid values that still end up outside Density, for example because they
  // cannot be measured as a number in every combination. They are pinned to
  // DEFAULT_VIEWPORT and accounted for here.
  const viewportPinned = [];

  // ---------------------------------------------------------------------------
  // 1. Semantic: one mode per theme x light/dark combination.
  // ---------------------------------------------------------------------------
  const semanticModes = [];
  const semantic = new Map();
  // The semantic shadow tokens per mode, for the effect styles.
  const shadows = new Map();

  for (const theme of themes) {
    for (const mode of modes) {
      const modeName = `${theme}-${mode}`;
      semanticModes.push(modeName);

      const tokens = await loadTokens(theme, mode, densities[0]);
      for (const token of tokens) {
        const collection = collectionForToken(token);
        if (collection === COLLECTIONS.density) continue;

        if (collection !== COLLECTIONS.semantic) continue;

        if (isShadowToken(token)) {
          const name = toVariableName(token);
          if (!shadows.has(name)) {
            shadows.set(name, {
              description: token.$description ?? token.comment ?? '',
              byMode: {},
            });
          }
          shadows.get(name).byMode[modeName] = {
            value: String(token.$value ?? token.value),
            original: String(token.original.$value ?? token.original.value),
          };
        }

        const mapped = mapTokenValue(token);
        const name = toVariableName(token);
        if (mapped.skip) {
          if (modeName === semanticModes[0]) noteSkip(token, mapped.skip);
          continue;
        }

        if (!semantic.has(name)) {
          semantic.set(name, {
            name,
            type: mapped.figmaType,
            description: token.$description ?? token.comment ?? '',
            fluidSource: mapped.fluidSource,
            valuesByMode: {},
          });
        }
        semantic.get(name).valuesByMode[modeName] = mapped.value;
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 2. Density: one mode per theme x project type x viewport.
  //
  // Fluid sizes depend on three axes. An icon size is the fluid font size
  // (viewport, density) times the theme's line height, and
  // form-control/padding-block-* refers to a different spacing size per
  // theme. A Figma variable only varies over the modes of its own
  // collection, so this collection carries the whole cross product. The
  // theme axis is therefore in two places (here and in Semantic); that is
  // the price for values that are correct on every artboard (#328).
  // ---------------------------------------------------------------------------
  const density = new Map();
  const densityModes = [];
  const viewportNames = Object.keys(VIEWPORTS);

  // Compute the whole token set per theme x project type x viewport. We keep
  // all values, not only those of the Density collection: a token such as
  // dsn.grid.gutter comes from an override in one project type and from the
  // component file in the other. Without the full set it would get no value
  // in the default modes.
  const measured = new Map();
  const densityNames = new Set();
  const keyOf = (theme, densityName, viewportName) =>
    `${theme}|${densityName}|${viewportName}`;

  for (const theme of themes) {
    for (const densityName of densities) {
      const tokens = await loadTokens(theme, modes[0], densityName);
      for (const viewportName of viewportNames) {
        const viewport = VIEWPORTS[viewportName];
        const values = new Map();

        for (const token of tokens) {
          const isDensityToken =
            collectionForToken(token) === COLLECTIONS.density;
          const mapped = mapTokenValue(token, viewport);
          const name = toVariableName(token);

          if (mapped.skip) {
            if (
              isDensityToken &&
              theme === themes[0] &&
              densityName === densities[0] &&
              viewportName === viewportNames[0]
            ) {
              noteSkip(token, mapped.skip);
            }
            continue;
          }

          if (isDensityToken) densityNames.add(name);
          values.set(name, { token, mapped });
        }

        measured.set(keyOf(theme, densityName, viewportName), values);
      }
    }
  }

  // Fluid values outside the project types, such as form-control/padding-*
  // (via space), the icon sizes (via the typography scale) and component
  // tokens that calculate with them. They get a value per mode in Density
  // instead of a pinned value in Semantic or Components. A component token
  // that already points as an alias to a fluid variable stays where it is:
  // the alias already follows the mode.
  const baseValues = measured.get(
    keyOf(themes[0], densities[0], viewportNames[0])
  );
  // Fluid is a value that differs between the viewports, in whatever theme or
  // project type. The text does not always show it: `checkbox/size` writes
  // `calc({dsn.text.font-size.md} * ...)`, without clamp or vw in its own
  // source, and therefore silently stayed at 1440px.
  const variesWithViewport = (name) =>
    themes.some((theme) =>
      densities.some((densityName) => {
        const values = viewportNames.map(
          (viewportName) =>
            measured.get(keyOf(theme, densityName, viewportName)).get(name)
              ?.mapped.value
        );
        return values.some((value) => value !== values[0]);
      })
    );

  const movedToDensity = new Set();
  for (const [name, { token, mapped }] of baseValues) {
    if (densityNames.has(name)) continue;
    if (!mapped.fluidSource && !variesWithViewport(name)) continue;
    const collection = collectionForToken(token);
    if (
      collection === COLLECTIONS.components &&
      referenceToVariableName(token.original.$value)
    ) {
      continue;
    }
    const measuredEverywhere = [...measured.values()].every(
      (values) => values.get(name)?.mapped.figmaType === 'FLOAT'
    );
    if (measuredEverywhere) {
      movedToDensity.add(name);
      densityNames.add(name);
    }
  }

  for (const name of movedToDensity) semantic.delete(name);
  for (const variable of semantic.values()) {
    if (!variable.fluidSource) continue;
    viewportPinned.push({
      variable: variable.name,
      collection: COLLECTIONS.semantic,
      source: variable.fluidSource,
    });
  }

  // Does every viewport give identical values in every theme? Then the
  // project type is not fluid and a mode per viewport would only add noise.
  // Decided per project type across all themes, so every theme gets the same
  // row of modes.
  const [firstViewport, ...otherViewports] = viewportNames;
  const isFluid = (densityName) =>
    themes.some((theme) =>
      otherViewports.some((viewportName) =>
        [...densityNames].some(
          (name) =>
            measured.get(keyOf(theme, densityName, viewportName)).get(name)
              ?.mapped.value !==
            measured.get(keyOf(theme, densityName, firstViewport)).get(name)
              ?.mapped.value
        )
      )
    );

  // Before #328 the modes had no theme and used `mobile`/`desktop`
  // (`default-mobile`). Those values were the ones of the first theme, so an
  // existing mode is renamed to its counterpart in that theme
  // (`start-default-vp-small`). The plugin renames instead of adding: the
  // modeId stays, and with it the mode a designer chose on a frame.
  const renamedModes = {};

  for (const theme of themes) {
    for (const densityName of densities) {
      const modesForDensity = isFluid(densityName)
        ? viewportNames.map((viewportName) => ({
            suffix: `${densityName}-${viewportName}`,
            legacy: `${densityName}-${LEGACY_VIEWPORT_NAMES[viewportName]}`,
            viewportName,
          }))
        : [
            {
              suffix: densityName,
              legacy: densityName,
              viewportName: firstViewport,
            },
          ];

      for (const { suffix, legacy, viewportName } of modesForDensity) {
        const mode = `${theme}-${suffix}`;
        densityModes.push(mode);
        if (theme === themes[0]) renamedModes[legacy] = mode;

        const values = measured.get(keyOf(theme, densityName, viewportName));
        for (const name of densityNames) {
          const entry = values.get(name);
          if (!entry) continue;

          if (!density.has(name)) {
            density.set(name, {
              name,
              type: entry.mapped.figmaType,
              description:
                entry.token.$description ?? entry.token.comment ?? '',
              fluidSource: entry.mapped.fluidSource,
              valuesByMode: {},
            });
          }
          density.get(name).valuesByMode[mode] = entry.mapped.value;
        }
      }
    }
  }

  // A moved token that refers to another Density token in the source
  // (form-control/padding-inline-start -> space/inline/lg) becomes an alias,
  // so the delegation chain stays intact in Figma. Only if every theme refers
  // to the same token: an alias applies to all modes at once, and
  // form-control/padding-block-* points to a different size in Start and
  // Wireframe. Those keep their own values.
  for (const name of movedToDensity) {
    const variable = density.get(name);
    if (!variable) continue;
    const references = new Set(
      themes.map((theme) => {
        const entry = measured
          .get(keyOf(theme, densities[0], firstViewport))
          .get(name);
        return entry
          ? referenceToVariableName(entry.token.original.$value)
          : null;
      })
    );
    if (references.size !== 1) continue;
    const [reference] = references;
    if (!reference || reference === name || !density.has(reference)) continue;
    delete variable.valuesByMode;
    variable.alias = { collection: COLLECTIONS.density, name: reference };
  }

  // ---------------------------------------------------------------------------
  // 3. Components: one mode. Refers as an alias to 1 or 2 where possible,
  //    so the theme and density switches carry through automatically.
  // ---------------------------------------------------------------------------
  const components = new Map();
  const baseTokens = await loadTokens(themes[0], modes[0], densities[0]);

  // First pass: all component variables with their literal value, plus the
  // reference from the source. A component token may refer to another
  // component token, so the alias can only be set once the whole collection
  // exists.
  for (const token of baseTokens) {
    if (collectionForToken(token) !== COLLECTIONS.components) continue;

    const name = toVariableName(token);
    // A token that already exists as a density variant belongs there, not here.
    if (density.has(name)) continue;

    const mapped = mapTokenValue(token);
    if (mapped.skip) {
      noteSkip(token, mapped.skip);
      continue;
    }

    components.set(name, {
      name,
      type: mapped.figmaType,
      description: token.$description ?? token.comment ?? '',
      valuesByMode: { default: mapped.value },
      reference: referenceToVariableName(token.original.$value),
      fluidSource: mapped.fluidSource,
    });
  }

  // Second pass: convert references to aliases. An alias keeps the
  // delegation chain intact in Figma, exactly as in the token JSON.
  const locate = (variableName) => {
    if (semantic.has(variableName)) return COLLECTIONS.semantic;
    if (density.has(variableName)) return COLLECTIONS.density;
    if (components.has(variableName)) return COLLECTIONS.components;
    return null;
  };

  const danglingReferences = [];
  for (const variable of components.values()) {
    const { reference, fluidSource } = variable;
    delete variable.reference;
    delete variable.fluidSource;

    // An alias inherits the mode of its target and is therefore not pinned.
    const collection = reference ? locate(reference) : null;
    if (fluidSource && !collection) {
      viewportPinned.push({
        variable: variable.name,
        collection: COLLECTIONS.components,
        source: fluidSource,
      });
    }

    if (!reference) continue;

    if (!collection) {
      // The target itself cannot be mapped to Figma (for example a shadow).
      // The literal value then stays.
      danglingReferences.push({ variable: variable.name, reference });
      continue;
    }

    delete variable.valuesByMode;
    variable.alias = { collection, name: reference };
  }

  // A variable that does not have a value in every mode is broken in Figma:
  // the missing modes fall back to a default value. That happens with a
  // token that only exists in one theme, or that can be mapped in one mode
  // but not in the other (for example transparent versus color-mix). Such
  // variables are removed after all, with an account of why.
  const incomplete = [];
  const dropIncomplete = (map, modeNames, collectionName) => {
    for (const [name, variable] of [...map]) {
      if (!variable.valuesByMode) continue;
      const missing = modeNames.filter(
        (mode) => variable.valuesByMode[mode] === undefined
      );
      if (!missing.length) continue;
      map.delete(name);
      incomplete.push({ variable: name, collection: collectionName, missing });
    }
  };

  dropIncomplete(semantic, semanticModes, COLLECTIONS.semantic);
  dropIncomplete(density, densityModes, COLLECTIONS.density);

  // Aliases that pointed to a variable that was just removed are no longer possible.
  for (const [name, variable] of [...density]) {
    if (!variable.alias || density.has(variable.alias.name)) continue;
    density.delete(name);
    incomplete.push({
      variable: name,
      collection: COLLECTIONS.density,
      missing: [`aliasdoel ${variable.alias.name} is vervallen`],
    });
  }
  for (const [name, variable] of [...components]) {
    if (!variable.alias) continue;
    const target =
      variable.alias.collection === COLLECTIONS.semantic
        ? semantic
        : variable.alias.collection === COLLECTIONS.density
          ? density
          : components;
    if (target.has(variable.alias.name)) continue;
    components.delete(name);
    incomplete.push({
      variable: name,
      collection: COLLECTIONS.components,
      missing: [`aliasdoel ${variable.alias.name} is vervallen`],
    });
  }

  checkModes(
    [
      [COLLECTIONS.semantic, semanticModes],
      [COLLECTIONS.density, densityModes],
    ],
    themes.length
  );

  // Only after the cleanup: an effect style binds its colours to Semantic
  // variables, and only what remained there exists in Figma.
  const { effectStyles, skipped: effectStylesSkipped } = buildEffectStyles({
    shadows,
    modes: semanticModes,
    semantic,
  });

  return {
    $schema: SCHEMAS.variables,
    generatedAt: new Date().toISOString(),
    meta: {
      rootFontSize: ROOT_FONT_SIZE,
      viewports: VIEWPORTS,
    },
    collections: [
      {
        name: COLLECTIONS.semantic,
        // This collection used to be called `dsn/Primitives`. The plugin
        // renames it in an existing file instead of creating a second one,
        // so the bindings designers made keep working.
        renamedFrom: ['dsn/Primitives'],
        modes: semanticModes,
        variables: [...semantic.values()],
      },
      {
        name: COLLECTIONS.density,
        modes: densityModes,
        renamedModes,
        variables: [...density.values()],
      },
      {
        name: COLLECTIONS.components,
        modes: ['default'],
        variables: [...components.values()],
      },
    ],
    effectStyles,
    skipped,
    danglingReferences,
    viewportPinned,
    incomplete,
    effectStylesSkipped,
  };
}
