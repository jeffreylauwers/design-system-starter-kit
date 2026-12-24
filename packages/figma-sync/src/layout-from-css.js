/**
 * Flexbox, grid and block layout from the computed styles, translated to auto
 * layout in Figma: direction, gap, padding, alignment, tracks and the
 * minimum and maximum sizes.
 *
 * The core of the translation is flexbox -> auto layout. `display: flex` with gap,
 * padding and alignment contains exactly the information Figma needs to
 * let a frame scale along.
 */

import { px } from './values.js';

const PRIMARY_AXIS_ALIGN = {
  'flex-start': 'MIN',
  start: 'MIN',
  center: 'CENTER',
  'flex-end': 'MAX',
  end: 'MAX',
  'space-between': 'SPACE_BETWEEN',
};

const COUNTER_AXIS_ALIGN = {
  'flex-start': 'MIN',
  start: 'MIN',
  center: 'CENTER',
  'flex-end': 'MAX',
  end: 'MAX',
  baseline: 'BASELINE',
  // Figma has no STRETCH on the counter axis of the parent; that is set on the
  // child via layoutAlign. See stretchChildren further down.
  stretch: 'MIN',
};

/** Does this child have its own `align-self`, separate from its parent? */
export const ownAlignment = (child) => {
  const value = child.styles?.alignSelf;
  return Boolean(value) && value !== 'auto' && value !== 'normal';
};

/**
 * A child with its own `align-self` in a parent that stretches.
 *
 * Figma has no `align-self`: the alignment on the cross axis is on the parent,
 * and a child can only stretch (`layoutAlign: STRETCH`) or follow the parent.
 * In a parent that stretches that alignment is MIN, because the children
 * stretch anyway. If one child centres itself, like the expand button of MenuLink,
 * the parent gets that alignment: the other children still stretch, and
 * the one child follows the parent. If children want to go different ways,
 * that cannot be done in Figma and the parent stays as it is.
 */
export function selfAlignment(
  figmaNode,
  children,
  stretchChildren,
  warnings,
  label
) {
  if (!stretchChildren) return;
  const wanted = new Set(
    children
      .map(({ child }) => child)
      .filter(
        (child) =>
          ownAlignment(child) &&
          child.styles.alignSelf !== 'stretch' &&
          child.styles.position !== 'absolute' &&
          child.styles.position !== 'fixed'
      )
      .map((child) => COUNTER_AXIS_ALIGN[child.styles.alignSelf] ?? 'MIN')
  );
  if (wanted.size === 1) {
    figmaNode.counterAxisAlignItems = [...wanted][0];
  } else if (wanted.size > 1) {
    warnings.push(
      `${label}: kinderen met verschillende align-self (${[...wanted].join(', ')}); Figma kent maar één uitlijning per ouder, dus die blijft MIN`
    );
  }
}

// =============================================================================
// NODE CONVERSION
// =============================================================================

/**
 * Counts the tracks in a computed grid template.
 * The browser resolves `1fr` to pixels, so the tracks come out as
 * pixel values: `"32px 500px"`.
 */
function trackSizes(template) {
  if (!template || template === 'none') return [];
  return template
    .split(/\s+/)
    .map((track) => Number.parseFloat(track))
    .filter((track) => Number.isFinite(track));
}

/** The largest weight a track may get before the ratio counts as unreadable. */
const MAX_TRACK_WEIGHT = 12;

/**
 * How the growing tracks share the extra space, as whole numbers.
 *
 * `1fr 1fr` grows equally and becomes 1 : 1. The key column of DataList is
 * `30%` next to a `1fr`: of every extra pixel it takes 0.3 and the value 0.7,
 * so 3 : 7. Without this both got weight 1 and the value started halfway.
 */
function wholeRatio(growth) {
  const growing = growth.filter((value) => value > 0);
  if (!growing.length) return growth;
  const smallest = Math.min(...growing);
  for (let factor = 1; factor <= MAX_TRACK_WEIGHT; factor += 1) {
    const scaled = growth.map((value) => (value / smallest) * factor);
    const whole = scaled.map(Math.round);
    if (
      Math.max(...whole) <= MAX_TRACK_WEIGHT &&
      scaled.every((value, index) => Math.abs(value - whole[index]) < 0.05)
    ) {
      return whole;
    }
  }
  return growth.map((value) => (value > 0 ? 1 : 0));
}

