/**
 * Nested components become instances instead of measured layers.
 *
 * A CheckboxOption contains a Checkbox, an Alert a Paragraph, a
 * ModalDialog a Button. Without this step each of those subtrees is measured
 * and rebuilt again, and then the two can silently drift apart: with Checkbox
 * that already happened with a hand-copied check mark. As an instance the
 * layer follows its component, and a change to Paragraph propagates
 * everywhere. The heading of a component is not an instance of Heading: it is
 * an element with its own tokens (DR-2026-22), so it does not match here.
 *
 * Three steps, all three here:
 *
 * 1. **Recognise.** An element of which one class is exactly a `cssBlock` from
 *    `components-html/manifest.json` is that component. That is not guessing by
 *    class name: `dsn-checkbox__control` is a BEM element and not a block, and
 *    so does not match. What cannot be seen in the classes (the Heading in a
 *    HeadingGroup is the root itself, not a child) the matrix points out with
 *    `data-figma-instance`.
 * 2. **Choose the variant.** It cannot always be read from the classes: whether
 *    a Checkbox is checked lives in the `<input>`, and hover is a
 *    pseudo state. The subtree is therefore simply measured and compared with
 *    every variant of the target set; the variant with the fewest differences wins.
 *    If that is ambiguous, the build stops and the matrix points it out with
 *    `data-figma-variant`.
 * 3. **Overrides.** Whatever still differs after that choice goes along as an override: the
 *    host can give a nested component a different color than its variant has. The
 *    bindings in those overrides were already verified during measurement (see
 *    DR-2026-06), so an override cannot set a wrong binding.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import { manifestComponents } from './manifest.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Blocks that never become an instance.
 *
 * The layout components draw nothing and deliberately have no set (see "Welke
 * componenten wel en niet een matrix krijgen" in the README). Except for a
 * layout component that does have a matrix: ActionGroup, whose buttons
 * sit in a slot. That is then a set, and so an instance. `dsn-icon` has
 * its own route: an `<svg>` becomes an instance of the icon set via
 * `data-icon`.
 */
const SKIPPED_CATEGORIES = new Set(['layout']);
const SKIPPED_BLOCKS = new Set(['dsn-icon', 'dsn-body']);

const MATRICES = path.resolve(__dirname, 'matrices');

/** Does this block have its own matrix, and so a set in Figma? */
const hasMatrix = (block) =>
  fs.existsSync(path.join(MATRICES, `${block.replace(/^dsn-/, '')}.js`));

/** The opt-out in the markup: `data-figma-instance="none"`. */
const OPT_OUT = 'none';

let manifestBlocks;

/** All `cssBlock`s from the manifest that can become an instance. */
export function instanceBlocks() {
  if (!manifestBlocks) {
    manifestBlocks = new Set(
      manifestComponents()
        .filter(
          (component) =>
            !SKIPPED_CATEGORIES.has(component.category) ||
            (component.cssBlock && hasMatrix(component.cssBlock))
        )
        .map((component) => component.cssBlock)
        .filter((block) => block && !SKIPPED_BLOCKS.has(block))
    );
  }
  return manifestBlocks;
}

/**
 * Which component this element is, or `null`.
 *
 * `ownBlocks` are the blocks of the root of the matrix. A HeadingGroup root
 * carries `dsn-heading` and `dsn-heading-group`; a child with `dsn-heading` would
 * be a second heading there, but the root itself is not an instance of itself.
 */
export function blockOf(node, ownBlocks) {
  if (node.instance === OPT_OUT) return null;
  if (node.instance) return node.instance;
  if (node.kind) return null;

  const blocks = instanceBlocks();
  return (
    (node.classes ?? []).find(
      (name) => blocks.has(name) && !ownBlocks.has(name)
    ) ?? null
  );
}

/**
 * All blocks in a measured tree that qualify as an instance, including
 * those of matrices that are not (yet) on instances. The build prints them, so
 * it is visible where the pattern does not apply yet.
 */
