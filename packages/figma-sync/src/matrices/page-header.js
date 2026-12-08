/**
 * Variant matrix for PageHeader.
 *
 * The heaviest component in the system: 603 lines of CSS and three layouts that
 * take over from each other per viewport. The small layout is always in the DOM and is
 * hidden above 64em with `display: none`; the large and compact layouts are
 * invisible below that.
 *
 * That is why this matrix measures at two viewports instead of one. The `viewport`
 * axis chooses the width: `small` at 360px (the layout of a phone, and the
 * header runs from edge to edge there, so the wrapper is as wide as the
 * viewport) and `large` at 1440px. `modesForMatrix` derives from that width
 * which mode of `dsn/Density` applies, so the bindings of the small variants
 * are verified against `start-default-vp-small` and those of the large variants
 * against `start-default-vp-large`.
 *
 * The axes follow the Storybook props, so a designer sees the same controls
 * as a developer: `layout` (default/compact) and `colorScheme`
 * (default/inverse). At `viewport=small` there is no visible difference between `layout=default` and
 * `layout=compact`, exactly as in the browser: both
 * layouts are hidden there and the mobile bar is shown. Those two variants
 * are therefore deliberately equal and not left out.
 *
 * `sticky` and `auto-hide` are deliberately not on an axis. They change `position`
 * and a `data-hidden` attribute, and that is scroll behaviour: in Figma there is no
 * visible difference between a sticky and a non-sticky header.
 *
 * `searchOpen` is `initialSearchOpen`: the search panel below the bar, with a
 * close button. Only on small and in the compact layout; the large layout always has
 * the search field in the bar.
 *
 * Just like in React the parts are components: the logo a Logo, the
 * navigation items MenuLinks, the buttons Buttons and the search fields SearchInputs,
 * all instances. The buttons and search fields are exposed, so a
 * designer adjusts the labels and the placeholder on the instance. The logo and the
 * two navigations sit in slots (see `LOGO` and `menu`).
 */

import { icon } from '../icons.js';
import { axisValues } from '../manifest.js';
import { logo } from '../logo.js';
import { fieldTextAttributes } from '../field-text.js';

/**
 * The logo as PageHeader places it, in the slot `logo`: a designer puts
 * the logo of their own organisation in it, like `logoSlot` in React.
 */
const LOGO = `<div class="dsn-page-header__logo" data-figma-children="logo">
  ${logo('data-figma-instance="dsn-logo"')}
</div>`;

/** The items of the main navigation; the same as in the Storybook template. */
const PRIMARY_ITEMS = [
  { label: 'Homepage' },
  { label: 'Level 1a', current: true },
  { label: 'Level 1b' },
  { label: 'Level 1c' },
];

/** The items of the service menu. */
const SECONDARY_ITEMS = [{ label: 'English' }, { label: 'Mijn omgeving' }];

/**
 * An icon that is a layer in the Button set but is not shown here. The
 * set has an icon at the start and at the end; an instance must have those layers
 * too. In the browser they take up no space this way, in Figma they are off.
 */
const hiddenIcon = (name, slot) =>
  icon(name, { slot }).replace(
    '<svg ',
    '<svg style="position: absolute; clip-path: inset(50%);" '
  );

/**
 * A navigation as a slot (`primary-navigation`, `secondary-navigation`): a
 * designer adds or removes items, as with
 * `primaryNavigation` and `secondaryNavigation` in React.
 *
 * The items are MenuLink instances, like `<MenuLink>` in React. The start icon,
 * the badge and the end icon are off in the set; here they are
 * visually hidden in the markup. In a horizontal menu the indicator sits
 * at the bottom instead of on the left: that goes along as an override.
 */
