/**
 * Variant matrix for IconList.
 *
 * A slot with 3 instances of `__item` (`dsn-icon-list__item`) as
 * default content. The icon is an instance swap in the item, so a
 * designer chooses it per item; the set itself has no axes.
 *
 * IconList draws its marker with a real `<svg>` instead of with
 * `::marker`, and does not indent. The item is the BEM element
 * `dsn-icon-list__item` and not a `cssBlock`, so `data-figma-instance` points
 * it out.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';
import { ITEM_COUNT } from './unordered-list.js';

export default {
  component: 'IconList',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/icon-list/icon-list.css',
  ],

  wrapperStyle: 'width: 328px;',

  render() {
    const items = Array.from(
      { length: ITEM_COUNT },
      () =>
        `<li class="dsn-icon-list__item" data-figma-instance="dsn-icon-list__item">
           ${icon('check', { className: 'dsn-icon-list__icon', slot: 'icon' })}
           <span data-figma-slot="label">${TEKST}</span>
         </li>`
    ).join('');

    return `<ul class="dsn-icon-list" role="list" data-figma-root data-figma-children="slot">${items}</ul>`;
  },
};
