/**
 * Builds the layers of a variant from the spec: frames, text, icons, SVGs that
 * are not icons, instances of other sets and slots.
 *
 * `buildNode` and `applyFrame` call each other (a frame builds its
 * children), and therefore live in the same file.
 */

import {
  applyBindings,
  applyEffects,
  applySizeBindings,
  paintsForVector,
} from './bindings.js';
import { ICON_PAGE } from './contract.js';
import { FALLBACK_FONT, fontFor } from './fonts.js';
import { applyOverrides } from './instances.js';
import {
  applyAutoLayout,
  applyCorners,
  applyMeasuredSize,
  applyMinimumSizes,
  applyPaints,
  applyPlacement,
  applyRotation,
  applySizing,
} from './layout.js';
import {
  clearBoundVariables,
  insideContentSlot,
  leafLayers,
  propertyNameOf,
  rejoinFlow,
  SVG_KEY,
} from './nodes.js';
import { placeReused, takeLayer, takeReusable } from './reuse.js';
import { recolorVectors } from './svg.js';

/**
 * The icon as an instance of the icon component, or otherwise baked in.
 *
 * An instance is the difference between an icon that moves along with the icon set
 * and 81 separate copies. It is also the hard requirement of an instance swap
 * property: that swaps the `mainComponent` of an instance, and a frame built from SVG
 * has none.
 *
 * If the icon is not in the index, this falls back to the baked-in SVG.
 * That yields the same picture; only swapping and moving along
 * are lost. The message goes into the log once per icon name, not 81 times.
 */
function buildIcon(spec, parent, context) {
  const component = context.icons.get(spec.name);

  if (component) {
    // First check whether the previous import already had an instance of this same
    // icon component here. Reusing it keeps its node id intact, and
    // that carries the color override a placed instance must inherit;
    // see `resetVariant`.
    const instance =
      takeReusable(context, component) ?? component.createInstance();
    parent.appendChild(instance);
    rejoinFlow(instance);
    instance.name = spec.name;
    if (spec.width && spec.height) instance.resize(spec.width, spec.height);
    return instance;
  }

  if (spec.name && !context.inlinedIcons.has(spec.name)) {
    context.inlinedIcons.add(spec.name);
    context.log.warn(
      `Icoon "${spec.name}" staat niet op de pagina ${ICON_PAGE} en is ingebakken. Importeer eerst icons.json; anders is dit icoon niet te wisselen en volgt het geen iconwijziging.`
    );
  }

  // createNodeFromSvg returns a frame with the vectors inside: one node that
  // represents the icon.
  const node = figma.createNodeFromSvg(spec.svg);
  parent.appendChild(node);
  node.name = spec.name ?? 'icon';
  if (spec.width && spec.height) node.resize(spec.width, spec.height);
  return node;
}

/**
 * An SVG that is not an icon, such as the circles of Spinner or the shapes of
 * Logo.
 *
 * It is not in the icon set, so there is nothing to look up or swap.
 * The SVG from the spec already carries its style as attributes (see `readShapes` in
 * the extractor); here every shape additionally gets its colors and stroke width
 * from the spec, with the bindings on them. That way a Spinner follows the
 * theme switch, just like in the browser.
 *
 * Figma turns every shape into a layer of its own, in the order of the SVG. If
 * the number of layers does not match the spec, it is impossible to say which layer
 * is which shape, and it stays at what the SVG itself provided.
 */
function buildShapes(spec, parent, context) {
  const node = figma.createNodeFromSvg(spec.svg);
  parent.appendChild(node);
  node.setPluginData?.(SVG_KEY, spec.svg);
  node.name = spec.name ?? 'vector';
  if (spec.width && spec.height) node.resize(spec.width, spec.height);

  const layers = leafLayers(node);

  if (layers.length !== spec.shapes.length) {
    context.log.warn(
      `${spec.name}: Figma maakte ${layers.length} lagen van ${spec.shapes.length} vormen; de kleuren zijn niet aan tokens gebonden`
    );
    return node;
  }

  paintShapes(layers, spec, context);
  return node;
}

