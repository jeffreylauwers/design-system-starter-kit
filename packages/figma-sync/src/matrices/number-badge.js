/**
 * Variant matrix for NumberBadge.
 *
 * The badge is round as long as the number fits within the `min-inline-size` and then becomes
 * a pill. That does not need to be an axis: the frame hugs its text and
 * keeps its `minWidth`, so a designer who types "99+" sees the pill shape
 * immediately in the same variant.
 */

import { axisValues } from '../manifest.js';

export default {
  component: 'NumberBadge',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/number-badge/number-badge.css',
  ],

  axes: {
    variant: axisValues('NumberBadge', 'variant'),
  },

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render({ variant }) {
    const classes = [
      'dsn-number-badge',
      variant !== 'neutral' && `dsn-number-badge--${variant}`,
    ]
      .filter(Boolean)
      .join(' ');

    // The slot marker is on a span inside the badge and not on the badge
    // itself: a TEXT property belongs on a text layer, and in Figma the badge is
    // a frame. The span costs no extra layer, because the extractor collapses an
    // element that only contains text to a single TEXT node.
    return `<span class="${classes}" aria-hidden="true" data-figma-root><span data-figma-slot="label">3</span></span>`;
  },
};
