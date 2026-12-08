/**
 * Variant matrix for Table.
 *
 * The heaviest translation of all: a `<table>` is `display: table`, a
 * layout model Figma does not know. What it is, though, is a vertical stack of
 * rows whose cells sit side by side, and that is exactly vertical and
 * horizontal auto layout. The promotion of block elements now does that, and this
 * component is the reason it had to work horizontally too.
 *
 * The sort button is a real `dsn-button` in the subtle variant, icon-only, with
 * all three sort icons in it; the CSS shows the right one based on
 * `aria-sort` on the `<th>`. Without a sorted column in the matrix you only see
 * the neutral state in Figma, so that is on an axis.
 *
 * `table.css` declares `@dsn-depends-on: button`, so button.css belongs in the
 * css list below. Without that import the button gets the browser's default
 * button chrome and the label stays next to the icon.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

export default {
  component: 'Table',

  // The sort button is an instance of the icon-only Button. Of the three
  // icons only the visible one is measured, and that goes along as the instance swap
  // `icon`.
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

  wrapperStyle: 'width: 328px;',

  axes: {
    sort: ['unsorted', 'ascending'],
  },

  // The caption is required in code and always visible, so it is in
  // every variant. The text is a property, not an axis.
  componentProperties: [{ name: 'caption', type: 'TEXT', slot: 'caption' }],

  render({ sort }) {
    const captionMarkup = `<caption class="dsn-table__caption" data-figma-slot="caption">${TEKST}</caption>`;

    // All three icons are in the button; the CSS chooses via `aria-sort` which one
    // is visible. That is also why `sort` is an axis and not a property: the
    // state is on the `<th>` and determines what is drawn.
    const sortIcons = [
      icon('arrows-sort', { className: 'dsn-table__sort-icon--none' }),
      icon('sort-ascending', { className: 'dsn-table__sort-icon--ascending' }),
      icon('sort-descending', {
        className: 'dsn-table__sort-icon--descending',
      }),
    ].join('');

    const sortableHeader = () =>
      `<th scope="col" aria-sort="${sort === 'ascending' ? 'ascending' : 'none'}">
         <span class="dsn-table__header-content">
           ${TEKST}
           <button type="button" class="dsn-button dsn-button--size-small dsn-button--subtle dsn-button--icon-only dsn-table__sort-button">
             ${sortIcons}
             <span class="dsn-button__label">Sorteer op ${TEKST}</span>
           </button>
         </span>
       </th>`;

    const bodyRow = () =>
      `<tr>
         <th scope="row">${TEKST}</th>
         <td>${TEKST}</td>
       </tr>`;

    return `<div class="dsn-table-wrapper" data-figma-root>
      <table class="dsn-table">
        ${captionMarkup}
        <thead><tr>${sortableHeader()}<th scope="col">${TEKST}</th></tr></thead>
        <tbody>${bodyRow()}${bodyRow()}</tbody>
      </table>
    </div>`;
  },
};
