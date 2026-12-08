/**
 * Variant matrix for Select.
 *
 * A `<select>` with its own chevron next to it: the native arrow is removed with
 * `appearance: none`, and the icon is a real layer that lies absolutely
 * over the field. The root is the wrapper, because that carries the size.
 *
 * The chevron disappears in the disabled state, exactly as in
 * `Select.tsx`. That is not a boolean but a consequence of the state, so it
 * hangs on the `state` axis.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

import { FLAG, skipFlagCombinations } from '../flags.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'Select',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
    '@dsn-starter-kit/components-html/src/select/select.css',
  ],

  wrapperStyle: 'width: 328px;',

  // The root is a wrapper div around the field and its icon; that name means
  // nothing to a designer. The set is named after the component itself.
  // The field and its icon become one frame in Figma, see `mergeAdornments`.
  mergeAdornments: true,

  setName: 'dsn-select',

  axes: {
    state: ['default', 'hover', 'focus'],
    disabled: FLAG,
    invalid: FLAG,
    // From the manifest: `auto` (not set) followed by the sizes from React.
    inlineSize: axisValues('Select', 'inlineSize'),
  },

  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { state: 'default' },
  }),

  // A `<select>` shows the chosen option; there is nothing to type and there is
  // no placeholder, so one text property instead of the two of a
  // text field.
  componentProperties: [{ name: 'value', type: 'TEXT', slot: 'value' }],

  pseudoStates: { hover: 'hover', focus: 'focus' },

  render({ inlineSize, ...variant }) {
    const wrapperClasses = [
      'dsn-select-wrapper',
      inlineSize !== 'auto' && `dsn-select-wrapper--inline-size-${inlineSize}`,
    ]
      .filter(Boolean)
      .join(' ');

    const disabled = variant.disabled === 'true';
    const invalid = variant.invalid === 'true' ? ' aria-invalid="true"' : '';

    return `<div class="${wrapperClasses}" data-figma-root>
      <select class="dsn-text-input dsn-select"${disabled ? ' disabled' : ''}${invalid}>
        <option data-figma-slot="value">${TEKST}</option>
      </select>
      ${disabled ? '' : icon('chevron-down', { className: 'dsn-select__icon' })}
    </div>`;
  },
};
