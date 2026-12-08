/**
 * Variant matrix for ActionGroup.
 *
 * A layout component, and according to the README those get no matrix: a
 * designer uses auto layout for that. ActionGroup is the exception
 * since there are slots (issue #450). The buttons sit in a slot, and that slot
 * carries what a designer would otherwise have to rebuild: the direction, wrapping
 * to a new line and the two gaps, bound to their variables. A button
 * that is added thus automatically gets the same space.
 *
 * Measured in Figma Desktop (28 October 2026): a slot can wrap with both
 * gaps bound, and a designer can adjust the buttons in the slot of a nested
 * ActionGroup (in the footer of ModalDialog); that persists after
 * a second import.
 *
 * The `<li>`s are not carried over (`data-figma-unwrap`). They exist for the
 * semantics and draw nothing, and in a slot a designer drags a Button,
 * not an `<li>` with a Button in it. So the buttons sit directly in the slot.
 *
 * The buttons render the same structure as the Button set, with a chevron on
 * either side: those are off in the instance via `showIconStart` and
 * `showIconEnd`, just as in the standalone set.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'ActionGroup',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
    '@dsn-starter-kit/components-html/src/action-group/action-group.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    direction: axisValues('ActionGroup', 'direction'),
  },

  render({ direction }) {
    const modifier =
      direction === 'vertical' ? ' dsn-action-group--vertical' : '';

    const item = (variant) =>
      `<li class="dsn-action-group__item" data-figma-unwrap>
         <button type="button" class="dsn-button dsn-button--${variant} dsn-button--size-default">
           ${icon('chevron-left')}
           <span class="dsn-button__label">${TEKST}</span>
           ${icon('chevron-right')}
         </button>
       </li>`;

    return `<ul class="dsn-action-group${modifier}" aria-label="Acties" data-figma-root data-figma-children="slot">
      ${item('strong')}
      ${item('subtle')}
    </ul>`;
  },
};