/**
 * Determines per track whether it is fixed or flexible.
 *
 * The browser resolves `1fr` to pixels before we can measure, so from a single
 * measurement `fr` cannot be told apart from a fixed size. By also measuring the same
 * component in a wider container it does become visible:
 * a track that grows was flexible, a track that stays the same was fixed.
 */
function trackSizesFrom(template, wideTemplate, fallbackType = 'FIXED') {
  const sizes = trackSizes(template);
  const wide = trackSizes(wideTemplate ?? '');
  const growth = sizes.map((value, index) =>
    wide.length === sizes.length && wide[index] - value > 0.5
      ? wide[index] - value
      : 0
  );
  const weights = wholeRatio(growth);

  return sizes.map((value, index) => {
    // Figma's FLEX value corresponds to the fr unit in CSS.
    if (growth[index]) return { type: 'FLEX', value: weights[index] };
    return fallbackType === 'HUG' ? { type: 'HUG' } : { type: 'FIXED', value };
  });
}

/**
 * CSS Grid to Figma's GRID auto layout.
 *
 * Since 2025 Figma has a grid layout mode with explicit placement per child.
 * That fits a grid with explicit `grid-column` / `grid-row`, like Alert.
 */
function gridLayoutFrom(styles, wideStyles, warnings, pathLabel) {
  // Figma has no subgrid. A row that takes over its columns from the list
  // (`grid-template-columns: subgrid`, like the row of DataList in the
  // wide view) does not return pixel sizes from the browser but the word
  // `subgrid`, and nothing can be read from that. The layer is therefore marked
  // and the parent puts its own tracks on it once those are known; see
  // `resolveSubgrid`.
  const subgridColumns = /^subgrid\b/.test(styles.gridTemplateColumns ?? '');

  const columns = subgridColumns
    ? []
    : trackSizesFrom(
        styles.gridTemplateColumns,
        wideStyles?.gridTemplateColumns
      );
  // Rows in CSS Grid are `auto` by default, so content-driven. That cannot be seen
  // from the computed value (which is always a pixel size), but
  // a fixed row height would mean the component does not grow when
  // text wraps. HUG is therefore the right default.
  const rows = trackSizesFrom(
    styles.gridTemplateRows,
    wideStyles?.gridTemplateRows,
    'HUG'
  );

  if (!subgridColumns && columns.length > 1 && !wideStyles) {
    warnings.push(
      `${pathLabel}: geen tweede meting beschikbaar, alle grid-tracks zijn vast; controleer in Figma welke flexibel moet zijn`
    );
  }

  return {
    layoutMode: 'GRID',
    gridColumnCount: Math.max(columns.length, 1),
    gridRowCount: Math.max(rows.length, 1),
    gridColumnGap: px(styles.columnGap ?? styles.gap),
    gridRowGap: px(styles.rowGap ?? styles.gap),
    // Mind the names: gridAutoTracks is something else (adding rows
    // automatically). The sizes of the tracks themselves belong here.
    gridColumnSizes: columns,
    gridRowSizes: rows,
    ...(subgridColumns ? { subgridColumns: true } : {}),
    // The children carry their own cell, so Figma must not place them itself.
    gridItemsPositioning: 'MANUAL',
    paddingTop: px(styles.paddingTop),
    paddingRight: px(styles.paddingRight),
    paddingBottom: px(styles.paddingBottom),
    paddingLeft: px(styles.paddingLeft),
    stretchChildren: false,
    reversed: false,
  };
}

/**
 * A grid of one row, with one child per column, as horizontal auto layout.
 *
 * In CSS such a grid is a row with columns of `auto` and `fr`: the bar of
 * PageHeader (`1fr auto 1fr`, the logo in the middle) and the compact layout
 * (`auto 1fr auto`). In Figma that can be done with auto layout, and that is
 * handier there than a grid: an `fr` column becomes FILL, an `auto` column
 * hugs its content, and the children are aligned on their cross axis as
 * `align-items` says. In a Figma grid they sit at the top of their cell.
 *
 * Only if that changes nothing: no child with its own cell or span, and the
 * `fr` columns equally wide. Figma divides the space equally over FILL children
 * and has no `2fr`.
 */
