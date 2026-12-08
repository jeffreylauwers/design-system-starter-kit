/**
 * Captures the state of the mock as plain JSON.
 *
 * Meant as a safety net for a refactor: after a reshuffle of the plugin
 * every layer, every variable and every property should be there exactly as
 * before. See `scripts/figma-snapshot.mjs` in the root.
 *
 * Everything the plugin sets on a node is included, also the fields behind a
 * getter (`_layoutMode`, `_name`): the mock stores them as its own field, and a
 * refactor that forgets to set one must stand out here. A reference
 * to another node or variable becomes its id; otherwise the tree would loop
 * into itself.
 */

/** An object that comes from a mock class, not a plain JSON object. */
function isEntity(value) {
  const prototype = Object.getPrototypeOf(value);
  return prototype !== Object.prototype && prototype !== null;
}

function plain(value) {
  if (value === null || typeof value !== 'object') {
    return typeof value === 'function' ? undefined : value;
  }
  if (Array.isArray(value)) return value.map(plain);
  if (value instanceof Map || value instanceof Set) {
    return plain(
      value instanceof Map ? Object.fromEntries(value) : [...value].sort()
    );
  }
  if (isEntity(value)) return value.id !== undefined ? `#${value.id}` : null;

  const result = {};
  for (const key of Object.keys(value).sort()) {
    const field = plain(value[key]);
    if (field !== undefined) result[key] = field;
  }
  return result;
}

/** One node, variable or style with all its own fields, and its children. */
function serializeEntity(entity) {
  const result = {};
  for (const key of Object.keys(entity).sort()) {
    if (key === 'parent') continue;
    if (key === 'children') {
      result.children = entity.children.map(serializeEntity);
      continue;
    }
    const field = plain(entity[key]);
    if (field !== undefined) result[key] = field;
  }
  return result;
}

/** The whole state: the document with its pages, the variables and the styles. */
export function serializeState(state) {
  return {
    document: serializeEntity(state.root),
    collections: state.collections.map(serializeEntity),
    variables: state.variables.map(serializeEntity),
    effectStyles: state.effectStyles.map(serializeEntity),
  };
}
