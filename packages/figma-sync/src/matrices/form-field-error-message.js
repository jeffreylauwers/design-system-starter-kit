/**
 * Variant matrix for FormFieldErrorMessage.
 *
 * A flex row with an icon that takes over the error color of the text via `color: inherit`.
 * That is exactly the case the cascade simulation was
 * extended for: `inherit` is a reference and not a value, so without
 * walking up to the parent the icon would get a fixed color and not follow the
 * theme switch.
 *
 * The text length is not an axis: the frame is on HUG (`hugRoot`) and grows
 * with the error message the designer types.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

export default {
  component: 'FormFieldErrorMessage',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/form-field-error-message/form-field-error-message.css',
  ],

  wrapperStyle: 'width: 328px;',

  // No axes: this component has nothing that differs per variant. A
  // component set in Figma must have an axis, so this becomes not a set but a
  // standalone component. See "Een matrix zonder assen" in the README.
  hugRoot: true,

  // `showIcon` only turns the icon layer on or off; without an icon there is no
  // gap either, so no token changes. Hence a property and not an axis.
  componentProperties: [
    { name: 'label', type: 'TEXT', slot: 'label' },
    { name: 'showIcon', type: 'BOOLEAN', slot: 'icon', default: true },
  ],

  render() {
    return `<p class="dsn-form-field-error-message" data-figma-root>
      ${icon('exclamation-circle', { slot: 'icon' })}
      <span data-figma-slot="label">${TEKST}</span>
    </p>`;
  },
};
