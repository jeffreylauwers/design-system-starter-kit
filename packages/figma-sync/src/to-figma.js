/**
 * Builds a complete component set spec from the measured variants.
 *
 * This file handles the order per variant and assembles the JSON for the plugin;
 * the actual conversion is in the modules next to it:
 *
 * - `convert.js`: a measured DOM tree, element by element, to a node
 *   spec
 * - `layout-from-css.js`: flexbox, grid and block layout to auto layout
 * - `styles-from-css.js`: borders, corner radius, text style and rotation
 * - `values.js`: pixels, rounding, colors and SVG colors
 * - `post-process.js`: operations on the tree of a whole variant
 *
 * The core of the translation is flexbox -> auto layout. That is the reason this
 * route works where CSS parsing fails: `display:flex` with gap, padding and
 * alignment contains exactly the information Figma needs to let a frame
 * scale along instead of a dead, absolutely positioned block.
 */

import { createBindingReport, dropUnfixedSizeBindings } from './bindings.js';
import { bindVariables, convertNode, withContentSlot } from './convert.js';
import { toInstance } from './instances.js';
import {
  checkSpreadClip,
  fillRootChildren,
  fixInstancesInHuggingParents,
  hugRootWidth,
  hugTracksOfSizedItems,
  mergeAdornments,
  pinAbsoluteSlots,
  placementOf,
  sizeFromTokens,
} from './post-process.js';
import { pageNameFor, SCHEMAS } from '../../figma-plugin/src/contract.js';

/** The name of the slot on the root of a target set, or `null`. */
function targetRootSlot(target) {
  const children = target.components?.[0]?.node?.children ?? [];
  return children.length === 1 && children[0].type === 'SLOT'
    ? children[0].name
    : null;
}

/**
 * Collects the slots that are actually in the built tree.
 *
 * A declared property that lands nowhere is the silent failure this
 * part is meant to rule out, so that becomes visible here instead
 * of only in Figma.
 */
function collectSlots(node, into = new Set()) {
  if (node.componentSlot) into.add(node.componentSlot);
  for (const child of node.children ?? []) collectSlots(child, into);
  return into;
}

/**
 * Checks the declared component properties against the built tree.
 *
 * A property must have a layer in **every** variant. Figma defines the
 * properties on the component set, and a variant without the corresponding layer
 * yields a property there that does nothing half of the time.
 */
function checkComponentProperties(declared, components, warnings) {
  if (!declared?.length) return [];

  const perVariant = components.map((component) => ({
    name: component.name,
    slots: collectSlots(component.node),
  }));

  return declared.filter((property) => {
    const missing = perVariant.filter(
      (variant) => !variant.slots.has(property.slot)
    );
    if (!missing.length) return true;

    // An optional property only belongs to some of the variants: the
    // text of a TextInput only exists where Show Value is on. Figma
    // links it to the layers that exist. No layer anywhere is still an error.
    if (property.optional && missing.length < perVariant.length) return true;

    warnings.push(
      missing.length === perVariant.length
        ? `component property "${property.name}" wijst naar slot "${property.slot}", en geen enkele variant rendert data-figma-slot="${property.slot}"`
        : `component property "${property.name}" mist slot "${property.slot}" in ${missing.length} van de ${perVariant.length} varianten (o.a. ${missing[0].name}); een property op de set moet in elke variant een laag hebben`
    );
    return false;
  });
}

// =============================================================================
// THE CANVAS AROUND A COMPONENT SET
// =============================================================================

/**
 * The space around and between the variants on the canvas.
 *
 * Deliberately a fixed number and not a token: this is the presentation of the
 * library page, not a property of the component. Binding a spacing token
 * to it would mean the distance between two variants moves along
 * with a density switch, and that says nothing about the component.
 */
const CANVAS_SPACING = 48;

