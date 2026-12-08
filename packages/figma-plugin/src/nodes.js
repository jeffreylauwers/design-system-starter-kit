/**
 * Small operations on a Figma node used throughout the component
 * import: temporarily taking a layer out of the layout and putting it back,
 * detaching bindings, reading the name of a component property from its key,
 * and finding a layer back in a tree.
 */

/** Takes a layer out of the flow of its parent, if that has auto layout. */
export function stepAside(node, log) {
  const layout = node.parent?.layoutMode;
  if (!layout || layout === 'NONE' || node.layoutPositioning === 'ABSOLUTE') {
    return;
  }
  try {
    node.layoutPositioning = 'ABSOLUTE';
  } catch (error) {
    log.warn(
      `${node.name}: kon niet tijdelijk uit de layout van ${node.parent.name} gehaald worden (${error.message}); hij kan een plek van een ander kind bezet houden`
    );
  }
}

/**
 * Puts a reused instance back in the flow of its new parent. In
 * a grid it thereby gets a free cell; `applyPlacement` then puts it
 * on the cell from the spec, or absolute again if the spec asks for that.
 */
export function rejoinFlow(node) {
  if (node.layoutPositioning !== 'ABSOLUTE') return;
  const layout = node.parent?.layoutMode;
  if (!layout || layout === 'NONE') return;
  node.layoutPositioning = 'AUTO';
}

/** Where the SVG of a non-icon vector is remembered; see `buildShapes`. */
export const SVG_KEY = 'dsn-svg';

/** Does this layer hang somewhere in a slot, within its component? */
export function insideContentSlot(node) {
  for (let current = node; current; current = current.parent) {
    if (current.type === 'SLOT') return true;
    if (current.type === 'COMPONENT') return false;
  }
  return false;
}

/**
 * Fields whose binding sits on the paints themselves and not on the node.
 * `setBoundVariable` refuses them; they disappear by themselves as soon as the paints
 * are replaced.
 */
const PAINT_FIELDS = new Set(['fills', 'strokes']);

/** Detaches every variable binding on this node. */
export function clearBoundVariables(node) {
  for (const field of Object.keys(node.boundVariables ?? {})) {
    if (PAINT_FIELDS.has(field)) continue;
    try {
      node.setBoundVariable(field, null);
    } catch {
      // Not every field can be detached. The spec puts a value over it
      // further on anyway; if a binding stays on it, that wins, and
      // that is less bad than breaking off here.
    }
  }
}

/**
 * The name of a property from its key in `componentPropertyDefinitions`.
 *
 * That map is keyed on `name#nodeId:sessionId` (`label#5:0`), and the
 * definition under it does **not** carry the name: a `ComponentPropertyDefinition`
 * is `{ type, defaultValue, preferredValues?, variantOptions? }`. Trying to read the
 * name from that definition yields `undefined` everywhere, and then
 * every property is recreated instead of updated. Figma does not refuse that
 * but renames the new one to "label 2", and on the next import to
 * "label 3".
 *
 * A variant axis has no suffix; the key is then the name itself.
 */
export function propertyNameOf(key) {
  const suffix = key.lastIndexOf('#');
  return suffix === -1 ? key : key.slice(0, suffix);
}

/**
 * The layer at `path` (child indexes) under `root`, or `undefined` if the path
 * does not exist there.
 *
 * By index and not by name: an instance mirrors the layers of its component
 * in order, and layer names are not unique.
 */
export function nodeAt(root, path) {
  let node = root;
  for (const index of path) {
    node = node?.children?.[index];
  }
  return node;
}

/**
 * The deepest layer that actually carries a fill, or `null`.
 *
 * For an icon that is the `Shape` inside the `Group` inside the instance; the
 * frame around it has no fill. For a text layer it is the layer itself.
 */
export function paintedNode(node) {
  if (!node) return null;
  if (Array.isArray(node.fills) && node.fills.length) return node;
  for (const child of node.children ?? []) {
    const found = paintedNode(child);
    if (found) return found;
  }
  return null;
}

/**
 * The leaf layers under `node`, in tree order: the shapes that
 * `createNodeFromSvg` makes from an SVG, without the groups in between.
 */
export function leafLayers(node) {
  const layers = [];
  const collect = (current) => {
    if (current.children?.length) current.children.forEach(collect);
    else layers.push(current);
  };
  node.children.forEach(collect);
  return layers;
}
