/**
 * Component properties on the set, and finding existing variants back.
 *
 * Both are about the same thing: what a designer has already linked to the set
 * (a property value on an instance, an instance to a variant)
 * must survive a new import.
 */

import { ICON_PAGE } from './contract.js';
import { propertyNameOf } from './nodes.js';

/** The field each property type controls on a layer. */
const FIELD_FOR_TYPE = {
  TEXT: 'characters',
  BOOLEAN: 'visible',
  INSTANCE_SWAP: 'mainComponent',
};

/**
 * The default value Figma expects for this property type.
 *
 * INSTANCE_SWAP is the tricky case: the generator names an icon by name,
 * and Figma wants a reference to the component. The Plugin API has historically
 * accepted both the `key` and the node id there, depending on version and on
 * whether the component is published. Both are therefore tried, and which
 * one it became is in the log; silently picking the wrong one would yield a property
 * that only turns out to be refused in Figma itself.
 */
function defaultValuesFor(property, targets, context) {
  if (property.type === 'TEXT') {
    return [property.default ?? targets[0].characters ?? ''];
  }
  if (property.type === 'BOOLEAN') {
    return [property.default ?? true];
  }

  const component = context.icons.get(property.default);
  if (!component) return null;
  return [component.key, component.id].filter(Boolean);
}

/**
 * The icons the swap list shows first. Without this a designer has to
 * hunt down every icon from the whole file.
 */
function preferredIcons(context) {
  const values = [...context.icons.values()]
    .filter((component) => component.key)
    .map((component) => ({ type: 'COMPONENT', key: component.key }));
  return values.length ? { preferredValues: values } : undefined;
}

/**
 * The properties already on the set, by name.
 *
 * The variant axes (`size`, `variant`, ...) are in here too, but they come
 * from the variant names and are not declared by the generator; so they
 * do not belong in this consideration.
 */
function existingProperties(set) {
  const byName = new Map();
  for (const [propertyId, definition] of Object.entries(
    set.componentPropertyDefinitions ?? {}
  )) {
    // A SLOT property belongs to its slot and is managed there; see
    // `buildContentSlot` and `dropStaleContentSlots`.
    if (definition.type === 'VARIANT' || definition.type === 'SLOT') continue;
    byName.set(propertyNameOf(propertyId), { propertyId, ...definition });
  }
  return byName;
}

/**
 * Is this property already there exactly like this?
 *
 * For an INSTANCE_SWAP `defaults` holds two candidates (the `key` and the
 * node id of the icon component), because which one Figma accepts differs per
 * version. If the existing value matches either, there is nothing
 * to change.
 */
function unchangedProperty(existing, property, defaults, options) {
  // For an INSTANCE_SWAP the default value does not count. What Figma stores
  // there is not necessarily the `key` or the node id we supplied, so a
  // comparison on it never matches and then every import would go through
  // here. More importantly: setting that value again makes Figma swap the nested
  // instance, and that wipes the color override on it. The icon a
  // designer picks as default is also their choice, not that of a
  // later import.
  const sameDefault =
    property.type === 'INSTANCE_SWAP' ||
    defaults.some((value) => existing.defaultValue === value);
  if (!sameDefault) return false;

  const wanted = options?.preferredValues;
  if (wanted === undefined) return true;
  return (
    JSON.stringify(existing.preferredValues ?? []) === JSON.stringify(wanted)
  );
}

/**
 * Makes sure the property is on the set and returns its id.
 *
 * If it already exists with the same type, it is updated instead of
 * recreated. That is not cosmetic: Figma stores the value an
 * instance gives a property under the property id, so discarding a property
 * and recreating it resets every instance to the default value.
 *
 * Changing type is not possible; then the old one has to go, and that is reported.
 */