function rowGridLayoutFrom(node, styles, wideStyles) {
  if (/^subgrid\b/.test(styles.gridTemplateColumns ?? '')) return null;
  if (trackSizes(styles.gridTemplateRows ?? '').length > 1) return null;

  const columns =
    authoredTracks(node.tokens?.['grid-template-columns']?.value) ??
    trackSizesFrom(styles.gridTemplateColumns, wideStyles?.gridTemplateColumns);
  const children = (node.children ?? []).filter(
    (child) =>
      child.styles &&
      child.styles.position !== 'absolute' &&
      child.styles.position !== 'fixed'
  );
  // Fewer children than columns is possible if the empty columns at the end are `auto`:
  // such a column is 0 wide, and in CSS only its gap remains.
  // That is added to the padding at the end. That way a File without an action
  // stays the same row as a File with one.
  if (!children.length || children.length > columns.length) return null;
  const empty = columns.slice(children.length);
  if (empty.some((track) => track.type === 'FLEX')) return null;
  if (
    children.some(
      (child) =>
        child.styles.gridColumnStart !== 'auto' ||
        child.styles.gridRowStart !== 'auto'
    )
  ) {
    return null;
  }
  if (!columns.some((track) => track.type === 'FLEX')) return null;

  const flexWidths = children
    .filter((_, index) => columns[index].type === 'FLEX')
    .map((child) => child.rect.width);
  if (Math.max(...flexWidths) - Math.min(...flexWidths) > STACK_TOLERANCE) {
    return null;
  }

  children.forEach((child, index) => {
    child.gridTrack = columns[index].type;
  });

  const stretch =
    styles.alignItems === 'normal' || styles.alignItems === 'stretch';
  const gap = px(styles.columnGap ?? styles.gap, 0);
  const padding = paddingFrom(styles);
  if (empty.length) padding.paddingRight += gap * empty.length;
  return {
    layoutMode: 'HORIZONTAL',
    layoutWrap: 'NO_WRAP',
    itemSpacing: gap,
    itemReverseZIndex: false,
    ...padding,
    primaryAxisAlignItems: 'MIN',
    counterAxisAlignItems: COUNTER_AXIS_ALIGN[styles.alignItems] ?? 'MIN',
    stretchChildren: stretch,
    reversed: false,
  };
}

/**
 * The columns as the CSS writes them: `auto 1fr auto`. Only a list of
 * plain sizes; with `repeat()`, `minmax()` or a `var()` what gets rendered cannot be
 * read from the text, and the measurement applies.
 */
function authoredTracks(template) {
  if (!template || !/^[\w\s.%-]+$/.test(template.trim())) return null;
  const tracks = template.trim().split(/\s+/);
  const fractions = tracks.filter((track) => /^[\d.]+fr$/.test(track));
  if (new Set(fractions).size > 1) return null;
  return tracks.map((track) =>
    /fr$/.test(track) ? { type: 'FLEX', value: 1 } : { type: 'HUG' }
  );
}

/** The four paddings as Figma expects them. */
function paddingFrom(styles) {
  return {
    paddingTop: px(styles.paddingTop),
    paddingRight: px(styles.paddingRight),
    paddingBottom: px(styles.paddingBottom),
    paddingLeft: px(styles.paddingLeft),
  };
}

/** How much two measured values may differ and still be called "equal". */
const STACK_TOLERANCE = 0.5;

/**
 * Puts an element without flex or grid on vertical auto layout anyway, if that
 * demonstrably shifts nothing.
 *
 * Figma only has padding, `minWidth` and `minHeight` on an auto layout
 * frame. An element that is simply a block in CSS (an `<input>`, an `<ol>`,
 * the footer of a Card) therefore lost all its spacing bindings: the size
 * was visually right, because it is measured, but the token behind it was gone. That was
 * by far the largest item in the bindings report.
 *
 * Promoting is only allowed if the placement does not change, and that can be
 * proven in two cases:
 *
 * 1. **No children.** There is nothing to arrange. Every form field falls
 *    under this, and that is exactly where most spacing tokens are.
 * 2. **Children that are already stacked, with the same gap each time.**
 *    That is what vertical auto layout does too. If they overlap, sit side by
 *    side, or the gaps differ, Figma would move them and the
 *    frame stays without auto layout.
 *
 * Absolutely positioned children rule out promotion: they are out of
 * flow, so nothing about the rest can be derived from their rectangle.
 */
