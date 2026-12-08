/**
 * Variant matrix for RadioOption.
 *
 * The same structure as CheckboxOption, with a radio instead of a checkbox.
 * The radio in here is a measured layer and not an instance of the Radio set; see
 * issue #369.
 *
 * The text length is not an axis: the frame is on HUG (`hugRoot`) and grows
 * with the label the designer types.
 */

import { TEKST } from '../text.js';

import { FLAG, skipFlagCombinations } from '../flags.js';

export default {
  component: 'RadioOption',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/radio/radio.css',
    '@dsn-starter-kit/components-html/src/option-label/option-label.css',
    '@dsn-starter-kit/components-html/src/radio-option/radio-option.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    state: ['unchecked', 'checked'],
    interaction: ['default', 'hover', 'active'],
    disabled: FLAG,
    invalid: FLAG,
  },

  // The same axes and omissions as Radio: `invalid`, like
  // `disabled`, has no hover or active style of its own.
  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { interaction: 'default' },
  }),

  pseudoStates: { hover: 'hover', active: 'active' },

  // See CheckboxOption: the target is the input, not the centre of the label.
  pseudoTarget: '.dsn-radio__input',

  hugRoot: true,

  render({ state, disabled: isDisabled, invalid }) {
    const checked = state === 'checked' ? ' checked' : '';
    const disabled = isDisabled === 'true' ? ' disabled' : '';
    const inputClasses = [
      'dsn-radio__input',
      invalid === 'true' && 'dsn-radio__input--invalid',
    ]
      .filter(Boolean)
      .join(' ');
    const labelClasses = [
      'dsn-option-label',
      isDisabled === 'true' && 'dsn-option-label--disabled',
    ]
      .filter(Boolean)
      .join(' ');

    return `<label class="dsn-radio-option" data-figma-root>
      <span class="dsn-radio">
        <input type="radio" name="demo" class="${inputClasses}"${checked}${disabled}>
        <span class="dsn-radio__control" aria-hidden="true">
          <span class="dsn-radio__inner-circle"></span>
        </span>
      </span>
      <span class="${labelClasses}">${TEKST}</span>
    </label>`;
  },
};
