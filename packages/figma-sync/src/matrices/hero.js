/**
 * Variant matrix for Hero.
 *
 * A full-width section with a constrained inner part. The variants
 * differ structurally: `inverse` and `image` override the color tokens
 * of every text component in it, and `align-center` changes the alignment of
 * the whole content.
 *
 * `hero.css` itself imports a scoped token file via the
 * package exports of design-tokens (`css/scoped/hero-image`, the light colors
 * of all themes). The extractor resolves that the way Node does, via the
 * `exports` map.
 */

import { HEADING, TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'Hero',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/heading/heading.css',
    '@dsn-starter-kit/components-html/src/pre-heading/pre-heading.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
    '@dsn-starter-kit/components-html/src/hero/hero.css',
  ],

  wrapperStyle: 'width: 360px;',

  axes: {
    variant: axisValues('Hero', 'variant'),
    align: axisValues('Hero', 'align'),
  },

  render({ variant, align }) {
    const classes = [
      'dsn-hero',
      variant === 'inverse' && 'dsn-hero--inverse',
      variant === 'image' && 'dsn-hero--image',
      align === 'center' && 'dsn-hero--align-center',
    ]
      .filter(Boolean)
      .join(' ');

    return `<section class="${classes}" data-figma-root>
      <div class="dsn-hero__inner">
        <div class="dsn-hero__content">
          <span class="dsn-pre-heading">${TEKST}</span>
          <h1 class="dsn-heading dsn-heading--heading-1">${HEADING}</h1>
          <p class="dsn-paragraph dsn-paragraph--lead">${TEKST}</p>
        </div>
      </div>
    </section>`;
  },
};
