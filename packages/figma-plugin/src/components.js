/**
 * Imports a complete component set: new or updated.
 *
 * This file only handles the order; the work happens in the modules next to it:
 *
 * - `fonts.js`: which fonts are needed, and loading them
 * - `reuse.js`: resetting an existing variant without losing its layers
 * - `build.js`: building the layers of a variant from the spec
 * - `layout.js`: style, auto layout, placement and sizing of one layer
 * - `properties.js`: component properties, and finding existing variants
 * - `canvas.js`: the plate the variants sit on
 * - `finalize.js`: what can only happen at the end (pinning, effect styles, colors)
 * - `nodes.js`: small operations on a node needed everywhere
 *
 * The order in which Figma properties are set is not free:
 * - `layoutSizing*` on HUG only works once the node itself has a layoutMode
 * - `layoutSizing*` on FILL only works once the node hangs in an auto-layout parent
 * - a text node only accepts characters once the font is loaded
 *
 * Hence: create the node, attach it to the parent, set the style, set layoutMode,
 * build the children, and only last of all its own sizing.
 *
 * The bindings to variables come after that: a `paddingTop` can only
 * be bound once the node has auto layout, and a paint only once it exists.
 */

import {
  createStats,
  loadVariableIndex,
  requireCollections,
} from './bindings.js';
import {
  applyFrame,
  buildNode,
  buildSvgComponent,
  dropStaleContentSlots,
} from './build.js';
import {
  applyCanvas,
  findOrCreateCanvasFrame,
  placeBesideOthers,
} from './canvas.js';
import { assertSchema, rootShapeOf } from './contract.js';
import {
  applyEffectStyles,
  pinAbsolute,
  recolorIcons,
  reportBindings,
  verifyIconColors,
} from './finalize.js';
import { collectFonts, loadFonts } from './fonts.js';
import { loadIconIndex } from './icons.js';
import { resolveInstanceTargets } from './instances.js';
import { applySizing } from './layout.js';
import {
  findOrCreatePage,
  migrateLegacyPages,
  openPage,
  sortManagedPages,
} from './pages.js';
import { YIELD_EVERY, yieldToUi } from './progress.js';
import {
  applyComponentProperties,
  axesOf,
  variantFinder,
} from './properties.js';
import { createVariantState, dropUnused, resetVariant } from './reuse.js';

/**
 * Imports a complete component set: new or updated.
 *
 * If a set with this name is already on the page, it is updated.
 * Every placed instance hangs on the node id of its variant, so a
 * variant that is recreated detaches every instance; see
 * `resetVariant`.
 *
 * @param {object} payload the content of a {component}.json
 * @param {object} log collector with .info/.warn/.error
 */