function blockLayoutFrom(node, styles, warnings, pathLabel) {
  const base = {
    layoutWrap: 'NO_WRAP',
    itemReverseZIndex: false,
    ...paddingFrom(styles),
    primaryAxisAlignItems: 'MIN',
    counterAxisAlignItems: 'MIN',
    stretchChildren: false,
    reversed: false,
  };

  const children = node.children ?? [];
  // Without children there is nothing to arrange, so the direction does not matter.
  if (!children.length) {
    return { ...base, layoutMode: 'VERTICAL', itemSpacing: 0 };
  }

  // Only text, with padding around it: a table cell. The text is one line box,
  // so there is nothing to arrange either.
  if (children.length === 1 && children[0].kind === 'text') {
    return { ...base, layoutMode: 'VERTICAL', itemSpacing: 0 };
  }

  if (children.some((child) => child.styles?.position === 'absolute')) {
    return null;
  }
  if (children.some((child) => !child.rect)) return null;

  const spacing = stackSpacing(children, 'vertical');
  const layoutMode = spacing !== null ? 'VERTICAL' : 'HORIZONTAL';
  const gap = spacing ?? stackSpacing(children, 'horizontal');
  if (gap === null) return null;

  // The space between blocks comes from the margins of the children, not from a
  // `gap`, and the binder only reads gaps. So the value is right but is bound
  // to nothing. Report instead of staying silent: a silent loss cannot be found in the
  // bindings report.
  if (gap > 0) {
    warnings.push(
      `${pathLabel}: de ruimte van ${gap}px tussen de kinderen komt uit hun marges en niet uit een gap, dus itemSpacing houdt een vaste waarde`
    );
  }

  return {
    ...base,
    layoutMode,
    itemSpacing: gap,
    ...(layoutMode === 'VERTICAL' && centersChildren(node, styles)
      ? { counterAxisAlignItems: 'CENTER' }
      : {}),
  };
}

/**
 * Are all children of this block horizontally centred?
 *
 * That is how CSS centres a block with a maximum width: `margin-inline: auto`,
 * like the inner of the masthead and the navbar of PageHeader. In Figma that is
 * the alignment CENTER on the parent. A child that fills the whole width is
 * also centred; at least one child must really have space beside it.
 */
function centersChildren(node, styles) {
  const left =
    node.rect.x + px(styles.borderLeftWidth, 0) + px(styles.paddingLeft, 0);
  const right =
    node.rect.x +
    node.rect.width -
    px(styles.borderRightWidth, 0) -
    px(styles.paddingRight, 0);
  let indented = false;
  for (const child of node.children ?? []) {
    if (!child.rect) continue;
    const before = child.rect.x - left;
    const after = right - (child.rect.x + child.rect.width);
    if (Math.abs(before - after) > 1) return false;
    if (before > 1) indented = true;
    // A child the CSS centres with `margin-inline: auto`, even if it
    // fills the whole parent at this width: in Figma a designer can make the
    // variant wider, and then it should stay in the middle.
    if (maxWidthFrom(child.styles ?? {}, child.tokens).maxWidth) {
      indented = true;
    }
  }
  return indented;
}

/**
 * The gap if the children are lined up in this direction, or `null`
 * if they are not.
 *
 * Lined up means: each following child starts after the previous one, they
 * do not overlap, and the gaps are always the same size. That is exactly what
 * auto layout does too, so then promoting shifts nothing.
 *
 * Two directions, because a table row puts its cells side by side while an
 * `<ol>` stacks its items. Without the horizontal variant
 * every `<tr>` lost its padding bindings, because Figma only has padding on an
 * auto layout frame.
 */
function stackSpacing(children, direction) {
  const vertical = direction === 'vertical';
  const start = (child) => (vertical ? child.rect.y : child.rect.x);
  const size = (child) => (vertical ? child.rect.height : child.rect.width);

  const gaps = [];
  for (const [index, child] of children.entries()) {
    if (index === 0) continue;
    const previous = children[index - 1];

    const gap = start(child) - (start(previous) + size(previous));
    // Negatief betekent overlap; gelijke start betekent bovenop elkaar.
    if (gap < -STACK_TOLERANCE) return null;
    if (Math.abs(start(child) - start(previous)) < STACK_TOLERANCE) return null;
    gaps.push(Math.max(gap, 0));
  }

  const spacing = gaps[0] ?? 0;
  if (gaps.some((value) => Math.abs(value - spacing) > STACK_TOLERANCE)) {
    return null;
  }
  return spacing;
}

