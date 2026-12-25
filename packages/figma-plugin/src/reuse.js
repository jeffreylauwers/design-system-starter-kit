/**
 * Updating an existing variant instead of replacing it.
 *
 * Every placed instance hangs on the node id of its variant, and overrides
 * from other sets hang on the layers inside it. A second import therefore resets the
 * variant to the state of a fresh component, but keeps the
 * layers, nested instances and slots that come back in the same place; see
 * `resetVariant`.
 *
 * What is remembered per variant lives in one object, `context.variant`;
 * see `createVariantState`. The rest of `context` applies to the whole import.
 */

import { SIZE_LIMIT_FIELDS } from './layout.js';
import {
  clearBoundVariables,
  rejoinFlow,
  stepAside,
  SVG_KEY,
} from './nodes.js';

/**
 * The state of one variant while it is being built.
 *
 * Every variant starts with an empty one, even if the previous variant left something in the pool:
 * otherwise an icon from that variant would end up in this one. For an
 * existing variant `resetVariant` then fills the pool with what was already there.
 *
 * @param {ComponentNode} component the variant
 */
export function createVariantState(component) {
  return {
    // The component being built now: `createSlot` only exists on it.
    component,
    // Every variant has its own layers, so also its own slots; see
    // `registerSlot`.
    slots: new Map(),
    // The path of indexes to the layer being built now; see `takeLayer`.
    layerPath: [],
    // The nested instances of the previous import, by component id; see
    // `takeReusable`.
    reusable: new Map(),
    // All instances in that pool, also after they have been taken out.
    pooled: new Set(),
    // The single text layer of a component that collapses into text.
    reusableText: null,
    // The frames and text layers of the previous import, by their path.
    reusableLayers: new Map(),
    // The slots of the previous import, by name; see `buildContentSlot`.
    reusableSlots: new Map(),
    // All slots that stay, also after they have been taken out.
    keptSlots: new Set(),
  };
}

/**
 * The frames and text layers of a variant, by their path of indexes.
 *
 * On a second import the plugin rebuilds a variant from the inside.
 * A layer that is newly created in the process loses every override that
 * another set had put on it: Figma links an override to the layer itself.
 * That is how the text of a Heading in a HeadingGroup fell back to HUG, and
 * a MenuLink in PageHeader lost its bottom indicator after a new
 * import of menu-link.json. That is why the layers are remembered first and
 * reused in the same place during the build; see `takeLayer`.
 *
 * Not inside an instance (those layers belong to its own component) and not
 * inside a slot (that stays itself, and its content belongs to the designer).
 */
function collectLayers(component) {
  const layers = new Map();
  const walk = (node, path) => {
    (node.children ?? []).forEach((child, index) => {
      const childPath = [...path, index];
      if (child.type === 'INSTANCE' || child.type === 'SLOT') return;
      if (child.type !== 'FRAME' && child.type !== 'TEXT') return;
      layers.set(childPath.join('/'), child);
      if (child.type === 'FRAME') walk(child, childPath);
    });
  };
  walk(component, []);
  return layers;
}

/**
 * The layer of the previous import at this place, if it still fits.
 *
 * Fitting means: the same type, and for a frame the same name. That way a
 * layer that represents something else in the new spec does not end up in the wrong place;
 * it is simply recreated.
 */
export function takeLayer(context, type, name) {
  const { variant } = context;
  const key = variant.layerPath.join('/');
  const layer = variant.reusableLayers.get(key);
  if (!layer || layer.type !== type) return null;
  if (type === 'FRAME' && layer.name !== name) return null;
  variant.reusableLayers.delete(key);
  return layer;
}

/**
 * Puts the stroke back inside the layer after a focus ring; see `applyPaints`.
 * Any other layer is left alone.
 */
function resetStrokeAlign(node) {
  if (node.strokeAlign !== 'OUTSIDE') return;
  node.strokeAlign = 'INSIDE';
  node.strokesIncludedInLayout = true;
}

/**
 * Resets a reused layer to the state of a fresh layer.
 *
 * What the build only sets when the spec mentions it must go here; otherwise
 * the layer keeps a border, a radius or a hidden state from the previous import.
 * The same list as for the variant itself in `resetVariant`.
 */
function resetLayer(layer) {
  clearBoundVariables(layer);
  layer.componentPropertyReferences = {};
  layer.visible = true;
  if (layer.rotation) layer.rotation = 0;
  if (layer.type === 'TEXT') {
    layer.textDecoration = 'NONE';
    layer.textCase = 'ORIGINAL';
    return;
  }
  for (const field of SIZE_LIMIT_FIELDS) {
    try {
      layer[field] = null;
    } catch {
      // Without auto layout there is no minimum size either.
    }
  }
  layer.strokes = [];
  resetStrokeAlign(layer);
  layer.dashPattern = [];
  layer.cornerRadius = 0;
  layer.effects = [];
  layer.opacity = 1;
  layer.clipsContent = true;
}

