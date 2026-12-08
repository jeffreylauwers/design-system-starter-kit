/**
 * Variant matrix for MenuButton.
 *
 * The same appearance as a MenuLink, but it is a `<button>` instead
 * of an `<a>`: for an action that is not navigation. Unlike
 * ButtonLink and LinkButton this is not a duplicate, because MenuButton has its own
 * classes and its own tokens.
 *
 * The icons work as with Button: two slots that are always rendered,
 * each with a boolean that turns them on and an instance swap that chooses the icon.
 * The same names as the props `iconStart` and `iconEnd` in React. An icon is
 * not an axis: which icon is shown, or whether one is shown, changes no measured
 * token. See issue #400.
 *
 * Deliberately not here yet: `dotBadge`.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';

export default {
  component: 'MenuButton',

  // The DotBadge is an instance of its own set; a designer chooses the variant
  // there. It sits directly in the button, as in menu-button.css:
  // it is absolutely positioned relative to the button. React puts it in
  // the label, but that label is not a positioning context, so the result is
  // the same.
  instances: true,

  // The dot hangs with `inset-inline-end` and `inset-block-start` in the
  // top right corner of the button, and stays there when the button gets wider.
  absoluteConstraints: { 'dot-badge': { horizontal: 'MAX', vertical: 'MIN' } },

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/dot-badge/dot-badge.css',
    '@dsn-starter-kit/components-html/src/menu-button/menu-button.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    state: ['default', 'hover', 'active'],
  },

  pseudoStates: { hover: 'hover', active: 'active' },

  /**
   * `showIconStart` is on by default, unlike with Button: the old
   * default variant of this set had an icon, and a menu item has one
   * more often than a button.
   */
  componentProperties: [
    { name: 'label', type: 'TEXT', slot: 'label' },
    {
      name: 'showIconStart',
      type: 'BOOLEAN',
      slot: 'icon-start',
      default: true,
    },
    {
      name: 'iconStart',
      type: 'INSTANCE_SWAP',
      slot: 'icon-start',
      default: 'settings',
    },
    {
      name: 'showDotBadge',
      type: 'BOOLEAN',
      slot: 'dot-badge',
      default: false,
    },
    {
      name: 'showIconEnd',
      type: 'BOOLEAN',
      slot: 'icon-end',
      default: false,
    },
    {
      name: 'iconEnd',
      type: 'INSTANCE_SWAP',
      slot: 'icon-end',
      default: 'chevron-right',
    },
  ],

  render() {
    return `<li class="dsn-menu-button" data-figma-root>
      <button type="button" class="dsn-menu-button__button">
        ${icon('settings', { slot: 'icon-start' })}
        <span class="dsn-menu-button__label" data-figma-slot="label">${TEKST}</span>
        <span class="dsn-dot-badge dsn-dot-badge--negative" aria-hidden="true" data-figma-slot="dot-badge"></span>
        ${icon('chevron-right', { slot: 'icon-end' })}
      </button>
    </li>`;
  },
};