export function findCandidates(tree) {
  const own = new Set(tree.classes ?? []);
  const found = new Set();
  const walk = (node, isRoot) => {
    if (!isRoot) {
      const block = blockOf(node, own);
      if (block) found.add(block);
    }
    for (const child of node.children ?? []) walk(child, false);
  };
  walk(tree, true);
  return found;
}

// =============================================================================
// COMPARING
// =============================================================================

/**
 * The fields that can become an override.
 *
 * Deliberately without size and placement: those belong on the instance itself and come from
 * the host (a Paragraph that fills the cell in an Alert). Also without the auto layout
 * mode: a different `layoutMode` is a different structure, and that is not an override
 * but a different component.
 */
const OVERRIDE_FIELDS = [
  'characters',
  'fills',
  'strokes',
  'strokeWeight',
  'strokeWeights',
  'strokeAlign',
  'dashPattern',
  'cornerRadius',
  'topLeftRadius',
  'topRightRadius',
  'bottomRightRadius',
  'bottomLeftRadius',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'itemSpacing',
  'opacity',
  'effects',
  'effectStyle',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'italic',
  'lineHeight',
  'letterSpacing',
  'textCase',
  'textDecoration',
  'textAlignHorizontal',
];

/**
 * Sizing belongs to the place in the host, not to the component. A label that
 * hugs in a standalone CheckboxOption fills the width in a CheckboxGroup; that is
 * the same CheckboxOption in another place, and so an override and not a
 * different structure.
 */
const SIZING_FIELDS = ['layoutSizingHorizontal', 'layoutSizingVertical'];

/** The overrides of an instance without their sizing, to compare on structure. */
function withoutSizing(overrides) {
  return (overrides ?? [])
    .map((override) => {
      const rest = { ...override };
      for (const field of SIZING_FIELDS) delete rest[field];
      return rest;
    })
    .filter((override) => Object.keys(override).length > 1);
}

/**
 * Overrides without the sizes that are bound to a token.
 *
 * A nested instance measured at another viewport (the NumberBadge
 * in a MenuLink of PageHeader at 1440px) gets a different padding and font size
 * from the fluid tokens than in the set, which was measured at the narrow viewport.
 * That is the same token in another mode, not a different structure.
 * A color does count: there a different binding is a different appearance.
 */
function withoutTokenSizes(overrides) {
  const KEEP = new Set(['fills', 'strokes', 'effects']);
  return overrides
    .map((override) => {
      const rest = { ...override };
      const bindings = { ...(override.boundVariables ?? {}) };
      for (const field of Object.keys(bindings)) {
        if (KEEP.has(field)) continue;
        delete rest[field];
        delete bindings[field];
      }
      if (Object.keys(bindings).length) rest.boundVariables = bindings;
      else delete rest.boundVariables;
      return rest;
    })
    .filter((override) => Object.keys(override).length > 1);
}

/** Text content does not count for choosing a variant, but does as an override. */
const CONTENT_FIELDS = new Set(['characters']);

/** Numbers to four decimals, so 0.1 + 0.2 does not count as a difference. */
function normalised(value) {
  return JSON.stringify(value, (_key, item) =>
    typeof item === 'number' ? Math.round(item * 10000) / 10000 : item
  );
}

function same(a, b) {
  return normalised(a) === normalised(b);
}

function sameReference(a, b) {
  return (
    (a?.collection ?? null) === (b?.collection ?? null) &&
    (a?.name ?? null) === (b?.name ?? null)
  );
}

/**
 * A structure that cannot be expressed as an override: a different number of layers,
 * a different layer type, or a different icon. Figma finds overrides back via the
 * layer path, so as soon as that path differs there is nothing to apply them to.
 *
 * Except a different icon on a layer bound to an instance swap (the
 * `x` of a close button in the Button set): that is a property on the
 * instance. See `collectSwaps`. `swaps` maps from slot to property.
 */