/** Builds the auto layout properties from the flexbox computed styles. */
export function autoLayoutFrom(node, styles, wideStyles, warnings, pathLabel) {
  if (styles.display === 'grid' || styles.display === 'inline-grid') {
    // A grid without columns and with one row stacks its children,
    // just like a block. The search panel of PageHeader is such a grid, only
    // for the expand animation (`grid-template-rows: 0fr` to `1fr`).
    const noColumns =
      !(node.tokens?.['grid-template-columns']?.value ?? '').trim() ||
      /^none$/.test(node.tokens?.['grid-template-columns']?.value?.trim());
    if (
      noColumns &&
      trackSizes(styles.gridTemplateRows ?? '').length <= 1 &&
      (node.children ?? []).filter((child) => child.styles).length <= 1
    ) {
      const block = blockLayoutFrom(node, styles, warnings, pathLabel);
      if (block) return block;
    }
    return (
      rowGridLayoutFrom(node, styles, wideStyles) ??
      gridLayoutFrom(styles, wideStyles, warnings, pathLabel)
    );
  }

  const isFlex = styles.display === 'flex' || styles.display === 'inline-flex';
  if (!isFlex) {
    return (
      blockLayoutFrom(node, styles, warnings, pathLabel) ?? {
        layoutMode: 'NONE',
      }
    );
  }

  const vertical = styles.flexDirection.startsWith('column');
  const reversed = styles.flexDirection.endsWith('-reverse');
  if (reversed) {
    warnings.push(
      `${pathLabel}: ${styles.flexDirection} kent Figma niet, kinderen zijn in omgekeerde volgorde gezet`
    );
  }
  if (styles.flexWrap === 'wrap') {
    warnings.push(`${pathLabel}: flex-wrap:wrap wordt layoutWrap WRAP`);
  }

  const gap = px(
    vertical ? (styles.rowGap ?? styles.gap) : (styles.columnGap ?? styles.gap),
    0
  );

  // When wrapping there is a second gap, between the rows (or columns). Figma
  // calls it counterAxisSpacing; without wrapping it does not exist.
  const wraps = styles.flexWrap === 'wrap';
  const crossGap = wraps
    ? px(
        vertical
          ? (styles.columnGap ?? styles.gap)
          : (styles.rowGap ?? styles.gap),
        0
      )
    : undefined;

  return {
    layoutMode: vertical ? 'VERTICAL' : 'HORIZONTAL',
    layoutWrap: wraps ? 'WRAP' : 'NO_WRAP',
    itemSpacing: gap,
    ...(wraps ? { counterAxisSpacing: crossGap } : {}),
    itemReverseZIndex: false,
    ...paddingFrom(styles),
    primaryAxisAlignItems: PRIMARY_AXIS_ALIGN[styles.justifyContent] ?? 'MIN',
    counterAxisAlignItems: COUNTER_AXIS_ALIGN[styles.alignItems] ?? 'MIN',
    // Children get layoutAlign STRETCH if the parent stretches them.
    stretchChildren: styles.alignItems === 'stretch',
    reversed,
  };
}

/**
 * Minimum sizes from the CSS.
 *
 * Without these a `min-block-size` is silently thrown away: the frame is HUG in Figma,
 * so it recomputes the height from content plus padding and comes out lower
 * than the browser. For Button that is the difference between 42px and the
 * 48px touch target from WCAG 2.5.5.
 *
 * Only a pixel size counts: `auto` is the default for a flex item, and a
 * percentage is layout behaviour in Figma and not a size.
 */
export function minimumSizesFrom(styles, layout) {
  // In Figma minWidth and minHeight only exist on an auto layout frame.
  if (!layout.layoutMode || layout.layoutMode === 'NONE') return {};

  const pixels = (value) =>
    /^-?[\d.]+px$/.test(String(value).trim()) && px(value) > 0
      ? px(value)
      : undefined;

  return {
    minWidth: pixels(styles.minWidth),
    minHeight: pixels(styles.minHeight),
  };
}

/**
 * The maximum width of a block that CSS centres.
 *
 * `max-inline-size: var(--dsn-page-max-inline-size); margin-inline: auto` is
 * how the inner of PageHeader and PageFooter stays 1200px wide on a wide page
 * and is centred, and fills the whole width on a narrow page.
 * In Figma that is a child on FILL with a `maxWidth`, in a parent that
 * centres; see the placement and `centersChildren`. The `maxWidth` is bound to
 * the token.
 *
 * Only with `margin-inline: auto`, as the CSS writes it: a
 * form field also has a maximum width, but sits on the left and does not fill
 * its parent. That one stays as it was.
 */
export function maxWidthFrom(styles, tokens) {
  const auto = (side) => tokens?.[`margin-${side}`]?.value?.trim() === 'auto';
  if (!auto('left') || !auto('right')) return {};
  if (!/^[\d.]+px$/.test(String(styles.maxWidth ?? '').trim())) return {};
  return { maxWidth: px(styles.maxWidth) };
}
