/**
 * Variant matrix for CheckboxGroup.
 *
 * A flex column with a fixed gap between the options: exactly one token, and
 * nothing else of its own. That makes it a borderline case for the rule about
 * layout components in the README.
 *
 * Still a matrix, and not skipped as "layout behaviour": the gap is a
 * design decision you must be able to read in Figma, and unlike Stack
 * or Grid it is fixed here what goes in it. A designer who stacks three options
 * should not have to guess how much space goes between them.
 *
 * The options sit in a slot (`data-figma-children`, issue #450), with three
 * CheckboxOptions as default content. The number used to be an axis
 * (`options`); a designer now adds or removes options themselves. The gap
 * is bound to the slot, so an added option gets the same space.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

export default {
  component: 'CheckboxGroup',

  instances: true,

  // A CheckboxOption is `width: fit-content` in CSS: it shrinks around its text
  // and only wraps at the edge of the group. Figma has no maximum
  // width that moves with the parent, so the options fill the group. That
  // looks the same (the label has no background) and a long label
  // then wraps at the width of the group, just like in the browser.
  fillRootChildren: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/checkbox/checkbox.css',
    '@dsn-starter-kit/components-html/src/option-label/option-label.css',
    '@dsn-starter-kit/components-html/src/checkbox-option/checkbox-option.css',
    '@dsn-starter-kit/components-html/src/checkbox-group/checkbox-group.css',
  ],

  wrapperStyle: 'width: 328px;',

  render() {
    // The options sit in a slot; a designer adds or removes options
    // themselves. Three is the default content.
    const count = 3;

    const option = (checked) =>
      `<label class="dsn-checkbox-option">
         <span class="dsn-checkbox">
           <input type="checkbox" class="dsn-checkbox__input"${checked ? ' checked' : ''}>
           <span class="dsn-checkbox__control" aria-hidden="true">
             ${icon('check', { className: 'dsn-checkbox__icon' })}
           </span>
         </span>
         <span class="dsn-option-label">${TEKST}</span>
       </label>`;

    const items = Array.from({ length: count }, (_, index) =>
      option(index === 0)
    ).join('');

    return `<div class="dsn-checkbox-group" role="group" data-figma-root data-figma-children="slot">${items}</div>`;
  },
};
