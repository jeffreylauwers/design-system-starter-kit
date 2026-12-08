/**
 * Variant matrix for DotBadge.
 *
 * A dot without content: no text, no icon, only size, color and a
 * ring. That makes it the smallest test there is of whether an element
 * without children comes through correctly.
 *
 * `dsn-dot-badge--pulse` is deliberately not in the matrix. That is an animation, and
 * the measurement page disables animations to avoid measuring halfway through a
 * movement; as a variant it could therefore not be told apart from the regular
 * dot.
 */

import { axisValues } from '../manifest.js';

export default {
  component: 'DotBadge',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/dot-badge/dot-badge.css',
  ],

  axes: {
    variant: axisValues('DotBadge', 'variant'),
  },

  render({ variant }) {
    return `<span class="dsn-dot-badge dsn-dot-badge--${variant}" aria-hidden="true" data-figma-root></span>`;
  },
};
