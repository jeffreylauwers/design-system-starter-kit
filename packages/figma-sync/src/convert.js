/**
 * Converts a measured DOM tree to a Figma node spec, element by element.
 *
 * `convertNode` and `convertElement` call each other (an element converts its
 * children), and therefore live in the same file, together with the placement
 * of a child in its parent.
 */

import { bindingsFor } from './bindings.js';
import { effectsFor } from './effects.js';
import { blockOf } from './instances.js';
import {
  autoLayoutFrom,
  maxWidthFrom,
  minimumSizesFrom,
  ownAlignment,
  selfAlignment,
} from './layout-from-css.js';
import {
  cornerRadiusFrom,
  focusRingFrom,
  rotationFrom,
  strokesFrom,
  textStyleFrom,
} from './styles-from-css.js';
import { paintFrom, px, round, svgWithHexColors } from './values.js';

/** Does the spec have rounded corners? */
function hasRoundedCorners(figmaNode) {
  return [
    figmaNode.cornerRadius,
    figmaNode.topLeftRadius,
    figmaNode.topRightRadius,
    figmaNode.bottomRightRadius,
    figmaNode.bottomLeftRadius,
  ].some((radius) => radius > 0);
}

/**
 * Do all children fall within this element? Then `clipsContent` can be on without
 * cutting away anything that is visible in the browser.
 *
 * Two reasons to clip. A rounded root: without clip the
 * rectangular sections of ModalDialog and Popover stick out over the rounded corners.
 * And a shadow with spread: Figma only draws that on a frame with clip.
 */
function childrenWithin(node) {
  const tolerance = 0.5;
  return (node.children ?? []).every((child) => {
    if (!child.rect) return true;
    return (
      child.rect.x >= node.rect.x - tolerance &&
      child.rect.y >= node.rect.y - tolerance &&
      child.rect.x + child.rect.width <=
        node.rect.x + node.rect.width + tolerance &&
      child.rect.y + child.rect.height <=
        node.rect.y + node.rect.height + tolerance
    );
  });
}

/** Does this element have a shadow? Then it does not collapse into a text layer. */
function hasShadow(boxShadow) {
  return Boolean(boxShadow) && boxShadow !== 'none';
}

/** Does this element keep space around its content? */
function hasPadding(styles) {
  return [
    styles.paddingTop,
    styles.paddingRight,
    styles.paddingBottom,
    styles.paddingLeft,
  ].some((value) => px(value) > 0);
}

/**
 * The name of every text layer.
 *
 * One fixed name instead of the class (`dsn-heading`) or the first words
 * of the text. A designer recognizes a text layer by its type, and a name
 * that changes along with the content makes a layer path unpredictable.
 */
const TEXT_LAYER_NAME = 'Tekst';

/**
 * The text layer the extractor put under a text field: the filled-in
 * value or the placeholder. See "Tekst in een tekstveld" in the README.
 */
function isFieldText(child) {
  return (
    child?.kind === 'text' &&
    (child.slot === 'value' || child.slot === 'placeholder')
  );
}

/**
 * May the text at the end of this row fill the remaining width?
 *
 * In CSS text in a flex row is an item that may shrink, and so wraps
 * as soon as it no longer fits. In Figma text only wraps if the layer has a
 * width: on HUG it grows out of the row. FILL is the equivalent there.
 *
 * Only in a row that is itself a block (`flex`, not `inline-flex`): an
 * inline row hugs, and Figma cannot do FILL in a HUG parent. And only if the
 * row aligns at the start, otherwise filling shifts the alignment.
 */
function fillsRemainingRow(styles, layout) {
  return (
    layout.layoutMode === 'HORIZONTAL' &&
    styles.display === 'flex' &&
    (layout.primaryAxisAlignItems ?? 'MIN') === 'MIN' &&
    layout.layoutWrap !== 'WRAP'
  );
}

/**
 * Sets the placement of a child inside its parent.
 *
 * Two cases that do not fit the ordinary auto layout flow:
 * an absolutely positioned child (Figma: layoutPositioning ABSOLUTE) and a
 * child with an explicit cell in a grid (Figma: grid anchors).
 */
