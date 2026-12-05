/**
 * Variant-matrix voor ColorInput.
 *
 * Het kleurvlak van de kiezer is `::-webkit-color-swatch`, een pseudo-element
 * en dus geen DOM-node, net als de knop van FileInput. In Figma komt de kiezer
 * terug als een vak met de juiste maat, rand en hoekafronding; het vlak
 * zelf is handwerk. Daarom ook geen property voor de kleur.
 *
 * Hover en focus gaan over het tekstveld, het veld waarin je typt. Hover
 * richt de muis met `pseudoTarget` op dat veld. Focus ontstaat met één Tab,
 * en die zou op de kiezer landen, die vooraan staat. Daarom krijgt de kiezer
 * alleen in de focusvariant `tabindex="-1"`. De focusring van de kiezer is de
 * standaardring en heeft geen eigen variant.
 *
 * Het tekstveld is een instance van de TextInput-set, zoals in FormField.
 * State, disabled en invalid van die instance komen uit de meting; de breedte
 * wijst de matrix aan met `inlineSize=auto`, omdat breedte geen variant
 * kiest. Het monospace-lettertype komt mee als override. Daarom hoort `value`
 * bij die instance en niet bij een eigen tekstlaag.
 *
 * Invalid staat alleen op het tekstveld: de kiezer heeft altijd een geldige
 * kleur.
 */

import { FLAG, skipFlagCombinations } from '../flags.js';
import { fieldTextAttributes } from '../field-text.js';

export default {
  component: 'ColorInput',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&family=Fira+Mono&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
    '@dsn-starter-kit/components-html/src/color-input/color-input.css',
  ],

  // Mobile-first: 360px viewport met 16px padding aan weerszijden.
  wrapperStyle: 'width: 328px;',

  warnings: [
    'het kleurvlak van de kiezer ontbreekt: dat is `::-webkit-color-swatch`, een pseudo-element en dus geen DOM-node. Het vak eromheen en het tekstveld komen wel volledig over.',
  ],

  axes: {
    state: ['default', 'hover', 'focus'],
    disabled: FLAG,
    invalid: FLAG,
  },

  instances: true,

  skipVariant: skipFlagCombinations({
    flags: ['disabled', 'invalid'],
    base: { state: 'default' },
  }),

  pseudoStates: { hover: 'hover', focus: 'focus' },
  pseudoTarget: '.dsn-color-input__text',

  render({ state, disabled: isDisabled, invalid: isInvalid }) {
    const disabled = isDisabled === 'true' ? ' disabled' : '';
    const invalid = isInvalid === 'true' ? ' aria-invalid="true"' : '';
    const skipPicker = state === 'focus' ? ' tabindex="-1"' : '';
    const value = 'oklch(0.468 0.164 255.8)';

    return `<div class="dsn-color-input" data-figma-root>
      <input type="color" class="dsn-color-input__picker" value="#0057b0"${skipPicker}${disabled}>
      <input type="text" class="dsn-text-input dsn-color-input__text" data-figma-variant="inlineSize=auto"${fieldTextAttributes({ showValue: 'true' }, { value })} spellcheck="false"${disabled}${invalid}>
    </div>`;
  },
};
