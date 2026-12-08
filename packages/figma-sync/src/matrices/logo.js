/**
 * Variant matrix for Logo.
 *
 * Two color layers, both bound to a token, so the logo follows the
 * theme switch. Apart from that there is nothing: no sizes, no states.
 *
 * The paths come from `logo_starter-kit.svg` (see `src/logo.js`): a
 * rectangle, a label area in it and the letters. A designer replaces them with
 * their own brand while the token binding stays.
 */

import { logo } from '../logo.js';

export default {
  component: 'Logo',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/logo/logo.css',
  ],

  // No axes: this component has nothing that differs per variant. A
  // component set in Figma must have an axis, so this becomes not a set but a
  // standalone component. See "Een matrix zonder assen" in the README.
  render() {
    return logo('data-figma-root');
  },
};
