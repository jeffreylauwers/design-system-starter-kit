/**
 * Variant matrix for SearchInput.
 *
 * A text field with a search icon on the inline-start. Unlike Select
 * the icon comes before the field in the DOM, and the text shifts aside with extra
 * `padding-inline-start`.
 */

import { icon } from '../icons.js';

import {
  FIELD_TEXT_AXES,
  FIELD_TEXT_PROPERTIES,
  fieldTextAttributes,
} from '../field-text.js';
import { TEKST } from '../text.js';

import { FLAG, skipFlagCombinations } from '../flags.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'SearchInput',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
    '@dsn-starter-kit/components-html/src/search-input/search-input.css',
  ],

  wrapperStyle: 'width: 328px;',

  // The root is a wrapper div around the field and its icon; that name means
  // nothing to a designer. The set is named after the component itself.
  // The field and its icon become one frame in Figma, see `mergeAdornments`.
  mergeAdornments: true,

  setName: 'dsn-search-input',

  axes: {
    state: ['default', 'hover', 'focus'],
    disabled: FLAG,
    invalid: FLAG,
    ...FIELD_TEXT_AXES,
    // From the manifest: `auto` (not set) followed by the sizes from React.
    inlineSize: axisValues('SearchInput', 'inlineSize'),
  },

  componentProperties: FIELD_TEXT_PROPERTIES,

  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { state: 'default' },
  }),

  pseudoStates: { hover: 'hover', focus: 'focus' },

  render({ inlineSize, ...variant }) {
    const wrapperClasses = [
      'dsn-search-input-wrapper',
      inlineSize !== 'auto' &&
        `dsn-search-input-wrapper--inline-size-${inlineSize}`,
    ]
      .filter(Boolean)
      .join(' ');

    const disabled = variant.disabled === 'true' ? ' disabled' : '';
    const invalid = variant.invalid === 'true' ? ' aria-invalid="true"' : '';

    return `<div class="${wrapperClasses}" data-figma-root>
      ${icon('search', { className: 'dsn-search-input__icon' })}
      <input type="search" class="dsn-text-input dsn-search-input"${fieldTextAttributes(variant, { value: TEKST, placeholder: 'Placeholder' })}${disabled}${invalid}>
    </div>`;
  },
};
