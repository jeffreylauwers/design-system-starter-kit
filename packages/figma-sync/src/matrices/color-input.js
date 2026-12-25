/**
 * Variant matrix for ColorInput.
 *
 * The color area of the picker is `::-webkit-color-swatch`, a pseudo-element
 * and so not a DOM node, just like the button of FileInput. A stand-in takes
 * its place (`pseudoElements`). There is no property for the color: Figma has
 * no color property, so a designer changes the fill of that layer.
 *
 * Hover and focus are about the text field, the field you type in. Hover
 * aims the mouse at that field with `pseudoTarget`. Focus arises with one Tab,
 * and that would land on the picker, which comes first. That is why the picker
 * only gets `tabindex="-1"` in the focus variant. The focus ring of the picker is the
 * default ring and has no variant of its own.
 *
 * The text field is an instance of the TextInput set, as in FormField.
 * State, disabled and invalid of that instance come from the measurement; the width
 * the matrix points out with `inlineSize=auto`, because width does not choose a
 * variant. The monospace font comes along as an override. That is why `value`
 * belongs to that instance and not to a text layer of its own.
 *
 * Invalid only applies to the text field: the picker always has a valid
 * color.
 */

import { FLAG, skipFlagCombinations } from '../flags.js';
import { fieldTextAttributes } from '../field-text.js';

export default {
  component: 'ColorInput',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&family=Fira+Mono&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
    '@dsn-starter-kit/components-html/src/color-input/color-input.css',
  ],

  // Mobile-first: 360px viewport with 16px padding on either side.
  wrapperStyle: 'width: 328px;',

  // The color area of the picker. An `<input>` has no children, so the picker
  // renders as a `<button>` here: the same class, and `:disabled` works on it.
  pseudoElements: ['-webkit-color-swatch'],

  axes: {
    state: ['default', 'hover', 'focus'],
    disabled: FLAG,
    invalid: FLAG,
  },

  instances: true,

  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { state: 'default' },
  }),

  pseudoStates: { hover: 'hover', focus: 'focus' },
  pseudoTarget: '.dsn-color-input__text',

  render({ state, disabled: isDisabled, invalid: isInvalid }) {
    const disabled = isDisabled === 'true' ? ' disabled' : '';
    const invalid = isInvalid === 'true' ? ' aria-invalid="true"' : '';
    const skipPicker = state === 'focus' ? ' tabindex="-1"' : '';
    const value = 'oklch(0.468 0.164 255.8)';

    return `<div class="dsn-color-input" data-figma-root>
      <button type="button" class="dsn-color-input__picker" style="display: flex;"${skipPicker}${disabled}>
        <span data-pseudo="-webkit-color-swatch" class="dsn-color-input__swatch" style="display: block; flex: 1 1 auto; align-self: stretch; background-color: #0057b0;"></span>
      </button>
      <input type="text" class="dsn-text-input dsn-color-input__text" data-figma-variant="inlineSize=auto"${fieldTextAttributes({ showValue: 'true' }, { value })} spellcheck="false"${disabled}${invalid}>
    </div>`;
  },
};
