/**
 * Variant matrix for DataList.
 *
 * A `<dl>` with a key, a value and optionally an action per row. The docs
 * deliberately call them key and value, not key cell and value cell.
 *
 * Two views, and both are in Figma. Below 44em the row is a
 * stacked flex column; from 44em the CSS puts the list on `display: grid` with
 * three columns and the row on `grid-template-columns: subgrid`. The `viewport` axis
 * chooses the measurement width: `small` at 360px with a wrapper of 328, `large` at
 * 1440px with a wrapper of 1168. That 1168 is where DataList sits in a page:
 * `--dsn-page-max-inline-size` (75rem) minus twice
 * `--dsn-page-body-padding-inline` (16px).
 *
 * Figma has no subgrid. The row therefore gets the tracks of the list
 * imposed; see `resolveSubgrid` in to-figma.js.
 *
 * The actions are instances of the Link set.
 *
 * Stacked, the actions have a `margin-block-start`. Figma has no margins, so
 * here that space is padding on the same element, with the same token.
 */

import { TEKST } from '../text.js';
import { linkInstance } from '../nested.js';

export default {
  component: 'DataList',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/link/link.css',
    '@dsn-starter-kit/components-html/src/data-list/data-list.css',
  ],

  axes: {
    border: ['with-border', 'no-border'],
    actions: ['with-actions', 'no-actions'],
    viewport: ['small', 'large'],
  },

  // DataList sits inside `dsn-page-body__inner`, so the wide measurement is the
  // content width of a desktop page: `--dsn-page-max-inline-size` (75rem)
  // minus twice `--dsn-page-body-padding-inline` (16px). The viewport itself
  // must be 1440, though, because the layout switch is a media query at 44em.
  viewportAxis: 'viewport',
  viewports: {
    small: { width: 360, wrapperStyle: 'width: 328px;' },
    large: { width: 1440, wrapperStyle: 'width: 1168px;' },
  },

  render({ border, actions, viewport }) {
    const actionsStyle =
      viewport === 'small'
        ? ' style="margin-block-start: 0; padding-block-start: var(--dsn-data-list-actions-margin-block-start-stacked);"'
        : '';

    const classes = [
      'dsn-data-list',
      border === 'no-border' && 'dsn-data-list--no-border',
    ]
      .filter(Boolean)
      .join(' ');

    const actionMarkup =
      actions === 'with-actions'
        ? `<dd class="dsn-data-list__actions"${actionsStyle}>
             <ul class="dsn-data-list__actions-list">
               <li class="dsn-data-list__actions-list-item">${linkInstance(TEKST)}</li>
             </ul>
           </dd>`
        : '';

    const row = () =>
      `<div class="dsn-data-list__row">
         <dt class="dsn-data-list__key">${TEKST}</dt>
         <dd class="dsn-data-list__value">${TEKST}</dd>
         ${actionMarkup}
       </div>`;

    return `<dl class="${classes}" data-figma-root>${row()}${row()}</dl>`;
  },
};
