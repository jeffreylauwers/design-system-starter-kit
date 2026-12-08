/**
 * Variant matrix for ModalDialog.
 *
 * A native `<dialog>` that only exists when it is open: without `[open]`
 * the `display: none` from the UA stylesheet applies, and then there is nothing to measure.
 * The attribute is therefore always set, and `state` is about what is inside the
 * dialog, not about open or closed.
 *
 * The body is a slot (`data-figma-children="body"`, issue #450), with the
 * Paragraph as default content: in code ModalDialogBody is a container for
 * arbitrary content. The header is deliberately not a slot. In code ModalDialogHeader always
 * puts the close button in itself, and a slot would let a designer
 * remove it.
 *
 * The footer is a slot too (`data-figma-children="footer"`), with an
 * instance of ActionGroup as default content. A designer adjusts the buttons
 * in the slot of that ActionGroup, or puts something else in the footer. The
 * `footer` axis that used to control the number of buttons is gone, and with it
 * ModalDialog is a standalone component. The footer itself is the
 * slot, and not a frame in it: it hangs directly below the root, and only
 * there does a designer's content survive a second import. Its
 * padding and the separator line above it belong to the slot.
 *
 * The `::backdrop` is not carried over. That is a pseudo-element, just like
 * `::file-selector-button`, and moreover it is Backdrop, which according to the
 * README deliberately is not a component of its own in Figma.
 */

import { icon } from '../icons.js';
import { HEADING, TEKST } from '../text.js';

export default {
  component: 'ModalDialog',

  // The Paragraph and the ActionGroup in the footer are instances of their own
  // sets. The buttons in the ActionGroup render the same structure as the
  // ActionGroup set, so that instance needs no overrides: you adjust the
  // buttons in the slot of the nested ActionGroup.
  //
  // The close button is an instance of the icon-only Button, with `x` via the
  // instance swap `icon` (issue #451).
  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
    '@dsn-starter-kit/components-html/src/heading/heading.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
    '@dsn-starter-kit/components-html/src/action-group/action-group.css',
    '@dsn-starter-kit/components-html/src/modal-dialog/modal-dialog.css',
  ],

  warnings: [
    'de `::backdrop` komt niet mee: dat is een pseudo-element en dus geen DOM-node. Backdrop is volgens de README ook bewust geen eigen component in Figma.',
  ],

  render() {
    const button = (variant) =>
      `<li class="dsn-action-group__item" data-figma-unwrap>
         <button type="button" class="dsn-button dsn-button--${variant} dsn-button--size-default">
           ${icon('chevron-left')}
           <span class="dsn-button__label">${TEKST}</span>
           ${icon('chevron-right')}
         </button>
       </li>`;

    const footerMarkup = `<div class="dsn-modal-dialog__footer" data-figma-children="footer">
             <ul class="dsn-action-group" aria-label="Acties">
               ${button('strong')}
               ${button('subtle')}
             </ul>
           </div>`;

    return `<dialog class="dsn-modal-dialog" open data-figma-root>
      <div class="dsn-modal-dialog__header">
        <h2 class="dsn-modal-dialog-heading">${HEADING}</h2>
        <button type="button" class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only">
          ${icon('x')}
          <span class="dsn-button__label">Sluiten</span>
        </button>
      </div>
      <div class="dsn-modal-dialog__body" data-figma-children="body">
        <p class="dsn-paragraph">${TEKST}</p>
      </div>
      ${footerMarkup}
    </dialog>`;
  },
};