function structuralDifference(measured, target, label, swaps = new Map()) {
  if (measured.type !== target.type) {
    return `${label}: ${measured.type} tegenover ${target.type}`;
  }
  if (
    measured.type === 'VECTOR' &&
    measured.name !== target.name &&
    !swaps.has(target.componentSlot)
  ) {
    return `${label}: icoon ${measured.name} tegenover ${target.name}`;
  }
  if (measured.type === 'INSTANCE') {
    if (
      measured.component !== target.component ||
      measured.variant !== target.variant
    ) {
      return `${label}: instance van ${measured.component} (${measured.variant}) tegenover ${target.component} (${target.variant})`;
    }
    if (
      !same(
        withoutTokenSizes(withoutSizing(measured.overrides)),
        withoutTokenSizes(withoutSizing(target.overrides))
      )
    ) {
      return `${label}: geneste instance met andere overrides`;
    }
    return null;
  }
  if ((measured.layoutMode ?? 'NONE') !== (target.layoutMode ?? 'NONE')) {
    return `${label}: layout ${measured.layoutMode} tegenover ${target.layoutMode}`;
  }
  const a = measured.children ?? [];
  const b = target.children ?? [];
  if (a.length !== b.length) {
    return `${label}: ${a.length} lagen tegenover ${b.length}`;
  }
  for (const [index, child] of a.entries()) {
    const difference = structuralDifference(
      child,
      b[index],
      `${label} > ${index}`,
      swaps
    );
    if (difference) return difference;
  }
  return null;
}

/**
 * The differences between a measured subtree and a variant of the target set, per
 * layer.
 *
 * `path` follows the layers as they are in Figma. A component that collapses to a single
 * text layer (Heading, Paragraph) gets a frame around itself in the plugin,
 * and then that text sits at `[0]` within the instance and not on the
 * instance itself. `rootPath` passes on that difference.
 */
function collectDifferences(
  measured,
  target,
  nodePath,
  into,
  tally = { values: 0, tokens: 0 }
) {
  const fields = {};
  const bindings = {};
  const unbind = [];

  for (const field of OVERRIDE_FIELDS) {
    if (!(field in measured) && !(field in target)) continue;
    if (same(measured[field], target[field])) continue;
    if (measured[field] === undefined) {
      // A border the component has and the host does not: that is an
      // empty list, not a missing field.
      if (field === 'strokes' || field === 'fills' || field === 'effects') {
        fields[field] = [];
      }
      // A shadow the component has and the host does not: the style
      // must be removed, otherwise it stays on the instance.
      if (field === 'effectStyle') fields[field] = '';
      continue;
    }
    fields[field] = measured[field];
    if (!CONTENT_FIELDS.has(field)) tally.values += 1;
  }

  // A binding belongs to its field: the same value bound to another token is
  // just as much a difference, because in another mode they diverge.
  const bound = new Set([
    ...Object.keys(measured.boundVariables ?? {}),
    ...Object.keys(target.boundVariables ?? {}),
  ]);
  for (const field of bound) {
    const mine = measured.boundVariables?.[field];
    const theirs = target.boundVariables?.[field];
    if (sameReference(mine, theirs) && !(field in fields)) continue;
    if (mine) {
      bindings[field] = mine;
      if (!(field in fields) && measured[field] !== undefined) {
        fields[field] = measured[field];
        tally.tokens += 1;
      }
    } else if (theirs && field in fields) {
      // The host sets a fixed value here where the component has a token.
      // Without detaching, the component's binding wins.
      unbind.push(field);
    }
  }

  if (
    Object.keys(fields).length ||
    Object.keys(bindings).length ||
    unbind.length
  ) {
    into.push({
      path: nodePath,
      // In Figma an icon is an instance with vectors in it; its color belongs
      // on those vectors and not on the instance itself. See `applyOverrides` in
      // the plugin.
      ...(target.type === 'VECTOR' ? { icon: true } : {}),
      ...fields,
      ...(Object.keys(bindings).length ? { boundVariables: bindings } : {}),
      ...(unbind.length ? { unbind } : {}),
    });
  }

  // A nested instance carries its own overrides. Apart from sizing they have
  // already been found equal (see `structuralDifference`); whatever differs in sizing
  // goes as an override on the layer within that instance, with the path through it.
  if (measured.type === 'INSTANCE') {
    // A hidden nested instance (the NumberBadge that is turned off in a MenuLink)
    // was measured while clipped away. Its size means nothing; as an
    // override it would make the badge 1px as soon as a designer turns it on.
    if (measured.visible !== false) {
      collectSizingDifferences(measured, target, nodePath, into);
    }
    return into;
  }

  // An SVG that is not an icon (the logo) carries its colors per shape. In
  // Figma every shape is a layer in the vector; a different color there, like
  // the logo in an inverse PageHeader, is an override on that layer.
  if (measured.shapes && target.shapes?.length === measured.shapes.length) {
    measured.shapes.forEach((shape, index) =>
      collectDifferences(
        shape,
        target.shapes[index],
        [...nodePath, index],
        into,
        tally
      )
    );
    return into;
  }

  (measured.children ?? []).forEach((child, index) =>
    collectDifferences(
      child,
      target.children[index],
      [...nodePath, index],
      into,
      tally
    )
  );
  return into;
}

