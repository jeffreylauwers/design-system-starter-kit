/**
 * Variant matrix for ProgressBar.
 *
 * The bar is a native `<progress>`, and the browser draws its fill in the
 * shadow DOM. This matrix renders a stand-in with the same class: a track with
 * the fill inside, and on that fill the rules for `::-webkit-progress-value`
 * (see `pseudoElements` in extract.js).
 *
 * The fill is at 60%. It scales with the track, so it stays at 60% in a wider
 * bar. For another value a designer changes the width of the fill; there is no
 * axis for it, because every percentage would be a variant.
 *
 * The description has a `margin-block-start` on top of the gap. Figma has no
 * margins, so that space is padding here, with the same token.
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

  pseudoElements: ['-webkit-progress-value'],

  // The fill keeps its share of the track when the bar gets wider.
  absoluteConstraints: {
    fill: { horizontal: 'SCALE', vertical: 'STRETCH' },
  },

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
        ? `<p class="dsn-paragraph dsn-progress-bar__description" data-figma-slot="description" style="margin-block-start: 0; padding-block-start: var(--dsn-progress-bar-gap-footer);">${TEKST}</p>`
        : '';

    return `<div class="dsn-progress-bar" data-figma-root>
      ${header}
      <div class="dsn-progress-bar__bar" style="display: flex; position: relative;">
        <div class="dsn-progress-bar__fill" data-pseudo="-webkit-progress-value" data-figma-slot="fill" style="position: absolute; inset-block: 0; inset-inline-start: 0; inline-size: 60%;"></div>
      </div>
      ${descriptionMarkup}
    </div>`;
  },
};
