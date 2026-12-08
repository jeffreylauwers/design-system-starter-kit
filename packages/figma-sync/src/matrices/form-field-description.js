/**
 * Variant matrix for FormFieldDescription.
 *
 * Explanation below a label. Deliberately a single layer without frills: accessibility
 * research with VoiceOver showed that a list or a link does not belong in a
 * description, so those are not in the matrix either. What is allowed
 * is a line break, but that needs no variant of its own: the
 * layer is on HUG and grows with the text the designer types, so the
 * line height can be seen at any length.
 */

import { TEKST } from '../text.js';

export default {
  component: 'FormFieldDescription',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/form-field-description/form-field-description.css',
  ],

  wrapperStyle: 'width: 328px;',

  // No axes: this component has nothing that differs per variant. A
  // component set in Figma must have an axis, so this becomes not a set but a
  // standalone component. See "Een matrix zonder assen" in the README.
  hugRoot: true,

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render() {
    return `<p class="dsn-form-field-description" data-figma-root data-figma-slot="label">${TEKST}</p>`;
  },
};
