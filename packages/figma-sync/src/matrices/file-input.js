/**
 * Variant matrix for FileInput.
 *
 * The only field that brings its own button. The browser draws that button
 * (`::file-selector-button`) and the text next to it in the shadow DOM, so of a
 * real `<input type="file">` there is nothing to measure but an empty area.
 * This matrix therefore renders a stand-in with the same class: a `<button>`,
 * because it knows `:hover`, `:focus-visible` and `:disabled` just like the
 * input. The rules for `::file-selector-button` apply to the span inside it;
 * see `pseudoElements` in extract.js.
 *
 * Two things are inline because the browser does them itself: the button and
 * the text are side by side, and the `margin-inline-end` of the button is the
 * gap of that row, with the same token.
 *
 * The texts come from the browser and its language, so they are no property. A
 * designer edits them on the layer itself.
 */

import { FLAG, skipFlagCombinations } from '../flags.js';

export default {
  component: 'FileInput',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/file-input/file-input.css',
  ],

  wrapperStyle: 'width: 328px;',

  pseudoElements: ['file-selector-button'],

  axes: {
    state: ['default', 'hover', 'focus'],
    disabled: FLAG,
    invalid: FLAG,
  },

  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { state: 'default' },
  }),

  pseudoStates: { hover: 'hover', focus: 'focus' },

  render(variant) {
    const disabled = variant.disabled === 'true' ? ' disabled' : '';
    const invalid = variant.invalid === 'true' ? ' aria-invalid="true"' : '';

    return `<button type="button" class="dsn-file-input"${disabled}${invalid} data-figma-root style="display: inline-flex; align-items: center; column-gap: var(--dsn-file-input-column-gap);">
      <span data-pseudo="file-selector-button" style="display: inline-flex; align-items: center; margin: 0;">Bestand kiezen</span>
      <span>Geen bestand gekozen</span>
    </button>`;
  },
};
