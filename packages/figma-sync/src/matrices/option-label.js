/**
 * Variant matrix for OptionLabel.
 *
 * The label next to a Checkbox or Radio. One layer with its own typography and
 * color tokens, plus a disabled state with its own color.
 *
 * The disabled state here comes from the class `dsn-option-label--disabled`
 * and not from a pseudo-class: the label is a `<span>` and has no
 * `:disabled` of its own. In the React layer CheckboxOption sets that class as soon as the input
 * is disabled.
 */

import { TEKST } from '../text.js';

import { FLAG } from '../flags.js';

export default {
  component: 'OptionLabel',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/option-label/option-label.css',
  ],

  axes: {
    disabled: FLAG,
  },

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render({ disabled }) {
    const classes = [
      'dsn-option-label',
      disabled === 'true' && 'dsn-option-label--disabled',
    ]
      .filter(Boolean)
      .join(' ');

    return `<span class="${classes}" data-figma-root data-figma-slot="label">${TEKST}</span>`;
  },
};
