/**
 * Variant matrix for a column header of Table (`<th scope="col">`).
 *
 * Not a component in code: a Table contains bare `<th>` elements. In Figma it is
 * a part of its own, so a designer sets the text and the sort state per column.
 * It is on the page of Table and is called `__header-cell`; see "Onderdelen van
 * een component" in the README.
 *
 * `sort` is `none` for a column you cannot sort. The other values show the sort
 * button: a real `dsn-button` with all three icons in it, of which the CSS shows
 * the right one based on `aria-sort` on the `<th>`. `align` is `numeric` for a
 * column with `dsn-table__cell--numeric`.
 *
 * `display: table-cell` does not exist in Figma. The cell is a flex row here,
 * which centres its content vertically just like `vertical-align: middle`.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

const ARIA_SORT = {
  unsorted: 'none',
  ascending: 'ascending',
  descending: 'descending',
};

/** The style that makes a table cell a cell in auto layout. */
export const CELL_STYLE =
  'display: flex; align-items: center; flex: 1 1 0; min-inline-size: 0;';

/** All three icons are in the button; the CSS picks one via `aria-sort`. */
const SORT_ICONS = [
  icon('arrows-sort', { className: 'dsn-table__sort-icon--none' }),
  icon('sort-ascending', { className: 'dsn-table__sort-icon--ascending' }),
  icon('sort-descending', { className: 'dsn-table__sort-icon--descending' }),
].join('');

/** One column header; `attributes` go on the `<th>`. */
export function headerCell({ sort, align, attributes }) {
  const numeric =
    align === 'numeric' ? ' class="dsn-table__cell--numeric"' : '';
  const label = `<span data-figma-slot="label"${sort === 'none' ? ' style="flex: 1 1 auto;"' : ''}>${TEKST}</span>`;

  if (sort === 'none') {
    return `<th scope="col"${numeric} ${attributes} style="${CELL_STYLE}">${label}</th>`;
  }

  return `<th scope="col" aria-sort="${ARIA_SORT[sort]}"${numeric} ${attributes} style="${CELL_STYLE}">
      <span class="dsn-table__header-content" style="flex: 1 1 auto;">
        ${label}
        <button type="button" class="dsn-button dsn-button--size-small dsn-button--subtle dsn-button--icon-only dsn-table__sort-button">
          ${SORT_ICONS}
          <span class="dsn-button__label">Sorteer op ${TEKST}</span>
        </button>
      </span>
    </th>`;
}

export default {
  component: 'TableHeaderCell',
  setName: 'dsn-table__header-cell',
  partOf: 'Table',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
    '@dsn-starter-kit/components-html/src/table/table.css',
  ],

  // Half of the table: two columns in 328px.
  wrapperStyle: 'width: 164px;',

  axes: {
    sort: ['none', 'unsorted', 'ascending', 'descending'],
    align: ['start', 'numeric'],
  },

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render({ sort, align }) {
    return `<table class="dsn-table" style="display: block;">
      <thead style="display: block;"><tr style="display: flex;">
        ${headerCell({ sort, align, attributes: 'data-figma-root' })}
      </tr></thead>
    </table>`;
  },
};
