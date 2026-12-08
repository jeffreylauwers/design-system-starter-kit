/**
 * Applying variable bindings, shared by the component and the
 * icon import.
 *
 * The generator points to a variable by collection + name, because a
 * variable name is only unique within its own collection. Here that
 * reference is looked up and put on the node.
 */

/**
 * A color that is transparent in the measured mode yields no paint, but
 * can be visible in another mode. Without a paint there is nothing to
 * bind to, so we create one anyway; the variable then determines color and
 * alpha.
 */
export const PLACEHOLDER_PAINT = {
  type: 'SOLID',
  color: { r: 0, g: 0, b: 0 },
  opacity: 0,
};

/**
 * The variables in this file, by collection + name.
 *
 * @returns {Promise<{byName: Map<string, Variable>, collections: Set<string>}>}
 */
export async function loadVariableIndex() {
  const collections = await figma.variables.getLocalVariableCollectionsAsync();
  const nameById = new Map(
    collections.map((collection) => [collection.id, collection.name])
  );

  const byName = new Map();
  for (const variable of await figma.variables.getLocalVariablesAsync()) {
    const collection = nameById.get(variable.variableCollectionId);
    byName.set(`${collection}|${variable.name}`, variable);
  }

  return { byName, collections: new Set(nameById.values()) };
}

/** Fresh counters for one import. */
export function createStats() {
  return { bound: 0, failed: 0, missing: new Set() };
}

/** Looks up the variable the generator pointed to. */
export function variableFor(reference, context) {
  const variable = context.variables.byName.get(
    `${reference.collection}|${reference.name}`
  );
  if (!variable) {
    context.stats.missing.add(`${reference.collection} / ${reference.name}`);
    return null;
  }
  return variable;
}

/**
 * Paints are immutable: binding yields a new paint, and it must go back
 * on the node as a new list.
 */
export function paintsBoundTo(paints, variable) {
  const rest = paints && paints.length ? paints.slice(1) : [];
  const base = paints && paints.length ? paints[0] : PLACEHOLDER_PAINT;
  return [
    figma.variables.setBoundVariableForPaint(base, 'color', variable),
    ...rest,
  ];
}

/**
 * Binds the fields the generator pointed to.
 *
 * `fills` and `strokes` are not node fields in the Plugin API but paints; they
 * get their own route. The rest goes via `setBoundVariable`.
 */
export function applyBindings(node, spec, context) {
  for (const [field, reference] of Object.entries(spec.boundVariables ?? {})) {
    const variable = variableFor(reference, context);
    if (!variable) continue;

    try {
      if (field === 'fills' || field === 'strokes') {
        node[field] = paintsBoundTo(node[field], variable);
      } else {
        node.setBoundVariable(field, variable);
      }
      context.stats.bound += 1;
    } catch (error) {
      context.stats.failed += 1;
      context.log.warn(
        `${spec.name ?? spec.type}: ${field} kon niet aan ${reference.name} gebonden worden: ${error.message}`
      );
    }
  }
}

/** The fields that bind a size; see `applySizeBindings`. */
const SIZE_FIELDS = ['width', 'height'];

/**
 * (Re)applies the bindings on `width` and `height`.
 *
 * `resize()` sets a fixed value on the node, and that detaches a binding on
 * that same size. The plugin sets the measured size back in `applySizing` as
 * the last step, so the size bindings must be applied once more after that.
 * On a repeat the binding does not count again
 * (`count: false`); for an icon, which `applyBindings` does not pass, it does.
 */
export function applySizeBindings(node, spec, context, { count = false } = {}) {
  for (const field of SIZE_FIELDS) {
    const reference = spec.boundVariables?.[field];
    if (!reference) continue;
    const variable = variableFor(reference, context);
    if (!variable) continue;
    try {
      node.setBoundVariable(field, variable);
      if (count) context.stats.bound += 1;
    } catch (error) {
      if (count) context.stats.failed += 1;
      context.log.warn(
        `${spec.name ?? spec.type}: ${field} kon niet aan ${reference.name} gebonden worden: ${error.message}`
      );
    }
  }
}

