/**
 * Variant matrix for OrderedList.
 *
 * The same structure as UnorderedList: a slot with 3 instances of `__item`
 * (`dsn-ordered-list__item`) as default content. The number is a
 * TEXT property (`number`) in the item, and the list puts in 1 to 3. An
 * instance does not know its position, so whoever adds or removes an item
 * renumbers themselves; see the explanation of the item.
 */

import { TEKST } from '../text.js';
import { ITEM_COUNT } from './unordered-list.js';

export default {
  component: 'OrderedList',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/ordered-list/ordered-list.css',
  ],

  wrapperStyle: 'width: 328px;',

  render() {
    const items = Array.from(
      { length: ITEM_COUNT },
      () =>
        `<li data-figma-instance="dsn-ordered-list__item" data-figma-marker-slot="number"><span data-figma-slot="label">${TEKST}</span></li>`
    ).join('');

    return `<ol class="dsn-ordered-list" data-figma-root data-figma-children="slot">${items}</ol>`;
  },
};
