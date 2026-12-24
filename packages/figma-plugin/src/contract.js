/**
 * The contract between the generators and the plugin.
 *
 * Three builds write JSON that this plugin reads: `design-tokens` (the
 * variables), `figma-sync/build-icons.js` (the icon set) and
 * `figma-sync/build-components.js` (the component sets). What that JSON means
 * must be the same on both sides, and was at first written out separately on both sides:
 * the schema names, the page names, and how the plugin builds the root of
 * a component. If such a copy gets out of step, nobody notices until
 * something in Figma is on the wrong page or an instance cannot find its
 * layer.
 *
 * This file lives in the plugin because the plugin has no dependencies:
 * the generators can import it without creating a cycle, and
 * esbuild simply bundles it along. That is also why: no `figma`, no Node, only
 * plain functions.
 */

/** The `$schema` of every file the plugin can read, per kind. */
export const SCHEMAS = {
  variables: 'dsn-figma-variables/1',
  icons: 'dsn-figma-icons/1',
  components: 'dsn-figma-components/1',
};

/**
 * The order in which the kinds must be imported: components
 * bind to variables, and their icons are instances of the icon set.
 */
export const IMPORT_ORDER = ['variables', 'icons', 'components'];

/** The kind of a file that was read, or `null` if the schema is unknown. */
export function kindOf(payload) {
  return (
    Object.keys(SCHEMAS).find((kind) => SCHEMAS[kind] === payload?.$schema) ??
    null
  );
}

/** Refuses a file that does not have the expected schema. */
export function assertSchema(payload, kind) {
  if (payload.$schema === SCHEMAS[kind]) return;
  throw new Error(
    `Onbekend formaat: ${payload.$schema ?? 'geen $schema'}. Verwacht ${SCHEMAS[kind]}.`
  );
}

/**
 * Every page of the library used to start with this. The plugin renames such a
 * page (`dsn/Button` becomes `Button`), see `migrateLegacyPages` in `pages.js`.
 */
export const LEGACY_PAGE_PREFIX = 'dsn/';

/**
 * The page of a component: `Button` is on the page `Button`.
 *
 * One page per component. Putting everything on one page only works as long as there are
 * five: with the full library a page per component is the only
 * arrangement in which a designer finds a component without first scrolling the whole
 * canvas.
 *
 * The name follows the matrix and not the CSS class. The set itself is named `dsn-button`,
 * because that is what a designer searches for in the code; a page list reads
 * better as `Button`, and the plugin sorts that list alphabetically.
 */
export function pageNameFor(component) {
  return component;
}

/**
 * The page of the icon set. A component import looks for the icons here to
 * place instances of them.
 *
 * Deliberately a page of its own with standalone components, not a component set with an
 * `icon` axis. An instance swap property picks from components; a set of 51
 * variants yields one line in that picker, after which the designer still has to
 * search via the variant dropdown. Standalone components are exactly what the
 * swap picker expects.
 */
export const ICON_PAGE = pageNameFor('Icons');

/**
 * How the plugin builds the root of a variant.
 *
 * - `frame`: the root element becomes the component.
 * - `svg`: an SVG that is not an icon (Logo); the component itself is the area,
 *   with the shapes directly inside.
 * - `wrapped`: a root that collapses into text or an icon (Heading,
 *   Paragraph) cannot be itself and gets a frame around it. In an
 *   instance that layer then sits one level deeper.
 *
 * The generator needs to know this to find the layers of an instance back,
 * the plugin to build the component.
 *
 * @param {object} [node] the root spec of a variant
 * @returns {'frame' | 'svg' | 'wrapped'}
 */
export function rootShapeOf(node) {
  if (node?.type === 'FRAME') return 'frame';
  if (node?.type === 'VECTOR' && node.shapes) return 'svg';
  return 'wrapped';
}

/**
 * Puts component sets after the sets they contain instances of: a
 * HeadingGroup after Heading and PreHeading. The other way round the plugin refuses.
 *
 * A set is identified by page and name: a part like `__item` exists
 * on several pages. Whatever cannot be traced to a component set (`null` from
 * `componentSetOf`) keeps its place in the order.
 *
 * @template T
 * @param {T[]} items
 * @param {(item: T) => object | null | undefined} componentSetOf
 * @returns {T[]}
 */
export function dependencyOrder(items, componentSetOf) {
  const bySet = new Map();
  for (const item of items) {
    const set = componentSetOf(item);
    if (set) bySet.set(`${set.page}|${set.name}`, item);
  }

  const ordered = [];
  const done = new Set();
  const visit = (item) => {
    if (done.has(item)) return;
    done.add(item);
    for (const { name, page } of componentSetOf(item)?.dependsOn ?? []) {
      const dependency = bySet.get(`${page}|${name}`);
      if (dependency) visit(dependency);
    }
    ordered.push(item);
  };
  for (const item of items) visit(item);
  return ordered;
}

/**
 * The chosen files as imports in order.
 *
 * The schema determines what is imported, not the file name. A
 * selection in the file picker arrives in alphabetical order, and then
 * button.json would go before variables.json and be refused. After that the
 * component sets among themselves: a HeadingGroup after Heading.
 *
 * @param {{name: string, payload: object}[]} files
 * @returns {{jobs: {name: string, kind: string, payload: object}[],
 *   rejected: {name: string, schema: string | undefined}[]}}
 */
export function planImports(files) {
  const jobs = [];
  const rejected = [];
  for (const { name, payload } of files) {
    const kind = kindOf(payload);
    if (kind) jobs.push({ name, kind, payload });
    else rejected.push({ name, schema: payload?.$schema });
  }

  jobs.sort(
    (a, b) => IMPORT_ORDER.indexOf(a.kind) - IMPORT_ORDER.indexOf(b.kind)
  );
  return {
    jobs: dependencyOrder(jobs, (job) =>
      job.kind === 'components' ? job.payload.componentSet : null
    ),
    rejected,
  };
}