/**
 * Hangs a reused layer in the flow at its new place.
 *
 * Whatever still hangs in a frame and is not reused goes out; the
 * build puts its children down again.
 */
export function placeReused(layer, parent, context) {
  parent.appendChild(layer);
  rejoinFlow(layer);
  resetLayer(layer);
  const { variant } = context;
  const kept = new Set([
    ...variant.reusableLayers.values(),
    ...variant.pooled,
    ...variant.keptSlots,
  ]);
  for (const child of [...(layer.children ?? [])]) {
    if (!kept.has(child)) child.remove();
  }
}

/**
 * The component this instance hangs on.
 *
 * Under `documentAccess: dynamic-page` `mainComponent` is no longer a synchronous
 * property; the older API is tried as a fallback so the plugin
 * is not tied to one version. If neither works, the layer is unusable for
 * reuse and the caller treats it as an ordinary layer.
 */
async function mainComponentOf(instance, context) {
  try {
    if (typeof instance.getMainComponentAsync === 'function') {
      return await instance.getMainComponentAsync();
    }
    return instance.mainComponent ?? null;
  } catch (error) {
    context.log.warn(
      `De laag "${instance.name}" is een instance maar zijn component is niet op te vragen (${error.message}); hij wordt opnieuw opgebouwd en verliest zijn overrides`
    );
    return null;
  }
}

/** Takes a kept instance of this component out of the pool, or nothing. */
export function takeReusable(context, component) {
  const pool = context.variant.reusable.get(component.id);
  return pool && pool.length ? pool.shift() : null;
}

/**
 * Cleans up whatever was not picked up after building a variant: it no longer
 * belongs to this variant.
 *
 * A variant that has fewer icons in the new spec, or a different icon in
 * that place, otherwise keeps a layer that no longer belongs anywhere. At
 * that moment they still simply hang in the variant, because `resetVariant` deliberately
 * left them. The same for frames, text layers and slots.
 *
 * A slot that disappears this way goes to `context.staleSlots`: its property
 * is on the set and can only go once no variant has it anymore; see
 * `dropStaleContentSlots`.
 */
export function dropUnused(context) {
  const { variant } = context;
  for (const pool of variant.reusable.values()) {
    for (const instance of pool) instance.remove();
  }
  variant.reusable = new Map();
  for (const layer of variant.reusableLayers.values()) layer.remove();
  variant.reusableLayers = new Map();
  for (const [name, slot] of variant.reusableSlots) {
    slot.remove();
    context.staleSlots.add(name);
  }
  variant.reusableSlots = new Map();
}

/**
 * Resets a reused variant to the state of a fresh component.
 *
 * This is the core of updating: the component itself keeps existing, only
 * its content goes out. Every placed instance hangs on the node id of this
 * component, and a new component with the same name is to Figma a different
 * component: then every instance detaches. The same trade-off as for the icons.
 *
 * The price is that overrides a designer put on the stacked layers of an
 * instance drop away, because Figma finds them back via the layer path
 * and that path is rebuilt. The instance does stay attached to its component,
 * and that is the difference between an import you can run and one
 * you cannot run.
 *
 * **Except for one layer: the nested instances stay.** An icon in a
 * variant is an instance of the icon component, and its color is an override
 * on the nested `Group > Shape`. That override hangs on the node id of the
 * icon instance. If this function discards it and `buildIcon` makes a new one,
 * the color on the variant is still right (that was measured in Figma) but
 * a placed instance has to re-derive its mirror of that nested layer,
 * and in the process the override is lost: the icon falls back to
 * `color/neutral/color-default`, the own color of the icon component.
 *
 * Measured in Figma Desktop: after a second import every layer inside the variant carried
 * the color from the spec, and on a placed instance exactly the two
 * icon layers were wrong while the text layer on the same variable stayed right. A
 * text layer does not have that intermediate layer; its fill is a property of the
 * layer itself and simply mirrors along. See issue #388.
 *
 * The instances therefore go to `context.variant.reusable`, where `buildIcon` picks them
 * up again. Whatever is not picked up there still goes away after the build;
 * see `dropUnused`.
 *
 * Fills `context.variant`, which must already be fresh; see `createVariantState`.
 *
 * Everything `applyFrame` only sets when the spec mentions it must go here.
 * Otherwise a variant keeps a border, a radius or a gap from the previous
 * import that no longer occurs in the new spec.
 */
