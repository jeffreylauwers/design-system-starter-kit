/**
 * Links the measured properties of a node to Figma variables.
 *
 * Without this step a generated Button gets a fill of `#1b59a4` and
 * nothing changes when the designer switches to `start-dark` in Figma. With
 * a binding the layer points to `dsn/Components -> button/strong/background-
 * color`, and follows the whole delegation chain the variables import already sets up.
 *
 * The origin comes from `browser-tokens.js` (which token supplied this property),
 * the translation to a variable from `variable-index.js`. What happens here is
 * the third step: choosing the field in Figma, and checking that the token
 * actually yields the measured value.
 */

import { CHANNEL_TOLERANCE, NUMBER_TOLERANCE } from './tolerances.js';

/**
 * The size of a node, if the CSS fixes it (`inline-size:
 * var(--dsn-checkbox-size)`). Without a binding a checkbox or icon in
 * Figma keeps the measured size of one viewport and does not scale with the
 * artboard switch.
 *
 * `optional`: a `width: fit-content` or `auto` is not a token but an
 * instruction, and that is not a missed binding. Only a size that does come from a
 * token but does not match is reported. Whether the axis is fixed in Figma is only decided by
 * `dropUnfixedSizeBindings` once the tree is complete.
 */
function sizeFields() {
  return [
    { field: 'width', property: 'width', kind: 'number', optional: true },
    { field: 'height', property: 'height', kind: 'number', optional: true },
  ];
}

/**
 * Fields Figma lets you bind to a variable, with the CSS longhand that supplied the
 * value.
 *
 * `fills` and `strokes` are listed as field names, but in the Plugin API they are
 * not node fields: a paint is bound via `setBoundVariableForPaint`.
 * The plugin recognizes them by name.
 */
const FRAME_FIELDS = [
  // `materialise` means: if the paint does not exist, let the plugin
  // create it. For a fill that is fine, because a transparent fill draws nothing.
  // For a stroke it is not: a frame without a border does have a default
  // strokeWeight in Figma, so a line would appear there that the CSS does not have.
  {
    field: 'fills',
    property: 'background-color',
    kind: 'paint',
    materialise: true,
  },
  {
    field: 'topLeftRadius',
    property: 'border-top-left-radius',
    kind: 'number',
  },
  {
    field: 'topRightRadius',
    property: 'border-top-right-radius',
    kind: 'number',
  },
  {
    field: 'bottomRightRadius',
    property: 'border-bottom-right-radius',
    kind: 'number',
  },
  {
    field: 'bottomLeftRadius',
    property: 'border-bottom-left-radius',
    kind: 'number',
  },
  ...sizeFields(),
  { field: 'minWidth', property: 'min-width', kind: 'number' },
  { field: 'minHeight', property: 'min-height', kind: 'number' },
  // Only if the layer has a `maxWidth` (a centered block, see
  // `maxWidthFrom` in to-figma.js); a paragraph with a maximum width
  // gets none in Figma, and then there is nothing to bind or to miss either.
  { field: 'maxWidth', property: 'max-width', kind: 'number', ifPresent: true },
  { field: 'paddingTop', property: 'padding-top', kind: 'number' },
  { field: 'paddingRight', property: 'padding-right', kind: 'number' },
  { field: 'paddingBottom', property: 'padding-bottom', kind: 'number' },
  { field: 'paddingLeft', property: 'padding-left', kind: 'number' },
];

/**
 * The border fields, on the side that actually draws the border.
 *
 * A border that runs on one side only (the accent border of Note, the divider
 * in a table row) has no token at all on the other sides. Binding to
 * `border-top-color` would find nothing there, or worse: the token of a side
 * that draws nothing.
 *
 * If the sides differ, the generator sets a `stroke*Weight` per side;
 * then that is the field that must be bound, because `strokeWeight` sets
 * all four sides at once in Figma and would make the border run all around.
 */
function strokeFieldsFor(spec) {
  // A focus ring instead of a border; see `focusRingFrom`.
  if (spec.strokeSide === 'outline') {
    return [
      { field: 'strokes', property: 'outline-color', kind: 'paint' },
      { field: 'strokeWeight', property: 'outline-width', kind: 'number' },
    ];
  }
  const side = spec.strokeSide ?? 'top';
  const weightField = spec.strokeWeights
    ? `stroke${side[0].toUpperCase()}${side.slice(1)}Weight`
    : 'strokeWeight';

  return [
    { field: 'strokes', property: `border-${side}-color`, kind: 'paint' },
    { field: weightField, property: `border-${side}-width`, kind: 'number' },
  ];
}

/**
 * `line-height` is deliberately not in here. The token is a ratio
 * (1.5), and Figma reads a number on `lineHeight` as pixels. Binding would make every
 * line 1.5px high; the verification below prevents that, but the
 * problem itself is that the pixel value depends on two axes (font size per
 * viewport, ratio per theme). See issue #328.
 */