/**
 * The background of the canvas is the document background of the design
 * system, bound to its variable.
 *
 * Without this the set sits on Figma's own grey. That is not only
 * ugly: if a designer switches the `dsn/Primitives` mode to `start-dark`,
 * the components become dark on a light plate and not a single variant
 * can be read anymore. Bound to the variable the plate switches along.
 *
 * Like the color of the icon set this is a chosen default and not a measured
 * binding: there is no element on the canvas to compare against. The
 * verification from DR-2026-06 therefore does not apply here.
 */
const CANVAS_BACKGROUND = 'dsn-color-neutral-bg-document';

function canvasFor(variableIndex, report) {
  const canvas = { padding: CANVAS_SPACING, itemSpacing: CANVAS_SPACING };

  const variable = variableIndex?.lookup(CANVAS_BACKGROUND);
  if (!variable || variable.type !== 'COLOR' || !variable.value) return canvas;

  const { r, g, b, a = 1 } = variable.value;
  canvas.fills = [{ type: 'SOLID', color: { r, g, b }, opacity: a }];
  canvas.boundVariables = {
    fills: { collection: variable.collection, name: variable.name },
  };
  // Counted in the same report as the rest: the plugin sets this binding via
  // the same route, and the smoke test compares both counts.
  report.bind(variable.collection);

  return canvas;
}

/**
 * Summarises warnings that only differ in their variant.
 *
 * Every warning carries the path it comes from, and that starts with the
 * variant: `TextInput[state=focus, width=md] > dsn-text-input: ...`. Deduplicating
 * on the whole text does not help then, and TextInput produced the same line
 * about box-shadow 21 times. With eight form fields a real warning drowns
 * in that, and a warning nobody reads anymore might as well be no
 * warning.
 *
 * The variant is therefore removed and the count added. What remains is one line per
 * issue, with the first variant included to find it back.
 */
function summariseWarnings(warnings) {
  const groups = new Map();

  for (const warning of warnings) {
    // `Component[axis=value, axis=value]` at the start; the rest is the issue.
    const match = warning.match(/^([A-Za-z]+)\[([^\]]*)\](.*)$/s);
    if (!match) {
      groups.set(warning, { text: warning, variants: [] });
      continue;
    }

    const [, component, variant, rest] = match;
    const key = `${component}${rest}`;
    const existing = groups.get(key);
    if (existing) {
      existing.variants.push(variant);
      continue;
    }
    groups.set(key, { text: `${component}${rest}`, variants: [variant] });
  }

  return [...groups.values()].map(({ text, variants }) => {
    if (variants.length <= 1) {
      return variants.length ? `${text} (${variants[0]})` : text;
    }
    return `${text} — in ${variants.length} varianten, o.a. ${variants[0]}`;
  });
}

/**
 * The name of the set as a designer sees it in Figma.
 *
 * Usually the set name itself. A part that is only used within its component
 * (the item of a list) is the exception: it carries
 * `partOf`, and in Figma is named after its BEM element with `__` in front. Figma
 * does not publish a component whose name starts with `_` to the
 * library, so consumers only see the whole component.
 *
 * `dsn-unordered-list__item` thus becomes `__item`. On the page of the list that is
 * enough; the set name stays the key internally, because `__item` appears on more
 * pages.
 */
export function figmaNameFor(matrix, setName) {
  if (!matrix.partOf) return setName;
  const element = setName.split('__')[1];
  if (!element) {
    throw new Error(
      `${matrix.component}: partOf vraagt een setName met een BEM-element (dsn-blok__element), niet "${setName}"`
    );
  }
  return `__${element}`;
}

/**
 * A `variantFromTag` must point to an existing axis, with only values that
 * exist on that axis. Otherwise an instance will later choose a variant that does not
 * exist, and that only shows up in the host.
 */
