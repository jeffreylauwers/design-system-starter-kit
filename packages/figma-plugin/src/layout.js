/**
 * Style and layout of a built layer: paint, corners, auto layout,
 * minimum sizes, placement in the parent, sizing and rotation.
 *
 * The order in which Figma properties are set is not free:
 * - `layoutSizing*` on HUG only works once the node itself has a layoutMode
 * - `layoutSizing*` on FILL only works once the node hangs in an auto-layout parent
 *
 * That is why `applySizing` comes last; see `buildNode` in build.js.
 */

import { applySizeBindings } from './bindings.js';
import { stepAside } from './nodes.js';

/** The four padding sides; only exist on a frame with auto layout. */
export const PADDING_FIELDS = [
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
];

/**
 * The minimum and maximum sizes that can come from the CSS. A fresh frame
 * does not have them; see `applyMinimumSizes`, `resetLayer` and `resetVariant`.
 */
export const SIZE_LIMIT_FIELDS = ['minWidth', 'minHeight', 'maxWidth'];

/** Image hash per picture, so six variants with one picture upload it once. */
const imageHashes = new Map();

/**
 * Turns an image fill from the spec into a paint Figma accepts.
 *
 * The generator sends the PNG along as base64; a paint refers to a picture in
 * the file by its hash. Other paints pass through unchanged.
 */
function resolveImagePaint(paint) {
  if (paint.type !== 'IMAGE') return paint;
  let imageHash = imageHashes.get(paint.image);
  if (!imageHash) {
    imageHash = figma.createImage(figma.base64Decode(paint.image)).hash;
    imageHashes.set(paint.image, imageHash);
  }
  return { type: 'IMAGE', scaleMode: paint.scaleMode, imageHash };
}

export function applyPaints(target, spec) {
  if (spec.fills) target.fills = spec.fills.map(resolveImagePaint);
  if (spec.strokes) {
    target.strokes = spec.strokes;
    // A focus ring is outside the layer; a border is inside, the default. A
    // border takes space in the layout, as in CSS, and an outline does not.
    if (spec.strokeAlign) {
      target.strokeAlign = spec.strokeAlign;
      target.strokesIncludedInLayout = spec.strokeAlign !== 'OUTSIDE';
    }
    if (spec.strokeWeight !== undefined)
      target.strokeWeight = spec.strokeWeight;
    if (spec.dashPattern) target.dashPattern = spec.dashPattern;
  }
  // After strokeWeight: in Figma that field sets all four sides at once, so
  // the individual weights must come after it. Without this step the accent border
  // of a Note runs all around instead of only on the inline-start. Also without
  // `strokes`: an override that only moves the side (the indicator of a
  // MenuLink in a horizontal menu, at the bottom instead of on the left) does not mention the
  // color, because it is the same.
  for (const [field, weight] of Object.entries(spec.strokeWeights ?? {})) {
    target[field] = weight;
  }
}

export function applyCorners(target, spec) {
  if (spec.cornerRadius !== undefined) {
    target.cornerRadius = spec.cornerRadius;
    return;
  }
  for (const corner of [
    'topLeftRadius',
    'topRightRadius',
    'bottomRightRadius',
    'bottomLeftRadius',
  ]) {
    if (spec[corner] !== undefined) target[corner] = spec[corner];
  }
}

