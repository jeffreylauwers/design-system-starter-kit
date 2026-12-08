/**
 * Variant matrix for Checkbox.
 *
 * Checkbox is the test for non-flowing layout: the native input and the
 * custom control both lie absolutely on top of each other. The input is
 * moreover fully transparent and is skipped by the extractor.
 *
 * The css list here pointed to `components-react/src/Checkbox/Checkbox.css` for a long time,
 * from the time the form controls had their CSS there. Since they moved
 * that file is only an `@import` of the real CSS, and an `@import`
 * does not resolve in an inline `<style>`: the Checkbox was therefore measured completely
 * unstyled. The extractor now throws on such an import.
 *
 * The check mark comes from the assets folder, just like in `Checkbox.tsx` (`<Icon
 * name="check">`). It used to be here as a hand-copied path at `stroke-width=3`,
 * and that is exactly why copying by hand does not work: the asset draws at 2 with
 * round caps, so the Figma checkbox differed from the component without
 * anything reporting it.
 */

import { icon } from '../icons.js';

import { FLAG, skipFlagCombinations } from '../flags.js';

export default {
  component: 'Checkbox',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/checkbox/checkbox.css',
  ],

  axes: {
    state: ['unchecked', 'checked', 'indeterminate'],
    interaction: ['default', 'hover', 'active'],
    disabled: FLAG,
    invalid: FLAG,
  },

  // `invalid`, like `disabled`, only applies to the resting state: the CSS
  // has no style of its own for invalid and hover, so an extra combination would
  // yield the same variant twice.
  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { interaction: 'default' },
  }),

  pseudoStates: { hover: 'hover', active: 'active' },

  /**
   * `:indeterminate` is not an attribute but a DOM property, so it cannot
   * be set in markup. This runs in the page before measuring.
   */
  domSetup: `
    for (const input of document.querySelectorAll('input[data-indeterminate]')) {
      input.indeterminate = true;
    }
  `,

  render({ state, disabled: isDisabled, invalid }) {
    const checked = state === 'checked' ? ' checked' : '';
    const disabled = isDisabled === 'true' ? ' disabled' : '';
    const inputClasses = [
      'dsn-checkbox__input',
      invalid === 'true' && 'dsn-checkbox__input--invalid',
    ]
      .filter(Boolean)
      .join(' ');
    const iconName = state === 'indeterminate' ? 'minus' : 'check';
    const indeterminate =
      state === 'indeterminate' ? ' data-indeterminate' : '';

    return `<div class="dsn-checkbox" data-figma-root>
      <input type="checkbox" class="${inputClasses}"${checked}${disabled}${indeterminate}>
      <span class="dsn-checkbox__control" aria-hidden="true">
        ${icon(iconName, { className: 'dsn-checkbox__icon' })}
      </span>
    </div>`;
  },
};
