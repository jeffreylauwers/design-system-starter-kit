/**
 * Builds the icon set from `figma-sync/dist/icons.json`.
 *
 * Why this is a different import from the components: here there is no
 * variant matrix and no measured geometry. There are 51 standalone components with
 * one fixed size, and the only thing that really matters is that a second import
 * *updates* existing icons instead of replacing them.
 *
 * That last point is why an existing component is never discarded and
 * recreated: every instance in the file hangs on the node id
 * of the component. A new component with the same name is to Figma a
 * different component, and all placed icons would detach. The content is
 * therefore replaced inside the existing component.
 */

import {
  createStats,
  loadVariableIndex,
  paintsForVector,
  requireCollections,
} from './bindings.js';
import { assertSchema, ICON_PAGE } from './contract.js';
import {
  findOrCreatePage,
  findPage,
  loadAllPages,
  migrateLegacyPages,
  openPage,
  sortManagedPages,
} from './pages.js';
import { YIELD_EVERY, yieldToUi } from './progress.js';

/** How many icons side by side, and how much space around them. */
const COLUMNS = 10;
const CELL = 72;

/**
 * Converts the strokes of a line icon to fills.
 *
 * Without this step the color of an icon is sometimes a `stroke` and sometimes a
 * `fill`, depending on whether Tabler drew the icon as line or as fill. An
 * instance swap then switches between two layers that take their color from a different field,
 * and the override that was on `fills` lands nowhere on the new icon.
 * After converting, every icon has exactly one `fills`.
 *
 * `outlineStroke()` returns a new node and leaves the original. Where
 * that new node lands is not fixed: in practice it turns out it can be the current
 * page instead of the parent of the original. It is
 * therefore put in `parent` explicitly. Figma keeps the absolute
 * position when re-parenting, so the shape stays where it was.
 */
function outlineStrokes(nodes, parent, icon, log) {
  const drawn = [];

  for (const node of nodes) {
    const hasStroke = Array.isArray(node.strokes) && node.strokes.length;
    if (!hasStroke) {
      drawn.push(node);
      continue;
    }

    let outlined = null;
    try {
      outlined = node.outlineStroke();
    } catch (error) {
      log.warn(
        `${icon.name}: een lijn kon niet naar een vlak omgezet worden (${error.message}); het icoon houdt een stroke`
      );
    }

    if (!outlined) {
      drawn.push(node);
      continue;
    }

    if (outlined.parent !== parent) parent.appendChild(outlined);

    if (Array.isArray(node.fills) && node.fills.length) {
      node.strokes = [];
      drawn.push(node);
    } else {
      node.remove();
    }
    drawn.push(outlined);
  }

  return drawn;
}

/**
 * Fills `component` with exactly one layer path: `Group > Shape`.
 *
 * This is the core of a usable icon set. An instance swap switches the
 * `mainComponent` of an instance, but the color overrides on it
 * are found back by Figma via the **layer path**. If the layer structure differs per
 * icon, the override lands on a different layer than intended after a swap, or
 * on none at all: then the glyph keeps the default color of the icon component
 * and another layer gets the color meant for the glyph.
 *
 * One shape for all 51 icons makes that problem impossible. The same shape
 * that is also kept by hand, so a swap between a generated
 * and a handmade icon works just as well.
 *
 * The building happens entirely inside the frame `createNodeFromSvg`
 * returns; only the finished `Group` moves to the component. That way only
 * one node has to change parent instead of all the separate vectors, and
 * `flatten` and `group` always have nodes and parent together.
 */
function fillWithSvg(component, icon, context) {
  for (const child of [...component.children]) child.remove();

  const source = figma.createNodeFromSvg(icon.svg);
  const drawn = outlineStrokes([...source.children], source, icon, context.log);

  if (!drawn.length) {
    context.log.warn(`${icon.name}: de SVG leverde geen tekenbare laag op`);
    source.remove();
    return;
  }

  const shape = figma.flatten(drawn, source);
  shape.name = 'Shape';
  // After flattening the color is always a fill; the binding then belongs there
  // too, and no longer on a stroke that no longer exists.
  shape.fills = paintsForVector(icon, context);
  shape.strokes = [];

  const group = figma.group([shape], source);
  group.name = 'Group';

  // Figma keeps the absolute position when re-parenting, and `source` sits
  // somewhere other than the component. The offset within the 24x24 frame is
  // therefore remembered and restored.
  const { x, y } = group;
  component.appendChild(group);
  group.x = x;
  group.y = y;
  source.remove();

  // Without this the shape stays in place when a designer enlarges the instance,
  // and only the frame grows.
  try {
    shape.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };
  } catch (error) {
    context.log.warn(
      `${icon.name}: constraints niet toegestaan (${error.message}); het icoon schaalt niet mee`
    );
  }
}