export function applyAutoLayout(frame, spec, log, context) {
  if (!spec.layoutMode || spec.layoutMode === 'NONE') {
    // A reused variant keeps its layout until here (see
    // `resetVariant`); if the spec asks for none, it is only turned off now.
    if (frame.layoutMode && frame.layoutMode !== 'NONE') {
      frame.layoutMode = 'NONE';
    }
    return;
  }
  if (frame.layoutMode !== spec.layoutMode) {
    frame.layoutMode = spec.layoutMode;
  }
  releasePooled(frame, context);

  if (spec.layoutMode === 'GRID') {
    if (spec.gridColumnCount) frame.gridColumnCount = spec.gridColumnCount;
    if (spec.gridRowCount) frame.gridRowCount = spec.gridRowCount;
    if (spec.gridColumnGap !== undefined)
      frame.gridColumnGap = spec.gridColumnGap;
    if (spec.gridRowGap !== undefined) frame.gridRowGap = spec.gridRowGap;
    if (spec.gridItemsPositioning) {
      // A value Figma does not know throws, and that broke off the whole import:
      // for PageFooter one variant of the eight remained. One refused
      // property should be a message, not the end of the set.
      try {
        frame.gridItemsPositioning = spec.gridItemsPositioning;
      } catch (error) {
        log?.warn(
          `${spec.name ?? spec.type}: gridItemsPositioning=${spec.gridItemsPositioning} is niet toegestaan (${error.message})`
        );
      }
    }
    // Without these two Figma keeps its own default (all tracks
    // FLEX) and all columns become equally wide, regardless of the CSS.
    if (spec.gridColumnSizes) frame.gridColumnSizes = spec.gridColumnSizes;
    if (spec.gridRowSizes) frame.gridRowSizes = spec.gridRowSizes;
  } else {
    // An explicit value everywhere, even if the spec does not mention the field. On a
    // fresh frame that is the default and nothing changes, but a variant that
    // is reused from a previous import otherwise keeps a gap or an
    // alignment that is no longer in the new spec.
    frame.itemSpacing = spec.itemSpacing ?? 0;
    frame.layoutWrap = spec.layoutWrap ?? 'NO_WRAP';
    // Only exists with wrapping: the gap between the rows.
    if (frame.layoutWrap === 'WRAP') {
      frame.counterAxisSpacing = spec.counterAxisSpacing ?? 0;
    }
    frame.primaryAxisAlignItems = spec.primaryAxisAlignItems ?? 'MIN';
    frame.counterAxisAlignItems = spec.counterAxisAlignItems ?? 'MIN';
  }

  for (const side of PADDING_FIELDS) {
    frame[side] = spec[side] ?? 0;
  }
}

/**
 * Takes the reused instances waiting in this frame out of the flow.
 *
 * On a second import `resetVariant` hangs the nested instances (the Heading
 * and Paragraph of a Note) directly under the variant, so their node id stays
 * alive. As soon as the variant becomes a grid again, Figma gives each of them a cell,
 * and those cells are then occupied before the icon and the content get their
 * place: in Figma the icon and the Paragraph ended up in a third row.
 * Absolute ones do not count. `rejoinFlow` brings them back as soon as they get their
 * new place.
 */
function releasePooled(frame, context) {
  const { pooled, keptSlots } = context.variant;
  for (const child of frame.children ?? []) {
    if (pooled.has(child) || keptSlots.has(child)) {
      stepAside(child, context.log);
    }
  }
}

/**
 * Minimum sizes from the CSS.
 *
 * A HUG frame recalculates its size from content plus padding, so without
 * these a `min-block-size` from the CSS would disappear in Figma and the button
 * would end up below its touch target.
 */
export function applyMinimumSizes(frame, spec, log) {
  for (const field of SIZE_LIMIT_FIELDS) {
    if (spec[field] === undefined) continue;
    try {
      frame[field] = spec[field];
    } catch (error) {
      log.warn(
        `${spec.name ?? spec.type}: ${field} niet toegestaan: ${error.message}`
      );
    }
  }
}

/**
 * Puts a node on its measured position.
 *
 * That position is relative to the root of the component; Figma wants it relative
 * to the parent. For a child of the root those are the same, so forgetting this
 * only shows deeper down: the fill of ProgressBar hung below its track.
 */
export function placeInParent(node, spec, parentSpec) {
  if (spec.x !== undefined) node.x = spec.x - (parentSpec?.x ?? 0);
  if (spec.y !== undefined) node.y = spec.y - (parentSpec?.y ?? 0);
}