function applyChildPlacement(
  converted,
  child,
  parentLayout,
  warnings,
  label,
  parentContentWidth
) {
  // A text layer in a text field has no styles of its own, but does have a
  // measured content box; with that it can get FILL just like a block.
  const styles = child.styles ?? (child.rect ? {} : null);
  if (!styles) return;

  // An absolute child is outside the auto layout flow, so stretching along does
  // not apply: its size comes from its own insets. FILL and ABSOLUTE are
  // contradictory in Figma, and the control of a Checkbox is both at once.
  const outOfFlow =
    styles.position === 'absolute' || styles.position === 'fixed';

  // A child that exactly fills the inner width of its parent is a
  // block element. In Figma that should be FILL: with a fixed width
  // it does not scale along when the parent grows. FILL only works inside an
  // auto-layout parent; otherwise the API refuses it.
  if (
    !outOfFlow &&
    parentLayout.layoutMode &&
    parentLayout.layoutMode !== 'NONE' &&
    parentContentWidth !== undefined &&
    Math.abs(child.rect.width - parentContentWidth) < 1
  ) {
    converted.layoutSizingHorizontal = 'FILL';
  }

  // A block with a maximum width that CSS centers: FILL, and the
  // `maxWidth` keeps it narrow on a wide page. See `maxWidthFrom`.
  if (
    !outOfFlow &&
    converted.maxWidth !== undefined &&
    parentLayout.layoutMode &&
    parentLayout.layoutMode !== 'NONE' &&
    parentLayout.layoutMode !== 'GRID'
  ) {
    converted.layoutSizingHorizontal = 'FILL';
  }

  // A child in an `fr` column of a grid that became a row; see
  // `rowGridLayoutFrom`.
  if (
    !outOfFlow &&
    parentLayout.layoutMode === 'HORIZONTAL' &&
    child.gridTrack
  ) {
    // An `auto` column is as wide as its content: HUG, if the layer itself
    // has auto layout. Otherwise it keeps its measured width. A declared
    // width wins: the media area of File is 48px, not as wide as its icon.
    if (child.gridTrack === 'FLEX') {
      converted.layoutSizingHorizontal = 'FILL';
    } else if (
      converted.layoutMode &&
      converted.layoutMode !== 'NONE' &&
      !declaresSize(child.tokens?.width)
    ) {
      converted.layoutSizingHorizontal = 'HUG';
    }
  }

  // `flex-grow` in a row is FILL in Figma: the child takes the space that
  // is left. Without this the heading in the header of ModalDialog was on HUG and
  // the close button moved along with the length of the title.
  if (
    !outOfFlow &&
    parentLayout.layoutMode === 'HORIZONTAL' &&
    Number.parseFloat(styles.flexGrow) > 0
  ) {
    converted.layoutSizingHorizontal = 'FILL';
  }

  // Visually hidden: invisible in the browser but present, for
  // screen readers. In Figma a hidden layer in the flow; a hidden
  // layer takes no space in auto layout. That way the label of an
  // icon-only Button stays attached to its TEXT property, as the accessible name.
  if (isVisuallyHidden(styles)) {
    converted.visible = false;
    return;
  }

  if (styles.position === 'absolute' || styles.position === 'fixed') {
    // An absolute child falls outside the flow; Figma keeps it in its place
    // relative to the parent instead of letting it flow along.
    converted.layoutPositioning = 'ABSOLUTE';
    return;
  }

  if (parentLayout.layoutMode !== 'GRID') return;

  const columnStart = Number.parseInt(styles.gridColumnStart, 10);
  const rowStart = Number.parseInt(styles.gridRowStart, 10);

  if (!Number.isFinite(columnStart) || !Number.isFinite(rowStart)) {
    // A child without an explicit cell but with a span is auto-placement:
    // `grid-column: span 3` comes out of the browser as
    // `grid-column-start: "span 3"` with `grid-column-end: "auto"`. That is how
    // the GridItems of PageFooter work (`colSpan=12`, `colSpanLg=3`), and
    // Figma can do that too: the span goes on the child and the parent places itself, in
    // the same reading order as `grid-auto-flow: row`.
    // An explicit column without an explicit row. That is how the key, the value and
    // the actions sit in the row of DataList: `grid-column: 1|2|3` without
    // `grid-row`, because the row has only one. If the grid has exactly one
    // row, that row is the place; otherwise CSS auto-placement would have to be
    // imitated, and that is not worth it.
    if (Number.isFinite(columnStart) && !Number.isFinite(rowStart)) {
      const columns = parentLayout.gridColumnCount ?? 1;
      const end = Number.parseInt(styles.gridColumnEnd, 10);
      const columnEnd = Number.isFinite(end)
        ? end < 0
          ? columns + 2 + end
          : end
        : undefined;
      const span =
        columnEnd !== undefined && columnEnd - columnStart > 1
          ? columnEnd - columnStart
          : 1;

      // One row in the grid: then that row is the place. That is how the key, the value
      // and the actions sit in the row of DataList (`grid-column: 1|2|3` without
      // `grid-row`, because the row has only one).
      if ((parentLayout.gridRowCount ?? 1) === 1) {
        converted.gridColumnAnchorIndex = columnStart - 1;
        converted.gridRowAnchorIndex = 0;
        if (span > 1) converted.gridColumnSpan = span;
        const tracks = (parentLayout.gridColumnSizes ?? []).slice(
          columnStart - 1,
          columnStart - 1 + span
        );
        if (tracks.some((track) => track.type === 'FLEX')) {
          converted.layoutSizingHorizontal = 'FILL';
        }
        return;
      }

      // More rows, and this child takes all of them in width: that is
      // auto-placement across the rows, like the rows of DataList with
      // `grid-column: 1 / -1`. The span goes along and the parent places itself, just
      // like for a child with only a span.
      if (span === columns) {
        converted.gridColumnSpan = span;
        converted.layoutSizingHorizontal = 'FILL';
        return;
      }
    }

    const autoSpan = /^span (\d+)$/.exec(styles.gridColumnStart ?? '');
    if (autoSpan) {
      converted.gridColumnSpan = Number.parseInt(autoSpan[1], 10);
      // A grid child stretches to its cell by default in CSS
      // (`justify-items: stretch`), so FILL and not the measured width: that
      // belongs to the viewport it was measured on, not to the component.
      converted.layoutSizingHorizontal = 'FILL';
      return;
    }

    warnings.push(
      `${label}: geen expliciete grid-cel, Figma plaatst dit kind zelf in leesvolgorde`
    );
    return;
  }

  // CSS-gridlijnen tellen vanaf 1, Figma's anchors vanaf 0.
  converted.gridColumnAnchorIndex = columnStart - 1;
  converted.gridRowAnchorIndex = rowStart - 1;

  // A negative line counts from the back: `-1` is the last line, so in a
  // grid of three columns that is line 4. `grid-column: 1 / -1` (the row of
  // DataList, the content of Note) thereby spans everything.
  const lineOf = (value, count) => {
    const line = Number.parseInt(value, 10);
    if (!Number.isFinite(line)) return undefined;
    return line < 0 ? count + 2 + line : line;
  };

  const columnEnd = lineOf(
    styles.gridColumnEnd,
    parentLayout.gridColumnCount ?? 1
  );
  const rowEnd = lineOf(styles.gridRowEnd, parentLayout.gridRowCount ?? 1);
  const columnSpan =
    columnEnd !== undefined && columnEnd - columnStart > 1
      ? columnEnd - columnStart
      : 1;
  if (columnSpan > 1) converted.gridColumnSpan = columnSpan;
  if (rowEnd !== undefined && rowEnd - rowStart > 1) {
    converted.gridRowSpan = rowEnd - rowStart;
  }

  // A child in a grid fills its *cell*, not the whole parent. The comparison
  // with the parent width above therefore always misses there; here it is
  // done after all against the right tracks.
  const tracks = (parentLayout.gridColumnSizes ?? []).slice(
    columnStart - 1,
    columnStart - 1 + columnSpan
  );

  // A flexible track has no pixel size to compare against: whatever sits in it
  // grows along by definition.
  if (tracks.some((track) => track.type === 'FLEX')) {
    converted.layoutSizingHorizontal = 'FILL';
    return;
  }

  const cellWidth = tracks.reduce(
    (total, track, index) =>
      total + track.value + (index > 0 ? parentLayout.gridColumnGap : 0),
    0
  );

  if (cellWidth > 0 && Math.abs(child.rect.width - cellWidth) < 1) {
    converted.layoutSizingHorizontal = 'FILL';
  }
}

