/**
 * Variant matrix for Radio.
 *
 * The same structure as Checkbox: a transparent native input with an
 * absolutely positioned control over it. The difference is that the filled state here
 * is a nested `<span>` (`__inner-circle`) instead of an icon, so this
 * tests whether an element that is only round via border-radius comes through
 * correctly.
 *
 * Radio has no indeterminate state.
 *
 * The same pitfall as with Checkbox: this matrix pointed to the re-export in
 * components-react, and that is only an `@import`. An `@import` does not resolve in an
 * inline `<style>`, so the Radio was measured unstyled.
 */

import { FLAG, skipFlagCombinations } from '../flags.js';

export default {
  component: 'Radio',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/radio/radio.css',
  ],

  axes: {
    state: ['unchecked', 'checked'],
    interaction: ['default', 'hover', 'active'],
    disabled: FLAG,
    invalid: FLAG,
  },

  // `invalid`, like `disabled`, only applies to the resting state: the CSS
  // has no style of its own for invalid and hover.
  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { interaction: 'default' },
  }),

  pseudoStates: { hover: 'hover', active: 'active' },

  render({ state, disabled: isDisabled, invalid }) {
    const checked = state === 'checked' ? ' checked' : '';
    const disabled = isDisabled === 'true' ? ' disabled' : '';
    const inputClasses = [
      'dsn-radio__input',
      invalid === 'true' && 'dsn-radio__input--invalid',
    ]
      .filter(Boolean)
      .join(' ');

    return `<div class="dsn-radio" data-figma-root>
      <input type="radio" name="demo" class="${inputClasses}"${checked}${disabled}>
      <span class="dsn-radio__control" aria-hidden="true">
        <span class="dsn-radio__inner-circle"></span>
      </span>
    </div>`;
  },
};
