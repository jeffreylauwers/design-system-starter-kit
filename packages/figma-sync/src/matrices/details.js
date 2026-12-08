/**
 * Variant matrix for Details.
 *
 * A native `<details>` with its own chevron. The open and closed states are
 * really measured differently: when closed the content is not there, and the icon is
 * rotated 180 degrees as soon as `[open]` applies. That those two things can also be seen in Figma
 * is new: a closed `<details>` hides its content in a
 * slot the browser does not render (see the walker in extract.js), and a
 * `transform: rotate()` was not taken over (see `rotationFrom`).
 *
 * The browser's native triangle is `::-webkit-details-marker` and
 * `list-style` on the `<summary>`. Both pseudo-elements, so unreachable
 * for the extractor. That does not matter here: the CSS hides them and draws
 * its own `dsn-details__icon`, and that is a real layer that does come across.
 */

import { icon } from '../icons.js';
import { HEADING, TEKST } from '../text.js';

export default {
  component: 'Details',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
    '@dsn-starter-kit/components-html/src/details/details.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    state: ['closed', 'open'],
    interaction: ['default', 'hover', 'active'],
  },

  // The hover and active styles hang on the summary. With an open details
  // the centre of the root falls in the content, so the mouse does not aim there.
  pseudoStates: { hover: 'hover', active: 'active' },
  pseudoTarget: '.dsn-details__summary',

  // The summary and the content stretch with the width of the component. In
  // CSS they do not (the summary is `width: fit-content`, the content has
  // a margin of its own), but a fixed width leaves a designer with a
  // component that does not scale. See `fillRootChildren` in to-figma.js.
  fillRootChildren: true,

  componentProperties: [{ name: 'summary', type: 'TEXT', slot: 'summary' }],

  render({ state }) {
    const open = state === 'open' ? ' open' : '';

    return `<details class="dsn-details"${open} data-figma-root>
      <summary class="dsn-details__summary">
        ${icon('chevron-down', { className: 'dsn-details__icon' })}
        <span class="dsn-details__summary-label" data-figma-slot="summary">${HEADING}</span>
      </summary>
      <div class="dsn-details__content">
        <p class="dsn-paragraph">${TEKST}</p>
      </div>
    </details>`;
  },
};
