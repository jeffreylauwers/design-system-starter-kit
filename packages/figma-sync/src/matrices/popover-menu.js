/**
 * Variant matrix for PopoverMenu.
 *
 * The panel of the Popover (all visual tokens delegate to
 * `--dsn-popover-*`) with a list of MenuButtons in it, without a heading and without a
 * close button. As with Popover the root is the panel itself: in code
 * CSS Anchor Positioning puts it next to its trigger, and a designer places it
 * in Figma themselves. That is why `placement` is not an axis.
 *
 * The list is the slot `items`: a designer adds or removes MenuButtons
 * themselves. The list itself is not a Menu instance
 * (`data-figma-instance="none"`): the Menu set consists of MenuLinks, and a
 * designer cannot fill a slot in an instance.
 *
 * Without `showPopover()` the `display: none` from the UA stylesheet applies, so
 * that call is in `domSetup`, as with Popover.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

export default {
  component: 'PopoverMenu',

  // The items are instances of the MenuButton set, with the same structure as
  // that set (also with the DotBadge, which is off by default there), so they
  // need no overrides.
  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
    '@dsn-starter-kit/components-html/src/menu-link/menu-link.css',
    '@dsn-starter-kit/components-html/src/dot-badge/dot-badge.css',
    '@dsn-starter-kit/components-html/src/menu-button/menu-button.css',
    '@dsn-starter-kit/components-html/src/menu/menu.css',
    '@dsn-starter-kit/components-html/src/popover-menu/popover-menu.css',
  ],

  wrapperStyle: 'width: 328px;',

  domSetup: `
    for (const popover of document.querySelectorAll('[popover]')) {
      popover.showPopover();
    }
  `,

  render() {
    const item = () =>
      `<li class="dsn-menu-button">
         <button type="button" class="dsn-menu-button__button">
           ${icon('settings', { slot: 'icon-start' })}
           <span class="dsn-menu-button__label" data-figma-slot="label">${TEKST}</span>
           <span class="dsn-dot-badge dsn-dot-badge--negative" aria-hidden="true" data-figma-slot="dot-badge"></span>
           ${icon('chevron-right', { slot: 'icon-end' })}
         </button>
       </li>`;

    return `<div class="dsn-popover-menu dsn-popover-menu--placement-bottom" popover data-figma-root>
      <ul class="dsn-menu" role="list" data-figma-instance="none" data-figma-children="items">
        ${item()}${item()}${item()}
      </ul>
    </div>`;
  },
};