/**
 * Converts one DOM node to a Figma node.
 *
 * @param {object} node computed DOM node
 * @param {string[]} warnings collects everything that could not be translated exactly
 * @param {string} pathLabel readable path for the warning
 * @param {object} [bindings] variable index and report, see bindings.js
 */
export function convertNode(
  node,
  wideNode,
  warnings,
  pathLabel,
  bindings,
  options = {}
) {
  const converted = convertElement(
    node,
    wideNode,
    warnings,
    pathLabel,
    bindings,
    options
  );
  // `data-figma-slot` from the matrix: a component property will hang
  // here. It travels as `componentSlot` all the way into the plugin, which finds the layer back by it
  // instead of having to guess it by class name.
  if (node.slot) converted.componentSlot = node.slot;
  return converted;
}

/**
 * Leaves out the last column of a grid with subgrid rows if nothing is in it.
 *
 * The third column of DataList is `auto`, for the actions. Without actions it
 * is 0 wide, and Figma does not take a track of 0: it gave that column a third
 * of the width, and the value started 115px too far to the left.
 */
function dropEmptyTrailingColumn(frame) {
  const rows = (frame.children ?? []).filter((child) => child.subgridColumns);
  const last = (frame.gridColumnSizes ?? []).at(-1);
  if (!rows.length || last?.type !== 'FIXED' || last.value > 0) return;

  const count = frame.gridColumnSizes.length - 1;
  const used = rows.some((row) =>
    (row.children ?? []).some(
      (child) =>
        (child.gridColumnAnchorIndex ?? 0) + (child.gridColumnSpan ?? 1) > count
    )
  );
  if (used || count < 1) return;

  frame.gridColumnSizes = frame.gridColumnSizes.slice(0, count);
  frame.gridColumnCount = count;
  for (const child of frame.children) {
    if (child.gridColumnSpan > count) child.gridColumnSpan = count;
  }
}

/**
 * The tracks of the parent, for a subgrid row with a gap of its own.
 *
 * The browser fits a wider gap of the row inside the tracks of the parent, half
 * of it on either side, and so the parent tracks are measured including that
 * space. In Figma the row carries tracks and gap itself, so a fixed track must
 * lose it again: otherwise the actions of DataList stop short of the edge.
 */
function subgridTracks(frame, row) {
  const extra = (row.gridColumnGap ?? 0) - (frame.gridColumnGap ?? 0);
  const last = frame.gridColumnSizes.length - 1;
  return frame.gridColumnSizes.map((track, index) => {
    if (track.type !== 'FIXED') return track;
    const sides = (index > 0 ? 1 : 0) + (index < last ? 1 : 0);
    return { ...track, value: round(track.value - (sides * extra) / 2) };
  });
}

