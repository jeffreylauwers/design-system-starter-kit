/**
 * Variant matrix for Table.
 *
 * Built from parts, just like in code: a Table holds rows, and a row holds cells.
 * The rows are in a slot (`data-figma-children`), so a designer adds or removes
 * rows in the instance, without detaching. The default content is a header and
 * two body rows, instances of `__row` (`dsn-table__row`), which hold instances of
 * `__header-cell` and `__cell`. Sorting and alignment are on those cells and not
 * on the table: they differ per column.
 *
 * `display: table` does not exist in Figma. The markup therefore uses the real
 * elements and classes, so the CSS applies, but with flex as layout. The caption
 * is a `<div>`, because a `<caption>` can only be inside the `<table>`, and here
 * that is the slot.
 */

import { TEKST } from '../text.js';
import { row } from './table-row.js';

const ROW = {
  attributes: 'data-figma-instance="dsn-table__row"',
  // The section itself draws nothing; the row is what a designer works with.
  sectionAttributes: 'data-figma-unwrap',
};

export default {
  component: 'Table',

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

  componentProperties: [{ name: 'caption', type: 'TEXT', slot: 'caption' }],

  render() {
    return `<div class="dsn-table-wrapper" data-figma-root style="display: flex; flex-direction: column;">
      <div class="dsn-table__caption"><span data-figma-slot="caption">${TEKST}</span></div>
      <table class="dsn-table" data-figma-instance="none" data-figma-children="rows" style="display: flex; flex-direction: column;">
        ${row({ section: 'header', ...ROW })}
        ${row({ section: 'body', ...ROW })}
        ${row({ section: 'body', ...ROW })}
      </table>
    </div>`;
  },
};