/**
 * The icons that differ from the target set via an instance swap, as
 * `{ property: iconName }`. The plugin sets them with `setProperties`.
 *
 * Not deeper than a nested instance: that has its own properties, and
 * a difference there has already been rejected as structure.
 */
function collectSwaps(measured, target, swaps, into = {}) {
  if (
    measured.type === 'VECTOR' &&
    measured.name !== target.name &&
    swaps.has(target.componentSlot)
  ) {
    into[swaps.get(target.componentSlot)] = measured.name;
  }
  if (measured.type === 'INSTANCE') return into;
  (measured.children ?? []).forEach((child, index) =>
    collectSwaps(child, target.children[index], swaps, into)
  );
  return into;
}

/**
 * The sizing of a nested instance that differs from the target set: on the
 * instance itself, and on the layers its own overrides point to.
 */
function collectSizingDifferences(measured, target, nodePath, into) {
  const push = (path, fields) => {
    if (!Object.keys(fields).length) return;
    const existing = into.find((override) => same(override.path, path));
    if (existing) Object.assign(existing, fields);
    else into.push({ path, ...fields });
  };

  const own = {};
  for (const field of SIZING_FIELDS) {
    if (measured[field] !== undefined && measured[field] !== target[field]) {
      own[field] = measured[field];
    }
  }
  push(nodePath, own);

  // Per layer within the instance: what the host sets there versus what the
  // target set sets there. If one side is missing, that is the default of
  // the component itself, and for a layer in auto layout that is HUG.
  const paths = new Map();
  for (const override of [
    ...(measured.overrides ?? []),
    ...(target.overrides ?? []),
  ]) {
    paths.set(JSON.stringify(override.path), override.path);
  }
  for (const [key, path] of paths) {
    const mine = (measured.overrides ?? []).find(
      (override) => JSON.stringify(override.path) === key
    );
    const theirs = (target.overrides ?? []).find(
      (override) => JSON.stringify(override.path) === key
    );
    const fields = {};
    for (const field of SIZING_FIELDS) {
      const wanted = mine?.[field] ?? (theirs?.[field] ? 'HUG' : undefined);
      if (wanted !== undefined && wanted !== theirs?.[field]) {
        fields[field] = wanted;
      }
    }
    push([...nodePath, ...path], fields);
  }
}

/**
 * How far a variant is from the measurement.
 *
 * A different value weighs more than the same value bound to another token. A
 * heading with its own tokens that come out at the size of `heading-4` would otherwise be equally
 * far from every Heading variant, and then there is nothing to choose. The
 * token does go along as an override, so the layer stays bound to the token of the host.
 */