/**
 * Gives a subgrid row the columns of its parent.
 *
 * Figma has no subgrid: a row that takes over the columns of the list in CSS
 * must carry the same tracks itself in Figma. The parent is the only one
 * that knows them, and only after its own tracks are determined, so this happens after
 * converting the children.
 *
 * The children of that row have already got their cell, but their sizing was
 * determined when the tracks were still empty. A child in a flexible track should
 * grow along, so that decision is made again here.
 */
function resolveSubgrid(frame) {
  dropEmptyTrailingColumn(frame);

  for (const child of frame.children ?? []) {
    if (!child.subgridColumns) continue;

    delete child.subgridColumns;
    child.gridColumnSizes = subgridTracks(frame, child);
    child.gridColumnCount = frame.gridColumnCount;

    for (const grandchild of child.children ?? []) {
      const anchor = grandchild.gridColumnAnchorIndex;
      if (anchor === undefined) continue;
      const span = grandchild.gridColumnSpan ?? 1;
      const tracks = child.gridColumnSizes.slice(anchor, anchor + span);
      if (tracks.some((track) => track.type === 'FLEX')) {
        grandchild.layoutSizingHorizontal = 'FILL';
      }
    }
  }
}

/**
 * Leaves out rows at the end of a grid that no layer sits in.
 *
 * A Note without a heading keeps two rows while only one is filled. In
 * the computed `grid-template-rows` both are there: the icon spans into the second with
 * `grid-row: 1 / span 2`, and in the variants with a screen reader
 * label that visually hidden span is in there too. The walker removes that label
 * (it is not a layer in Figma), but the row stayed, and in the
 * grid of Figma that is an empty track.
 *
 * Only at the end: an empty row between two filled ones keeps the numbering
 * intact, and the children carry their own row number.
 */
function trimEmptyTrailingRows(frame) {
  const rows = frame.gridRowSizes;
  if (!rows || rows.length < 2) return;

  const used = (frame.children ?? []).reduce((max, child) => {
    if (child.gridRowAnchorIndex === undefined) return max;
    return Math.max(max, child.gridRowAnchorIndex + (child.gridRowSpan ?? 1));
  }, 0);

  if (used < 1 || used >= rows.length) return;

  frame.gridRowSizes = rows.slice(0, used);
  frame.gridRowCount = frame.gridRowSizes.length;
}

/** Does a declaration set a size, or does it shrink to the content? */
const INTRINSIC_SIZES = /^\s*(fit-content|max-content|min-content|auto)\s*$/;
function declaresSize(source) {
  if (!source) return false;
  return !INTRINSIC_SIZES.test(String(source.value ?? ''));
}

