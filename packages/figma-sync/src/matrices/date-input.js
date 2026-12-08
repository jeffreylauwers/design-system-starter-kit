/**
 * Variant matrix for DateInput.
 *
 * A native `<input type="date">` with a button of its own next to it that opens the
 * browser picker. The button is a regular `dsn-button` in the subtle variant,
 * icon-only, so this is also the test of whether a Button inside another
 * component yields the same sizes as in its own set.
 *
 * The button disappears in the disabled and read-only state, as in
 * `DateInput.tsx`. That follows from the state and so is not a separate boolean.
 *
 * The browser's native picker indicator (`::-webkit-calendar-picker-indicator`)
 * is a pseudo-element and so has no counterpart in Figma; the CSS hides
 * it, and the visible button is the layer that comes across.
 */

import { icon } from '../icons.js';

import {
  FIELD_TEXT_AXES,
  FIELD_TEXT_PROPERTIES,
  fieldTextAttributes,
} from '../field-text.js';

import { FLAG, skipFlagCombinations } from '../flags.js';

const skipFlags = skipFlagCombinations({
  flags: ['disabled', 'invalid'],
  base: { state: 'default' },
});

export default {
  component: 'DateInput',

  // The button is an instance of the icon-only Button, with `calendar-event` via the
  // instance swap `icon`. The field stays measured (`data-figma-instance="none"`):
  // `mergeAdornments` merges field and button into one frame, and that is not possible
  // with an instance of TextInput as the field.
  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
    '@dsn-starter-kit/components-html/src/date-input/date-input.css',
  ],

  wrapperStyle: 'width: 328px;',

  // The root is a wrapper div around the field and its icon; that name means
  // nothing to a designer. The set is named after the component itself.
  // The field and its icon become one frame in Figma, see `mergeAdornments`.
  mergeAdornments: true,

  // The button stays absolute, as in the CSS: on the right in the field and vertically
  // centred. With these constraints it also stays there when a designer makes the
  // field wider.
  absoluteAdornments: { horizontal: 'MAX', vertical: 'CENTER' },

  setName: 'dsn-date-input',

  axes: {
    state: ['default', 'hover', 'focus'],
    disabled: FLAG,
    invalid: FLAG,
    ...FIELD_TEXT_AXES,
  },

  componentProperties: FIELD_TEXT_PROPERTIES,

  // A date or time field always shows its format when empty, and the value
  // when it has one. Value and placeholder at the same time is therefore not a state that exists;
  // in the browser the value wins, and then the variant was equal to
  // `showValue=true, showPlaceholder=false`.
  skipVariant: (variant) =>
    skipFlags(variant) ||
    (variant.showValue === 'true' && variant.showPlaceholder === 'true'),

  pseudoStates: { hover: 'hover', focus: 'focus' },

  render(variant) {
    const disabled = variant.disabled === 'true';
    const invalid = variant.invalid === 'true' ? ' aria-invalid="true"' : '';

    const button = disabled
      ? ''
      : `<button type="button" class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only dsn-date-input__button">
           ${icon('calendar-event')}
           <span class="dsn-button__label">Datumkiezer openen</span>
         </button>`;

    return `<div class="dsn-date-input-wrapper" data-figma-root>
      <input type="date" class="dsn-text-input dsn-date-input" data-figma-instance="none"${fieldTextAttributes(variant, { value: '01-01-2026', placeholder: 'dd-mm-jjjj', native: false })}${disabled ? ' disabled' : ''}${invalid}>
      ${button}
    </div>`;
  },
};
