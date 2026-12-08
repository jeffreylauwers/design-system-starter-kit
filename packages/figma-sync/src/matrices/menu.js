/**
 * Variant matrix for Menu.
 *
 * The `<ul>` that keeps MenuLink items together. The orientation is a real axis:
 * `--horizontal` changes not only the direction but also the spacing and the
 * separator lines of the items in it.
 *
 * The items in here are measured layers and not instances of the MenuLink set;
 * see issue #369.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';
import { FLAG } from '../flags.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'Menu',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
    '@dsn-starter-kit/components-html/src/menu-link/menu-link.css',
    '@dsn-starter-kit/components-html/src/menu/menu.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    orientation: axisValues('Menu', 'orientation'),
    iconStart: FLAG,
  },

  // `iconStart` only changes the indentation of MenuLinks from level 2 onward
  // (the width of an icon plus the gap). That is why in the vertical
  // orientation there is a level-2 item below the first item. A horizontal Menu has
  // no levels, so `iconStart=true` does not exist there.
  skipVariant: ({ orientation, iconStart }) =>
    orientation === 'horizontal' && iconStart === 'true',

  render({ orientation, iconStart }) {
    const classes = [
      'dsn-menu',
      orientation === 'horizontal' && 'dsn-menu--horizontal',
      iconStart === 'true' && 'dsn-menu--icon-start',
    ]
      .filter(Boolean)
      .join(' ');

    // With `iconStart` the level-1 items have an icon, as in the stories.
    const item = (current, level = 1) =>
      `<li class="dsn-menu-link${level > 1 ? ` dsn-menu-link--level-${level}` : ''}">
         <a href="#" class="dsn-menu-link__link"${current ? ' aria-current="page"' : ''}>
           ${level === 1 && iconStart === 'true' ? icon('settings') : ''}
           <span class="dsn-menu-link__label">${TEKST}</span>
         </a>
       </li>`;

    const nested = orientation === 'vertical' ? item(false, 2) : '';

    return `<ul class="${classes}" data-figma-root>
      ${item(true)}${nested}${item(false)}${item(false)}
    </ul>`;
  },
};
