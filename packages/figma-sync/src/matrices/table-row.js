/**
 * Variant matrix for a row of Table (`<tr>`).
 *
 * Not a component in code; in Figma a part on the page of Table, called `__row`.
 * The cells are in a slot (`data-figma-children`), so a designer adds or removes
 * a column per row. They all fill an equal share of the row, which keeps the
 * columns of the rows aligned: Figma has no column that spans several rows.
 *
 * `section` is the part of the table the row is in, because the border differs:
 * under the header, under a body row, above the footer.
 */

import { cell } from './table-cell.js';
import { headerCell } from './table-header-cell.js';

const TAGS = { header: 'thead', body: 'tbody', footer: 'tfoot' };

const HEADER_CELL = 'data-figma-instance="dsn-table__header-cell"';
const CELL = 'data-figma-instance="dsn-table__cell"';

/** One row in its section; `attributes` go on the `<tr>`. */
export function row({ section, attributes, sectionAttributes = '' }) {
  const tag = TAGS[section];
  const cells = {
    header: [
      headerCell({ sort: 'unsorted', attributes: HEADER_CELL }),
      headerCell({ sort: 'none', attributes: HEADER_CELL }),
    ],
    body: [
      cell({ type: 'row-header', attributes: CELL }),
      cell({ type: 'data', attributes: CELL }),
    ],
    footer: [
      cell({ type: 'footer', attributes: CELL }),
      cell({ type: 'footer', attributes: CELL }),
    ],
  }[section].join('');

  return `<${tag} style="display: block;" ${sectionAttributes}>
      <tr ${attributes} style="display: flex; align-items: center;">${cells}</tr>
    </${tag}>`;
}

export default {
  component: 'TableRow',
  setName: 'dsn-table__row',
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

  wrapperStyle: 'width: 328px;',

  axes: {
    section: Object.keys(TAGS),
  },

  render({ section }) {
    return `<table class="dsn-table" style="display: block;">
      ${row({ section, attributes: 'data-figma-root data-figma-children="cells"' })}
    </table>`;
  },
};
