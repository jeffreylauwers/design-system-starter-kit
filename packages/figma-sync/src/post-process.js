/**
 * Operations on the converted tree of a whole variant, after conversion.
 *
 * Some decisions can only be made once the whole tree is in place:
 * whether a parent hugs, which grid tracks exactly enclose their item, whether a field
 * with its adornment becomes one frame. Which of these a matrix enables is
 * in the matrix (`mergeAdornments`, `hugRoot`, `fillRootChildren`,
 * `absoluteConstraints`).
 */

import { px, round } from './values.js';

/**
 * Reports a shadow with spread on a frame that does not clip; Figma does not draw that
 * spread. On the finished tree, because an intermediate layer can still be merged into
 * a frame that does clip (the field and the icon of Select).
 */
export function checkSpreadClip(node, warnings, label) {
  const spreads = (node.effects ?? []).some((effect) => effect.spread);
  if (spreads && !node.clipsContent && node.type !== 'INSTANCE') {
    warnings.push(
      `${label} > ${node.name}: de schaduw heeft een spread, maar clip content kan niet aan zonder lagen af te snijden; Figma tekent de spread dan niet`
    );
  }
  for (const child of node.children ?? []) {
    checkSpreadClip(child, warnings, label);
  }
}

/**
 * An instance on FILL in a parent on HUG gets its own width.
 *
 * In the browser the field in DateInputGroup fills its column, but the column is
 * as wide as the field: the width comes from the field (`inline-size-xs`), not
 * from the column. Measured, that cannot be told apart, so the instance ended up on
 * FILL, and in a HUG parent Figma then does not use the width of the
 * component. There the fields were at the wrong width, until a designer
 * chose "reset size". A fixed width equal to the measured width is
 * exactly what that reset does.
 *
 * Only in the width and only for instances: a text layer on FILL wraps
 * at the width the other children give, and that is what it should do.
 */
export function fixInstancesInHuggingParents(node) {
  if (node.type === 'INSTANCE') return;
  for (const child of node.children ?? []) {
    if (
      node.layoutSizingHorizontal === 'HUG' &&
      node.layoutMode &&
      node.layoutMode !== 'NONE' &&
      child.type === 'INSTANCE' &&
      child.layoutSizingHorizontal === 'FILL' &&
      child.layoutPositioning !== 'ABSOLUTE'
    ) {
      child.layoutSizingHorizontal = 'FIXED';
    }
    fixInstancesInHuggingParents(child);
  }
}

/**
 * A fixed grid column that has exactly the size of its item becomes HUG.
 *
 * Alert and Note write `grid-template-columns: var(--dsn-alert-icon-size)
 * 1fr`. In Figma the first column becomes a fixed 30px, and a track cannot
 * be bound to a variable. The icon fills that column, so its
 * bound size could not get wider than 30 on `vp-large` either.
 *
 * If the width of the item comes from a token and equals the column,
 * the item determines the column and not the other way round: the column hugs, the item
 * gets a fixed, bound width. The same result at every viewport,
 * without having to bind a track.
 */
export function hugTracksOfSizedItems(node) {
  const tracks = node.layoutMode === 'GRID' ? node.gridColumnSizes : null;
  for (const child of node.children ?? []) {
    const index = child.gridColumnAnchorIndex;
    const track = tracks?.[index];
    if (
      track?.type === 'FIXED' &&
      (child.gridColumnSpan ?? 1) === 1 &&
      child.layoutSizingHorizontal === 'FILL' &&
      child.boundVariables?.width &&
      Math.abs(track.value - child.width) < 0.5
    ) {
      tracks[index] = { type: 'HUG' };
      child.layoutSizingHorizontal = 'FIXED';
    }
    hugTracksOfSizedItems(child);
  }
}

/**
 * Lets a size token win over stretching, and lets an absolute layer that covers its
 * parent follow the size of that parent.
 *
 * Two cases in which a size would otherwise not be bound to any variable:
 *
 * - A layer with a size token that is as wide as its parent is measured as a
 *   block and gets FILL. In CSS an element with a declared
 *   size never stretches, so the token is the real size. The icon in Alert and Note
 *   (`.dsn-icon--xl` in `.dsn-alert__icon`) lost its width binding that way and
 *   only scaled in height. With a fixed parent, FIXED with the
 *   token yields the same size, and that does scale. A grid parent is left
 *   out here: there `hugTracksOfSizedItems` handles it via the track.
 * - An absolute layer with `inset: 0`, like `.dsn-checkbox__control`, has
 *   no size token of its own: its size is that of the parent. It then takes over the
 *   size bindings of that parent; the value is right by definition, because the
 *   two sizes were measured equal.
 */
