/**
 * Variant matrix for FileInput.
 *
 * The only field that brings its own button: `::file-selector-button` is a
 * pseudo-element, so that button is not a DOM node and does not come back in Figma as a
 * separate layer. What does come across is the field around it with its borders
 * and padding.
 *
 * Unlike `::marker` for the lists, no layer can be made of it: the button
 * has its own border, padding and text, and those cannot be redrawn as a single
 * character. That is why it is reported explicitly instead of left silent.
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

  warnings: [
    'de knop "Bestand kiezen" ontbreekt: die is `::file-selector-button`, een pseudo-element en dus geen DOM-node. Het veld eromheen komt wel volledig over.',
  ],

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

    return `<input type="file" class="dsn-file-input"${disabled}${invalid} data-figma-root>`;
  },
};
