/**
 * Variant matrix for CheckboxOption.
 *
 * Checkbox and label side by side in one clickable `<label>`. The alignment is
 * `align-items: flex-start`, so the box stays with the first line of text
 * when the label wraps.
 *
 * The text length is not an axis: the frame is on HUG (`hugRoot`) and grows
 * with the label the designer types. A second variant with a lot of text
 * added nothing but more variants to click through.
 *
 * The checkbox in here is a measured layer and not an instance of the Checkbox set.
 * See issue #369.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

import { FLAG, skipFlagCombinations } from '../flags.js';

export default {
  component: 'CheckboxOption',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/checkbox/checkbox.css',
    '@dsn-starter-kit/components-html/src/option-label/option-label.css',
    '@dsn-starter-kit/components-html/src/checkbox-option/checkbox-option.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    state: ['unchecked', 'checked', 'indeterminate'],
    interaction: ['default', 'hover', 'active'],
    disabled: FLAG,
    invalid: FLAG,
  },

  // The same axes and omissions as Checkbox: `invalid`, like
  // `disabled`, has no hover or active style of its own.
  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { interaction: 'default' },
  }),

  pseudoStates: { hover: 'hover', active: 'active' },

  // The hover and active styles hang on the `<input>`, not on the label:
  // the centre of the root falls in the text and does not hit the input.
  pseudoTarget: '.dsn-checkbox__input',

  // `:indeterminate` is a DOM property; see the Checkbox matrix.
  domSetup: `
    for (const input of document.querySelectorAll('input[data-indeterminate]')) {
      input.indeterminate = true;
    }
  `,

  hugRoot: true,

  render({ state, disabled: isDisabled, invalid }) {
    const checked = state === 'checked' ? ' checked' : '';
    const disabled = isDisabled === 'true' ? ' disabled' : '';
    const indeterminate =
      state === 'indeterminate' ? ' data-indeterminate' : '';
    const inputClasses = [
      'dsn-checkbox__input',
      invalid === 'true' && 'dsn-checkbox__input--invalid',
    ]
      .filter(Boolean)
      .join(' ');
    const iconName = state === 'indeterminate' ? 'minus' : 'check';
    const labelClasses = [
      'dsn-option-label',
      isDisabled === 'true' && 'dsn-option-label--disabled',
    ]
      .filter(Boolean)
      .join(' ');

    return `<label class="dsn-checkbox-option" data-figma-root>
      <span class="dsn-checkbox">
        <input type="checkbox" class="${inputClasses}"${checked}${disabled}${indeterminate}>
        <span class="dsn-checkbox__control" aria-hidden="true">
          ${icon(iconName, { className: 'dsn-checkbox__icon' })}
        </span>
      </span>
      <span class="${labelClasses}">${TEKST}</span>
    </label>`;
  },
};
