/**
 * The pages this plugin manages.
 *
 * The icon set is on `Icons` and every component set on a page with the name
 * of its component. The plugin marks those pages in their plugin data, so it
 * can sort them alphabetically without touching the designer's pages.
 */

import { LEGACY_PAGE_PREFIX } from './contract.js';

/** Plugin data key on every page the plugin manages. */
const PAGE_KEY = 'dsn-page';

/**
 * `figma.root.children` can only be read after `loadAllPagesAsync` in a file
 * with dynamic page loading; without that call Figma has thrown an
 * error there since 2024.
 */
export async function loadAllPages() {
  if (typeof figma.loadAllPagesAsync === 'function') {
    await figma.loadAllPagesAsync();
  }
}

/**
 * Whether this page belongs to the plugin.
 *
 * The mark holds the page name, not just "yes". A duplicated page takes its
 * plugin data along, and a designer may give a page another name: in both
 * cases mark and name differ, and the page is the designer's.
 */
function isManaged(page) {
  return page.getPluginData(PAGE_KEY) === page.name;
}

function markManaged(page) {
  page.setPluginData(PAGE_KEY, page.name);
}

/**
 * Gives the pages of an earlier plugin version their current name:
 * `dsn/Button` becomes `Button`.
 *
 * Renaming and not recreating: the sets on the page keep their ids, and with
 * them every placed instance. All pages at once, otherwise the list is half
 * old and half new until every component has been imported again.
 *
 * If the plugin already manages a page with the new name, the old one stays:
 * which of the two sets the instances hang on is not something to guess.
 */
export async function migrateLegacyPages(log) {
  await loadAllPages();

  const pages = figma.root.children.filter((page) => page.type === 'PAGE');
  let renamed = 0;
  for (const page of pages) {
    if (!page.name.startsWith(LEGACY_PAGE_PREFIX)) continue;
    const from = page.name;
    const name = from.slice(LEGACY_PAGE_PREFIX.length);
    if (!name) continue;
    if (pages.some((other) => other.name === name && isManaged(other))) {
      log.warn(
        `Pagina "${from}" is niet hernoemd: "${name}" bestaat al. Zet over wat je nog nodig hebt en verwijder de oude pagina.`
      );
      continue;
    }
    page.name = name;
    markManaged(page);
    renamed += 1;
  }
  if (renamed) {
    log.info(
      `${renamed} pagina's hernoemd: "${LEGACY_PAGE_PREFIX}" staat niet meer voor de naam`
    );
  }
}

/**
 * The page of the library with this name.
 *
 * Without a prefix a designer can have a page with the same name, so the name
 * alone is not enough. An unmarked page only counts if it holds what the
 * import is looking for, for example because a designer removed the prefix by
 * hand before the plugin did.
 *
 * @param {string} name
 * @param {(page: PageNode) => boolean} holds
 * @returns {PageNode | undefined}
 */
export function findPage(name, holds) {
  const named = figma.root.children.filter(
    (page) => page.type === 'PAGE' && page.name === name
  );
  return named.find(isManaged) ?? named.find(holds);
}

/** Looks up the page with this name, or creates it. See `findPage`. */
export async function findOrCreatePage(name, holds) {
  await loadAllPages();

  let page = findPage(name, holds);
  if (!page) {
    page = figma.createPage();
    page.name = name;
  }
  markManaged(page);
  return page;
}

/**
 * Opens a page. In a file with dynamic page loading the synchronous
 * `figma.currentPage =` is no longer allowed; setCurrentPageAsync is the route
 * that is.
 */
export async function openPage(page) {
  if (figma.currentPage === page) return;
  if (typeof figma.setCurrentPageAsync === 'function') {
    await figma.setCurrentPageAsync(page);
  } else {
    figma.currentPage = page;
  }
}

/**
 * Sorts the managed pages alphabetically.
 *
 * Only those pages, and only within the positions they already occupied: the
 * designer's pages stay where they were. A plugin that reorders the
 * whole page list would overturn an arrangement someone made by hand,
 * and that is a bigger intervention than the problem it solves.
 *
 * Moving goes from front to back: if the right page is already at the desired
 * position, nothing happens, and otherwise the desired page is
 * moved there. Everything before that position is then already right, so the page that
 * has to come is guaranteed to be further on and shifts the rest one place.
 *
 * @returns {Promise<string[]>} the new order of the managed pages
 */
export async function sortManagedPages() {
  await loadAllPages();

  const pages = [...figma.root.children];
  const slots = [];
  const managed = [];

  pages.forEach((page, index) => {
    if (isManaged(page)) {
      slots.push(index);
      managed.push(page);
    }
  });

  const sorted = [...managed].sort((a, b) =>
    a.name.localeCompare(b.name, 'nl')
  );

  const target = [...pages];
  slots.forEach((slot, index) => {
    target[slot] = sorted[index];
  });

  for (const [index, page] of target.entries()) {
    if (figma.root.children[index] === page) continue;
    figma.root.insertChild(index, page);
  }

  return sorted.map((page) => page.name);
}
