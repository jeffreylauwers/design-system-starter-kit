/**
 * The pages this plugin manages.
 *
 * The icon set is on `dsn/Icons` and every component set on its own
 * `dsn/{Component}`. Everything under one `dsn/` prefix, so the plugin can sort those
 * pages alphabetically without touching the designer's
 * pages.
 */

import { PAGE_PREFIX } from './contract.js';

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

/** Looks up the page with this name, or creates it. */
export async function findOrCreatePage(name) {
  await loadAllPages();

  const existing = figma.root.children.find(
    (page) => page.type === 'PAGE' && page.name === name
  );
  if (existing) return existing;

  const page = figma.createPage();
  page.name = name;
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
 * Sorts the `dsn/` pages alphabetically.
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
    if (page.name.startsWith(PAGE_PREFIX)) {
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
