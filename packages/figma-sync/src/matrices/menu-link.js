/**
 * Variant matrix for MenuLink.
 *
 * An item in a Menu, with a level that determines the indentation and an
 * expand button for a submenu. That button is a real `dsn-button`, which
 * `menu-link.css` also declares with `@dsn-depends-on: button`.
 *
 * The level is an axis and not a property: `--level-2` and higher set their own
 * `padding-inline-start` and their own typography, so those are measured tokens.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';
import { axisValues } from '../manifest.js';
import { FLAG } from '../flags.js';
import { levelIndent } from '../level-indent.js';

export default {
  component: 'MenuLink',

  // The expand button is an instance of the icon-only Button, with
  // `chevron-down` via the instance swap `icon`. The NumberBadge is an
  // instance of its own set; a designer chooses variant and number there.
  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
    '@dsn-starter-kit/components-html/src/number-badge/number-badge.css',
    '@dsn-starter-kit/components-html/src/menu-link/menu-link.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    level: axisValues('MenuLink', 'level'),
    state: ['default', 'current'],
    expand: ['with-expand', 'no-expand'],
    interaction: ['default', 'hover', 'active'],
    expanded: FLAG,
  },

  // In code `expanded` only rotates the chevron of the expand button, via
  // `aria-expanded` and `rotate(180deg)`. That button is an instance of the
  // Button set, and a rotation does not go along as an override. That is why
  // the matrix renders `chevron-up` for `expanded=true`, via the instance swap `icon`,
  // and without `aria-expanded`: otherwise the CSS would flip that arrow back.
  // So that only exists
  // with an expand button, and hover and active are on the link, not on
  // the button: those combinations add nothing.
  skipVariant: ({ expand, interaction, expanded }) =>
    expanded === 'true' &&
    (expand !== 'with-expand' || interaction !== 'default'),

  // The icons and the badge only turn a layer on or off, so properties and
  // not axes; the same four icon properties as MenuButton. They are
  // off by default, so a new instance looks as before.
  componentProperties: [
    {
      name: 'showIconStart',
      type: 'BOOLEAN',
      slot: 'icon-start',
      default: false,
    },
    {
      name: 'iconStart',
      type: 'INSTANCE_SWAP',
      slot: 'icon-start',
      default: 'settings',
    },
    {
      name: 'showNumberBadge',
      type: 'BOOLEAN',
      slot: 'number-badge',
      default: false,
    },
    { name: 'showIconEnd', type: 'BOOLEAN', slot: 'icon-end', default: false },
    {
      name: 'iconEnd',
      type: 'INSTANCE_SWAP',
      slot: 'icon-end',
      default: 'chevron-right',
    },
  ],

  // Hover and active hang on the link. With an expand button the centre
  // of the root does not always fall on it, so the mouse aims at the link itself.
  pseudoStates: { hover: 'hover', active: 'active' },
  pseudoTarget: '.dsn-menu-link__link',

  render({ level, state, expand, expanded }) {
    const classes = [
      'dsn-menu-link',
      level !== '1' && `dsn-menu-link--level-${level}`,
    ]
      .filter(Boolean)
      .join(' ');

    const indent = levelIndent(Number(level));

    const expandMarkup =
      expand === 'with-expand'
        ? `<span class="dsn-menu-link__divider" aria-hidden="true"></span>
           <button type="button" class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only dsn-menu-link__expand-button">
             ${icon(expanded === 'true' ? 'chevron-up' : 'chevron-down')}
             <span class="dsn-button__label">Submenu openen</span>
           </button>`
        : '';

    return `<li class="${classes}" data-figma-root${indent.item}>
      <a href="#" class="dsn-menu-link__link"${indent.link}${state === 'current' ? ' aria-current="page"' : ''}>
        ${icon('settings', { slot: 'icon-start' })}
        <span class="dsn-menu-link__label">${TEKST}</span>
        <span class="dsn-number-badge dsn-number-badge--negative" aria-hidden="true" data-figma-slot="number-badge"><span data-figma-slot="label">5</span></span>
        ${icon('chevron-right', { slot: 'icon-end' })}
      </a>
      ${expandMarkup}
    </li>`;
  },
};