function score({ values, tokens }) {
  return values + tokens / 1000;
}

/** `appearance=heading-3, size=small` -> `{ appearance: 'heading-3', size: 'small' }`. */
function parseVariant(text) {
  return Object.fromEntries(
    text.split(',').map((part) => {
      const [key, ...value] = part.split('=');
      return [key.trim(), value.join('=').trim()];
    })
  );
}

function matchesVariant(component, wanted) {
  return Object.entries(wanted).every(
    ([axis, value]) => component.variantProperties?.[axis] === value
  );
}

/**
 * Chooses the variant of the target set that matches the measured subtree.
 *
 * @returns {{ component: object, overrides: object[] }}
 */
function chooseVariant(measured, target, explicit, label) {
  const rootPath = target.wrapped ? [0] : [];
  const candidates = explicit
    ? target.components.filter((component) =>
        matchesVariant(component, parseVariant(explicit))
      )
    : target.components;

  if (!candidates.length) {
    throw new Error(
      `${label}: data-figma-variant="${explicit}" bestaat niet in ${target.name}. Bekende varianten: ${target.components
        .slice(0, 5)
        .map((component) => component.name)
        .join(' | ')}`
    );
  }

  const scored = [];
  const rejected = [];
  for (const component of candidates) {
    const difference = structuralDifference(
      measured,
      component.node,
      label,
      target.swaps
    );
    if (difference) {
      rejected.push(`${component.name}: ${difference}`);
      continue;
    }
    const tally = { values: 0, tokens: 0 };
    const overrides = collectDifferences(
      measured,
      component.node,
      rootPath,
      [],
      tally
    );
    const properties = target.swaps?.size
      ? collectSwaps(measured, component.node, target.swaps)
      : {};
    // A different icon counts as a difference, so a variant with the right
    // default icon wins over a variant where it has to be swapped.
    tally.values += Object.keys(properties).length;
    scored.push({ component, overrides, properties, score: score(tally) });
  }

  if (!scored.length) {
    // The variant whose structure matches deepest is the closest;
    // that reason says the most about what is wrong.
    const depth = (reason) => reason.split(' > ').length;
    const closest = [...rejected].sort((a, b) => depth(b) - depth(a))[0];
    throw new Error(
      `${label} is een ${target.name}, maar heeft een andere opbouw dan elke variant van die set, dus er is niets om een override op te leggen. Het dichtst bij: ${closest}. Zet data-figma-instance="none" als dit bewust een eigen laag is.`
    );
  }

  scored.sort((a, b) => a.score - b.score);
  const [best, next] = scored;

  // Two variants that are equally close but do differ: then the
  // choice is a guess, and a guess should not silently end up in a library.
  if (
    !explicit &&
    next &&
    next.score === best.score &&
    best.score > 0 &&
    !same(best.component.node, next.component.node)
  ) {
    throw new Error(
      `${label}: twee varianten van ${target.name} passen even goed (${best.component.name} en ${next.component.name}, elk ${best.score} verschillen). Wijs hem aan met data-figma-variant.`
    );
  }

  return best;
}

/**
 * Booleans the matrix sets on an instance with `data-figma-properties`:
 * `showIconStart=true`. Swapping an icon follows from the measurement (see
 * `collectSwaps`), but whether a layer is on or off does not: a visible
 * chevron in the host might just as well be the default structure of the set. Hence
 * explicit, just like `data-figma-variant`.
 */
function explicitProperties(node, target, label) {
  if (!node.instanceProperties) return {};
  const declared = new Map(
    (target.properties ?? []).map((property) => [property.name, property])
  );
  const result = {};
  for (const part of node.instanceProperties.split(',')) {
    const [name, value] = part.split('=').map((piece) => piece.trim());
    const property = declared.get(name);
    if (!property || property.type !== 'BOOLEAN') {
      throw new Error(
        `${label}: data-figma-properties noemt "${name}", maar ${target.name} heeft geen BOOLEAN-property met die naam`
      );
    }
    if (value !== 'true' && value !== 'false') {
      throw new Error(
        `${label}: data-figma-properties "${name}=${value}" is geen true of false`
      );
    }
    result[name] = value === 'true';
  }
  return result;
}