const menu = (
  items,
  slot
) => `<ul class="dsn-menu dsn-menu--horizontal" data-figma-instance="none" data-figma-children="${slot}">
  ${items
    .map(
      (
        item
      ) => `<li class="dsn-menu-link" data-figma-variant="level=1,state=${item.current ? 'current' : 'default'},expand=no-expand,interaction=default,expanded=false">
      <a class="dsn-menu-link__link" href="/"${item.current ? ' aria-current="page"' : ''}>
        ${hiddenIcon('settings', 'icon-start')}
        <span class="dsn-menu-link__label">${item.label}</span>
        <span class="dsn-number-badge dsn-number-badge--negative" aria-hidden="true" data-figma-slot="number-badge" style="position: absolute; clip-path: inset(50%);"><span data-figma-slot="label">5</span></span>
        ${hiddenIcon('chevron-right', 'icon-end')}
      </a>
    </li>`
    )
    .join('\n  ')}
</ul>`;

/**
 * A button as an instance of the Button set, with the start icon on.
 * `slot` is the layer a BOOLEAN property of PageHeader turns on and off.
 */
const iconButton = (name, label, slot) =>
  `<button type="button" class="dsn-button dsn-button--subtle dsn-button--size-default" data-figma-slot="${slot}" data-figma-variant="variant=subtle,size=default,state=default" data-figma-properties="showIconStart=true">
     ${icon(name, { slot: 'icon-start' })}
     <span class="dsn-button__label" data-figma-slot="label">${label}</span>
     ${hiddenIcon('chevron-right', 'icon-end')}
   </button>`;

/** The icon-only search button of the compact layout. */
const iconOnlyButton = (name, label, slot) =>
  `<button type="button" class="dsn-button dsn-button--subtle dsn-button--size-default dsn-button--icon-only" data-figma-slot="${slot}" data-figma-variant="variant=subtle,size=default,state=default">
     ${icon(name, { slot: 'icon' })}
     <span class="dsn-button__label" data-figma-slot="label">${label}</span>
   </button>`;

/** A SearchInput instance with only the placeholder. */
const searchInput = (
  placeholder
) => `<div class="dsn-search-input-wrapper" data-figma-instance="dsn-search-input" data-figma-variant="inlineSize=auto">
    ${icon('search', { className: 'dsn-search-input__icon' })}
    <input type="search" class="dsn-text-input dsn-search-input" data-figma-instance="none"${fieldTextAttributes({ showPlaceholder: 'true' }, { placeholder })} aria-label="Zoekopdracht">
  </div>`;

/** The search field at the top right in the large layout (`searchSlot`). */
const SEARCHBOX = `<div class="dsn-page-header__searchbox" data-figma-slot="searchbox">
  ${searchInput('Zoeken')}
</div>`;

/**
 * The search panel below the bar, as React renders it as soon as the search button
 * is open: a search field and a button. Only in the DOM with `searchOpen=open`;
 * closed it has `hidden` and measures nothing.
 */
const SEARCH_PANEL = `<div class="dsn-page-header__search-panel">
  <div class="dsn-page-header__search-inner">
    ${searchInput('Zoeken…')}
    <button type="button" class="dsn-button dsn-button--strong dsn-button--size-default" data-figma-slot="search-submit" data-figma-variant="variant=strong,size=default,state=default">
      ${hiddenIcon('chevron-left', 'icon-start')}
      <span class="dsn-button__label" data-figma-slot="label">Zoeken</span>
      ${hiddenIcon('chevron-right', 'icon-end')}
    </button>
  </div>
</div>`;

