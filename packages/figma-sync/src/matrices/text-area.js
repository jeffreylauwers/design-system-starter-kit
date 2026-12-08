/**
 * Variant matrix for TextArea.
 *
 * The same tokens as TextInput, but with its own `min-block-size` for
 * multiple lines and `resize: vertical`. The latter has no counterpart in Figma;
 * what comes across is the height the field starts with.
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
  component: 'TextArea',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/text-area/text-area.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    state: ['default', 'hover', 'focus'],
    disabled: FLAG,
    invalid: FLAG,
    ...FIELD_TEXT_AXES,
    // From the manifest: `auto` (not set) followed by the sizes from React.
    inlineSize: axisValues('TextArea', 'inlineSize'),
  },

  componentProperties: FIELD_TEXT_PROPERTIES,

  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { state: 'default' },
  }),

  pseudoStates: { hover: 'hover', focus: 'focus' },

  render({ inlineSize, ...variant }) {
    const classes = [
      'dsn-text-area',
      inlineSize !== 'auto' && `dsn-text-area--inline-size-${inlineSize}`,
    ]
      .filter(Boolean)
      .join(' ');

    const disabled = variant.disabled === 'true' ? ' disabled' : '';
    const invalid = variant.invalid === 'true' ? ' aria-invalid="true"' : '';

    // A textarea carries its value as content, not as an attribute.
    const text = fieldTextAttributes(variant, {
      value: TEKST,
      placeholder: 'Placeholder',
      native: false,
    });
    const placeholder =
      variant.showPlaceholder === 'true' ? ' placeholder="Placeholder"' : '';
    const content = variant.showValue === 'true' ? TEKST : '';

    // `rows="4"` is the default of the component (`rows = 4` in TextArea.tsx);
    // a bare textarea is 2 rows high in the browser and that is not what a
    // designer gets in code.
    return `<textarea class="${classes}" rows="4"${placeholder}${text}${disabled}${invalid} data-figma-root>${content}</textarea>`;
  },
};
