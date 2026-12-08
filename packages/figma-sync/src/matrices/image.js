/**
 * Variant matrix for Image.
 *
 * The source is an embedded data URI and not a file: the measurement page has no
 * network, and an `<img>` that does not load has no intrinsic size, so
 * the `aspect-ratio` would yield nothing to measure.
 *
 * `object-fit` has a counterpart in Figma (the scale mode of an image
 * fill), but the extractor yields a frame without a fill here: there is no
 * real image to place. What comes across is the ratio and the frame,
 * and that is exactly what a designer needs to put their own image in
 * it.
 */

import { TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

/** One grey pixel; the ratio comes from `aspect-ratio`, not from the source. */
const PIXEL =
  'data:image/svg+xml;base64,PHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHdpZHRoPSI0IiBoZWlnaHQ9IjMiPjxyZWN0IHdpZHRoPSI0IiBoZWlnaHQ9IjMiIGZpbGw9IiNjY2MiLz48L3N2Zz4=';

export default {
  component: 'Image',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/image/image.css',
  ],

  wrapperStyle: 'width: 328px;',

  warnings: [
    'de afbeelding zelf komt niet mee: de extractor levert een frame met de juiste verhouding en het juiste kader, maar zonder image fill. Een designer zet daar zijn eigen beeld in.',
  ],

  axes: {
    ratio: axisValues('Image', 'ratio'),
    caption: ['with-caption', 'no-caption'],
  },

  render({ ratio, caption }) {
    const classes = `dsn-image dsn-image--ratio-${ratio}`;

    const captionMarkup =
      caption === 'with-caption'
        ? `<figcaption class="dsn-image__caption">${TEKST}</figcaption>`
        : '';

    return `<figure class="${classes}" data-figma-root>
      <img class="dsn-image__img" src="${PIXEL}" alt="">
      ${captionMarkup}
    </figure>`;
  },
};
