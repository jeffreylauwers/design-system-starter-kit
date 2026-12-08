/**
 * Variant matrix for DateInputGroup.
 *
 * Three separate fields for day, month and year, each with its own label above it.
 * The outer flex row aligns on `flex-end`, so the fields line up
 * even if a label runs over two lines.
 *
 * The fields are instances of the TextInput set, exposed: per field
 * `showValue`, `showPlaceholder`, `value` and `placeholder` appear in the panel. The
 * matrix shows them filled in. The width does not choose a variant (a fixed width
 * is also an override), so `inlineSize` is given with `data-figma-variant`.
 */

/** As in DateInputGroup.tsx: day and month get `xs`, the year `sm`. */
const FIELDS = [
  { label: 'Dag', inlineSize: 'xs', value: '01' },
  { label: 'Maand', inlineSize: 'xs', value: '01' },
  { label: 'Jaar', inlineSize: 'sm', value: '2026' },
];

import { FLAG, skipFlagCombinations } from '../flags.js';
import { fieldTextAttributes } from '../field-text.js';

export default {
  component: 'DateInputGroup',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/form-field-label/form-field-label.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
    '@dsn-starter-kit/components-html/src/date-input-group/date-input-group.css',
  ],

  wrapperStyle: 'width: 328px;',

  instances: true,

  axes: {
    disabled: FLAG,
    invalid: FLAG,
  },

  // A field is not disabled and invalid at the same time, just like with TextInput.
  skipVariant: skipFlagCombinations({ flags: ['disabled', 'invalid'] }),

  render({ disabled: isDisabled, invalid: isInvalid }) {
    const invalid = isInvalid === 'true' ? ' aria-invalid="true"' : '';
    const disabled = isDisabled === 'true' ? ' disabled' : '';

    const fields = FIELDS.map(
      ({ label, inlineSize, value }) =>
        `<div class="dsn-date-input-group__field">
           <label class="dsn-date-input-group__label">${label}</label>
           <input type="text" inputmode="numeric" class="dsn-text-input dsn-text-input--inline-size-${inlineSize}" data-figma-variant="inlineSize=${inlineSize}"${fieldTextAttributes({ showValue: 'true' }, { value })}${disabled}${invalid}>
         </div>`
    ).join('');

    return `<div class="dsn-date-input-group" data-figma-root>${fields}</div>`;
  },
};
