/**
 * Variant matrix for TextInput.
 *
 * The reference field of the whole form: every other text field inherits its
 * padding, borders and `min-block-size` from this one. The latter is the 48px that
 * meets the touch target from WCAG 2.5.5, and an empty frame without auto layout would
 * lose that size in Figma.
 *
 * The sizes are on an axis and not on a property, because `--inline-size-md` sets a
 * `max-inline-size` and so changes the measured width. Specifying no size is
 * also a state, and it is called `auto` here.
 *
 * `invalid` comes from `aria-invalid="true"` and not from `:invalid`: the latter
 * depends on a validation pattern, and in a matrix without a form that yields
 * a state that depends on the content instead of on the variant.
 */

import {
  FIELD_TEXT_AXES,
  FIELD_TEXT_PROPERTIES,
  fieldTextAttributes,
} from '../field-text.js';
import { TEKST } from '../text.js';

import { FLAG, skipFlagCombinations } from '../flags.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'TextInput',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    state: ['default', 'hover', 'focus'],
    disabled: FLAG,
    invalid: FLAG,
    ...FIELD_TEXT_AXES,
    // From the manifest: `auto` (not set) followed by the sizes from React.
    inlineSize: axisValues('TextInput', 'inlineSize'),
  },

  componentProperties: FIELD_TEXT_PROPERTIES,

  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { state: 'default' },
  }),

  pseudoStates: { hover: 'hover', focus: 'focus' },

  render({ inlineSize, ...variant }) {
    const classes = [
      'dsn-text-input',
      inlineSize !== 'auto' && `dsn-text-input--inline-size-${inlineSize}`,
    ]
      .filter(Boolean)
      .join(' ');

    const disabled = variant.disabled === 'true' ? ' disabled' : '';
    const invalid = variant.invalid === 'true' ? ' aria-invalid="true"' : '';

    const text = fieldTextAttributes(variant, {
      value: TEKST,
      placeholder: 'Placeholder',
    });

    return `<input type="text" class="${classes}"${text}${disabled}${invalid} data-figma-root>`;
  },
};