const TEXT_FIELDS = [
  { field: 'fills', property: 'color', kind: 'paint', materialise: true },
  { field: 'fontFamily', property: 'font-family', kind: 'string' },
  { field: 'fontSize', property: 'font-size', kind: 'number' },
  { field: 'fontWeight', property: 'font-weight', kind: 'number' },
];

/**
 * A shape in an SVG that is not an icon (the circles of Spinner). A `fill:
 * none` comes from no token, and that is not a miss.
 */
const SHAPE_FIELDS = [
  { field: 'fills', property: 'fill', kind: 'paint', optional: true },
  { field: 'strokes', property: 'stroke', kind: 'paint' },
  {
    field: 'strokeWeight',
    property: 'stroke-width',
    kind: 'number',
    optional: true,
  },
];

const VECTOR_FIELDS = [
  { field: 'fills', property: 'color', kind: 'paint', materialise: true },
  ...sizeFields(),
];

/** The measured value belonging to a field, from the node spec built so far. */
function measuredValue(spec, field) {
  switch (field) {
    case 'fills':
      return spec.fills?.[0];
    case 'strokes':
      return spec.strokes?.[0];
    case 'strokeTopWeight':
    case 'strokeRightWeight':
    case 'strokeBottomWeight':
    case 'strokeLeftWeight':
      return spec.strokeWeights?.[field];
    case 'topLeftRadius':
    case 'topRightRadius':
    case 'bottomRightRadius':
    case 'bottomLeftRadius':
      return spec.cornerRadius ?? spec[field];
    default:
      return spec[field];
  }
}

/**
 * Fields that only exist in Figma with auto layout. On a frame without
 * layoutMode there is simply no padding or minimum size to bind to, even though
 * the CSS does have a token.
 */
function unavailableReason(spec, field) {
  const needsAutoLayout =
    field.startsWith('padding') ||
    field.startsWith('min') ||
    field === 'itemSpacing' ||
    field === 'counterAxisSpacing';
  if (!needsAutoLayout) return null;
  if (spec.layoutMode && spec.layoutMode !== 'NONE') return null;
  return `de node heeft geen auto layout, dus Figma kent hier geen ${field}`;
}

/**
 * Does the value of the token match what was measured?
 *
 * This is the safety-net check under the cascade approach in `browser-tokens.js`.
 * A wrongly chosen token almost always yields a different value, and so
 * fails here instead of ending up in Figma as a silent wrong
 * binding.
 */
function matchesMeasurement({ kind, materialise }, variable, measured) {
  if (variable.value === undefined)
    return 'de waarde van het token is onbekend';

  if (kind === 'paint') {
    if (variable.type !== 'COLOR') {
      return `het token is ${variable.type}, geen kleur`;
    }
    // A fully transparent measured color yields no paint. That does
    // not mean there is nothing to bind: the token stays the source of the
    // color, and in another mode the same variable can be visible. The
    // plugin then creates the paint, so the layer in Figma shows which
    // token drives it instead of showing an empty Fill.
    if (!measured) {
      if (!materialise) return 'er is geen paint om aan te binden';
      if ((variable.value?.a ?? 1) !== 0) {
        return 'de gemeten kleur is transparant, de waarde van het token niet';
      }
      return null;
    }

    const target = variable.value;
    const sameChannels = ['r', 'g', 'b'].every(
      (channel) =>
        Math.abs(measured.color[channel] - target[channel]) < CHANNEL_TOLERANCE
    );
    const sameAlpha =
      Math.abs((measured.opacity ?? 1) - (target.a ?? 1)) < CHANNEL_TOLERANCE;
    if (!sameChannels || !sameAlpha) {
      return 'de waarde van het token wijkt af van de gemeten kleur';
    }
    return null;
  }

  if (kind === 'string') {
    if (variable.type !== 'STRING') {
      return `het token is ${variable.type}, geen tekst`;
    }
    if (typeof measured !== 'string') {
      return 'er is geen gemeten waarde voor dit veld';
    }
    if (measured !== variable.value) {
      return `de waarde van het token (${variable.value}) wijkt af van de gemeten ${measured}`;
    }
    return null;
  }

  if (variable.type !== 'FLOAT') {
    return `het token is ${variable.type}, geen getal`;
  }
  if (typeof measured !== 'number') {
    return 'er is geen gemeten waarde voor dit veld';
  }
  if (Math.abs(measured - variable.value) > NUMBER_TOLERANCE) {
    return `de waarde van het token (${variable.value}) wijkt af van de gemeten ${measured}`;
  }
  return null;
}

/**
 * All links in the var() chain that are a Figma variable, in order.
 *
 * The chain runs from the property to the token: a component CSS can
 * write `var(--dsn-button-background-color)` and pass it on locally to
 * `var(--dsn-button-strong-background-color)`.
 *
 * It does not stop at the first hit, because a variant often works by
 * redefining a custom property instead of setting the property again.
 * `.dsn-page-footer--inverse` sets `--dsn-page-footer-background-color`
 * to a different value; the winning declaration then stays
 * `background-color: var(--dsn-page-footer-background-color)`, and that first
 * link does exist as a variable but carries the default value. The link that
 * does yield the measured color sits further along the chain.
 */