function checkVariantFromTag(matrix) {
  const { axis, tags } = matrix.variantFromTag;
  const values = matrix.axes?.[axis];
  if (!values) {
    throw new Error(
      `${matrix.component}: variantFromTag wijst naar de as "${axis}", maar die staat niet in axes`
    );
  }
  const unknown = Object.values(tags).filter(
    (value) => !values.includes(value)
  );
  if (unknown.length) {
    throw new Error(
      `${matrix.component}: variantFromTag noemt waarden die niet op de as "${axis}" staan: ${unknown.join(', ')}`
    );
  }
  return { axis, tags };
}

/**
 * The name of the component set.
 *
 * The name a designer finds back in Figma is the CSS class, not the
 * matrix name: `dsn-button` is what they search for in the code. If for whatever reason the root
 * does not collapse to a `dsn-` element, the matrix name
 * remains.
 *
 * `setName` overrides that. Needed as soon as the root carries multiple block classes:
 * HeadingGroup is `class="dsn-heading dsn-heading--2
 * dsn-heading-group"`, and the first class wins, so without an override
 * Heading and HeadingGroup would both be called `dsn-heading`. Two sets with the same
 * name is not a choice but a guess for a designer searching by class.
 *
 * The class comes from the DOM and not from the layer name of the root: a root that
 * collapses to text (Heading, Paragraph) is called "Tekst" as a layer.
 */
export function setNameFor(matrix, extracted) {
  const rootClass = extracted[0]?.tree.classes?.[0];
  return (
    matrix.setName ??
    (rootClass?.startsWith('dsn-') ? rootClass : matrix.component)
  );
}

/**
 * Builds a complete Figma component set from the extracted variants.
 *
 * @param {object} matrix the matrix definition
 * @param {Array<{variant: object, tree: object}>} extracted
 * @param {Map<number, object>|object} [variableIndexes] one index per measured
 *   width, from variable-index.js, or a single index that applies to every variant.
 *   If they are missing, no variables are bound and everything keeps its
 *   fixed value.
 */