function convertElement(
  node,
  wideNode,
  warnings,
  pathLabel,
  bindings,
  { root = false } = {}
) {
  if (node.kind === 'text') {
    // A bare text node inherits its style from the parent; it is set there.
    return { type: 'TEXT', characters: node.text };
  }

  if (node.kind === 'vector') {
    const vector = {
      type: 'VECTOR',
      // `iconName` comes from `data-icon` and is the link with the icon set.
      // An SVG that is not an icon from that set (the circle of Spinner) falls
      // back to its own class name: "icon" would make a designer dig into the file
      // to see what the layer represents.
      name: node.iconName ?? node.classes[0] ?? 'icon',
      width: node.rect.width,
      height: node.rect.height,
      // The plugin imports this with figma.createNodeFromSvg().
      svg: node.shapes ? svgWithHexColors(node.svg) : node.svg,
    };
    if (node.shapes) {
      // Not an icon: the colors and stroke widths are per shape, each with its
      // own token. The plugin does not look up such an SVG in the icon set.
      vector.shapes = node.shapes.map((shape) => {
        const strokes = paintFrom(shape.stroke);
        const spec = {
          type: 'SHAPE',
          name: shape.name,
          fills: paintFrom(shape.fill),
          strokes,
          // Without a stroke there is no width to set or bind.
          ...(strokes.length ? { strokeWeight: shape.strokeWeight } : {}),
        };
        spec.boundVariables = bindVariables(spec, shape.tokens, bindings);
        return spec;
      });
    } else {
      vector.fills = paintFrom(node.styles.color);
    }
    const vectorRotation = rotationFrom(
      node.styles.transform,
      warnings,
      pathLabel
    );
    if (vectorRotation) vector.rotation = vectorRotation;
    vector.boundVariables = bindVariables(vector, node.tokens, bindings);
    return vector;
  }

  const { styles } = node;

  // What the walker could not draw, such as a marker in a list style the
  // generator does not know. Belongs in the build, not silently dropped.
  for (const note of node.notes ?? []) warnings.push(`${pathLabel}: ${note}`);

  const layout = autoLayoutFrom(
    node,
    styles,
    wideNode?.styles,
    warnings,
    pathLabel
  );
  const border = strokesFrom(styles, warnings, pathLabel);
  const strokes = focusRingFrom(styles, border, warnings, pathLabel) ?? border;

  // An element that only contains text and draws nothing itself becomes
  // one TEXT node in Figma. Without this step every <span> gets a frame of its own and
  // exactly the deep nesting arises that makes a Figma library unworkable.
  const onlyChildIsText =
    node.children.length === 1 && node.children[0].kind === 'text';
  const drawsNothing =
    paintFrom(styles.backgroundColor).length === 0 &&
    !strokes &&
    !hasShadow(styles.boxShadow) &&
    px(styles.borderTopLeftRadius) === 0 &&
    // A text layer has no padding in Figma, so an element with padding stays a
    // frame: the current item of BreadcrumbNavigation lost its padding. An
    // `<option>` is the exception: the browser draws a closed `<select>` with
    // the padding of the field, not with that of the option.
    (node.tag === 'option' || !hasPadding(styles)) &&
    // `data-figma-frame`: the box itself matters, see dom-walker.js.
    !node.keepFrame;

  // The marker column of a list item is the exception: it draws nothing,
  // but its width is the indentation of the list. Collapsed into text
  // it would lose that size and its token.
  if (onlyChildIsText && drawsNothing && node.synthetic !== 'marker') {
    // Deliberately without bindings: the parent overwrites the text style right away
    // with its own, and then a binding applied here would point to a different value
    // than the one in the spec. The parent applies them.
    return {
      type: 'TEXT',
      name: TEXT_LAYER_NAME,
      characters: node.children[0].text,
      // The position in the parent. Only needed if that parent has no auto layout;
      // without it the layer lands on 0,0 there.
      x: node.rect.x,
      y: node.rect.y,
      ...textStyleFrom(styles, node.tokens, bindings?.index),
    };
  }

  const shadow = effectsFor(
    styles.boxShadow,
    node.tokens?.['box-shadow'],
    bindings
  );
  if (shadow.unreadable) {
    warnings.push(
      `${pathLabel}: box-shadow "${styles.boxShadow}" is niet als schaduw te lezen, niet meegenomen`
    );
  }

  const { stretchChildren, reversed, ...autoLayout } = layout;

  // Link children to their counterpart in the wide measurement by index; both
  // trees come from the same DOM and so have the same order.
  const paired = (node.children ?? []).map((child, index) => ({
    child,
    wide: wideNode?.children?.[index],
  }));

  // Inner width of this element: the rect minus padding and borders.
  const contentWidth =
    node.rect.width -
    px(styles.paddingLeft) -
    px(styles.paddingRight) -
    px(styles.borderLeftWidth) -
    px(styles.borderRightWidth);
  const children = reversed ? [...paired].reverse() : paired;

  // The last child that flows along; an absolute child is outside the row.
  const lastInFlowIndex = children.reduce(
    (last, { child }, index) =>
      child.styles?.position === 'absolute' ||
      child.styles?.position === 'fixed'
        ? last
        : index,
    -1
  );

  // A text field with a value or placeholder in it. The text layer hugs and
  // thereby runs outside the field as soon as it is too long, exactly as in the
  // browser, where the field clips the text and does not grow along. That clipping
  // is done by `clipsContent`. A textarea does not do this: there the text wraps
  // and grows downward, so it keeps FILL and aligns at the top.
  const fieldText =
    node.tag !== 'textarea' && children.some(({ child }) => isFieldText(child));

  const figmaNode = {
    type: 'FRAME',
    name: node.classes[0] ?? node.tag,
    width: node.rect.width,
    height: node.rect.height,
    x: node.rect.x,
    y: node.rect.y,
    ...autoLayout,
    // Text in a field is vertically centered and left-aligned, as the browser
    // places it. In a vertical auto layout that is the main axis for
    // centering and the cross axis for left.
    ...(fieldText && autoLayout.layoutMode === 'VERTICAL'
      ? { primaryAxisAlignItems: 'CENTER', counterAxisAlignItems: 'MIN' }
      : {}),
    ...minimumSizesFrom(styles, autoLayout),
    ...maxWidthFrom(styles, node.tokens),
    ...cornerRadiusFrom(styles, node.rect),
    fills: paintFrom(styles.backgroundColor),
    ...(strokes ?? {}),
    ...(shadow.effects && { effects: shadow.effects }),
    ...(shadow.effectStyle && { effectStyle: shadow.effectStyle }),
    opacity: Number(styles.opacity) === 1 ? undefined : Number(styles.opacity),
    clipsContent: fieldText || styles.overflow === 'hidden',
    children: children.map(({ child, wide }, index) => {
      const childLabel = `${pathLabel} > ${child.classes?.[0] ?? child.kind ?? child.tag ?? index}`;
      const converted = convertNode(
        child,
        wide,
        warnings,
        childLabel,
        bindings
      );
      if (converted.type === 'TEXT') {
        // A bare text node inherits the typography of the element it sits in,
        // so also its tokens. That way spec and binding point to the same
        // value. The placeholder of a text field is the exception: it
        // has its own style and tokens, from `::placeholder`.
        //
        // An element that collapses into text keeps its own tokens. The label
        // of DateInputGroup points to `form-field-label/*`; taking over those of its
        // parent yielded the generic `text/*` there.
        // An `<option>` is the exception: the browser draws a closed
        // `<select>` with the style of the field itself, not with the UA style of
        // the option. The parent's tokens are the right ones there.
        const collapsed = child.kind !== 'text' && child.tag !== 'option';
        const textStyles = child.textStyles ?? (collapsed ? null : styles);
        const textTokens =
          child.textTokens ?? (collapsed ? child.tokens : node.tokens);
        if (textStyles) {
          Object.assign(
            converted,
            textStyleFrom(textStyles, textTokens, bindings?.index)
          );
        }
        converted.name = TEXT_LAYER_NAME;
        converted.boundVariables = bindVariables(
          converted,
          textTokens,
          bindings
        );
      }
      // `align-self` on the child takes precedence over `align-items` of the parent. A
      // child that centers itself therefore does not stretch, not even in a parent
      // that stretches; see `selfAlignment` below.
      if (
        ownAlignment(child)
          ? child.styles.alignSelf === 'stretch'
          : stretchChildren
      ) {
        converted.layoutAlign = 'STRETCH';
      }
      applyChildPlacement(
        converted,
        child,
        autoLayout,
        warnings,
        childLabel,
        contentWidth
      );
      if (
        converted.type === 'TEXT' &&
        index === lastInFlowIndex &&
        fillsRemainingRow(styles, autoLayout)
      ) {
        converted.layoutSizingHorizontal = 'FILL';
      }
      // Bare text in a block wraps at the width of that block.
      if (
        child.kind === 'text' &&
        !child.rect &&
        styles.display === 'block' &&
        autoLayout.layoutMode === 'VERTICAL'
      ) {
        converted.layoutSizingHorizontal = 'FILL';
      }
      if (shrinksInRow(converted, child, autoLayout, styles)) {
        converted.layoutSizingHorizontal = 'HUG';
        // Figma has no FILL in a parent that hugs. If text is all there is, it
        // hugs along: the current item of BreadcrumbNavigation.
        const [only, ...rest] = converted.children ?? [];
        if (only?.type === 'TEXT' && !rest.length) {
          only.layoutSizingHorizontal = 'HUG';
        }
      }
      // The text in a field hugs: text that is too long runs out of the field instead
      // of wrapping. The field clips it, see `clipsContent` above.
      if (fieldText && isFieldText(child)) {
        converted.layoutSizingHorizontal = 'HUG';
      }
      // A subtree that is another component becomes an instance of it.
      // Only here, now that the measured layer has its place in this parent: that place
      // goes along to the instance. See instances.js.
      const block = bindings?.instances
        ? blockOf(child, bindings.instances.own)
        : null;
      if (block) {
        return bindings.instances.resolve(block, converted, child, childLabel);
      }
      return converted;
    }),
  };

  selfAlignment(figmaNode, children, stretchChildren, warnings, pathLabel);

  if (root && hasRoundedCorners(figmaNode) && childrenWithin(node)) {
    figmaNode.clipsContent = true;
  }

  // Figma only uses the spread of a shadow on a frame if that frame
  // clips its content; otherwise the field is greyed out at 0. The border of an empty
  // text field (`inset 0 0 0 3px`) therefore disappeared completely, as did the
  // highlight layer of Drawer. If it cannot be done without cutting something off,
  // `checkSpreadClip` reports it, on the finished tree.
  const spreads = (figmaNode.effects ?? []).some((effect) => effect.spread);
  if (spreads && !figmaNode.clipsContent && childrenWithin(node)) {
    figmaNode.clipsContent = true;
  }

  // Figma can only HUG on a node with its own layoutMode; without
  // auto layout there is nothing to hug and the API refuses it.
  const hasAutoLayout =
    autoLayout.layoutMode && autoLayout.layoutMode !== 'NONE';

  // HUG makes Figma recompute the size from the content, and so throws away the
  // measured size. That is exactly the intent for a button or an
  // alert, which must grow with its text, but wrong as soon as the CSS fixes the size
  // itself. Two cases where that is so:
  //
  //  - the CSS sets a `width` or `height` (`.dsn-checkbox` is 24x24 via
  //    `--dsn-checkbox-size`);
  //  - the node is absolutely positioned, and so takes its size from its
  //    insets and not from its content.
  //
  // Checkbox broke on both. The control hugged to the 16px check mark
  // instead of keeping the 24, and the root hugged to nothing, because an
  // absolute child does not count towards its parent's size in Figma.
  //
  // The root of a variant does not count as absolute. In Figma it is the
  // component itself, and there is nothing its insets apply against. SkipLink is
  // only absolute to move itself off screen; its size simply comes from
  // its text.
  const absolute = styles.position === 'absolute' && !root;
  // `fit-content`, `max-content` and `min-content` are not a size but an
  // instruction to shrink around the content, so the opposite of fixed. A
  // CheckboxOption is `width: fit-content`, and so ended up at a fixed
  // 69px in a CheckboxGroup, where a long label then wrapped in a narrow
  // column.
  const fixedWidth = absolute || declaresSize(node.tokens?.width);
  // A textarea takes its height from `rows`, not from its content: with one
  // line of text in it HUG would make it shrink.
  const fixedHeight =
    absolute ||
    declaresSize(node.tokens?.height) ||
    node.tag === 'textarea' ||
    // A box with an aspect ratio is taller than what is in it. Figma keeps the
    // measured height; the ratio itself has no counterpart in auto layout.
    /\d/.test(styles.aspectRatio ?? '');

  // Shrinks around its content: `inline-block` just like `inline-flex`, and an
  // absolutely positioned root without its own width as well. For the latter,
  // looking at `display` does not work: the browser computes `inline-block` on an
  // absolute element to `block`.
  const positioned =
    styles.position === 'absolute' || styles.position === 'fixed';
  const shrinkWraps =
    styles.display === 'inline-flex' ||
    styles.display === 'inline-block' ||
    (root && positioned);

  // HUG with nothing to hug collapses to 0. A DotBadge is an empty
  // dot, and the wrapper of Popover only has an absolute child.
  const canHug = hasAutoLayout && lastInFlowIndex >= 0;

  figmaNode.layoutSizingHorizontal =
    canHug && shrinkWraps && !fixedWidth ? 'HUG' : 'FIXED';
  figmaNode.layoutSizingVertical = canHug && !fixedHeight ? 'HUG' : 'FIXED';

  // `flex-grow` in a column is FILL in the height in Figma: the child takes the
  // height that is left. The body of Drawer is `flex: 1` between a header and
  // a footer in a drawer of fixed height. Only in a parent with a
  // fixed height: in a parent that hugs there is no height left, and then the
  // child stays on HUG. That way the body of ModalDialog, also `flex: 1 1 auto`,
  // keeps its HUG.
  if (
    figmaNode.layoutMode === 'VERTICAL' &&
    figmaNode.layoutSizingVertical === 'FIXED'
  ) {
    children.forEach(({ child }, index) => {
      const converted = figmaNode.children[index];
      const outOfFlow =
        child.styles?.position === 'absolute' ||
        child.styles?.position === 'fixed';
      if (
        converted &&
        !outOfFlow &&
        Number.parseFloat(child.styles?.flexGrow) > 0
      ) {
        converted.layoutSizingVertical = 'FILL';
      }
    });
  }

  // Only once the children are converted can we see which grid rows are filled,
  // and can a subgrid row get the tracks of its parent.
  if (figmaNode.layoutMode === 'GRID') {
    resolveSubgrid(figmaNode);
    trimEmptyTrailingRows(figmaNode);
  }

  // And whether the children carry their own cell. If no child does, while
  // they do have a span, it is auto-placement and Figma must place them
  // itself; with MANUAL every child would end up in cell 1.
  if (figmaNode.layoutMode === 'GRID') {
    const children = figmaNode.children ?? [];
    const anchored = children.some(
      (child) => child.gridColumnAnchorIndex !== undefined
    );
    const spanned = children.some(
      (child) => child.gridColumnSpan !== undefined
    );
    // `ROW_AUTO_FLOW` is what Figma knows; the API only accepts 'MANUAL' and
    // 'ROW_AUTO_FLOW'. It means the same as `grid-auto-flow: row`.
    if (!anchored && spanned) {
      figmaNode.gridItemsPositioning = 'ROW_AUTO_FLOW';
    }
  }

  const rotation = rotationFrom(styles.transform, warnings, pathLabel);
  if (rotation) figmaNode.rotation = rotation;

  // Last: the bindings are verified against the values that
  // ended up in the spec above.
  figmaNode.boundVariables = bindVariables(figmaNode, node.tokens, bindings);

  // The picture of an `<img>` becomes an image fill, which a designer replaces
  // with their own picture. `object-fit` is the scale mode of that fill.
  if (node.image) {
    figmaNode.fills = [
      {
        type: 'IMAGE',
        scaleMode: styles.objectFit === 'contain' ? 'FIT' : 'FILL',
        image: node.image,
      },
    ];
  }

  if (node.contentSlot) {
    return withContentSlot(figmaNode, node.contentSlot, root, pathLabel);
  }
  return figmaNode;
}

