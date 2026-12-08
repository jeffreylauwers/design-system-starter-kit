/**
 * Variant matrix for UnorderedList.
 *
 * The items sit in a slot (`data-figma-children`, issue #450): a
 * designer adds or removes items themselves, in the instance, without
 * detaching. The default content is 3 instances of `__item`
 * (`dsn-unordered-list__item`). See "Slots" in the README.
 *
 * The bullet comes from `::marker`, which the extractor draws as a layer. The
 * indentation of the list therefore no longer sits on the list but in the
 * marker column of each item, with the same token. See "Markers van lijsten" in
 * the README.
 *
 * An item is not a `cssBlock` from the manifest (it is a bare `<li>`), so
 * the generator does not recognise it by itself; `data-figma-instance` points it out.
 */

import { TEKST } from '../text.js';

export const ITEM_COUNT = 3;

export default {
  component: 'UnorderedList',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/unordered-list/unordered-list.css',
  ],

  wrapperStyle: 'width: 328px;',

  render() {
    const items = Array.from(
      { length: ITEM_COUNT },
      () =>
        `<li data-figma-instance="dsn-unordered-list__item"><span data-figma-slot="label">${TEKST}</span></li>`
    ).join('');

    return `<ul class="dsn-unordered-list" data-figma-root data-figma-children="slot">${items}</ul>`;
  },
};
