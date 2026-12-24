/**
 * Variant matrix for Card.
 *
 * Card is the test for nesting: a flex column with pre-header, header, body and
 * footer, where the sections are flex columns themselves too. If the generator
 * produces a usable tree here, the approach also holds for composite
 * components.
 *
 * The header comes before the pre-header in the DOM (DR-2026-11); the pre-header comes
 * visually at the top via `order: -1`. The generator measures positions, so in Figma
 * the pre-header simply sits at the top.
 *
 * Card also uses box-shadow and overflow:hidden, so this is also the
 * test of whether those two correctly end up as a warning and clipsContent
 * respectively.
 *
 * The image placeholder bleeds to the edges of the card: the pre-header has
 * padding, and the media cancels it with negative margins. Figma has no negative
 * margins, so here the pre-header has no padding and the placeholder no
 * margins. The result is the same, and the placeholder fills the width (FILL).
 * Its icon is a `::before` with an SVG mask in the CSS; the same drawing is an
 * inline SVG here.
 */

import { HEADING, TEKST } from '../text.js';

/** The drawing of the mask in `.dsn-card__image-placeholder::before`. */
const PLACEHOLDER_ICON = `<span class="dsn-card__image-placeholder-icon" style="display: flex; opacity: 0.4;">
  <svg class="dsn-card__image-placeholder-drawing" viewBox="0 0 24 24" aria-hidden="true" style="width: var(--dsn-card-image-placeholder-icon-size); height: var(--dsn-card-image-placeholder-icon-size); fill: none; stroke: var(--dsn-card-image-placeholder-color); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;">
    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
    <circle cx="8.5" cy="8.5" r="1.5"/>
    <polyline points="21 15 16 10 5 21"/>
  </svg>
</span>`;

export default {
  component: 'Card',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/heading/heading.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
    '@dsn-starter-kit/components-html/src/link/link.css',
    '@dsn-starter-kit/components-html/src/card/card.css',
  ],

  // Mobile-first: 360px viewport with 16px padding on either side.
  wrapperStyle: 'width: 328px;',

  axes: {
    preHeader: ['with-pre-header', 'no-pre-header'],
    footer: ['with-footer', 'no-footer'],
    state: ['default', 'hover'],
  },

  // Hover only exists for a card with `href`, so the heading here is always
  // a stretched link. At rest that card looks the same as a card
  // without a link.
  pseudoStates: { hover: 'hover' },

  render({ preHeader, footer }) {
    const preHeaderMarkup =
      preHeader === 'with-pre-header'
        ? `<div class="dsn-card__pre-header" style="padding: 0;">
             <div class="dsn-card__image-placeholder" style="margin: 0;">${PLACEHOLDER_ICON}</div>
           </div>`
        : '';

    const footerMarkup =
      footer === 'with-footer'
        ? `<div class="dsn-card__footer">
             <span class="dsn-card__affordance">${TEKST}</span>
           </div>`
        : '';

    return `<div class="dsn-card" data-figma-root>
      <div class="dsn-card__header">
        <h3 class="dsn-card__heading" data-figma-unwrap><a href="#" class="dsn-card__link">${HEADING}</a></h3>
      </div>
      ${preHeaderMarkup}
      <div class="dsn-card__body">
        <p class="dsn-paragraph">${TEKST}</p>
      </div>
      ${footerMarkup}
    </div>`;
  },
};
