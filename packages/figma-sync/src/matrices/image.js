/**
 * Variant matrix for Image.
 *
 * The source is an embedded data URI and not a file: the measurement page has no
 * network, and an `<img>` that does not load has no intrinsic size, so
 * the `aspect-ratio` would yield nothing to measure.
 *
 * The extractor turns that picture into an image fill on `dsn-image__img`, with
 * `object-fit` as the scale mode. A designer replaces the fill with their own
 * picture, and ratio, frame and crop stay as they are in code.
 *
 * The `margin-block-start` of the caption is the gap of the figure here, with the
 * same token: Figma has no margins.
 */

import { TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

/** A neutral landscape (4:3), so it is clear at a glance that a picture belongs here. */
const PLACEHOLDER = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600" viewBox="0 0 800 600">
    <rect width="800" height="600" fill="#dfe3e8"/>
    <circle cx="590" cy="205" r="52" fill="#f7f8fa"/>
    <path d="M0 470 L230 240 L430 440 L560 330 L800 520 V600 H0 Z" fill="#b4bcc6"/>
    <path d="M0 540 L300 410 L520 520 L680 460 L800 505 V600 H0 Z" fill="#929daa"/>
  </svg>`
)}`;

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

  axes: {
    ratio: axisValues('Image', 'ratio'),
    caption: ['with-caption', 'no-caption'],
  },

  render({ ratio, caption }) {
    const classes = `dsn-image dsn-image--ratio-${ratio}`;

    const captionMarkup =
      caption === 'with-caption'
        ? `<figcaption class="dsn-image__caption" style="margin-block-start: 0;">${TEKST}</figcaption>`
        : '';

    return `<figure class="${classes}" data-figma-root style="display: flex; flex-direction: column; row-gap: var(--dsn-image-caption-margin-block-start);">
      <img class="dsn-image__img" src="${PLACEHOLDER}" alt="">
      ${captionMarkup}
    </figure>`;
  },
};