/**
 * The paints for an icon, with the color variable bound to them.
 * An icon in Figma is a frame with vectors inside; the color belongs on those
 * vectors, so the binding does not go via the frame but via the paints themselves.
 */
export function paintsForVector(spec, context) {
  const reference = spec.boundVariables?.fills;
  if (!reference) return spec.fills;

  const variable = variableFor(reference, context);
  if (!variable) return spec.fills;

  try {
    const paints = paintsBoundTo(spec.fills, variable);
    context.stats.bound += 1;
    return paints;
  } catch (error) {
    context.stats.failed += 1;
    context.log.warn(
      `${spec.name ?? 'icon'}: kleur kon niet aan ${reference.name} gebonden worden: ${error.message}`
    );
    return spec.fills;
  }
}

/**
 * Refuses the import if the variables are not there yet.
 *
 * Continuing yields a library that looks fine but does not follow the theme switch:
 * exactly the problem this import is meant to solve. Better to
 * refuse than to silently put down a half-baked library.
 */
export function requireCollections(required, variables) {
  if (!required.length) return;
  if (required.some((name) => variables.collections.has(name))) return;
  throw new Error(
    `Dit bestand heeft nog geen ${required.join(' / ')}. Importeer eerst design-tokens/dist/figma/variables.json; anders krijgen de lagen vaste waarden en volgen ze de theme-schakelaar niet.`
  );
}

/**
 * Fields of an effect that Figma lets you bind to a variable. Just like with
 * paints that does not go via `setBoundVariable` on the node but via a function of its own,
 * and the effect is immutable: a new effect comes out.
 */
const EFFECT_FIELDS = new Set([
  'color',
  'radius',
  'spread',
  'offsetX',
  'offsetY',
]);

/**
 * An effect from the spec (generator or effect style) as a Figma effect, with the
 * bindings on it.
 *
 * `showShadowBehindNode: false` is what CSS does: a `box-shadow` is never
 * drawn under the element itself, not even where it is transparent.
 *
 * @param {object} spec `{type, offset, radius, spread, color, boundVariables}`
 * @param {(reference: object) => Variable|null} resolve looks up the variable
 * @param {(field: string, reference: object, error: Error) => void} onError
 * @returns {{effect: Effect, bound: number}}
 */
export function effectFromSpec(spec, resolve, onError) {
  let effect = {
    type: spec.type,
    color: { ...spec.color },
    offset: { ...spec.offset },
    radius: spec.radius ?? 0,
    spread: spec.spread ?? 0,
    visible: true,
    blendMode: 'NORMAL',
  };
  if (spec.type === 'DROP_SHADOW') effect.showShadowBehindNode = false;

  let bound = 0;
  for (const [field, reference] of Object.entries(spec.boundVariables ?? {})) {
    if (!EFFECT_FIELDS.has(field)) continue;
    const variable = resolve(reference);
    if (!variable) continue;
    try {
      effect = figma.variables.setBoundVariableForEffect(
        effect,
        field,
        variable
      );
      bound += 1;
    } catch (error) {
      onError(field, reference, error);
    }
  }
  return { effect, bound };
}

/**
 * Sets the effects from the spec on a layer, with their bindings.
 *
 * An effect style does not come here: `setEffectStyleIdAsync` is asynchronous and
 * the build is not. The style is applied at the end of the import (see
 * `applyEffectStyles` in finalize.js); until then the measured
 * effects are on it, and they are equal to the style.
 */
export function applyEffects(node, spec, context) {
  if (spec.effectStyle !== undefined) {
    context.effectStyleQueue?.push({ node, name: spec.effectStyle, spec });
  }
  if (spec.effects === undefined) return;
  node.effects = spec.effects.map((effectSpec) => {
    const { effect, bound } = effectFromSpec(
      effectSpec,
      (reference) => variableFor(reference, context),
      (field, reference, error) => {
        context.stats.failed += 1;
        context.log.warn(
          `${spec.name ?? spec.type}: schaduw-${field} kon niet aan ${reference.name} gebonden worden: ${error.message}`
        );
      }
    );
    context.stats.bound += bound;
    return effect;
  });
}
