/**
 * Variant matrix for a cell of Table (`<td>`, or `<th scope="row">`).
 *
 * Not a component in code; in Figma a part on the page of Table, called `__cell`.
 * See `table-header-cell.js` for the column headers and for why the cell is a
 * flex row here.
 *
 * The content is a slot (`data-figma-children`): in code a cell holds anything,
 * such as a StatusBadge, a Link or a Checkbox. The default content is text.
 *
 * `type` follows where the cell is: `data` and `row-header` in the body, `footer`
 * in the `<tfoot>`, where every cell is bold.
 */

import { TEKST } from '../text.js';
import { CELL_STYLE } from './table-header-cell.js';

/** One cell; `attributes` go on the `<td>` or `<th>`. */
export function cell({ type, align = 'start', attributes }) {
  const [open, close] =
    type === 'row-header' ? ['th scope="row"', 'th'] : ['td', 'td'];
  const numeric = align === 'numeric';

  return `<${open}${numeric ? ' class="dsn-table__cell--numeric"' : ''} ${attributes} style="${CELL_STYLE}">
      <div data-figma-children="content" style="display: flex; align-items: center; flex: 1 1 auto;${numeric ? ' justify-content: flex-end;' : ''}">${TEKST}</div>
    </${close}>`;
}

export default {
  component: 'TableCell',
  setName: 'dsn-table__cell',
  partOf: 'Table',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
    '@dsn-starter-kit/components-html/src/table/table.css',
  ],

  // Half of the table: two columns in 328px.
  wrapperStyle: 'width: 164px;',

  axes: {
    type: ['data', 'row-header', 'footer'],
    align: ['start', 'numeric'],
  },

  render({ type, align }) {
    const section = type === 'footer' ? 'tfoot' : 'tbody';
    return `<table class="dsn-table" style="display: block;">
      <${section} style="display: block;"><tr style="display: flex; border: 0;">
        ${cell({ type, align, attributes: 'data-figma-root' })}
      </tr></${section}>
    </table>`;
  },
};
