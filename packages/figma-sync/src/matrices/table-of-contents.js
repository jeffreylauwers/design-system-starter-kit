/**
 * Variant matrix for TableOfContents.
 *
 * A heading with an unordered list of links below it. The `plain` variant is not a
 * color difference but a smaller heading and a different frame, so a real axis.
 * The heading is an element with its own tokens (DR-2026-22), bound to the
 * `table-of-contents/heading/*` variables, not an instance of Heading.
 *
 * The links are instances of the Link set. The list is not an instance: an item
 * of UnorderedList holds only text, so a Link does not fit in it.
 *
 * The bullets of the list come from `::marker`, which the extractor draws as a layer of its own;
 * see "Markers van lijsten" in the README.
 */

import { HEADING, TEKST } from '../text.js';
import { linkInstance } from '../nested.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'TableOfContents',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/link/link.css',
    '@dsn-starter-kit/components-html/src/unordered-list/unordered-list.css',
    '@dsn-starter-kit/components-html/src/table-of-contents/table-of-contents.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    appearance: axisValues('TableOfContents', 'appearance'),
  },

  componentProperties: [{ name: 'heading', type: 'TEXT', slot: 'heading' }],

  render({ appearance }) {
    const plain = appearance === 'plain';

    const classes = [
      'dsn-table-of-contents',
      plain && 'dsn-table-of-contents--plain',
    ]
      .filter(Boolean)
      .join(' ');

    const item = () => `<li>${linkInstance(TEKST)}</li>`;

    return `<nav class="${classes}" data-figma-root>
      <h2 class="dsn-table-of-contents__heading" data-figma-slot="heading">${HEADING}</h2>
      <ul class="dsn-unordered-list" data-figma-instance="none" style="margin-block-end: 0; padding-block-end: var(--dsn-unordered-list-margin-block-end);">${item()}${item()}${item()}</ul>
    </nav>`;
  },
};