/** Sets the colors and stroke widths from the spec on the shapes, with bindings. */
function paintShapes(layers, spec, context) {
  spec.shapes.forEach((shape, index) => {
    const layer = layers[index];
    layer.name = shape.name;
    layer.fills = shape.fills ?? [];
    layer.strokes = shape.strokes ?? [];
    if (shape.strokeWeight !== undefined) {
      layer.strokeWeight = shape.strokeWeight;
    }
    applyBindings(layer, shape, context);
  });
}

/**
 * A component that in its entirety is one SVG that is not an icon (Logo).
 *
 * The shapes hang directly in the component, without a frame in between: that frame
 * (what `createNodeFromSvg` returns) was a layer that added nothing. Every
 * shape scales along (`SCALE`) and the ratio is locked, so an instance
 * that is set smaller or larger, such as the 124x32 logo in PageHeader,
 * does not stretch.
 *
 * On a second import with the same SVG the shapes stay: an
 * instance in PageHeader has overrides on them (the colors in inverse). See
 * `resetVariant`.
 */
export function buildSvgComponent(component, spec, context) {
  component.layoutMode = 'NONE';
  component.fills = [];
  component.clipsContent = false;
  component.name = spec.name ?? component.name;

  const kept =
    component.getPluginData?.(SVG_KEY) === spec.svg &&
    component.children.length === spec.shapes.length;

  let layers;
  if (kept) {
    layers = [...component.children];
    for (const layer of layers) clearBoundVariables(layer);
  } else {
    for (const child of [...component.children]) child.remove();
    component.resize(spec.width, spec.height);
    const source = figma.createNodeFromSvg(spec.svg);
    layers = leafLayers(source);
    for (const layer of layers) component.appendChild(layer);
    source.remove();
  }

  if (layers.length !== spec.shapes.length) {
    context.log.warn(
      `${spec.name}: Figma maakte ${layers.length} lagen van ${spec.shapes.length} vormen; de kleuren zijn niet aan tokens gebonden`
    );
  } else {
    paintShapes(layers, spec, context);
  }

  for (const layer of layers) {
    layer.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
  }
  if (typeof component.lockAspectRatio === 'function') {
    component.lockAspectRatio();
  } else {
    component.constrainProportions = true;
  }
  component.setPluginData?.(SVG_KEY, spec.svg);
}

/**
 * An instance of another set from the library.
 *
 * Just like with the icons, first check whether the previous import already had an instance
 * of exactly this variant here: reusing it keeps its node id
 * the same, and that carries the overrides a placed instance of this
 * host must inherit. See `resetVariant` and issue #388.
 *
 * A reused instance first gets its overrides reset. Otherwise
 * an override from the previous import stays that the new spec no longer
 * mentions. Whether that works on a placed instance of the host is one of
 * the things that can only be measured in Figma itself.
 */
function buildInstance(spec, parent, context, parentSpec) {
  const component = context.instanceTargets.get(
    `${spec.component}|${spec.variant}`
  );
  if (!component) {
    // `resolveInstanceTargets` already refused this up front; this is the
    // guard rail for a spec that changed in between.
    throw new Error(
      `${spec.component} (${spec.variant}) staat niet in dit bestand; importeer die set eerst`
    );
  }

  const reused = takeReusable(context, component);
  const instance = reused ?? component.createInstance();
  parent.appendChild(instance);
  if (reused) rejoinFlow(instance);
  if (reused && typeof instance.resetOverrides === 'function') {
    instance.resetOverrides();
  }
  instance.name = spec.name ?? component.name;

  // First the position and the size in the host, then the overrides. An override that
  // sets a layer inside the instance to FILL needs a parent that does not hug
  // itself, and an instance inherits the HUG of its component until it gets a
  // size of its own here. A CheckboxOption in a CheckboxGroup is the
  // example: in the group its label fills the width.
  applyPlacement(instance, spec, context.log, parentSpec, context.pinned);
  applyMeasuredSize(instance, spec, context.log);
  // A size bound to a token, such as the height of a Logo in
  // PageHeader. It counts: there is no `applyBindings` for the instance.
  applySizeBindings(instance, spec, context, { count: true });

  applyOverrides(instance, spec, context);

  applyInstanceProperties(instance, spec, context);
  applyRotation(instance, spec, context.log);

  // "Exposed": the properties of the nested component (the `label` of a
  // Heading) then appear in the panel of the host, without the host having to
  // declare them again.
  // That is not possible in a slot, not even deeper inside (measured for #450); the
  // generator already turns it off there.
  if (spec.exposed && !insideContentSlot(parent)) {
    try {
      instance.isExposedInstance = true;
    } catch (error) {
      context.log.warn(
        `${spec.name}: kon de instance niet exposen (${error.message}); zijn properties staan niet in het paneel van de host`
      );
    }
  }

  registerSlot(instance, spec, context);
  return instance;
}

