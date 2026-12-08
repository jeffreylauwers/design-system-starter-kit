/**
 * Variant matrix for the list item of UnorderedList.
 *
 * Not a component in code: an UnorderedList contains bare `<li>` elements. In
 * Figma it is a set of its own, so the list consists of instances of one item
 * and a designer fills in the text per item in the panel. Later a
 * slot fills the list with these items (issue #450).
 *
 * The item is a row with a marker column and the text. The bullet comes from
 * `::marker`, which the extractor draws as a layer; the column is as wide as the
 * indentation of the list and is bound to the same token. See "Markers van
 * lijsten" in the README.
 *
 * `level` is the nested view. The matrix renders a really nested list and
 * measures the deepest item; the indentation of the lists above becomes padding,
 * each with the padding token of its list: on the item itself, and from level
 * 3 on a frame `indent` around marker and text. The bullet stays a `disc` at every
 * level, because that is how the CSS sets it.
 */

import { TEKST } from '../text.js';

export default {
  component: 'UnorderedListItem',
  setName: 'dsn-unordered-list__item',

  // Belongs to the list and is never placed on its own. That is why it is on the
  // page of the list, to the left of it, and is called `__item` in Figma: with the
  // underscore in front Figma does not publish it to the library.
  partOf: 'UnorderedList',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/unordered-list/unordered-list.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    level: ['1', '2', '3'],
  },

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render({ level }) {
    const item = `<li data-figma-root><span data-figma-slot="label">${TEKST}</span></li>`;

    // Every level above is an item with text and the next list inside it.
    let markup = `<ul class="dsn-unordered-list">${item}</ul>`;
    for (let depth = 1; depth < Number(level); depth += 1) {
      markup = `<ul class="dsn-unordered-list"><li>${TEKST}${markup}</li></ul>`;
    }
    return markup;
  },
};
