/**
 * Converts a measured `box-shadow` to Figma effects.
 *
 * Two kinds of shadow in this design system, and each gets its own route:
 *
 * - **Elevation**: `box-shadow: var(--dsn-drawer-box-shadow)`, a chain that
 *   ends at a semantic shadow token (`--dsn-box-shadow-lg`). In Figma that becomes
 *   an effect style (`box-shadow/lg`), because a designer must be able to put the same
 *   shadow on their own layers.
 * - **Separate fields**: the focus ring (`0 0 0 calc(...) var(--dsn-focus-...)`) and
 *   the thicker border of a text field (`inset 0 0 0 var(--spread)
 *   var(--color)`). There is no style for those; they become effects on the layer,
 *   with a variable binding on each field that comes from a single token.
 *
 * In both cases the measured effects are in the spec. The style or the
 * binding is only added if the token reproduces the measured value;
 * the same asymmetry as in bindings.js: a miss can cost a binding,
 * but never produce a wrong one.
 */

import { parseBoxShadow } from '../../design-tokens/src/config/shadow.js';
import { parseCssColor } from './css-color.js';
import { CHANNEL_TOLERANCE, NUMBER_TOLERANCE } from './tolerances.js';

/** The fields of a shadow, in the order of the lengths in CSS. */
const LENGTH_FIELDS = ['offsetX', 'offsetY', 'radius', 'spread'];

/** The measured value of an effect field. */
function valueOf(effect, field) {
  if (field === 'offsetX') return effect.offset.x;
  if (field === 'offsetY') return effect.offset.y;
  return effect[field];
}

function sameColor(a, b) {
  if (!a || !b) return false;
  const alphaA = a.a ?? 1;
  const alphaB = b.a ?? 1;
  if (Math.abs(alphaA - alphaB) >= CHANNEL_TOLERANCE) return false;
  // Fully transparent is transparent, whatever channels are underneath.
  if (alphaA === 0) return true;
  return ['r', 'g', 'b'].every(
    (channel) => Math.abs(a[channel] - b[channel]) < CHANNEL_TOLERANCE
  );
}

const sameNumber = (a, b) => Math.abs(a - b) <= NUMBER_TOLERANCE;

/**
 * The measured shadow as Figma effects, without bindings.
 * @returns {Array<object>|null} `null` if the value cannot be read.
 */
export function measuredEffects(boxShadow) {
  const layers = parseBoxShadow(boxShadow);
  if (!layers) return null;

  const effects = [];
  for (const layer of layers) {
    const [x, y, radius = 0, spread = 0] = layer.lengths.map((length) =>
      Number.parseFloat(length)
    );
    // Without a color the browser draws in `currentColor`; that is always
    // written out in the computed value, so a missing color here is
    // a value that cannot be read.
    const color = layer.color ? parseCssColor(layer.color) : null;
    if (!color || ![x, y, radius, spread].every(Number.isFinite)) return null;
    effects.push({
      type: layer.inset ? 'INNER_SHADOW' : 'DROP_SHADOW',
      offset: { x, y },
      radius,
      spread,
      color: { r: color.r, g: color.g, b: color.b, a: color.a ?? 1 },
    });
  }
  return effects;
}

/** Why the effects of a style are not the measured shadow, or null. */
function styleMismatch(styleEffects, measured) {
  if (styleEffects.length !== measured.length) {
    return `de style heeft ${styleEffects.length} lagen, gemeten ${measured.length}`;
  }
  for (const [index, effect] of styleEffects.entries()) {
    const actual = measured[index];
    const label = `laag ${index + 1}`;
    if (effect.type !== actual.type) {
      return `${label}: ${effect.type} tegenover ${actual.type}`;
    }
    for (const field of LENGTH_FIELDS) {
      if (!sameNumber(valueOf(effect, field), valueOf(actual, field))) {
        return `${label}: ${field} van de style (${valueOf(effect, field)}) wijkt af van de gemeten ${valueOf(actual, field)}`;
      }
    }
    if (!effect.color) return `${label}: de kleur van de style is onbekend`;
    if (!sameColor(effect.color, actual.color)) {
      return `${label}: de kleur van de style wijkt af van de gemeten kleur`;
    }
  }
  return null;
}

