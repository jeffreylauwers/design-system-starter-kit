/**
 * Variant-matrix voor RangeInput.
 *
 * De regelaar is een native `input type="range"`. Rail en knop tekent de
 * browser in de shadow DOM, net als de vulling van `<progress>` bij
 * ProgressBar: er valt niets van te meten. In Figma komt de input terug als
 * een leeg vlak met de juiste maat (een pointer target hoog); rail en knop
 * zijn handwerk. Daarom ook geen as voor de stand van de knop.
 *
 * Wat wél meekomt: de opbouw, de zichtbare waarde met tabulaire cijfers en
 * bij `editable` het invulveld. Dat is een instance van de TextInput-set,
 * exposed, met de breedte `sm` als `data-figma-variant`, zoals de velden van
 * DateInputGroup. Daarom hoort `value` bij die instance: een TEXT-property
 * op de set moet in elke variant een laag hebben, en zonder `editable` is er
 * alleen de zichtbare waarde. Die tekst pas je in Figma direct aan.
 *
 * De focus-as zet de focus met één Tab op de regelaar: die staat in beide
 * varianten vooraan, dus Tab landt er altijd op.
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

  // Mobile-first: 360px viewport met 16px padding aan weerszijden.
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

  // Een uitgeschakelde regelaar krijgt geen focus.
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
