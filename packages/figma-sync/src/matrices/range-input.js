/**
 * Variant matrix for RangeInput.
 *
 * The slider is a native `input type="range"`. The browser draws track and thumb
 * in the shadow DOM, just like the fill of `<progress>` in
 * ProgressBar: there is nothing to measure. In Figma the input comes back as
 * an empty area with the right size (one pointer target high); track and thumb
 * are manual work. That is also why there is no axis for the position of the thumb.
 *
 * What does come along: the structure, the visible value with tabular figures and
 * with `editable` the input field. That is an instance of the TextInput set,
 * exposed, with the width `sm` as `data-figma-variant`, like the fields of
 * DateInputGroup. That is why `value` belongs to that instance: a TEXT property
 * on the set must have a layer in every variant, and without `editable` there is
 * only the visible value. You adjust that text directly in Figma.
 *
 * The focus axis puts the focus on the slider with one Tab: it comes first in both
 * variants, so Tab always lands on it.
 */

import { FLAG, skipFlagCombinations } from '../flags.js';
import { fieldTextAttributes } from '../field-text.js';

export default {
  component: 'RangeInput',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
    '@dsn-starter-kit/components-html/src/range-input/range-input.css',
  ],

  // Mobile-first: 360px viewport with 16px padding on either side.
  wrapperStyle: 'width: 328px;',

  warnings: [
    'rail en knop van de regelaar ontbreken: die tekent de browser in de shadow DOM, dus het zijn geen DOM-nodes. De maat van de regelaar, de waarde en het invulveld komen wel volledig over.',
  ],

  instances: true,

  axes: {
    state: ['default', 'focus'],
    disabled: FLAG,
    editable: FLAG,
  },

  // A disabled slider gets no focus.
  skipVariant: skipFlagCombinations({
    flags: ['disabled'],
    base: { state: 'default' },
  }),

  pseudoStates: { focus: 'focus' },

  render({ disabled: isDisabled, editable }) {
    const disabled = isDisabled === 'true' ? ' disabled' : '';
    const isEditable = editable === 'true';

    const classes = [
      'dsn-range-input',
      isEditable && 'dsn-range-input--editable',
    ]
      .filter(Boolean)
      .join(' ');

    const value = isEditable
      ? `<input type="text" inputmode="decimal" class="dsn-text-input dsn-text-input--inline-size-sm dsn-range-input__number" data-figma-variant="inlineSize=sm"${fieldTextAttributes({ showValue: 'true' }, { value: '1,2' })}${disabled}>`
      : `<span class="dsn-range-input__value" aria-hidden="true">1,2</span>`;

    return `<div class="${classes}" data-figma-root>
      <input type="range" class="dsn-range-input__input" min="0.3" max="2" step="0.1" value="1.2" aria-valuetext="1,2"${disabled}>
      ${value}
    </div>`;
  },
};