/**
 * The variant the markup already fixes, before anything is measured.
 *
 * Usually only `data-figma-variant`. A set with `variantFromTag` (Heading)
 * additionally takes an axis from the tag: six levels of the same appearance look
 * the same, so the measurement cannot choose between them and otherwise
 * silently picks the first. An `<h2>` becomes `level=2`; the measurement then only chooses
 * the appearance. If `data-figma-variant` sets that axis itself, that wins.
 */
function variantHint(node, target, label) {
  const explicit = node.instanceVariant;
  const rule = target.variantFromTag;
  if (!rule || (explicit && rule.axis in parseVariant(explicit))) {
    return explicit;
  }

  const value = rule.tags[node.tag];
  if (!value) {
    throw new Error(
      `${label}: ${target.name} haalt zijn ${rule.axis} uit de tag (${Object.keys(rule.tags).join(', ')}), maar dit element is een <${node.tag}>. Wijs het aan met data-figma-variant="${rule.axis}=...".`
    );
  }
  return [explicit, `${rule.axis}=${value}`].filter(Boolean).join(', ');
}

/** The fields about the place of the instance in the host. */
const HOST_PLACEMENT_FIELDS = [
  'x',
  'y',
  'width',
  'height',
  'layoutPositioning',
  'gridColumnAnchorIndex',
  'gridRowAnchorIndex',
  'gridColumnSpan',
  'gridRowSpan',
  'layoutAlign',
  'rotation',
];

/**
 * Converts a measured subtree to an instance of its component.
 *
 * @param {object} measured the measured spec of the subtree, including its placement
 *   in the host
 * @param {object} node the measured DOM node, for `data-figma-variant`
 * @param {object} target the target set: `{ name, page, components, wrapped,
 *   exposed }`
 */