/**
 * Sets the properties the generator passes for this instance: a different
 * icon via an instance swap, such as `x` on the close button of ModalDialog
 * (issue #451), or a boolean from `data-figma-properties`. For an icon the
 * value is the name of the icon; Figma wants the id of the icon component.
 *
 * After `applyOverrides`: a reused instance has been reset there with
 * `resetOverrides`, and that resets its properties too.
 */
function applyInstanceProperties(instance, spec, context) {
  const { log } = context;
  for (const [name, iconName] of Object.entries(spec.properties ?? {})) {
    const label = `${spec.name} > ${name}`;
    const current = instance.componentProperties ?? {};
    const key = Object.keys(current).find(
      (candidate) => propertyNameOf(candidate) === name
    );
    if (!key) {
      log.error(
        `${label}: ${spec.component} heeft geen property "${name}"; ${iconName} is niet gezet. Importeer ${spec.component} opnieuw.`
      );
      continue;
    }
    // A boolean from `data-figma-properties`, such as `showIconStart` on the
    // delete button of File: it turns a layer on or off, not an icon.
    if (typeof iconName === 'boolean') {
      if (current[key].value === iconName) continue;
      try {
        instance.setProperties({ [key]: iconName });
      } catch (error) {
        log.error(`${label}: ${iconName} niet gezet: ${error.message}`);
      }
      continue;
    }
    const icon = context.icons.get(iconName);
    if (!icon) {
      log.error(
        `${label}: icoon "${iconName}" staat niet op de pagina ${ICON_PAGE}; importeer eerst icons.json`
      );
      continue;
    }
    if (current[key].value === icon.id) continue;
    try {
      instance.setProperties({ [key]: icon.id });
    } catch (error) {
      log.error(`${label}: icoon ${iconName} niet gezet: ${error.message}`);
    }
  }
}

/**
 * Builds one node from the spec and attaches it to `parent`.
 *
 * @param {object} spec node spec from the generator
 * @param {BaseNode} parent
 * @param {object} context `{ fonts, log, variables, stats }`
 * @returns {SceneNode}
 */