export function sizeFromTokens(node) {
  const flex =
    node.layoutMode === 'HORIZONTAL' || node.layoutMode === 'VERTICAL';
  const axes = [
    ['width', 'layoutSizingHorizontal'],
    ['height', 'layoutSizingVertical'],
  ];
  for (const child of node.children ?? []) {
    for (const [field, axis] of axes) {
      if (
        flex &&
        child.layoutPositioning !== 'ABSOLUTE' &&
        child[axis] === 'FILL' &&
        child.boundVariables?.[field] &&
        (node[axis] ?? 'FIXED') === 'FIXED'
      ) {
        child[axis] = 'FIXED';
      }

      if (
        child.layoutPositioning === 'ABSOLUTE' &&
        !child.boundVariables?.[field] &&
        node.boundVariables?.[field] &&
        (node[axis] ?? 'FIXED') === 'FIXED' &&
        (child.x ?? 0) === 0 &&
        (child.y ?? 0) === 0 &&
        Math.abs(child[field] - node[field]) < 0.5
      ) {
        child.boundVariables = {
          ...child.boundVariables,
          [field]: node.boundVariables[field],
        };
      }
    }
    sizeFromTokens(child);
  }
}

/**
 * Gives absolute layers with a `data-figma-slot` their constraints.
 *
 * Without constraints an absolute layer hangs at the top left in Figma: the dot
 * in the corner of MenuButton stayed at its measured spot when a
 * designer made the button wider. Just as with `absoluteAdornments` the
 * constraints are in the matrix and not in the measurement: the browser returns insets
 * as pixels, and from those it cannot be seen which edge the layer is attached to.
 *
 * @param {object} node the root of a variant
 * @param {Record<string, {horizontal: string, vertical: string}>} bySlot
 */
export function pinAbsoluteSlots(node, bySlot, label) {
  const visit = (current) => {
    const constraints = current.componentSlot
      ? bySlot[current.componentSlot]
      : undefined;
    if (constraints) {
      if (current.layoutPositioning !== 'ABSOLUTE') {
        throw new Error(
          `${label}: absoluteConstraints noemt het slot "${current.componentSlot}", maar die laag is niet absoluut gepositioneerd`
        );
      }
      current.constraints = constraints;
    }
    if (current.type !== 'INSTANCE') current.children?.forEach(visit);
  };
  visit(node);
}

/**
 * How a layer behaves in the layout of its parent: sizing, alignment
 * and positioning. Not to be confused with `HOST_PLACEMENT_FIELDS` in
 * `instances.js`, which is about the place of an instance in the host.
 */
const PARENT_LAYOUT_FIELDS = [
  'layoutSizingHorizontal',
  'layoutSizingVertical',
  'layoutGrow',
  'layoutAlign',
  'layoutPositioning',
  'constraints',
];

export function placementOf(spec) {
  return Object.fromEntries(
    PARENT_LAYOUT_FIELDS.filter((field) => spec[field] !== undefined).map(
      (field) => [field, spec[field]]
    )
  );
}

/**
 * The text of a field with an adornment after it, in a frame that clips it.
 *
 * On FILL the text itself would wrap as soon as it no longer fits, and the field
 * would grow: the narrowest Select became 66px high in Figma, where the browser
 * cuts the text off on one line.
 */
function clippedText(text, name) {
  return {
    type: 'FRAME',
    name: `${name}__text`,
    width: text.width,
    height: text.height,
    layoutMode: 'HORIZONTAL',
    layoutWrap: 'NO_WRAP',
    primaryAxisAlignItems: 'MIN',
    counterAxisAlignItems: 'CENTER',
    itemSpacing: 0,
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    cornerRadius: 0,
    fills: [],
    clipsContent: true,
    layoutSizingHorizontal: 'FILL',
    layoutSizingVertical: 'HUG',
    children: [{ ...text, layoutSizingHorizontal: 'HUG' }],
  };
}

