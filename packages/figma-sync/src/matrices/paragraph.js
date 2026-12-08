/**
 * Variant matrix for Paragraph.
 *
 * Three text sizes: the body text, the introductory `lead` and the small
 * `small-print`. The component has no more axes, and that is intentional:
 * color comes from the context the paragraph sits in, not from a modifier.
 */

import { TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'Paragraph',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
  ],

  axes: {
    appearance: axisValues('Paragraph', 'appearance'),
  },

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render({ appearance }) {
    const classes = [
      'dsn-paragraph',
      appearance !== 'default' && `dsn-paragraph--${appearance}`,
    ]
      .filter(Boolean)
      .join(' ');

    return `<p class="${classes}" data-figma-root data-figma-slot="label">${TEKST}</p>`;
  },
};