export async function resetVariant(
  component,
  context,
  { keepText = false, keepSvg = null } = {}
) {
  const { variant } = context;
  let keptSvgShapes = null;

  // Every frame and every text layer at its place in the variant, before anything
  // moves; see `takeLayer`. A component that collapses into one text layer or one
  // SVG has `keepText` and `keepSvg` for that.
  const layers = keepText || keepSvg ? new Map() : collectLayers(component);
  variant.reusableLayers = layers;
  const keptLayers = new Set(layers.values());
  for (const layer of keptLayers) {
    if (layer.parent !== component) component.appendChild(layer);
    stepAside(layer, context.log);
  }

  // A slot stays; see `buildContentSlot`. Also a slot deeper in the
  // variant, such as the navigation of PageHeader: it is first re-parented to the
  // variant itself, just like the nested instances below, otherwise
  // it disappears with its parent and whatever a designer put in it is gone. Not
  // in an instance (those layers belong to its own component) and not in another
  // slot (that stays itself). Its default content goes out during the
  // build.
  const slots = [];
  const collectSlots = (node) => {
    for (const child of node.children ?? []) {
      if (child.type === 'SLOT') slots.push(child);
      else if (child.type !== 'INSTANCE') collectSlots(child);
    }
  };
  collectSlots(component);
  for (const slot of slots) {
    if (slot.parent !== component) component.appendChild(slot);
  }
  variant.reusableSlots = new Map(slots.map((slot) => [slot.name, slot]));
  const keptSlots = new Set(variant.reusableSlots.values());
  variant.keptSlots = keptSlots;
  // A slot that stays otherwise keeps its cell occupied; see `stepAside`.
  for (const slot of keptSlots) stepAside(slot, context.log);

  // A component that collapses entirely into one text layer (Heading,
  // Paragraph, PreHeading) keeps that layer, instead of discarding it and
  // recreating it. Every instance of it in another set (a Heading in
  // a HeadingGroup) has overrides on exactly that layer, such as FILL so the
  // text wraps. Figma finds such an override back via the layer, and a new
  // layer does not have it: measured in Figma Desktop, where the text in the
  // HeadingGroup fell back to HUG after a new import of heading.json.
  //
  // That is possible here and not for an ordinary variant, because the identity
  // is unambiguous: there is one layer, and it belongs to the one text layer in the spec.
  if (keepText) {
    const text = component.children.find((child) => child.type === 'TEXT');
    if (text) {
      clearBoundVariables(text);
      variant.reusableText = text;
    }
  }

  // The same for a component that collapses into one SVG that is not an icon
  // (Logo): an instance in PageHeader has overrides on that vector and its
  // shapes (the size, the colors in inverse). Only if the SVG has not
  // changed; otherwise the shapes no longer match the spec.
  if (keepSvg && component.getPluginData?.(SVG_KEY) === keepSvg) {
    keptSvgShapes = new Set(component.children);
  }

  // Also the instances that sit deeper, in a frame inside the variant: a
  // Paragraph in the content of an Alert, an icon in the control of a
  // Checkbox. They are re-parented to the variant itself before the rest goes,
  // otherwise they disappear with their parent and their node id is lost after all. Nothing is
  // searched inside an instance: those layers belong to its own component.
  const instances = [];
  const collect = (node) => {
    for (const child of node.children ?? []) {
      if (child.type === 'INSTANCE') instances.push(child);
      else collect(child);
    }
  };
  collect(component);

  const pooled = new Set();
  for (const instance of instances) {
    // `mainComponent` cannot be read synchronously under `documentAccess: dynamic-page`,
    // hence the pool is built here and not in `buildIcon`.
    const main = await mainComponentOf(instance, context);
    if (!main) continue;
    // The default content of a slot stays in its slot: the slot stays,
    // so the content does not disappear with it.
    if (instance.parent !== component && instance.parent?.type !== 'SLOT') {
      component.appendChild(instance);
    }
    // Out of the flow, so it does not keep a cell or position occupied while the
    // variant is rebuilt. A full grid otherwise adds a row for an
    // instance that joins, and that row could not be removed
    // afterwards: "Cannot delete occupied row/column".
    if (instance.parent === component) stepAside(instance, context.log);
    const pool = variant.reusable.get(main.id) ?? [];
    pool.push(instance);
    variant.reusable.set(main.id, pool);
    pooled.add(instance);
  }
  variant.pooled = pooled;

  for (const child of [...component.children]) {
    if (pooled.has(child) || keptSlots.has(child) || keptLayers.has(child)) {
      continue;
    }
    if (keptSvgShapes?.has(child)) continue;
    if (child !== variant.reusableText) child.remove();
  }

  clearBoundVariables(component);
  component.componentPropertyReferences = {};

  // Like a fresh frame: no minimum size. If the spec sets one, it comes
  // back in `applyMinimumSizes`.
  for (const field of SIZE_LIMIT_FIELDS) {
    try {
      component[field] = null;
    } catch {
      // If there was no auto layout, there is no minimum size either.
    }
  }

  // The layout stays. Switching layout goes wrong in Figma as soon as
  // a child is still in a grid cell: then the import breaks off here, after
  // the bindings have already been detached, and the variant keeps fixed values.
  // `applyAutoLayout` sets the layout from the spec, and each of its fields explicitly.
  component.fills = [];
  component.strokes = [];
  resetStrokeAlign(component);
  component.dashPattern = [];
  component.cornerRadius = 0;
  // Also removes an effect style; it comes back from the spec.
  component.effects = [];
  component.opacity = 1;
  component.clipsContent = true;
}