/**
 * Merges a field and its adornment into one frame with auto layout.
 *
 * In the DOM a SearchInput is a wrapper with an absolutely placed icon and
 * below it the field, which keeps space free for that icon with an extra `padding-inline-start`.
 * Translated one to one that yields three layers in Figma in which
 * the icon disappears behind the field, and a designer who makes the text longer
 * shifts nothing.
 *
 * Here it becomes one frame: the field supplies its background, border, radius and
 * bindings, and the icon or the button becomes a regular child in the row.
 * The order and the space come from the measurement, not from an assumption: the
 * padding is the distance from the edge to the first child, and `itemSpacing` the
 * distance between the children.
 *
 * The text fills the rest of the row as soon as there is an adornment after it (Select,
 * DateInput), so that it aligns right. If the adornment is before it
 * (SearchInput), the text hugs, just like in a regular text field.
 */
export function mergeAdornments(root, tree, warnings, label, pinned) {
  const domChildren = tree.children ?? [];
  const outOfFlow = (node) =>
    node.styles?.position === 'absolute' || node.styles?.position === 'fixed';
  const fieldIndex = domChildren.findIndex(
    (child) => child.kind !== 'text' && !outOfFlow(child)
  );
  const field = root.children?.[fieldIndex];
  const allAdornments = (root.children ?? [])
    .map((spec, index) => ({ spec, dom: domChildren[index] }))
    .filter(({ dom }, index) => index !== fieldIndex && dom?.rect);

  // Adornment that stays absolute (`absoluteAdornments`), like the button of
  // DateInput: it is out of flow, at its measured spot, and stays
  // attached to the edge of the field with constraints when that gets wider.
  const isPinned = ({ dom }) => Boolean(pinned) && outOfFlow(dom);
  const adornments = allAdornments.filter((item) => !isPinned(item));
  const pinnedChildren = allAdornments.filter(isPinned).map(({ spec }) => ({
    ...spec,
    layoutPositioning: 'ABSOLUTE',
    constraints: pinned,
  }));

  if (!field) {
    warnings.push(
      `${label}: samenvoegen tot één frame lukt niet, er is geen veld in de wrapper gevonden`
    );
    return root;
  }

  const naam = (tree.classes?.[0] ?? field.name).replace(/-wrapper$/, '');

  // Without adornment there is nothing to rearrange: the field becomes the frame.
  // The disabled variants of Select and DateInput render no icon or button,
  // and they should keep the same layer structure as the rest.
  if (!adornments.length) {
    return {
      ...field,
      children: [...(field.children ?? []), ...pinnedChildren],
      name: naam,
      width: root.width,
      height: root.height,
      x: root.x,
      y: root.y,
      layoutMode: 'HORIZONTAL',
      layoutWrap: 'NO_WRAP',
      primaryAxisAlignItems: 'MIN',
      counterAxisAlignItems: 'CENTER',
      clipsContent: true,
      layoutSizingHorizontal: 'FIXED',
      layoutSizingVertical: field.layoutSizingVertical ?? 'HUG',
    };
  }

  // The text of the field. Its rectangle comes from the measurement; if that is missing
  // (an `<option>` does not render), the content box of the field counts.
  const domField = domChildren[fieldIndex];
  const contentStart = domField.rect.x + px(domField.styles?.paddingLeft);
  // An `<option>` does not render and so measures 0x0. Such a rectangle says nothing
  // about where the text is; then the content box of the field counts.
  const measured = (rect) => (rect?.width ? rect : null);
  const contentWidth =
    domField.rect.width -
    px(domField.styles?.paddingLeft) -
    px(domField.styles?.paddingRight);

  const items = [
    ...adornments.map(({ spec, dom }) => ({
      spec,
      x: dom.rect.x,
      width: dom.rect.width,
    })),
    ...(field.children ?? []).map((spec, index) => {
      const rect = measured(domField.children?.[index]?.rect);
      return {
        spec,
        x: rect?.x ?? contentStart,
        width: rect?.width ?? contentWidth,
        isText: true,
      };
    }),
  ].sort((a, b) => a.x - b.x);

  const first = items[0];
  const last = items[items.length - 1];
  const gaps = items
    .slice(1)
    .map((item, index) => item.x - (items[index].x + items[index].width));

  const merged = {
    ...field,
    name: naam,
    width: root.width,
    height: root.height,
    x: root.x,
    y: root.y,
    layoutMode: 'HORIZONTAL',
    layoutWrap: 'NO_WRAP',
    primaryAxisAlignItems: 'MIN',
    counterAxisAlignItems: 'CENTER',
    // Only the side with an adornment is recomputed. The other keeps
    // the padding of the field, and with it its binding.
    paddingLeft: first.isText
      ? field.paddingLeft
      : Math.max(0, round(first.x - tree.rect.x)),
    paddingRight: last.isText
      ? field.paddingRight
      : Math.max(
          0,
          round(tree.rect.x + tree.rect.width - (last.x + last.width))
        ),
    itemSpacing: gaps.length ? Math.max(0, round(Math.min(...gaps))) : 0,
    clipsContent: true,
    layoutSizingHorizontal: 'FIXED',
    layoutSizingVertical: field.layoutSizingVertical ?? 'HUG',
    children: items
      .map(({ spec, isText }, index) => {
        const child = { ...spec };
        delete child.layoutPositioning;
        if (isText) {
          // If there is an adornment after the text, FILL pushes it to the right.
          if (index < items.length - 1) return clippedText(child, naam);
          child.layoutSizingHorizontal = 'HUG';
        }
        return child;
      })
      .concat(pinnedChildren),
  };

  // The padding on a side with an adornment has been recomputed and so is no longer
  // the value of the token that kept the space for that icon free.
  const bindings = { ...(field.boundVariables ?? {}) };
  for (const [side, oud] of [
    ['paddingLeft', field.paddingLeft],
    ['paddingRight', field.paddingRight],
  ]) {
    if (merged[side] !== oud) delete bindings[side];
  }
  merged.boundVariables = Object.keys(bindings).length ? bindings : undefined;

  return merged;
}