function ensureComponentProperty(set, property, defaults, options, known, log) {
  const existing = known.get(property.name);
  let lastError;

  if (existing && existing.type !== property.type) {
    log.warn(
      `Property "${property.name}" wijzigt van ${existing.type} naar ${property.type}; opnieuw aangemaakt, instances vallen terug op de standaardwaarde`
    );
    try {
      set.deleteComponentProperty(existing.propertyId);
    } catch (error) {
      lastError = error;
    }
  } else if (existing) {
    // Do not write anything that does not change. Setting the default value of an
    // INSTANCE_SWAP again makes Figma swap the nested instance again,
    // and a swap wipes the overrides on that instance: the icon in
    // the variant then loses the color the plugin had put on it and falls
    // back to the color of the icon component itself.
    if (unchangedProperty(existing, property, defaults, options)) {
      return { id: existing.propertyId, reused: true, unchanged: true };
    }

    // Only the fields that actually change, for the same reason: every
    // write to an INSTANCE_SWAP default is a swap.
    const changes =
      property.type === 'INSTANCE_SWAP'
        ? [{ ...(options ?? {}) }]
        : defaults.map((value) => ({
            defaultValue: value,
            ...(options ?? {}),
          }));

    for (const change of changes) {
      try {
        return {
          id: set.editComponentProperty(existing.propertyId, change),
          reused: true,
        };
      } catch (error) {
        lastError = error;
      }
    }
    return { id: null, error: lastError, reused: true };
  }

  for (const value of defaults) {
    try {
      return {
        id: set.addComponentProperty(
          property.name,
          property.type,
          value,
          options
        ),
        reused: false,
      };
    } catch (error) {
      lastError = error;
    }
  }

  return { id: null, error: lastError };
}

/** `state=default, width=auto` -> `{ state: 'default', width: 'auto' }`. */
function parseVariantName(name) {
  const properties = {};
  for (const part of name.split(',')) {
    const [key, ...value] = part.split('=');
    if (!value.length) return null;
    properties[key.trim()] = value.join('=').trim();
  }
  return properties;
}

/**
 * Finds the existing variant for a variant from the spec.
 *
 * First by name. If that fails, the set may have gained an axis: the
 * text fields got `showValue` and `showPlaceholder`, and with that every
 * existing variant has a different name. By name they would all stay as orphans,
 * next to a completely new set of variants, while the instances in designs
 * still hang on the old ones. An old variant is therefore taken over by the
 * new variant with the same values on the old axes, and the first value on
 * every new axis: the state that existed before that axis too. That way existing
 * instances keep their variant.
 */
export function variantFinder(knownVariants, axes) {
  const claimed = new Set();
  const parsed = [...knownVariants].map(([name, node]) => ({
    name,
    node,
    properties: parseVariantName(name),
  }));

  return (component) => {
    const exact = knownVariants.get(component.name);
    if (exact) {
      claimed.add(component.name);
      return exact;
    }

    const wanted = component.variantProperties ?? {};
    const base = (axis) => axes?.[axis]?.[0];
    const match = parsed.find(({ name, properties }) => {
      if (claimed.has(name) || !properties) return false;

      // A value may also have become an axis of its own: `state=disabled` became
      // `state=default` plus `disabled=true`. The old variant then belongs to the
      // new variant in which that axis is on.
      // An axis that disappeared from the spec, such as `footer` on Drawer since
      // the footer is a slot, does not count. The first old variant that
      // otherwise fits becomes the new one; that is the one with the first value of that
      // axis, because the variants are in the order of the spec.
      const dropped = [];
      const promoted = [];
      for (const [key, value] of Object.entries(properties)) {
        if (wanted[key] === value) continue;
        if (axes && !(key in axes)) {
          dropped.push(key);
          continue;
        }
        if (wanted[value] === 'true' && wanted[key] === base(key)) {
          promoted.push(value);
          continue;
        }
        return false;
      }

      const newKeys = Object.keys(wanted).filter((key) => !(key in properties));
      if (!newKeys.length && !promoted.length && !dropped.length) return false;
      return newKeys.every(
        (key) => promoted.includes(key) || base(key) === wanted[key]
      );
    });
    if (!match) return undefined;

    claimed.add(match.name);
    knownVariants.delete(match.name);
    return match.node;
  };
}