export function toInstance(measured, node, target, label) {
  const { component, overrides, properties } = chooseVariant(
    measured,
    target,
    variantHint(node, target, label),
    label
  );

  const instance = {
    type: 'INSTANCE',
    name: target.name,
    component: target.name,
    page: target.page,
    variant: component.name,
  };
  for (const field of HOST_PLACEMENT_FIELDS) {
    if (measured[field] !== undefined) instance[field] = measured[field];
  }
  // Visually hidden in the host, like the NumberBadge that is turned off
  // in a MenuLink; see `collectDifferences`.
  if (measured.visible === false) instance.visible = false;

  // The sizing of the instance comes from the host. A component that collapses to text
  // has none itself (a text layer hugs), and in the host it then sits
  // at the width the text got there.
  instance.layoutSizingHorizontal = measured.layoutSizingHorizontal ?? 'HUG';

  // A fixed width equal to the natural width of the
  // component says nothing about the host: then the instance hugs, just like the
  // component itself. Without this a Button in the footer of a
  // ModalDialog sat at a fixed 129px, measured including the chevrons that are off in Figma via
  // `showIconStart` and `showIconEnd`, and so it was too wide there.
  if (
    instance.layoutSizingHorizontal === 'FIXED' &&
    component.node.layoutSizingHorizontal === 'HUG' &&
    Math.abs((measured.width ?? 0) - (component.node.width ?? -1)) < 0.5
  ) {
    instance.layoutSizingHorizontal = 'HUG';
  }
  instance.layoutSizingVertical = target.wrapped
    ? 'HUG'
    : (measured.layoutSizingVertical ?? 'HUG');

  // The same for the height. An absolutely placed instance (the button in
  // DateInput) is always fixed in the host, but with exactly the height of
  // the component. Fixed would keep it at the measured 40px on `vp-large`,
  // while the Button itself grows there with its bound icon size (#328).
  if (
    instance.layoutSizingVertical === 'FIXED' &&
    component.node.layoutSizingVertical === 'HUG' &&
    Math.abs((measured.height ?? 0) - (component.node.height ?? -1)) < 0.5
  ) {
    instance.layoutSizingVertical = 'HUG';
  }

  // A Logo: a fixed size, and the aspect ratio is fixed in the component.
  // On FILL or HUG Figma would stretch the shapes in one direction. The height
  // is bound to its token (`page-header/logo/max-block-size`), as in the
  // CSS. The rest of the differences are on the shapes; see `collectDifferences`.
  if (target.flatSvg) {
    instance.layoutSizingHorizontal = 'FIXED';
    instance.layoutSizingVertical = 'FIXED';
    const size = Object.fromEntries(
      Object.entries(measured.boundVariables ?? {}).filter(([field]) =>
        ['width', 'height'].includes(field)
      )
    );
    if (Object.keys(size).length) instance.boundVariables = size;
    const rest = overrides.filter((override) => override.path.length > 0);
    overrides.length = 0;
    overrides.push(...rest);
  }

  // The text inside such an instance must stretch along, otherwise it does not wrap
  // when the instance fills the width in the host. That is an override on the
  // nested layer, and one of the things to confirm in Figma itself.
  if (target.wrapped && instance.layoutSizingHorizontal === 'FILL') {
    const existing = overrides.find((override) => override.path.length === 1);
    if (existing) existing.layoutSizingHorizontal = 'FILL';
    else overrides.push({ path: [0], layoutSizingHorizontal: 'FILL' });
  }

  // An instance that hugs its content in the host, while a child in the
  // target set fills the width. The MenuLink set is measured in a vertical menu,
  // where the link fills the whole item; in the horizontal menu of PageHeader
  // the item is as wide as its link. A FILL child in a HUG instance
  // stretches the item in Figma, so the child hugs here too.
  if (
    instance.layoutSizingHorizontal === 'HUG' &&
    component.node.layoutMode === 'HORIZONTAL'
  ) {
    (component.node.children ?? []).forEach((child, index) => {
      if (child.layoutSizingHorizontal !== 'FILL') return;
      const sizing =
        child.layoutMode && child.layoutMode !== 'NONE' ? 'HUG' : 'FIXED';
      const existing = overrides.find(
        (override) => override.path.length === 1 && override.path[0] === index
      );
      if (existing) existing.layoutSizingHorizontal = sizing;
      else overrides.push({ path: [index], layoutSizingHorizontal: sizing });
    });
  }

  if (overrides.length) instance.overrides = overrides;
  const all = {
    ...properties,
    ...explicitProperties(node, target, label),
  };
  if (Object.keys(all).length) instance.properties = all;
  // An instance of a component with its own properties becomes "exposed": then
  // the label and the options of the Heading simply appear in the panel of the
  // HeadingGroup, without the host having to declare them again.
  if (target.exposed) instance.exposed = true;
  if (measured.componentSlot) instance.componentSlot = measured.componentSlot;

  return instance;
}

// =============================================================================
// ORDER
// =============================================================================

/**
 * Sorts the matrices in an order where every target set comes before its composition.
 *
 * @param {string[]} keys
 * @param {(key: string) => string[]} dependenciesOf the matrix keys a
 *   matrix depends on
 */
export function dependencyOrder(keys, dependenciesOf) {
  const ordered = [];
  const state = new Map();

  const visit = (key, trail) => {
    if (state.get(key) === 'done') return;
    if (state.get(key) === 'busy') {
      throw new Error(
        `Een kringverwijzing tussen componenten: ${[...trail, key].join(' -> ')}`
      );
    }
    state.set(key, 'busy');
    for (const dependency of dependenciesOf(key)) {
      if (keys.includes(dependency)) visit(dependency, [...trail, key]);
    }
    state.set(key, 'done');
    ordered.push(key);
  };

  for (const key of keys) visit(key, []);
  return ordered;
}
