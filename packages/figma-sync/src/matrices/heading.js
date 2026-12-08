/**
 * Variant matrix for Heading.
 *
 * The simplest form there is: one element that only contains text. The
 * extractor collapses that to one TEXT node instead of a frame with a
 * text node in it, so this is also the test of whether that step works on a root
 * too.
 *
 * Two axes, just like the two props in React: `level` is the `<h*>` element,
 * `appearance` is how the heading looks (`dsn-heading--heading-2`). Those are
 * independent of each other: `<h1 class="dsn-heading dsn-heading--heading-3">` is valid.
 *
 * That gives 36 variants, six of which look the same per appearance.
 * That was a deliberate choice (issue #400): apart from variants Figma has no
 * dropdown, and a level that is only in a layer name or description
 * is not seen by a designer in the panel. Every variant binds to the tokens of
 * its appearance; the level changes no measured value.
 */

import { HEADING } from '../text.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'Heading',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/heading/heading.css',
  ],

  axes: {
    level: axisValues('Heading', 'level'),
    appearance: axisValues('Heading', 'appearance'),
  },

  /**
   * As an instance in another set (the heading of an Alert) the level cannot
   * be measured: six variants look the same. It is in the markup, though,
   * as the tag. An `<h3>` therefore becomes a variant with `level=3`, and the measurement
   * chooses the appearance within it. Without an `<h*>` element the host must point out the
   * level itself with `data-figma-variant`.
   */
  variantFromTag: {
    axis: 'level',
    tags: { h1: '1', h2: '2', h3: '3', h4: '4', h5: '5', h6: '6' },
  },

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render({ level, appearance }) {
    return `<h${level} class="dsn-heading dsn-heading--${appearance}" data-figma-root data-figma-slot="label">${HEADING}</h${level}>`;
  },
};