/**
 * Applies the declared component properties to the set and links the layers.
 *
 * Everything that fails here goes into the log as an error. A property that silently
 * drops away is exactly the manual work that has to be redone after every import,
 * and that cannot be seen from a set that otherwise looks fine.
 */
export function applyComponentProperties(set, properties, variants, context) {
  const { log } = context;
  const applied = [];
  const known = existingProperties(set);

  for (const property of properties ?? []) {
    const found = variants.map((variant) => variant.slots.get(property.slot));
    const missing = found.filter((target) => !target).length;
    // An optional property links to the variants that have the layer, such as
    // the value of a text field that only exists where Show Value is on.
    const targets = property.optional ? found.filter(Boolean) : found;
    if (property.optional ? !targets.length : missing) {
      log.error(
        `Property "${property.name}": slot "${property.slot}" ontbreekt in ${missing} van de ${variants.length} varianten; niet gelegd`
      );
      continue;
    }

    if (property.type === 'INSTANCE_SWAP') {
      const notInstances = targets.filter(
        (target) => target.type !== 'INSTANCE'
      ).length;
      if (notInstances) {
        log.error(
          `Property "${property.name}" kan niet gelegd worden: de laag in slot "${property.slot}" is in ${notInstances} varianten geen instance maar een ingebakken SVG. Importeer eerst icons.json.`
        );
        continue;
      }
    }

    const defaults = defaultValuesFor(property, targets, context);
    if (!defaults) {
      log.error(
        `Property "${property.name}": icoon "${property.default}" staat niet op de pagina ${ICON_PAGE}; niet gelegd`
      );
      continue;
    }

    const options =
      property.type === 'INSTANCE_SWAP' ? preferredIcons(context) : undefined;

    const outcome = ensureComponentProperty(
      set,
      property,
      defaults,
      options,
      known,
      log
    );
    const id = outcome.id;
    let lastError = outcome.error;

    if (!id) {
      log.error(
        `Property "${property.name}" (${property.type}) kon niet ${outcome.reused ? 'bijgewerkt' : 'aangemaakt'} worden: ${lastError?.message ?? 'onbekende fout'}`
      );
      continue;
    }

    known.delete(property.name);

    // Set the layers to the default state before linking: after that
    // the property determines the value, and a layer that does not match it makes the
    // set show something different from what the property says.
    const field = FIELD_FOR_TYPE[property.type];
    let failed = 0;
    for (const target of targets) {
      try {
        if (property.type === 'BOOLEAN') target.visible = defaults[0];
        // Do not reapply a link that is already right. For an INSTANCE_SWAP
        // setting `mainComponent` is a swap to Figma, and that wipes the
        // color override on the nested layers of that instance. Since the icon
        // instances are reused, the link is already there on a second
        // import, and then this is pure damage.
        if (target.componentPropertyReferences?.[field] === id) continue;
        target.componentPropertyReferences = {
          ...target.componentPropertyReferences,
          [field]: id,
        };
      } catch (error) {
        failed += 1;
        lastError = error;
      }
    }

    if (failed) {
      log.error(
        `Property "${property.name}" is aangemaakt maar niet gekoppeld aan ${failed} van de ${targets.length} lagen: ${lastError.message}`
      );
      continue;
    }

    applied.push(property.name);
  }

  if (applied.length) {
    log.info(`Component properties gelegd: ${applied.join(', ')}`);
  }

  // What remains in `known` after the loop is on the set but no longer in
  // the spec. Removing it would take away the value instances have given
  // it, so that stays a decision for a human.
  for (const name of known.keys()) {
    log.warn(
      `Property "${name}" staat wel op ${set.name} in Figma maar niet meer in de spec; handmatig verwijderen als dat de bedoeling is`
    );
  }

  return applied;
}

/** `size=small, state=hover` -> `['size', 'state']`. */
export function axesOf(variantName) {
  return variantName
    .split(',')
    .map((part) => part.split('=')[0].trim())
    .filter(Boolean);
}
