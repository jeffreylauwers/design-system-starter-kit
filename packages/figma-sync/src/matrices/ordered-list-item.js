/**
 * Variant matrix for the list item of OrderedList.
 *
 * The same structure as the item of UnorderedList: a row with a marker column and
 * the text, the column as wide as the indentation of the list. The difference is
 * the marker. In the browser a number follows from the position of the item, and Figma
 * cannot do that: an instance does not know where it is. The number is therefore
 * a TEXT property, `number`, next to `label`. The list puts in 1 to 10;
 * if a designer turns one off, they renumber themselves.
 *
 * A nested OrderedList starts at 1 again in the CSS, at every level. That is
 * what `level` shows here: only the indentation differs.
 */

import { TEKST } from '../text.js';

export default {
  component: 'OrderedListItem',
  setName: 'dsn-ordered-list__item',

  // Belongs to the list and is never placed on its own. That is why it is on the
  // page of the list, to the left of it, and is called `__item` in Figma: with the
  // underscore in front Figma does not publish it to the library.
  partOf: 'OrderedList',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/ordered-list/ordered-list.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    level: ['1', '2', '3'],
  },

  componentProperties: [
    { name: 'label', type: 'TEXT', slot: 'label' },
    { name: 'number', type: 'TEXT', slot: 'number' },
  ],

  render({ level }) {
    // `data-figma-marker-slot` attaches the property to the marker layer the
    // extractor creates; there is no element for it in the markup.
    const item = `<li data-figma-root data-figma-marker-slot="number"><span data-figma-slot="label">${TEKST}</span></li>`;

    let markup = `<ol class="dsn-ordered-list">${item}</ol>`;
    for (let depth = 1; depth < Number(level); depth += 1) {
      markup = `<ol class="dsn-ordered-list"><li>${TEKST}${markup}</li></ol>`;
    }
    return markup;
  },
};
