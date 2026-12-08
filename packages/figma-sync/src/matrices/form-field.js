/**
 * Variant matrix for FormField.
 *
 * The wrapper that keeps label, description, error message, control and status
 * together. The `invalid` state is not a bit of color but a real
 * layout change: a thick border on the inline-start plus extra
 * `padding-inline-start`, so it belongs on an axis.
 *
 * Note: the text fields and labels in here are measured layers and not instances
 * of the FormFieldLabel and TextInput sets. That is the core of issue #369; until
 * that is resolved a change to FormFieldLabel yields no change in
 * the FormField set, and it must be regenerated.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

import { FLAG } from '../flags.js';

export default {
  component: 'FormField',

  // The label, the description, the error message and the field are instances of
  // their own sets. The label therefore renders the same structure as
  // FormFieldLabel, including the suffix: that is off in the instance via
  // `showSuffix`, just as in the standalone set. Without that layer the structure differs
  // and there is nothing to apply an override to.
  //
  // The width of the field is given explicitly. The variants of
  // `inlineSize` only differ in width, and the generator deliberately does not compare
  // width (it belongs to the place in the host), so the measurement
  // cannot choose between them.
  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/form-field-label/form-field-label.css',
    '@dsn-starter-kit/components-html/src/form-field-description/form-field-description.css',
    '@dsn-starter-kit/components-html/src/form-field-error-message/form-field-error-message.css',
    '@dsn-starter-kit/components-html/src/form-field-status/form-field-status.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
    '@dsn-starter-kit/components-html/src/form-field/form-field.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    invalid: FLAG,
    description: ['with-description', 'no-description'],
    // `no-status` first: on a re-import an existing variant maps to
    // the first value of a new axis, and that one had no status.
    status: ['no-status', 'with-status'],
  },

  // The status line below the field is a FormFieldStatus instance. An axis and
  // not a boolean: the variants with a description have no auto layout
  // (the space comes from unequal margins), and there a hidden layer left 32px
  // of empty space below the field. The variant (`statusVariant` in code)
  // a designer chooses on the instance; it is exposed.
  render({ invalid: isInvalid, description, status }) {
    const invalid = isInvalid === 'true';

    const classes = ['dsn-form-field', invalid && 'dsn-form-field--invalid']
      .filter(Boolean)
      .join(' ');

    const descriptionMarkup =
      description === 'with-description'
        ? `<p class="dsn-form-field-description">${TEKST}</p>`
        : '';

    const errorMarkup = invalid
      ? `<p class="dsn-form-field-error-message">
           ${icon('exclamation-circle')}
           <span>${TEKST}</span>
         </p>`
      : '';

    const statusMarkup =
      status === 'with-status'
        ? `<p class="dsn-form-field-status"><span data-figma-slot="label">${TEKST}</span></p>`
        : '';

    return `<div class="${classes}" data-figma-root>
      <label class="dsn-form-field-label">
        <span>${TEKST}</span>
        <span class="dsn-form-field-label-suffix">(niet verplicht)</span>
      </label>
      ${descriptionMarkup}
      ${errorMarkup}
      <input type="text" class="dsn-text-input" data-figma-variant="inlineSize=auto"${invalid ? ' aria-invalid="true"' : ''}>
      ${statusMarkup}
    </div>`;
  },
};
