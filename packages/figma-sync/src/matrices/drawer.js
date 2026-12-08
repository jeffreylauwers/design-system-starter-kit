/**
 * Variant matrix for Drawer.
 *
 * The same `[open]` requirement as ModalDialog: without that attribute the
 * `display: none` from the UA stylesheet applies. The side is a real axis, because
 * `--side-left` and `--side-right` both set their own `inset` and their own
 * out transform.
 *
 * The drawer is `position: fixed`, so its size comes from its insets and not
 * from its content. That is why it stays FIXED in Figma and not HUG.
 *
 * The body and the footer are slots, just like with ModalDialog: the body with the
 * Paragraph as default content, the footer with an instance of ActionGroup.
 * The header is deliberately not a slot, because in code DrawerHeader always
 * puts the close button there itself. The `footer` axis is gone with that: if a designer wants no
 * footer, they turn the slot off.
 */

import { icon } from '../icons.js';
import { HEADING, TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'Drawer',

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
    '@dsn-starter-kit/components-html/src/drawer/drawer.css',
  ],

  warnings: [
    'de `::backdrop` komt niet mee: dat is een pseudo-element en dus geen DOM-node.',
  ],

  axes: {
    side: axisValues('Drawer', 'side'),
  },

  render({ side }) {
    const button = (variant) =>
      `<li class="dsn-action-group__item" data-figma-unwrap>
         <button type="button" class="dsn-button dsn-button--${variant} dsn-button--size-default">
           ${icon('chevron-left')}
           <span class="dsn-button__label">${TEKST}</span>
           ${icon('chevron-right')}
         </button>
       </li>`;

    return `<dialog class="dsn-drawer dsn-drawer--side-${side}" open data-figma-root>
      <div class="dsn-drawer__header">
        <h2 class="dsn-drawer-heading">${HEADING}</h2>
        <button type="button" class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only">
          ${icon('x')}
          <span class="dsn-button__label">Sluiten</span>
        </button>
      </div>
      <div class="dsn-drawer__body" data-figma-children="body">
        <p class="dsn-paragraph">${TEKST}</p>
      </div>
      <div class="dsn-drawer__footer" data-figma-children="footer">
        <ul class="dsn-action-group" aria-label="Acties">
          ${button('strong')}
          ${button('subtle')}
        </ul>
      </div>
    </dialog>`;
  },
};