/**
 * Puts the children of a frame in a Figma slot (`data-figma-children`).
 *
 * A slot lets a designer add and remove items or options in an
 * instance themselves, without detaching. Measured in Figma (issue #450):
 *
 * - the root of a component cannot itself be a slot;
 * - a slot can carry auto layout, but not a grid;
 * - an instance in a slot cannot be exposed;
 * - what a designer put in a slot only survives a second import
 *   if the slot itself stays.
 *
 * Hence two forms. If the marker is on the root (a list, a group),
 * a frame `slot` is added inside the root with the direction and the
 * gap of the root, including the binding; the root keeps its padding.
 * If it is on a child of the root (the footer of ModalDialog), that
 * child becomes the slot, with its own padding and border. Deeper down the element
 * itself becomes the slot, like the navigation of PageHeader; the plugin keeps it the same way
 * on a re-import (see `resetVariant`).
 */
export function withContentSlot(frame, name, root, label) {
  if (frame.layoutMode === 'GRID') {
    throw new Error(
      `${label}: data-figma-children op een grid. Een slot kan in Figma geen grid zijn.`
    );
  }
  if (!frame.layoutMode || frame.layoutMode === 'NONE') {
    throw new Error(
      `${label}: data-figma-children op een element zonder auto layout. Een slot moet zijn items zelf onder of naast elkaar zetten.`
    );
  }

  // Figma refuses an exposed instance in a slot, also deeper inside (the
  // buttons in the ActionGroup of the footer of ModalDialog).
  const notExposed = (node) =>
    node.type === 'INSTANCE'
      ? { ...node, exposed: false }
      : node.children
        ? { ...node, children: node.children.map(notExposed) }
        : node;
  const children = (frame.children ?? []).map(notExposed);

  if (!root) return { ...frame, type: 'SLOT', name, children };

  const {
    itemSpacing: spacingBinding,
    counterAxisSpacing: crossBinding,
    ...rootBindings
  } = frame.boundVariables ?? {};
  const slotBindings = {
    ...(spacingBinding ? { itemSpacing: spacingBinding } : {}),
    ...(crossBinding ? { counterAxisSpacing: crossBinding } : {}),
  };

  const slot = {
    type: 'SLOT',
    name,
    width: frame.width - (frame.paddingLeft ?? 0) - (frame.paddingRight ?? 0),
    height: frame.height - (frame.paddingTop ?? 0) - (frame.paddingBottom ?? 0),
    x: frame.paddingLeft ?? 0,
    y: frame.paddingTop ?? 0,
    layoutMode: frame.layoutMode,
    layoutWrap: frame.layoutWrap,
    itemSpacing: frame.itemSpacing,
    ...(frame.layoutWrap === 'WRAP'
      ? { counterAxisSpacing: frame.counterAxisSpacing }
      : {}),
    itemReverseZIndex: false,
    paddingTop: 0,
    paddingRight: 0,
    paddingBottom: 0,
    paddingLeft: 0,
    primaryAxisAlignItems: frame.primaryAxisAlignItems,
    counterAxisAlignItems: frame.counterAxisAlignItems,
    cornerRadius: 0,
    fills: [],
    clipsContent: false,
    children,
    layoutSizingHorizontal: 'FILL',
    layoutSizingVertical: 'HUG',
    ...(Object.keys(slotBindings).length
      ? { boundVariables: slotBindings }
      : {}),
  };

  // The wrapping and the gaps are now in the slot; the root has one child.
  const rootFrame = { ...frame };
  delete rootFrame.counterAxisSpacing;
  return {
    ...rootFrame,
    layoutWrap: 'NO_WRAP',
    itemSpacing: 0,
    boundVariables: Object.keys(rootBindings).length ? rootBindings : undefined,
    children: [slot],
  };
}