export function toComponentSet(
  matrix,
  extracted,
  variableIndexes,
  { targets = new Map() } = {}
) {
  const warnings = [];
  const report = createBindingReport();

  // The blocks that qualify as an instance but do not (yet) become one.
  // See instances.js.
  const candidates = new Set();
  const resolveInstance = (block, converted, node, label) => {
    candidates.add(block);
    // Until a matrix is on instances everything stays measured. That way the
    // pattern can be enabled per component, and it can be confirmed in Figma that it works
    // before the whole library switches.
    if (!matrix.instances) return converted;

    const target = targets.get(block);
    if (!target) {
      if (node.instance) {
        throw new Error(
          `${label}: data-figma-instance="${block}" wijst naar een set die niet bestaat. Bouw die matrix eerst, of controleer de naam.`
        );
      }
      warnings.push(
        `${label}: ${block} is een component uit de manifest maar heeft geen eigen set in Figma, dus het blijft een gemeten laag`
      );
      return converted;
    }

    // A target set with a slot on the root (ActionGroup) has a
    // `slot` layer between the root and its content in Figma. The markup in the host does not
    // have it, so the measured subtree first gets the same shape; otherwise
    // no variant resembles the measurement.
    const rootSlot = targetRootSlot(target);
    let comparable =
      rootSlot && !converted.children?.some((child) => child.type === 'SLOT')
        ? withContentSlot(converted, rootSlot, true, label)
        : converted;

    // A target set that merges its field and adornment into one frame
    // (SearchInput) needs that shape as an instance too. The place in the host
    // stays that of the wrapper: a search field that fills the space in the bar
    // fills it as an instance too.
    if (target.mergeAdornments) {
      const merged = mergeAdornments(
        comparable,
        node,
        warnings,
        label,
        target.absoluteAdornments
      );
      comparable = { ...merged, ...placementOf(comparable) };
    }

    return toInstance(comparable, node, target, label);
  };

  // One index per measured width; see `build-components.js`. A single index still
  // works, and then applies to every variant.
  const indexes =
    variableIndexes instanceof Map
      ? variableIndexes
      : variableIndexes
        ? new Map([[null, variableIndexes]])
        : undefined;
  const defaultIndex = indexes ? [...indexes.values()][0] : undefined;

  const setName = setNameFor(matrix, extracted);

  const components = extracted.map(
    ({ variant, tree, wideTree, viewportWidth }) => {
      // The bindings of this variant are checked against the index of its own
      // width: a variant measured at 1440 should be verified against the
      // `vp-large` modes of `dsn/Density`, not
      // against the `vp-small` modes.
      const index = indexes?.get(viewportWidth) ?? defaultIndex;
      const bindings = {
        index,
        report,
        instances: {
          own: new Set(tree.classes ?? []),
          resolve: resolveInstance,
        },
      };

      const axisLabel = Object.entries(variant)
        .map(([axis, value]) => `${axis}=${value}`)
        .join(', ');
      // A matrix without axes yields one component. In Figma that is not a
      // set but a standalone component, and it is named after the component itself: for
      // a part that means `__item`, otherwise Figma publishes it anyway.
      const label = axisLabel || figmaNameFor(matrix, setName);
      const pathLabel = axisLabel
        ? `${matrix.component}[${axisLabel}]`
        : matrix.component;
      let node = convertNode(tree, wideTree, warnings, pathLabel, bindings, {
        root: true,
      });

      // A field with an icon or button next to it becomes one frame, see
      // `mergeAdornments`.
      if (matrix.mergeAdornments) {
        node = mergeAdornments(
          node,
          tree,
          warnings,
          pathLabel,
          matrix.absoluteAdornments
        );
      }
      // Absolute layers that stay attached to an edge of their parent, see
      // `pinAbsoluteSlots`.
      if (matrix.absoluteConstraints) {
        pinAbsoluteSlots(node, matrix.absoluteConstraints, pathLabel);
      }
      // A block that must grow with its own content in Figma, see
      // `hugRootWidth`.
      if (matrix.hugRoot) {
        hugRootWidth(node, warnings, pathLabel);
      }
      // Children that must stretch with the width of the component, see
      // `fillRootChildren`.
      if (matrix.fillRootChildren) {
        fillRootChildren(node, warnings, pathLabel);
      }
      // A component that collapses entirely to text has no parent that
      // can set the binding for it.
      if (node.type === 'TEXT') {
        node.boundVariables = bindVariables(node, tree.tokens, bindings);
      }
      hugTracksOfSizedItems(node);
      fixInstancesInHuggingParents(node);
      sizeFromTokens(node);
      dropUnfixedSizeBindings(node);
      checkSpreadClip(node, warnings, pathLabel);
      return { name: label, variantProperties: variant, node };
    }
  );

  // What is actually in the tree. The report counts during conversion,
  // and `mergeAdornments` then throws away a layer (the wrapper) and drops a
  // padding binding. The plugin checks its own count against this
  // number, so it should be about the finished tree.
  // The bindings in the overrides of an instance count: the plugin sets
  // them via the same route.
  // A binding on a shadow field sits in the effect itself, not on the layer.
  const ownBindings = (layer) =>
    Object.keys(layer.boundVariables ?? {}).length +
    (layer.effects ?? []).reduce(
      (total, effect) =>
        total + Object.keys(effect.boundVariables ?? {}).length,
      0
    );
  const countBindings = (node) =>
    ownBindings(node) +
    (node.overrides ?? []).reduce(
      (total, override) => total + ownBindings(override),
      0
    ) +
    (node.shapes ?? []).reduce(
      (total, shape) => total + ownBindings(shape),
      0
    ) +
    (node.children ?? []).reduce(
      (total, child) => total + countBindings(child),
      0
    );
  // Layers that get an effect style, collected the same way. The
  // plugin applies them at the end and counts them; if a style is missing in the
  // file, it reports that.
  const styledLayers = [];
  const collectStyled = (node) => {
    if (node.effectStyle) styledLayers.push(node.effectStyle);
    for (const override of node.overrides ?? []) {
      if (override.effectStyle) styledLayers.push(override.effectStyle);
    }
    for (const child of node.children ?? []) collectStyled(child);
  };
  for (const component of components) collectStyled(component.node);

  // The sets this set contains instances of. Only what is actually in the
  // tree: the Checkbox in a CheckboxGroup sits inside the
  // CheckboxOption instance and is a dependency of that set, not of the
  // group. The order then follows by itself via the chain.
  const dependsOn = new Map();
  const collectTargets = (node) => {
    if (node.type === 'INSTANCE') {
      // By page and name: `__item` appears on more pages.
      dependsOn.set(`${node.page}|${node.component}`, {
        name: node.component,
        page: node.page,
      });
      return;
    }
    for (const child of node.children ?? []) collectTargets(child);
  };
  for (const component of components) collectTargets(component.node);

  // Before report.summary(): the background binding counts in the same report.
  const canvas = canvasFor(defaultIndex, report);

  return {
    $schema: SCHEMAS.components,
    generatedAt: new Date().toISOString(),
    componentSet: {
      // One page per component; the plugin creates it and then sorts the
      // `dsn/` pages alphabetically. A part with `partOf` (the
      // item of a list) is on the page of the component it belongs
      // to.
      page: pageNameFor(matrix.partOf ?? matrix.component),
      canvas,
      name: figmaNameFor(matrix, setName),
      // The key by which other matrices point to this set, if it differs
      // from the name in Figma.
      ...(figmaNameFor(matrix, setName) !== setName ? { key: setName } : {}),
      // The sets that must already exist before this one can be imported:
      // the targets of its instances. The plugin refuses without them.
      ...(dependsOn.size ? { dependsOn: [...dependsOn.values()] } : {}),
      variantAxes: matrix.axes ?? {},
      // For an instance of this set in another one: the host merges the field
      // and its adornment the same way. See `mergeAdornments`.
      ...(matrix.mergeAdornments
        ? {
            mergeAdornments: true,
            ...(matrix.absoluteAdornments
              ? { absoluteAdornments: matrix.absoluteAdornments }
              : {}),
          }
        : {}),
      // For an instance of this set in another one: which axis follows from the tag of
      // the element. See `variantFromTag` in the README.
      ...(matrix.variantFromTag
        ? { variantFromTag: checkVariantFromTag(matrix) }
        : {}),
      componentProperties: checkComponentProperties(
        matrix.componentProperties,
        components,
        warnings
      ),
      components,
    },
    // Summarised: the same warning comes back per variant, and with a large set
    // that is dozens of them. The matrix may also pass one itself,
    // for a limitation the generator cannot see: `::marker` is not a
    // DOM element, so a list arrives in Figma without bullets and nothing in the
    // measurement can notice that.
    // Blocks that qualify as an instance but are not one yet,
    // because the matrix is not set to `instances: true`.
    ...(!matrix.instances && candidates.size
      ? { instanceCandidates: [...candidates].sort() }
      : {}),
    warnings: [
      ...(matrix.warnings ?? []),
      ...summariseWarnings([...new Set(warnings)]),
    ],
    // What was bound to variables, and what kept a fixed value.
    bindings: {
      ...report.summary(),
      bound:
        components.reduce(
          (total, component) => total + countBindings(component.node),
          0
        ) + countBindings(canvas),
      styled: styledLayers.length,
      effectStyles: [...new Set(styledLayers)].sort(),
      // Which modes the verification used. For a matrix with variants
      // at different viewports that is one set per measured width.
      modes:
        indexes && indexes.size > 1
          ? Object.fromEntries(
              [...indexes].map(([width, index]) => [width, index.modes])
            )
          : defaultIndex?.modes,
    },
  };
}
