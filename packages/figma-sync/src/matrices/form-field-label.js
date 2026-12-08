/**
 * Variant matrix for FormFieldLabel.
 *
 * The label with an optional suffix ("(niet verplicht)"), which has its own color and
 * weight and so becomes a layer of its own with its own binding.
 *
 * The suffix is always in the markup and is a BOOLEAN property in Figma,
 * just like the icons of Button. That is the only setup in which a designer
 * can both turn the suffix on and off and type its text: a
 * TEXT property must have a layer in every variant, and on an axis with
 * `false` that layer would not exist. Figma shows a BOOLEAN the same way as an
 * axis with two values, namely as a toggle, so in the panel there is
 * no difference.
 *
 * The margin below the label differs with `:has(+ .dsn-form-field-description)`:
 * if a description follows, the margin is smaller. In Figma you do not see
 * that margin (a component set carries no margins outward), but the
 * binding does record which token it is.
 */

import { TEKST } from '../text.js';

export default {
  component: 'FormFieldLabel',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/form-field-label/form-field-label.css',
  ],

  wrapperStyle: 'width: 328px;',

  // No axes: this component has nothing that differs per variant. A
  // component set in Figma must have an axis, so this becomes not a set but a
  // standalone component. See "Een matrix zonder assen" in the README.
  // Two properties on the same layer: the boolean turns it on and off, the
  // TEXT property fills its text. The same setup as `showIconStart` and
  // `iconStart` on Button.
  componentProperties: [
    { name: 'label', type: 'TEXT', slot: 'label' },
    { name: 'showSuffix', type: 'BOOLEAN', slot: 'suffix', default: false },
    { name: 'suffix', type: 'TEXT', slot: 'suffix' },
  ],

  render() {
    return `<label class="dsn-form-field-label" data-figma-root>
      <span data-figma-slot="label">${TEKST}</span>
      <span class="dsn-form-field-label-suffix" data-figma-slot="suffix">(niet verplicht)</span>
    </label>`;
  },
};
