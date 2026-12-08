/**
 * Coloring nodes built from SVG.
 *
 * In the browser icons inherit their color from `currentColor`, but Figma does not know
 * that concept: createNodeFromSvg turns it black. The intended color is
 * therefore put over the vectors, and only where the SVG actually
 * had a fill or a stroke. That way the difference between a filled and a
 * line icon stays intact.
 */

/**
 * Colors `nodes` and all their children.
 *
 * @param {SceneNode[]} nodes the vectors themselves, not the frame around them
 * @param {Paint[]} paints
 */
export function recolorVectors(nodes, paints) {
  if (!paints || !paints.length) return;

  const visit = (current) => {
    if (Array.isArray(current.fills) && current.fills.length) {
      current.fills = paints;
    }
    if (Array.isArray(current.strokes) && current.strokes.length) {
      current.strokes = paints;
    }
    for (const child of current.children ?? []) visit(child);
  };

  for (const node of nodes) visit(node);
}
