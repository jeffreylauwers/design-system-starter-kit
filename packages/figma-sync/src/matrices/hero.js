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

import { HEADING, TEKST, withSpace } from '../text.js';
import { axisValues } from '../manifest.js';
import { landscape } from '../picture.js';

/** Dark, because the text on an image hero is light. */
const PICTURE = landscape({
  sky: '#3b444e',
  sun: '#59646f',
  far: '#2b333b',
  near: '#1e242a',
});

export default {
  component: 'Hero',

  instances: true,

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

  // The picture covers the hero, also when a designer makes it larger.
  absoluteConstraints: {
    picture: { horizontal: 'STRETCH', vertical: 'STRETCH' },
  },

  // The texts are instances of PreHeading, Heading and Paragraph; the space
  // between them is a margin in CSS and a layer with padding here. That layer
  // fills the width: centred at its own width, a longer heading would wrap.
  render({ variant, align }) {
    // `background-image` on the root; here an `<img>` behind the content, so a
    // designer can replace the picture on a layer of its own. It also covers the
    // transparent borders, as the background does.
    const picture =
      variant === 'image'
        ? `<img class="dsn-hero__picture" src="${PICTURE}" alt="" data-figma-slot="picture" style="position: absolute; inset-inline: 0; inset-block-start: calc(-1 * var(--dsn-hero-border-block-width)); inline-size: 100%; block-size: calc(100% + 2 * var(--dsn-hero-border-block-width)); object-fit: cover;">`
        : '';

    const classes = [
      'dsn-hero',
      variant === 'inverse' && 'dsn-hero--inverse',
      variant === 'image' && 'dsn-hero--image',
      align === 'center' && 'dsn-hero--align-center',
    ]
      .filter(Boolean)
      .join(' ');

    return `<section class="${classes}" data-figma-root style="position: relative; justify-content: center;">
      ${picture}
      <div class="dsn-hero__inner" style="flex: none; position: relative;">
        <div class="dsn-hero__content">
          ${withSpace('dsn-pre-heading-space', '--dsn-pre-heading-margin-block-end', `<span class="dsn-pre-heading" style="margin-block-end: 0;">${TEKST}</span>`)}
          ${withSpace('dsn-heading-space', '--dsn-heading-level-1-margin-block-end', `<h1 class="dsn-heading dsn-heading--heading-1" style="margin-block-end: 0;">${HEADING}</h1>`)}
          ${withSpace('dsn-paragraph-space', '--dsn-paragraph-lead-margin-block-end', `<p class="dsn-paragraph dsn-paragraph--lead" style="margin-block-end: 0;">${TEKST}</p>`)}
        </div>
      </div>
    </section>`;
  },
};