export async function importComponentSet(payload, log) {
  assertSchema(payload, 'components');

  const spec = payload.componentSet;

  // Load all fonts of all variants at once.
  log.progress?.(`${spec.name}: fonts laden`);
  const fonts = new Map();
  for (const component of spec.components) collectFonts(component.node, fonts);
  const loaded = await loadFonts(fonts, log);

  // The variables must exist before any layers are bound to them.
  log.progress?.(`${spec.name}: variables lezen`);
  const variables = await loadVariableIndex();
  requireCollections(payload.bindings?.collections ?? [], variables);

  // Before anything is looked up by page: icons, nested sets and the page of
  // this set itself.
  await migrateLegacyPages(log);

  // The icon components from an earlier icons.json import. If they are missing,
  // the icons are baked in and buildIcon reports that.
  log.progress?.(`${spec.name}: iconen zoeken`);
  const icons = await loadIconIndex();

  // The sets this set contains instances of. If one is missing, the
  // import stops here, before any page or variant is touched.
  log.progress?.(`${spec.name}: geneste componenten zoeken`);
  const instanceTargets = await resolveInstanceTargets(spec, log);

  // What applies to the whole import. What applies per variant lives in
  // `context.variant`, which every variant gets fresh; see `createVariantState`.
  const stats = createStats();
  const context = {
    fonts: loaded,
    log,
    variables,
    stats,
    icons,
    instanceTargets,
    // Icons already reported as baked in; one message per icon.
    inlinedIcons: new Set(),
    // Per icon layer the paints that must go over it; repeated at the end.
    recolors: [],
    // Absolute layers with constraints; set at the end, see `pinAbsolute`.
    pinned: [],
    // Every layer with a color variable, icons and text. Only for the
    // color measurement of the smoke test (`scripts/diagnose.js`).
    colorChecks: [],
    // Layers that get an effect style; applied at the end, see
    // `applyEffectStyles`.
    effectStyleQueue: [],
    // Names of slots that disappeared from the spec; see `dropStaleContentSlots`.
    staleSlots: new Set(),
    // The variant being built now; only set during the build loop.
    variant: null,
  };

  // One page per component. `createNodeFromSvg` (for the baked-in icons)
  // and `combineAsVariants` work on the current page, so it must actually be
  // open and not just exist.
  const page = spec.page
    ? await findOrCreatePage(spec.page, (candidate) =>
        candidate.children.some((node) => node.name === spec.name)
      )
    : figma.currentPage;
  await openPage(page);

  // A matrix without axes yields one component without variant properties.
  // A component set in Figma must have an axis, so such a component does not become
  // a set: it is a standalone component in a canvas frame of its own.
  const single =
    spec.components.length === 1 &&
    Object.keys(spec.components[0].variantProperties ?? {}).length === 0;

  // An existing set is updated, not replaced. Every placed
  // instance hangs on the node id of its variant; a new variant with
  // the same name is a different component to Figma and detaches every instance.
  const existingSets = page.children.filter(
    (node) => node.type === 'COMPONENT_SET' && node.name === spec.name
  );

  // A set that has become a standalone component cannot be updated: the
  // node type differs. It goes away, and that detaches the instances that
  // hung on it. That is why the log says so in so many words.
  if (single && existingSets.length) {
    for (const stale of existingSets) stale.remove();
    log.warn(
      `"${spec.name}" was een component set met een kunstmatige as en is nu een los component. De oude set is verwijderd; instances die je ervan had geplaatst zijn losgelaten en moeten opnieuw.`
    );
  }

  const target = single ? null : (existingSets[0] ?? null);

  if (!single && existingSets.length > 1) {
    log.warn(
      `Er staan ${existingSets.length} sets "${spec.name}" op ${page.name}; alleen de bovenste is bijgewerkt. De rest komt uit een oudere plugin-versie en kan weg zodra de instances zijn overgezet.`
    );
  }

  // The canvas frame of a standalone component. A set is itself the plate its
  // variants sit on; a standalone component needs a frame around it for that,
  // otherwise it sits unreadably on the gray of
  // Figma in `start-dark`.
  const canvasFrame = single ? findOrCreateCanvasFrame(page, spec.name) : null;

  const knownVariants = new Map(
    ((single ? canvasFrame : target)?.children ?? [])
      .filter((node) => node.type === 'COMPONENT')
      .map((node) => [node.name, node])
  );
  const findKnown = variantFinder(knownVariants, spec.variantAxes);

  // During the build the set must not have auto layout. A variant that hangs in
  // an auto-layout parent gets different sizing rules than one standing alone on
  // the page, and then a second import would yield something different from the
  // first. `applyCanvas` restores the stacking further on.
  if (target) target.layoutMode = 'NONE';
  if (canvasFrame) canvasFrame.layoutMode = 'NONE';

  const components = [];
  const variantSlots = [];
  let created = 0;
  let updated = 0;
  let cursorX = 0;

  for (const [index, component] of spec.components.entries()) {
    log.progress?.(
      `${spec.name}: variant ${index + 1} van ${spec.components.length}`
    );
    if (index && index % YIELD_EVERY === 0) await yieldToUi();

    const known = findKnown(component);
    const wrapper = known ?? figma.createComponent();

    // The variant name is on it from the start and stays on it throughout the
    // build. A component set derives its variant axes from the names of
    // its children, and on the update route this wrapper already hangs in it: a
    // wrapper that is named "dsn-link" even for a moment is not a valid variant there,
    // and Figma does not tolerate nine wrappers with that name at once. Hence
    // also the name as a separate argument to `applyFrame`, which otherwise puts the name of
    // the root element over it.
    wrapper.name = component.name;

    // How the root is built; the generator uses the same rule.
    const rootShape = rootShapeOf(component.node);

    context.variant = createVariantState(wrapper);

    if (known) {
      await resetVariant(wrapper, context, {
        keepText: component.node.type === 'TEXT',
        keepSvg: rootShape === 'svg' ? component.node.svg : null,
      });
      updated += 1;
    } else {
      // A new variant hangs in the set right away if it exists already; otherwise on
      // the page, where `combineAsVariants` will pick it up. The name is
      // already on it, because a set with an invalidly named child is broken.
      (target ?? canvasFrame ?? page).appendChild(wrapper);
      created += 1;
    }

    // Where the layers of this variant start in `colorChecks`. The measurement reads
    // a layer back via its path from the variant, and that path does not exist
    // without knowing which variant a layer belongs to.
    const checksBefore = context.colorChecks.length;

    // The root element becomes the component. An extra frame around it would add an
    // empty layer with the same auto layout, and that is exactly the
    // nesting that makes a Figma library unworkable.
    if (rootShape === 'frame') {
      applyFrame(wrapper, component.node, context, component.name);
      applySizing(wrapper, component.node, log, context);
    } else if (rootShape === 'svg') {
      // An SVG that is not an icon (Logo): the component itself is the area with
      // the shapes inside; see `buildSvgComponent`.
      buildSvgComponent(wrapper, component.node, context);
    } else {
      // A component that collapses entirely into text or an icon cannot
      // be itself; it does get a frame around it.
      wrapper.layoutMode = 'HORIZONTAL';
      wrapper.primaryAxisSizingMode = 'AUTO';
      wrapper.counterAxisSizingMode = 'AUTO';
      wrapper.fills = [];
      buildNode(component.node, wrapper, context);
    }

    // Only on a fresh import: lay the variants out side by side so
    // combineAsVariants can pick them up. If the variant is already in a set,
    // the auto layout of that set determines its place.
    if (!target && !single) {
      wrapper.x = cursorX;
      wrapper.y = 0;
      cursorX += wrapper.width + 40;
      if ((index + 1) % 6 === 0) cursorX = 0;
    }

    dropUnused(context);

    for (const check of context.colorChecks.slice(checksBefore)) {
      check.variant = wrapper;
    }

    components.push(wrapper);
    variantSlots.push({ component: wrapper, slots: context.variant.slots });
  }
  context.variant = null;

  let set = target;
  if (single) {
    // Nothing to combine: the component is already in its canvas frame.
    set = null;
  } else if (!set) {
    try {
      set = figma.combineAsVariants(components, page);
      set.name = spec.name;
      placeBesideOthers(page, set);
    } catch (error) {
      log.error(
        `Component set "${spec.name}" kon niet gecombineerd worden: ${error.message}. De losse varianten staan wel op de pagina.`
      );
      return {
        name: spec.name,
        variants: components.length,
        created,
        updated,
        orphans: [],
        combined: false,
        bindings: reportBindings(payload, stats, log),
      };
    }
  }

  // Variants that disappeared from the spec stay. Removing them automatically
  // would detach every instance of them, and that is a decision for
  // a human. The same trade-off as for an icon that drops out of the assets folder.
  //
  // One exception: a variant that carries different axes than the spec. Figma
  // requires every child of a set to have exactly the same variant properties;
  // a child with an axis that no longer exists, or without an axis that was
  // added, puts the set in an error state. Then
  // `componentPropertyDefinitions` throws and nothing of the whole import
  // lands. Leaving such a variant is therefore not a careful choice but a
  // broken set. Seen with FormFieldLabel, when the `suffix` axis
  // disappeared: two old variants kept the set broken and the properties could
  // not be applied that round.
  const specAxes = Object.keys(spec.variantAxes ?? {})
    .sort()
    .join('|');
  const inSpec = new Set(spec.components.map((component) => component.name));
  const leftovers = [...knownVariants].filter(([name]) => !inSpec.has(name));
  const orphans = [];
  for (const [name, node] of leftovers) {
    if (axesOf(name).sort().join('|') !== specAxes) {
      node.remove();
      log.warn(
        `Variant "${name}" is verwijderd: hij draagt andere assen dan de spec (${specAxes.split('|').join(', ')}). Een set waarin de kinderen verschillende assen dragen is voor Figma een set met fouten, en dan mislukken de component properties.`
      );
      continue;
    }
    orphans.push(name);
    log.warn(
      `Variant "${name}" staat wel in ${spec.name} in Figma maar niet meer in de spec; handmatig verwijderen als dat de bedoeling is`
    );
  }

  // Put the variants in the order of the spec. A variant that is
  // added again otherwise hangs at the end of the child list, and then a
  // restored `state=hover` sits at the bottom of the plate instead of with its own
  // size. Variants that are no longer in the spec thereby move to
  // the back, and that is exactly where they belong.
  // The plate the result sits on: the set itself, or the canvas frame of
  // a standalone component.
  const canvasNode = single ? canvasFrame : set;

  components.forEach((variant, index) => {
    if (canvasNode.children[index] !== variant) {
      canvasNode.insertChild(index, variant);
    }
  });

  applyCanvas(canvasNode, spec.canvas, context);

  // Standalone components on the page, outside the set or the canvas frame. They
  // remain when an import breaks off halfway: the variants are then already
  // built but never combined. They look like the component and are
  // not, so they should be reported. The plugin does not discard them;
  // they may also be a designer's work.
  const loose = page.children.filter(
    (node) => node.type === 'COMPONENT' && node !== canvasNode
  );
  if (loose.length) {
    const names = loose
      .slice(0, 3)
      .map((node) => `"${node.name}"`)
      .join(', ');
    log.warn(
      `Er ${loose.length === 1 ? 'staat 1 los component' : `staan ${loose.length} losse componenten`} op ${page.name}, buiten de set: ${names}${loose.length > 3 ? ', ...' : ''}. Dat blijft over als een import halverwege afbreekt; verwijder het met de hand.`
    );
  }

  log.info(
    single
      ? `${spec.name}: los component (${created} nieuw, ${updated} bijgewerkt)`
      : `${spec.name}: ${components.length} varianten (${created} nieuw, ${updated} bijgewerkt)`
  );
  reportBindings(payload, stats, log);

  // After combineAsVariants: component properties belong on the set, not on the
  // separate variants. For a standalone component they belong on the component itself; the
  // canvas frame around it is not a component and cannot carry them.
  log.progress?.(`${spec.name}: properties leggen`);
  const properties = applyComponentProperties(
    single ? components[0] : set,
    spec.componentProperties,
    variantSlots,
    context
  );

  dropStaleContentSlots(single ? components[0] : set, context.staleSlots, log);

  pinAbsolute(context);

  log.progress?.(`${spec.name}: schaduwen leggen`);
  const effectStyles = await applyEffectStyles(context);
  if (payload.bindings?.styled) {
    log.info(
      `${effectStyles.applied} lagen aan een effect style gehangen van de ${payload.bindings.styled} verwachte`
    );
  }

  // Last of all, after linking the properties: see `recolorIcons`.
  log.progress?.(`${spec.name}: kleuren zetten`);
  const recolored = recolorIcons(context);
  const lostColors = verifyIconColors(context);

  if (payload.warnings && payload.warnings.length) {
    for (const warning of payload.warnings) log.warn(warning);
  }

  // Only after the page exists: the new page must be included in the sorting.
  log.progress?.("pagina's sorteren");
  await sortManagedPages();

  figma.currentPage.selection = [canvasNode];
  figma.viewport.scrollAndZoomIntoView([canvasNode]);

  return {
    name: spec.name,
    page: page.name,
    variants: components.length,
    created,
    updated,
    orphans,
    recolored,
    lostColors,
    // For the color measurement of the smoke test; see `scripts/diagnose.js`.
    colorChecks: context.colorChecks,
    combined: !single,
    single,
    bindings: { ...stats, missing: [...stats.missing] },
    effectStyles,
    properties,
  };
}