/**
 * The icon components in this file, by name.
 *
 * This is the link between the two imports: an icon in a component set
 * becomes an instance of the component here, and that is what an
 * instance swap property needs to be able to swap something.
 *
 * If the page is missing, an empty index comes back. The component import
 * then falls back to a baked-in SVG and reports that; refusing would mean
 * that without an icon set you could not import any components at all.
 *
 * @returns {Promise<Map<string, ComponentNode>>}
 */
export async function loadIconIndex(pageName = ICON_PAGE) {
  await loadAllPages();

  const page = findPage(pageName, (candidate) =>
    candidate.children.some((node) => node.type === 'COMPONENT')
  );
  if (!page) return new Map();

  return new Map(
    page.children
      .filter((node) => node.type === 'COMPONENT')
      .map((node) => [node.name, node])
  );
}

/**
 * Imports the icon set.
 *
 * @param {object} payload the content of figma-sync/dist/icons.json
 * @param {object} log collector with .info/.warn/.error
 */
export async function importIconSet(payload, log) {
  assertSchema(payload, 'icons');

  const spec = payload.iconSet;

  if (spec.page !== ICON_PAGE) {
    log.warn(
      `De generator zet de iconen op "${spec.page}", de componentimport zoekt ze op "${ICON_PAGE}". Instance swap properties vinden ze daar niet.`
    );
  }

  // The same trade-off as for the components: an icon set with a fixed color
  // does not follow the theme switch, and that is half of what an icon set in
  // a design system must do.
  log.progress?.('variables lezen');
  const variables = await loadVariableIndex();
  requireCollections(payload.bindings?.collections ?? [], variables);

  const stats = createStats();
  const context = { log, variables, stats };

  await migrateLegacyPages(log);
  const iconNames = new Set(spec.icons.map((icon) => icon.name));
  const page = await findOrCreatePage(spec.page, (candidate) =>
    candidate.children.some(
      (node) => node.type === 'COMPONENT' && iconNames.has(node.name)
    )
  );
  // The icon page sits among the component pages in the list, so it belongs
  // in the same alphabetical order.
  await sortManagedPages();
  const existing = new Map(
    page.children
      .filter((node) => node.type === 'COMPONENT')
      .map((node) => [node.name, node])
  );

  let created = 0;
  let updated = 0;

  // `createNodeFromSvg` puts its frame on the **current** page, and
  // `outlineStroke()` turns out to be able to put its result there too.
  // Building while another page is open therefore means `flatten` and
  // `group` get nodes and parent on different pages, and Figma refuses
  // that: "Grouped nodes must be in the same page as the parent". By opening the
  // icon page everything happens on one page. The page the designer
  // had open goes back on top afterwards, because a component import puts its
  // set on `figma.currentPage`.
  const previousPage = figma.currentPage;
  await openPage(page);

  try {
    for (const [index, icon] of spec.icons.entries()) {
      log.progress?.(
        `icoon ${index + 1} van ${spec.icons.length}: ${icon.name}`
      );
      // Without an await point in this loop no message reaches the UI before
      // all 51 icons are done; see `yieldToUi`.
      if (index && index % YIELD_EVERY === 0) await yieldToUi();

      const known = existing.get(icon.name);
      const component = known ?? figma.createComponent();

      if (known) {
        updated += 1;
      } else {
        page.appendChild(component);
        component.name = icon.name;
        // Only for a new icon: an existing icon may have been moved by a
        // designer, and pushing it back is not updating but
        // tidying up after someone.
        component.x = (index % COLUMNS) * CELL;
        component.y = Math.floor(index / COLUMNS) * CELL;
        created += 1;
      }

      component.resize(icon.width, icon.height);
      // An icon has no background; without this every component gets the
      // white fill Figma creates by default.
      component.fills = [];
      component.clipsContent = false;
      fillWithSvg(component, icon, context);
    }
  } finally {
    await openPage(previousPage);
  }

  // Icons that disappeared from the assets folder stay. Removing them automatically
  // would detach every instance of them, and that is a decision for
  // a human.
  const removed = [...existing.keys()].filter(
    (name) => !spec.icons.some((icon) => icon.name === name)
  );
  for (const name of removed) {
    log.warn(
      `${name} staat wel in Figma maar niet meer in de assets-map; handmatig verwijderen als dat de bedoeling is`
    );
  }

  log.info(
    `${spec.page}: ${created} iconen toegevoegd, ${updated} bijgewerkt (${stats.bound} aan een variable gebonden)`
  );

  for (const name of stats.missing) {
    log.warn(
      `Variable ${name} bestaat niet in dit bestand; vaste kleur blijft staan`
    );
  }
  for (const warning of payload.warnings ?? []) log.warn(warning);

  // The page is deliberately not opened. A component import puts its set on
  // `figma.currentPage`, so dragging the designer here would mean that
  // a button imported afterwards ends up among the icons.

  return {
    page: spec.page,
    total: spec.icons.length,
    created,
    updated,
    removed,
    bindings: { ...stats, missing: [...stats.missing] },
  };
}
