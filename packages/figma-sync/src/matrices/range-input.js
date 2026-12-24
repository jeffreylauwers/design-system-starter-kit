/**
 * Variant matrix for RangeInput.
 *
 * The slider is a native `input type="range"`, and the browser draws track and
 * thumb in the shadow DOM. The CSS only gives them a color, with
 * `accent-color`; size and shape are the browser's. This matrix renders a
 * stand-in with the same class: a `<button>`, because it knows `:disabled` and
 * `:focus-visible` just like the input, with track, fill and thumb as Chromium
 * draws them. The fill and the thumb use the token of the accent color; the
 * grey of the track, and everything when disabled, is the browser's own color
 * and therefore has no token.
 *
 * The thumb is in the middle (1,2 between 0,4 and 2), so it stays on the end of
 * the fill in a wider slider. For another value a designer moves the thumb and
 * the end of the fill; there is no axis for it.
 *
 * With `editable` the input field is an instance of the TextInput set,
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

/** The colors Chromium uses itself; `accent-color` does not affect these. */
const TRACK = { background: '#efefef', border: '#b2b2b2' };
const TRACK_DISABLED = { background: '#fafafa', border: '#d1d1d1' };
const ACCENT_DISABLED = '#cbcbcb';

/** Track, fill and thumb, in the sizes of Chromium: 8px high, 16px round. */
function sliderDrawing(isDisabled) {
  const track = isDisabled ? TRACK_DISABLED : TRACK;
  const accent = isDisabled
    ? ACCENT_DISABLED
    : 'var(--dsn-range-input-accent-color)';

  return `<span class="dsn-range-input__track" style="display: flex; flex: 1 1 auto; position: relative; block-size: 8px; border: 1px solid ${track.border}; border-radius: 4px; background-color: ${track.background};">
      <span class="dsn-range-input__fill" data-figma-slot="fill" style="position: absolute; inset-block: -1px; inset-inline-start: -1px; inline-size: calc(50% + 1px); border-radius: 4px; background-color: ${accent};"></span>
    </span>
    <span class="dsn-range-input__thumb" data-figma-slot="thumb" style="position: absolute; inset-block-start: calc(50% - 8px); inset-inline-start: calc(50% - 8px); inline-size: 16px; block-size: 16px; border-radius: 50%; background-color: ${accent};"></span>`;
}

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

  // The fill keeps its share of the track, and the thumb stays on its end.
  absoluteConstraints: {
    fill: { horizontal: 'SCALE', vertical: 'STRETCH' },
    thumb: { horizontal: 'CENTER', vertical: 'CENTER' },
  },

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
      : `<span class="dsn-range-input__value" aria-hidden="true" data-figma-frame style="display: flex; justify-content: flex-end;">1,2</span>`;

    return `<div class="${classes}" data-figma-root>
      <button type="button" class="dsn-range-input__input"${disabled} style="display: flex; align-items: center; position: relative; padding: 0; border: 0; background: none;">
        ${sliderDrawing(isDisabled === 'true')}
      </button>
      ${value}
    </div>`;
  },
};