function variableForChain(chain, index) {
  const found = [];
  for (const cssName of chain) {
    const variable = index.lookup(cssName);
    if (variable) found.push(variable);
  }
  return found;
}

/**
 * Collects the bindings of one node.
 *
 * @param {object} spec the Figma node spec built so far
 * @param {object} sources origin per CSS longhand (from the browser)
 * @param {object} index variable index
 * @param {object} report collector with .bind() and .miss()
 * @returns {object|undefined} boundVariables for the spec
 */
export function bindingsFor(spec, sources, index, report) {
  if (!index || !sources) return undefined;

  const fields =
    spec.type === 'TEXT'
      ? TEXT_FIELDS
      : spec.type === 'SHAPE'
        ? SHAPE_FIELDS
        : spec.type === 'VECTOR'
          ? // An SVG with its own shapes carries its colors per shape.
            spec.shapes
            ? sizeFields()
            : VECTOR_FIELDS
          : [...FRAME_FIELDS, ...strokeFieldsFor(spec)];

  const bound = {};

  const consider = (entry) => {
    const { field, property } = entry;
    if (entry.ifPresent && spec[field] === undefined) return;
    const source = sources[property];
    if (!source) return;

    if (!source.chain.length) {
      if (entry.optional) return;
      report.miss(property, 'de waarde komt niet uit één token', source.value);
      return;
    }

    const candidates = variableForChain(source.chain, index);
    if (!candidates.length) {
      report.miss(
        property,
        'het token bestaat niet als Figma-variable',
        `--${source.chain[source.chain.length - 1]}`
      );
      return;
    }

    const unavailable = unavailableReason(spec, field);
    if (unavailable) {
      report.miss(property, unavailable, candidates[0].name);
      return;
    }

    // The first link that actually yields the measured value wins. Not
    // the first that exists: for a variant that redefines a custom property
    // that one carries the default value and not the variant's.
    const measured = measuredValue(spec, field);
    let mismatch;
    for (const candidate of candidates) {
      const reason = matchesMeasurement(entry, candidate, measured);
      if (!reason) {
        bound[field] = {
          collection: candidate.collection,
          name: candidate.name,
        };
        report.bind(candidate.collection);
        return;
      }
      mismatch ??= reason;
    }

    report.miss(property, mismatch, candidates[0].name);
  };

  for (const entry of fields) consider(entry);

  // itemSpacing follows the axis of the auto layout; a GRID frame has separate
  // gaps that the Plugin API does not let you bind to a variable.
  if (spec.layoutMode === 'HORIZONTAL' || spec.layoutMode === 'VERTICAL') {
    consider({
      field: 'itemSpacing',
      property: spec.layoutMode === 'VERTICAL' ? 'row-gap' : 'column-gap',
      kind: 'number',
    });
    // The gap between the rows (or columns) when the auto layout wraps.
    if (spec.layoutWrap === 'WRAP') {
      consider({
        field: 'counterAxisSpacing',
        property: spec.layoutMode === 'VERTICAL' ? 'column-gap' : 'row-gap',
        kind: 'number',
      });
    }
  }

  return Object.keys(bound).length ? bound : undefined;
}

/**
 * Removes `width` and `height` bindings on an axis that is not fixed in Figma.
 *
 * A binding on the width makes that axis fixed in Figma. For a node that grows
 * with its content (HUG) or fills its parent (FILL) that would break the layout,
 * even though the CSS sets a size: the icon of Alert fills its column. Only
 * once the whole tree is complete is the sizing fixed, because a parent often sets that of its
 * children afterwards. An axis without sizing is FIXED in Figma.
 */
export function dropUnfixedSizeBindings(node) {
  const axes = {
    width: 'layoutSizingHorizontal',
    height: 'layoutSizingVertical',
  };
  if (node.boundVariables) {
    for (const [field, axis] of Object.entries(axes)) {
      if (!node.boundVariables[field]) continue;
      if ((node[axis] ?? 'FIXED') === 'FIXED') continue;
      delete node.boundVariables[field];
    }
    if (!Object.keys(node.boundVariables).length) delete node.boundVariables;
  }
  for (const child of node.children ?? []) dropUnfixedSizeBindings(child);
}

/** Collects how much was bound and what was left over. */
export function createBindingReport() {
  let bound = 0;
  const collections = new Set();
  const misses = new Map();

  return {
    bind(collection) {
      bound += 1;
      collections.add(collection);
    },
    miss(property, reason, detail) {
      const key = `${property}|${reason}|${detail ?? ''}`;
      const existing = misses.get(key);
      if (existing) {
        existing.nodes += 1;
        return;
      }
      misses.set(key, { property, reason, detail, nodes: 1 });
    },
    /** @returns {{bound: number, collections: string[], unbound: Array<object>}} */
    summary() {
      return {
        bound,
        // The plugin uses this to check whether the variables import has already
        // run before it starts building components.
        collections: [...collections].sort(),
        unbound: [...misses.values()].sort((a, b) => b.nodes - a.nodes),
      };
    },
  };
}
