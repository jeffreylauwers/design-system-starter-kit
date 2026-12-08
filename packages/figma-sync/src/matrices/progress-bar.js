/**
 * Variant matrix for ProgressBar.
 *
 * The bar itself is a native `<progress>`. That element draws its fill in
 * the shadow DOM, so there is nothing to measure in it: in Figma it comes back as a single area
 * with the background color and radius of the track. The fill and the
 * percentage are therefore manual work in Figma, and that is the reason there is no
 * `value` axis: every value would yield the same empty bar.
 *
 * What does come along is the structure around it: the heading with the percentage, the bar and
 * the description below it, with the right tokens for spacing and typography.
 */

import { TEKST } from '../text.js';

export default {
  component: 'ProgressBar',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
    '@dsn-starter-kit/components-html/src/progress-bar/progress-bar.css',
  ],

  // Mobile-first: 360px viewport with 16px padding on either side.
  wrapperStyle: 'width: 328px;',

  axes: {
    value: ['with-value', 'no-value'],
    description: ['with-description', 'no-description'],
  },

  render({ value, description }) {
    const header =
      value === 'with-value'
        ? `<div class="dsn-progress-bar__header">
             <p class="dsn-paragraph dsn-progress-bar__percentage" aria-hidden="true" data-figma-slot="percentage">60%</p>
           </div>`
        : '';

    const descriptionMarkup =
      description === 'with-description'
        ? `<p class="dsn-paragraph dsn-progress-bar__description" data-figma-slot="description">${TEKST}</p>`
        : '';

    return `<div class="dsn-progress-bar" data-figma-root>
      ${header}
      <progress class="dsn-progress-bar__bar" value="60" max="100">60%</progress>
      ${descriptionMarkup}
    </div>`;
  },
};