export default {
  component: 'PageHeader',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
    '@dsn-starter-kit/components-html/src/logo/logo.css',
    '@dsn-starter-kit/components-html/src/menu/menu.css',
    '@dsn-starter-kit/components-html/src/number-badge/number-badge.css',
    '@dsn-starter-kit/components-html/src/menu-link/menu-link.css',
    '@dsn-starter-kit/components-html/src/text-input/text-input.css',
    '@dsn-starter-kit/components-html/src/search-input/search-input.css',
    '@dsn-starter-kit/components-html/src/page-header/page-header.css',
  ],

  instances: true,

  axes: {
    layout: axisValues('PageHeader', 'layout'),
    colorScheme: axisValues('PageHeader', 'colorScheme'),
    viewport: ['small', 'large'],
    // `initialSearchOpen`: the search panel below the bar, and the search button becomes
    // a close button. An axis and not a boolean: the panel changes the height,
    // and the button gets a different icon and label.
    searchOpen: ['closed', 'open'],
  },

  // On large with `layout=default` there is no search button and no panel: the
  // search field is always in the bar there.
  skipVariant: ({ layout, viewport, searchOpen }) =>
    searchOpen === 'open' && viewport === 'large' && layout === 'default',

  /**
   * On and off, like `hideMenuButton`, `hideSearchButton` and `searchSlot` in
   * React. Optional: the menu button only exists on small, the search button on
   * small and in the compact layout, the search field only in the large layout.
   */
  componentProperties: [
    {
      name: 'showMenuButton',
      type: 'BOOLEAN',
      slot: 'menu-button',
      default: true,
      optional: true,
    },
    {
      name: 'showSearchButton',
      type: 'BOOLEAN',
      slot: 'search-button',
      default: true,
      optional: true,
    },
    {
      name: 'showSearchbox',
      type: 'BOOLEAN',
      slot: 'searchbox',
      default: true,
      optional: true,
    },
  ],

  // The axis that chooses the measurement width, and the widths themselves. A header runs from
  // edge to edge and sets its own padding, so the wrapper here is as
  // wide as the viewport and not 328 as for a component that sits within the
  // page width.
  viewportAxis: 'viewport',
  viewports: {
    small: { width: 360, wrapperStyle: 'width: 360px;' },
    large: { width: 1440, wrapperStyle: 'width: 1440px;' },
  },

  render({ layout, colorScheme, searchOpen }) {
    const open = searchOpen === 'open';
    const searchButton = open
      ? iconButton('x', 'Sluiten', 'search-button')
      : iconButton('search', 'Zoeken', 'search-button');
    const compactSearchButton = open
      ? iconOnlyButton('x', 'Sluiten', 'search-button')
      : iconOnlyButton('search', 'Zoeken', 'search-button');

    const classes = [
      'dsn-page-header',
      layout === 'compact' && 'dsn-page-header--compact',
      colorScheme === 'inverse' && 'dsn-page-header--inverse',
    ]
      .filter(Boolean)
      .join(' ');

    const smallLayout = `<div class="dsn-page-header__small-layout">
      <div class="dsn-page-header__inner">
        <div class="dsn-page-header__start">${iconButton('menu', 'Menu', 'menu-button')}</div>
        ${LOGO}
        <div class="dsn-page-header__end">${searchButton}</div>
      </div>
      ${open ? SEARCH_PANEL : ''}
    </div>`;

    // Just like in `PageHeader.tsx`: the large layout is only in the DOM with
    // `layout="default"` and the compact layout only with `layout="compact"`.
    const largeLayout = `<div class="dsn-page-header__large-layout">
      <div class="dsn-page-header__masthead">
        <div class="dsn-page-header__masthead-inner">
          ${LOGO}
          <div class="dsn-page-header__secondary-nav">
            <nav aria-label="Service-navigatie">${menu(SECONDARY_ITEMS, 'secondary-navigation')}</nav>
            ${SEARCHBOX}
          </div>
        </div>
      </div>
      <div class="dsn-page-header__navbar">
        <div class="dsn-page-header__navbar-inner">
          <nav aria-label="Hoofd-navigatie">${menu(PRIMARY_ITEMS, 'primary-navigation')}</nav>
        </div>
      </div>
    </div>`;

    const compactLayout = `<div class="dsn-page-header__compact-layout">
      <div class="dsn-page-header__compact-inner">
        ${LOGO}
        <div class="dsn-page-header__compact-primary-nav">
          <nav aria-label="Hoofd-navigatie">${menu(PRIMARY_ITEMS, 'primary-navigation')}</nav>
        </div>
        <div class="dsn-page-header__compact-secondary">
          <nav aria-label="Service-navigatie">${menu(SECONDARY_ITEMS, 'secondary-navigation')}</nav>
          ${compactSearchButton}
        </div>
      </div>
      ${open ? SEARCH_PANEL : ''}
    </div>`;

    return `<header class="${classes}" data-figma-root>
      ${smallLayout}
      ${layout === 'compact' ? compactLayout : largeLayout}
    </header>`;
  },
};