/**
 * Puts the direct children of the root on FILL in the width.
 *
 * With Details nothing stretches along in Figma: the summary is
 * `width: fit-content` in CSS and the content keeps its own `margin-inline-start`,
 * so both end up at a fixed width in the spec. A designer who drags the
 * component wider is then left with a summary of 88px and a content of
 * 332px.
 *
 * This is deliberately not faithful CSS but a choice for the library. The
 * margin of the content is the padding of a layer around it in the matrix, and
 * that layer is the one that fills.
 */
export function fillRootChildren(node, warnings, label) {
  if (!node.layoutMode || node.layoutMode === 'NONE') {
    warnings.push(
      `${label}: fillRootChildren kan niet, de root heeft geen auto layout`
    );
    return;
  }

  for (const child of node.children ?? []) {
    // An absolute child is out of flow: FILL and ABSOLUTE are contradictory
    // in Figma.
    if (child.layoutPositioning === 'ABSOLUTE') continue;
    child.layoutSizingHorizontal = 'FILL';
    // The options of a group are in its slot; those should fill too.
    if (child.type === 'SLOT') fillRootChildren(child, warnings, label);
  }
}

/**
 * Puts the root of a variant on HUG in the width.
 *
 * A component that is a block in CSS takes the full width of the
 * measurement wrapper, and that width says nothing about the component itself: it is
 * `wrapperStyle`. In Figma such a frame is handier on HUG, because then it grows
 * with the text the designer types into it. That is the reason the
 * text length is no longer an axis for these components either: one variant plus HUG
 * covers what two variants showed before.
 *
 * A child that exactly filled that wrapper width is on FILL, and Figma refuses FILL in a
 * HUG parent. Those children therefore go to HUG too.
 */
export function hugRootWidth(node, warnings, label) {
  // A root that collapses to a single text layer already grows with its content; there
  // is no frame to put on HUG.
  if (node.type === 'TEXT') return;

  if (!node.layoutMode || node.layoutMode === 'NONE') {
    warnings.push(`${label}: hugRoot kan niet, de root heeft geen auto layout`);
    return;
  }

  node.layoutSizingHorizontal = 'HUG';

  for (const child of node.children ?? []) {
    if (child.layoutSizingHorizontal === 'FILL') {
      child.layoutSizingHorizontal = 'HUG';
    }
  }
}
