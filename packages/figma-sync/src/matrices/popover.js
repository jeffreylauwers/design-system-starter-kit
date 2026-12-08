/**
 * Variant matrix for Popover.
 *
 * The only one of the three overlays that uses the Popover API instead of
 * `<dialog>`. Without `showPopover()` the `display: none` from the
 * UA stylesheet applies and there is nothing to measure, so that call is in `domSetup`.
 *
 * Popover itself sets `color: inherit`, and so is the component that shows
 * how ModalDialog and Drawer should have done it: those two do not inherit the
 * text color and keep the black `CanvasText` of the UA stylesheet.
 *
 * The root is the popover itself. In code CSS Anchor Positioning puts it next to
 * its trigger; here there is no trigger, so no anchor either, and a designer
 * places it in Figma themselves. The deprecated `dsn-popover-wrapper`
 * no longer surrounds it.
 *
 * The body and the footer are slots, just like with ModalDialog: the body with the
 * Paragraph as default content, the footer with an instance of ActionGroup.
 * The header is deliberately not a slot, because in code PopoverHeader always
 * puts the close button there itself. There is no `footer` axis anymore, so Popover is a standalone
 * component: if a designer wants no footer, they turn the slot off.
 */

import { icon } from '../icons.js';
import { HEADING, TEKST } from '../text.js';

export default {
  component: 'Popover',

  // The close button is an instance of the icon-only Button, with `x` via the
  // instance swap `icon`. The Paragraph and the ActionGroup in the slots are
  // instances of their own sets; the buttons in the ActionGroup render
  // the same structure as the ActionGroup set, so it needs no overrides.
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
    '@dsn-starter-kit/components-html/src/popover/popover.css',
  ],

  wrapperStyle: 'width: 328px;',

  /**
   * `:popover-open` is not an attribute but a state the Popover API
   * sets. Without this call the popover stays `display: none`.
   */
  domSetup: `
    for (const popover of document.querySelectorAll('[popover]')) {
      popover.showPopover();
    }
  `,

  // The buttons in the footer are the default content of the ActionGroup set,
  // at the default size. In code they are often `small` in a Popover; a
  // different size is a different structure than the ActionGroup set, and then it cannot
  // be an instance. A designer sets them to `small` in the slot.
  render() {
    const button = (variant) =>
      `<li class="dsn-action-group__item" data-figma-unwrap>
         <button type="button" class="dsn-button dsn-button--${variant} dsn-button--size-default">
           ${icon('chevron-left')}
           <span class="dsn-button__label">${TEKST}</span>
           ${icon('chevron-right')}
         </button>
       </li>`;

    return `<div class="dsn-popover" popover data-figma-root>
      <div class="dsn-popover__header">
        <h2 class="dsn-popover-heading">${HEADING}</h2>
        <button type="button" class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only">
          ${icon('x')}
          <span class="dsn-button__label">Sluiten</span>
        </button>
      </div>
      <div class="dsn-popover__body" data-figma-children="body">
        <p class="dsn-paragraph">${TEKST}</p>
      </div>
      <div class="dsn-popover__footer" data-figma-children="footer">
        <ul class="dsn-action-group" aria-label="Acties">
          ${button('strong')}
          ${button('subtle')}
        </ul>
      </div>
    </div>`;
  },
};