export function buildNode(spec, parent, context, parentSpec) {
  const { fonts, log } = context;

  if (spec.type === 'TEXT') {
    // A component that consists of one text layer keeps that layer on a
    // second import; see `resetVariant`.
    const reused = context.variant.reusableText;
    context.variant.reusableText = null;
    const layer = reused ? null : takeLayer(context, 'TEXT');
    const text = reused ?? layer ?? figma.createText();
    if (layer) placeReused(layer, parent, context);
    else if (!reused) parent.appendChild(text);

    const key = `${spec.fontFamily}|${fontFor(spec).style}`;
    text.fontName = fonts.get(key) ?? FALLBACK_FONT;
    text.characters = spec.characters ?? '';
    if (spec.fontSize) text.fontSize = spec.fontSize;
    if (spec.letterSpacing !== undefined) {
      text.letterSpacing = { unit: 'PIXELS', value: spec.letterSpacing };
    }
    if (spec.lineHeight) text.lineHeight = spec.lineHeight;
    if (spec.textAlignHorizontal) {
      text.textAlignHorizontal = spec.textAlignHorizontal;
    }
    if (spec.textDecoration) text.textDecoration = spec.textDecoration;
    if (spec.textCase) text.textCase = spec.textCase;
    if (spec.fills) text.fills = spec.fills;
    text.name = spec.name ?? spec.characters ?? 'Text';
    // Reset this too: a reused text layer otherwise keeps a
    // hidden state that is no longer in the new spec.
    text.visible = spec.visible ?? true;

    applyBindings(text, spec, context);
    applyPlacement(text, spec, log, parentSpec, context.pinned);
    applySizing(text, spec, log);
    applyRotation(text, spec, log);
    registerSlot(text, spec, context);
    registerColorCheck(text, spec, context);
    return text;
  }

  if (spec.type === 'INSTANCE') {
    return buildInstance(spec, parent, context, parentSpec);
  }

  if (spec.type === 'SLOT') {
    return buildContentSlot(spec, parent, context, parentSpec);
  }

  if (spec.type === 'VECTOR' && spec.shapes) {
    const node = buildShapes(spec, parent, context);
    applyPlacement(node, spec, log, parentSpec, context.pinned);
    applySizeBindings(node, spec, context, { count: true });
    applyRotation(node, spec, log);
    registerSlot(node, spec, context);
    return node;
  }

  if (spec.type === 'VECTOR') {
    const node = buildIcon(spec, parent, context);
    // The color sits on the vectors inside, not on the frame around them, so the
    // binding must go along in the paints that are put over them. For an
    // instance that is an override on the nested layers, exactly as a
    // designer would apply it by hand.
    //
    // The instruction is remembered and repeated at the end of the import; see
    // `recolorIcons`. `paintsForVector` counts in the statistics and is
    // therefore only called once.
    const paints = paintsForVector(spec, context);
    recolorVectors(node.children ?? [], paints);
    context.recolors.push({ node, paints, name: spec.name, spec });
    applyPlacement(node, spec, log, parentSpec, context.pinned);
    // An icon does not pass applyBindings or applySizing; its size (the
    // fluid icon size) is bound here, after the resize in buildIcon.
    applySizeBindings(node, spec, context, { count: true });
    applyRotation(node, spec, log);
    registerSlot(node, spec, context);
    registerColorCheck(node, spec, context);
    return node;
  }

  const layer = takeLayer(context, 'FRAME', spec.name ?? 'Frame');
  const frame = layer ?? figma.createFrame();
  if (layer) placeReused(layer, parent, context);
  else parent.appendChild(frame);
  applyFrame(frame, spec, context);

  applyPlacement(frame, spec, log, parentSpec, context.pinned);
  applySizing(frame, spec, log, context);
  applyRotation(frame, spec, log);
  registerSlot(frame, spec, context);
  return frame;
}

/**
 * A Figma slot: the place in a component where a designer adds and removes
 * items or options themselves (`data-figma-children` in the matrix).
 *
 * Not to be confused with `registerSlot` below: that is about the layers a
 * component property hangs on. Hence `contentSlot` in the names.
 *
 * Measured in Figma (issue #450): what a designer put in the slot of an instance
 * only survives a second import if the slot itself stays.
 * Discarding a slot and recreating it resets every instance to the
 * default content, and also leaves the old property behind as an orphan. An
 * existing slot is therefore reused (see `resetVariant`): only its
 * default content and its layout are replaced.
 *
 * A new slot can only be made via `createSlot()` on the component itself. That
 * immediately creates a SLOT property named after the slot; the name from the spec
 * renames it. Variants with a slot of the same name share one
 * property in the set.
 */
function buildContentSlot(spec, parent, context, parentSpec) {
  const { variant } = context;
  let slot = variant.reusableSlots.get(spec.name);
  if (slot) {
    variant.reusableSlots.delete(spec.name);
    // Everything except the instances in the pool: the build below picks those
    // up again, and whatever is not picked up is cleaned up by `dropUnused`.
    for (const child of [...slot.children]) {
      if (!variant.pooled.has(child)) child.remove();
    }
    clearBoundVariables(slot);
    parent.appendChild(slot);
    rejoinFlow(slot);
  } else {
    const { component } = variant;
    if (typeof component?.createSlot !== 'function') {
      throw new Error(
        `Slot "${spec.name}": deze Figma kent geen slots (createSlot ontbreekt). Werk Figma bij.`
      );
    }
    slot = component.createSlot();
    if (slot.parent !== parent) parent.appendChild(slot);
  }

  applyFrame(slot, spec, context);
  applyPlacement(slot, spec, context.log, parentSpec, context.pinned);
  applySizing(slot, spec, context.log, context);
  registerSlot(slot, spec, context);
  return slot;
}