/**
 * Binds each field of the effects that comes from a single token in the authored CSS.
 *
 * `layers` comes from the browser (browser-tokens.js): per layer the parts of the
 * declaration, each with its var() chain. Which part is which field follows from the
 * grammar (see shadow.js); a `var()` is a color if its token is a
 * COLOR variable.
 */
function bindEffectFields(effects, layers, index, report) {
  if (layers.length !== effects.length) {
    report.miss(
      'box-shadow',
      `de declaratie heeft ${layers.length} lagen, gemeten ${effects.length}`
    );
    return;
  }

  const candidatesOf = (part) =>
    (part.chain ?? []).map((name) => index.lookup(name)).filter(Boolean);

  for (const [layerIndex, parts] of layers.entries()) {
    const effect = effects[layerIndex];
    const typeByText = new Map(
      parts.map((part) => [part.text, candidatesOf(part)[0]?.type])
    );
    const parsed = parseBoxShadow(
      parts.map((part) => part.text).join(' '),
      (text) =>
        typeByText.get(text) === undefined
          ? undefined
          : typeByText.get(text) === 'COLOR'
    );
    if (!parsed || parsed.length !== 1) {
      report.miss('box-shadow', 'de declaratie is niet als schaduw te lezen');
      continue;
    }

    let lengthIndex = 0;
    for (const [position, { role }] of parsed[0].parts.entries()) {
      if (role === 'inset') continue;
      const field = role === 'color' ? 'color' : LENGTH_FIELDS[lengthIndex++];
      const part = parts[position];
      // A bare number or a color keyword is not a token, and so not a miss.
      if (!/var\(/i.test(part.text)) continue;

      const candidates = candidatesOf(part);
      if (!part.chain?.length) {
        report.miss(`box-shadow ${field}`, 'de waarde komt niet uit één token');
        continue;
      }
      if (!candidates.length) {
        report.miss(
          `box-shadow ${field}`,
          'het token bestaat niet als Figma-variable',
          `--${part.chain[part.chain.length - 1]}`
        );
        continue;
      }

      const measured =
        field === 'color' ? effect.color : valueOf(effect, field);
      const match = candidates.find((candidate) =>
        field === 'color'
          ? candidate.type === 'COLOR' && sameColor(candidate.value, measured)
          : candidate.type === 'FLOAT' &&
            typeof candidate.value === 'number' &&
            sameNumber(candidate.value, measured)
      );
      if (!match) {
        report.miss(
          `box-shadow ${field}`,
          'de waarde van het token wijkt af van de gemeten waarde',
          candidates[0].name
        );
        continue;
      }

      effect.boundVariables = {
        ...effect.boundVariables,
        [field]: { collection: match.collection, name: match.name },
      };
      report.bind(match.collection);
    }
  }
}

/**
 * The effects (and possibly effect style) for one node.
 *
 * @param {string} boxShadow the measured `box-shadow`
 * @param {object} [source] origin of `box-shadow` from the browser
 * @param {object} [bindings] `{ index, report }`, as in to-figma.js
 * @returns {{effects?: object[], effectStyle?: string, unreadable?: boolean}}
 */
export function effectsFor(boxShadow, source, bindings) {
  if (!boxShadow || boxShadow === 'none') return {};

  const effects = measuredEffects(boxShadow);
  if (!effects) return { unreadable: true };

  const index = bindings?.index;
  const report = bindings?.report;

  if (index && report && source?.chain?.length) {
    // Elevation: the chain runs from the component token to the semantic token. The
    // first link that is a style and yields the measured shadow wins.
    let mismatch;
    for (const cssName of source.chain) {
      const style = index.effectStyle(cssName);
      if (!style) continue;
      const reason = styleMismatch(style.effects, effects);
      if (!reason) return { effects, effectStyle: style.name };
      mismatch ??= reason;
    }
    report.miss(
      'box-shadow',
      mismatch ?? 'het token bestaat niet als Figma effect style',
      `--${source.chain[source.chain.length - 1]}`
    );
  } else if (index && report && source?.layers) {
    bindEffectFields(effects, source.layers, index, report);
  }

  // A layer that draws nothing and is bound to nothing can go. With a binding
  // it stays: in another mode the same variable can be visible.
  const visible = effects.filter(
    (effect) => effect.color.a > 0 || effect.boundVariables?.color
  );
  return visible.length ? { effects: visible } : {};
}
