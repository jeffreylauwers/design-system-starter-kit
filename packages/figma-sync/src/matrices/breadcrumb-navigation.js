/**
 * Variant matrix for BreadcrumbNavigation.
 *
 * An `<ol>` with a link per item, a chevron as separator and a last
 * item without a link. The separator follows every item; the CSS hides it on
 * the last one, and the extractor skips a hidden element.
 *
 * The compact variant is a container query, not different markup: below 32rem
 * it hides all items and only shows `:nth-last-child(2)`, the
 * parent level, with a back arrow. Above that width it shows
 * the same full breadcrumb trail as the default variant. Both variants
 * therefore render the same full list and the CSS determines what is visible.
 * With a single item in the markup that selector matches nothing and the whole
 * component stays empty.
 *
 * That is why that width is on an axis. At `viewport=small` the compact
 * variant is collapsed, at `large` it is not; the default variant differs between the
 * two in width and in the fluid typography.
 *
 * The back icon is in every item; it is `display: none` by default and the
 * container query only turns it on in the parent item. The extractor skips a
 * hidden element, so in Figma it ends up in the place where it is
 * visible.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'BreadcrumbNavigation',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/breadcrumb-navigation/breadcrumb-navigation.css',
  ],

  axes: {
    appearance: axisValues('BreadcrumbNavigation', 'appearance'),
    viewport: ['small', 'large'],
  },

  // The compact variant collapses as long as the component itself is 32rem (512px) or
  // narrower, and that depends on the wrapper and not on the viewport: it is a
  // container query. The viewport shifts along anyway, because a breadcrumb of
  // 1168px in reality sits on a desktop page, and there the fluid
  // typography is at its upper bound and `dsn/Density` on `start-default-vp-large`. If the
  // viewport stayed at 360, a variant would come out that does not exist in the browser:
  // desktop width with mobile typography.
  viewportAxis: 'viewport',
  viewports: {
    small: { width: 360, wrapperStyle: 'width: 328px;' },
    large: { width: 1440, wrapperStyle: 'width: 1168px;' },
  },

  render({ appearance }) {
    const separator = icon('chevron-right', {
      className: 'dsn-breadcrumb-navigation__separator',
    });
    const backIcon = icon('arrow-left', {
      className: 'dsn-breadcrumb-navigation__back-icon',
    });

    const item = (current) =>
      current
        ? `<li class="dsn-breadcrumb-navigation__item dsn-breadcrumb-navigation__item--current" aria-current="page">${TEKST}${separator}</li>`
        : `<li class="dsn-breadcrumb-navigation__item">
             <a href="#" class="dsn-breadcrumb-navigation__link">${backIcon}${TEKST}</a>
             ${separator}
           </li>`;

    const classes = [
      'dsn-breadcrumb-navigation',
      appearance === 'compact' && 'dsn-breadcrumb-navigation--compact',
    ]
      .filter(Boolean)
      .join(' ');

    return `<nav class="${classes}" data-figma-root>
      <ol class="dsn-breadcrumb-navigation__list">
        ${item(false)}${item(false)}${item(true)}
      </ol>
    </nav>`;
  },
};