/**
 * The visually-hidden technique: absolute, and clipped away with `clip-path`. That is how
 * `dsn-visually-hidden` and the label of an icon-only Button hide their
 * text. `dsn-visually-hidden` itself is already skipped by the extraction; this catches the
 * places where the same technique sits on a class of its own.
 */
function isVisuallyHidden(styles) {
  return (
    styles.position === 'absolute' &&
    /^inset\(50%\)$/.test(styles.clipPath ?? '')
  );
}

/**
 * A flex item in a row shrinks around its content in CSS.
 *
 * A child of `display: flex; flex-direction: row` without its own width and
 * without `flex-grow` is exactly as wide as its content (`flex-basis: auto`).
 * In Figma that is HUG. Without this rule only `inline-flex` or
 * `inline-block` got HUG, and an item of BreadcrumbNavigation (a
 * `display: flex` `<li>` in an `<ol>` that is a row) sat at a fixed 61.8px.
 *
 * Only if the measured width really is the width of the content. An item
 * squeezed narrower by `flex-shrink`, or text that wraps, would
 * become wider in Figma with HUG than in the browser.
 */
function shrinksInRow(converted, child, parentLayout, parentStyles) {
  if (parentLayout.layoutMode !== 'HORIZONTAL') return false;
  // Only a real flex row. A table row also becomes HORIZONTAL in Figma,
  // but there the table algorithm distributes the width, not the content.
  if (!/flex/.test(parentStyles?.display ?? '')) return false;
  if (
    converted.type !== 'FRAME' ||
    converted.layoutSizingHorizontal !== 'FIXED'
  ) {
    return false;
  }
  if (!converted.layoutMode || converted.layoutMode === 'NONE') return false;
  if (converted.layoutPositioning === 'ABSOLUTE') return false;
  const styles = child.styles ?? {};
  if (Number.parseFloat(styles.flexGrow) > 0) return false;
  if (declaresSize(child.tokens?.width)) return false;

  // The width of the content from the measurement: elements with their `rect`, text
  // with its `textRect`. What is out of flow does not count.
  const widths = (child.children ?? [])
    .filter((item) =>
      item.kind === 'text'
        ? Boolean(item.textRect)
        : item.rect &&
          !/^(absolute|fixed)$/.test(item.styles?.position ?? '') &&
          !isVisuallyHidden(item.styles ?? {})
    )
    .map((item) => (item.kind === 'text' ? item.textRect : item.rect).width);
  if (!widths.length) return false;
  const content =
    converted.layoutMode === 'HORIZONTAL'
      ? widths.reduce((total, width) => total + width, 0) +
        (converted.itemSpacing ?? 0) * (widths.length - 1)
      : Math.max(...widths);
  const hugged =
    content + (converted.paddingLeft ?? 0) + (converted.paddingRight ?? 0);
  return Math.abs(hugged - converted.width) < 1;
}

/** Wrapper so convertNode does not need to know the shape of the bindings object. */
export function bindVariables(spec, tokens, bindings) {
  if (!bindings?.index) return undefined;
  return bindingsFor(spec, tokens, bindings.index, bindings.report);
}
