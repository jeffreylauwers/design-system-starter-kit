/**
 * Variant matrix for RadioGroup.
 *
 * The same trade-off as CheckboxGroup: one gap token, but still a design decision
 * that should be readable in Figma. And just like there the options sit in
 * a slot, with three RadioOptions as default content.
 */

import { TEKST } from '../text.js';

export default {
  component: 'RadioGroup',

  instances: true,

  // A RadioOption is `width: fit-content` in CSS, just like a
  // CheckboxOption: it shrinks around its text and only wraps at the edge of
  // the group. In Figma the options fill the group, see CheckboxGroup.
  fillRootChildren: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/radio/radio.css',
    '@dsn-starter-kit/components-html/src/option-label/option-label.css',
    '@dsn-starter-kit/components-html/src/radio-option/radio-option.css',
    '@dsn-starter-kit/components-html/src/radio-group/radio-group.css',
  ],

  wrapperStyle: 'width: 328px;',

  render() {
    // The options sit in a slot; a designer adds or removes options
    // themselves. Three is the default content.
    const count = 3;

    const option = (checked) =>
      `<label class="dsn-radio-option">
         <span class="dsn-radio">
           <input type="radio" name="demo" class="dsn-radio__input"${checked ? ' checked' : ''}>
           <span class="dsn-radio__control" aria-hidden="true">
             <span class="dsn-radio__inner-circle"></span>
           </span>
         </span>
         <span class="dsn-option-label">${TEKST}</span>
       </label>`;

    const items = Array.from({ length: count }, (_, index) =>
      option(index === 0)
    ).join('');

    return `<div class="dsn-radio-group" role="radiogroup" data-figma-root data-figma-children="slot">${items}</div>`;
  },
};