/** Placement of a child inside its parent: absolute or in a grid cell. */
export function applyPlacement(node, spec, log, parentSpec, pinned) {
  try {
    if (spec.layoutPositioning === 'ABSOLUTE') {
      node.layoutPositioning = 'ABSOLUTE';
      placeInParent(node, spec, parentSpec);
      // Which edge of the parent the child sticks to when the parent changes
      // size, such as the button on the right in DateInput. Only at the end of the
      // import, see `pinAbsolute`.
      if (spec.constraints) pinned?.push({ node, spec, parentSpec });
      return;
    }
    // A parent without auto layout does not place anything itself: without this step
    // every child lands on 0,0 and they overlap. Such a parent arises where the
    // space between the children comes from unequal margins, as in a
    // FormField with a description.
    if (node.parent?.layoutMode === 'NONE' && node.parent.type !== 'PAGE') {
      placeInParent(node, spec, parentSpec);
    }
    if (spec.gridColumnAnchorIndex !== undefined) {
      // gridColumnAnchorIndex and gridRowAnchorIndex are read-only; placement
      // goes via this method, and it takes the row as its first argument.
      node.setGridChildPosition(
        spec.gridRowAnchorIndex,
        spec.gridColumnAnchorIndex
      );
    }
    // The span belongs on it without an anchor too. With auto-placement
    // (`gridItemsPositioning: 'AUTO'`) Figma picks the cell, but the span is what
    // stretches the child across several columns: without this a GridItem of
    // PageFooter with `colSpan=12` would become one column wide.
    if (spec.gridColumnSpan) node.gridColumnSpan = spec.gridColumnSpan;
    if (spec.gridRowSpan) node.gridRowSpan = spec.gridRowSpan;
    if (spec.layoutAlign) node.layoutAlign = spec.layoutAlign;
  } catch (error) {
    log.warn(`${spec.name ?? spec.type}: plaatsing mislukt: ${error.message}`);
  }
}

/**
 * Rotation, after the sizing.
 *
 * `resize` works along the axes of the node itself, so a node that is already rotated
 * gets its measured size on the wrong axis. The chevron of Details
 * is rotated 180 degrees as soon as the panel is open.
 */
export function applyRotation(node, spec, log) {
  if (!spec.rotation) return;
  try {
    node.rotation = spec.rotation;
  } catch (error) {
    log.warn(
      `${spec.name ?? spec.type}: rotatie van ${spec.rotation} graden kon niet gezet worden: ${error.message}`
    );
  }
}

/**
 * Sizing last: HUG requires its own layoutMode, FILL an auto-layout
 * parent. With `context` the size bindings are then reapplied, because the
 * `resize()` below detaches them.
 */
export function applySizing(node, spec, log, context) {
  applyMeasuredSize(node, spec, log);
  if (context) applySizeBindings(node, spec, context);
}

export function applyMeasuredSize(node, spec, log) {
  for (const axis of ['layoutSizingHorizontal', 'layoutSizingVertical']) {
    const value = spec[axis];
    if (!value) continue;
    try {
      node[axis] = value;
    } catch {
      // Not every combination is valid (FILL without an auto-layout parent,
      // HUG without layoutMode). The measured size then stays.
      log.warn(`${spec.name ?? spec.type}: ${axis}=${value} niet toegestaan`);
    }
  }

  // The measured size is set in applyFrame, but that happens before the auto
  // layout and before the children. After that Figma recalculates the size, and
  // FIXED therefore does not freeze the measured value but what Figma itself
  // made of it. Visible on Checkbox as `20.08 x 24`: the width had shrunk
  // to the checkmark and was fixed there.
  //
  // A FIXED axis therefore gets its measured size back here, after everything that
  // could shift it.
  const fixedWidth = spec.layoutSizingHorizontal === 'FIXED' && spec.width;
  const fixedHeight = spec.layoutSizingVertical === 'FIXED' && spec.height;
  if (!fixedWidth && !fixedHeight) return;

  try {
    node.resize(
      fixedWidth ? spec.width : node.width,
      fixedHeight ? spec.height : node.height
    );
  } catch (error) {
    log.warn(
      `${spec.name ?? spec.type}: kon de gemeten maat niet terugzetten: ${error.message}`
    );
    return;
  }

  // `resize` turns an axis that was on HUG into FIXED. For a node that is only
  // fixed on one axis (an Alert is FIXED wide and HUG high) the height would
  // thereby silently freeze and no longer grow with its text.
  for (const axis of ['layoutSizingHorizontal', 'layoutSizingVertical']) {
    if (spec[axis] !== 'HUG') continue;
    try {
      node[axis] = 'HUG';
    } catch {
      log.warn(
        `${spec.name ?? spec.type}: ${axis}=HUG niet hersteld na resize`
      );
    }
  }
}
