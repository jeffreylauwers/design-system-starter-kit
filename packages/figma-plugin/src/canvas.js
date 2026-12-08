/**
 * The plate the variants sit on: the component set itself, or the
 * canvas frame around a standalone component, and its place on the page.
 */

import { applyBindings } from './bindings.js';
import { PADDING_FIELDS } from './layout.js';
import { clearBoundVariables } from './nodes.js';

/** The space between two sets on the same page. */
const PAGE_SPACING = 80;

/**
 * Puts a new set or a new canvas frame to the right of what is already on the
 * page.
 *
 * Normally there is one set per page, and then the place does not matter. The item
 * of a list sits on the page of that list (`page` in the matrix), and
 * without this step both landed on 0,0, on top of each other. The items are imported
 * first (they are a dependency), so the item is on the left and the
 * list on the right.
 *
 * Only on creation. An existing set stays where the designer
 * put it.
 */
export function placeBesideOthers(page, node) {
  const others = page.children.filter((child) => child !== node);
  if (!others.length) return;
  node.x =
    Math.max(...others.map((child) => child.x + child.width)) + PAGE_SPACING;
  node.y = Math.min(...others.map((child) => child.y));
}

/**
 * The canvas frame of a standalone component, looked up or created.
 *
 * A component set is itself the plate its variants sit on. A standalone
 * component (a matrix without axes) does not have that plate, and without a frame
 * around it it sits unreadably on Figma's gray in `start-dark`. The
 * frame carries the same name as the component, just like a set does.
 */
export function findOrCreateCanvasFrame(page, name) {
  const existing = page.children.find(
    (node) => node.type === 'FRAME' && node.name === name
  );
  if (existing) return existing;

  const frame = figma.createFrame();
  frame.name = name;
  page.appendChild(frame);
  placeBesideOthers(page, frame);
  return frame;
}

/**
 * The styling of the component set itself: the plate the variants sit on.
 *
 * Variants below each other with space in between, on the document background of the
 * design system instead of on Figma's gray. That background is bound to
 * its variable, so a designer who switches the `dsn/Primitives` mode to
 * `start-dark` does not look at dark components on a light plate.
 *
 * Without a canvas in the spec the behavior from before this step stays: only the
 * vertical stacking, so an older `dist/{component}.json` does not fall over.
 */
export function applyCanvas(set, canvas, context) {
  set.layoutMode = 'VERTICAL';
  set.counterAxisSizingMode = 'AUTO';
  set.primaryAxisSizingMode = 'AUTO';
  // For an existing set: what the previous import bound and the new spec no longer
  // mentions would otherwise stay and override the new value.
  clearBoundVariables(set);

  if (!canvas) {
    set.itemSpacing = 24;
    return;
  }

  set.itemSpacing = canvas.itemSpacing;
  // After layoutMode: Figma only knows padding on an auto-layout frame.
  for (const side of PADDING_FIELDS) {
    set[side] = canvas.padding;
  }

  if (canvas.fills) set.fills = canvas.fills;
  // With the name of the set included, so a failed binding can be traced.
  applyBindings(set, { ...canvas, name: set.name }, context);
}
