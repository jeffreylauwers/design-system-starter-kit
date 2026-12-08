/**
 * Variant matrix for the list item of IconList.
 *
 * In code the BEM element `dsn-icon-list__item`, not a component of its own. In Figma
 * a set of its own, so the IconList consists of instances of one item.
 *
 * The icon is an instance swap here and not an axis. Which icon is shown
 * changes no measured token, only which layer is there; that is the rule
 * from "Wat wordt een as en wat wordt een property?". With that the item has
 * no axes, and a designer chooses an icon per item.
 *
 * `iconColor` is an axis here, and not on the list. In code the color applies
 * to the whole list, but in Figma the items sit in a slot, and a
 * designer switches the color per item.
 *
 * No nested view: an IconList does not indent (`padding-inline-start:
 * 0`) and draws no `::marker`.
 *
 * Every item is a flex row with the icon on `align-items: flex-start`, so the
 * icon stays with the first line of text when the text wraps.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

/**
 * The status colors from the IconList docs. `iconColor` is a free
 * CSS color in code and not an enum, so the list is here and not in the manifest;
 * `default` is the accent color (no override). `info` is not included: in the
 * tokens `info` is an alias of `accent-1`, and that is also the default color
 * of IconList, so the same as `default` in every theme.
 */
const ICON_COLORS = ['default', 'positive', 'negative', 'warning'];

/** The status color as an inline custom property, as the `iconColor` prop does. */
function iconColorStyle(iconColor) {
  return iconColor === 'default'
    ? ''
    : ` style="--dsn-icon-list-icon-color: var(--dsn-color-${iconColor}-color-default)"`;
}

export default {
  component: 'IconListItem',
  setName: 'dsn-icon-list__item',

  // Belongs to the list and is never placed on its own. That is why it is on the
  // page of the list, to the left of it, and is called `__item` in Figma: with the
  // underscore in front Figma does not publish it to the library.
  partOf: 'IconList',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/icon-list/icon-list.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    iconColor: ICON_COLORS,
  },

  componentProperties: [
    { name: 'label', type: 'TEXT', slot: 'label' },
    { name: 'icon', type: 'INSTANCE_SWAP', slot: 'icon', default: 'check' },
  ],

  render({ iconColor }) {
    return `<ul class="dsn-icon-list" role="list"${iconColorStyle(iconColor)}>
      <li class="dsn-icon-list__item" data-figma-root>
        ${icon('check', { className: 'dsn-icon-list__icon', slot: 'icon' })}
        <span data-figma-slot="label">${TEKST}</span>
      </li>
    </ul>`;
  },
};
