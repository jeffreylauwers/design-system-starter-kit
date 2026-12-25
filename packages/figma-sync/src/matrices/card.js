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
 * The pre-header holds an Image at 16:9, as an instance. React shows a grey
 * placeholder when the pre-header is empty; a designer starts from a card with a
 * picture. The image bleeds to the edges: the pre-header has padding, and the
 * media cancels it with negative margins. Figma has no negative margins, so
 * here the pre-header has no padding and the image no margins. The corners of
 * the image follow the card, as an override on the instance.
 */

import { HEADING, TEKST, paragraphWithSpace } from '../text.js';
import { SAMPLE_PICTURE } from '../picture.js';

export default {
  component: 'Card',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/heading/heading.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
    '@dsn-starter-kit/components-html/src/link/link.css',
    '@dsn-starter-kit/components-html/src/image/image.css',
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
             <figure class="dsn-image dsn-image--ratio-16-9" data-figma-variant="ratio=16-9,caption=no-caption" style="display: flex; flex-direction: column; row-gap: var(--dsn-image-caption-margin-block-start); margin: 0;">
               <img class="dsn-image__img" src="${SAMPLE_PICTURE}" alt="">
             </figure>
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
        ${paragraphWithSpace(TEKST)}
      </div>
      ${footerMarkup}
    </div>`;
  },
};
