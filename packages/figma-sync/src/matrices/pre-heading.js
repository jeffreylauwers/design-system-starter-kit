/**
 * Variant matrix for PreHeading.
 *
 * One variant, and that is no reason to skip it: PreHeading has
 * its own color and typography tokens, and exactly those are forgotten in an inverse
 * context (see the rule about inverse containers in CLAUDE.md). When
 * it is a component in Figma, it can be seen what should change.
 */

import { TEKST } from '../text.js';

export default {
  component: 'PreHeading',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/pre-heading/pre-heading.css',
  ],

  // No axes: this component has nothing that differs per variant. A
  // component set in Figma must have an axis, so this becomes not a set but a
  // standalone component. See "Een matrix zonder assen" in the README.
  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render() {
    return `<span class="dsn-pre-heading" data-figma-root data-figma-slot="label">${TEKST}</span>`;
  },
};