/**
 * Cleans up slots that are no longer in the spec, with their property.
 *
 * Figma leaves the SLOT property when the slot goes (measured for #450).
 * Without this step the set keeps a control in the panel that points
 * nowhere. Only if no variant has a slot with that name anymore: in a
 * set the variants share one.
 */
export function dropStaleContentSlots(owner, names, log) {
  if (!owner || !names.size) return;

  const remaining = new Set();
  const walk = (node) => {
    for (const child of node.children ?? []) {
      if (child.type === 'SLOT') remaining.add(child.name);
      if (child.type !== 'INSTANCE') walk(child);
    }
  };
  walk(owner);

  for (const name of names) {
    if (remaining.has(name)) continue;
    const key = Object.keys(owner.componentPropertyDefinitions ?? {}).find(
      (propertyId) =>
        owner.componentPropertyDefinitions[propertyId].type === 'SLOT' &&
        propertyNameOf(propertyId) === name
    );
    if (key) owner.deleteComponentProperty(key);
    log.warn(
      `Slot "${name}" staat niet meer in de spec en is verwijderd, met zijn property. Wat designers erin hadden gezet, is weg.`
    );
  }
}

/**
 * Remembers which built layer belongs to which `data-figma-slot` from the matrix.
 *
 * The link goes via the spec and not via the layer name: a name is not
 * unique and changes as soon as the CSS class changes, and then a property
 * would silently end up on the wrong layer.
 */
function registerSlot(node, spec, context) {
  if (spec.componentSlot) context.variant.slots.set(spec.componentSlot, node);
}

/**
 * Remembers every layer whose spec names a color variable.
 *
 * Only for the color measurement of the smoke test (`scripts/diagnose.js`), and so
 * for the text layers just as much as for
 * the icons: those two hang on the same variable, and whether they
 * behave the same is exactly what must be measured. `recolors` is not
 * usable for this, because it only holds the icons.
 */
function registerColorCheck(node, spec, context) {
  if (!spec.boundVariables?.fills) return;
  context.colorChecks.push({ node, spec });
}

/**
 * Sets a frame spec on an existing node and builds its children.
 *
 * Separate from `buildNode` because the root element of a component does not get
 * a frame of its own: it *is* the component. See `importComponentSet`.
 *
 * `name` is therefore separate from the spec: the wrapper of a variant is named after
 * its variant label and not after the root element.
 */
export function applyFrame(frame, spec, context, name = spec.name ?? 'Frame') {
  frame.name = name;

  // A new frame has a white fill; we always overwrite it,
  // even with an empty list, otherwise every transparent element gets white.
  if (!spec.fills) frame.fills = [];
  applyPaints(frame, spec);
  applyCorners(frame, spec);
  if (spec.opacity !== undefined) frame.opacity = spec.opacity;
  if (spec.clipsContent !== undefined) frame.clipsContent = spec.clipsContent;
  // After clipsContent: without clip Figma ignores the spread of a shadow.
  applyEffects(frame, spec, context);
  if (spec.width && spec.height) frame.resize(spec.width, spec.height);

  applyAutoLayout(frame, spec, context.log, context);
  // After applyAutoLayout: padding, itemSpacing and the minimum sizes only exist
  // once the frame has a layoutMode.
  applyMinimumSizes(frame, spec, context.log);
  applyBindings(frame, spec, context);

  // The path to every child, for `takeLayer`.
  const { variant } = context;
  const path = variant.layerPath;
  (spec.children ?? []).forEach((child, index) => {
    variant.layerPath = [...path, index];
    buildNode(child, frame, context, spec);
  });
  variant.layerPath = path;
}
