/**
 * Variant matrix for StatusBadge.
 *
 * An inline-flex with an optional icon in front. The icon is on an axis and
 * not on a boolean: `gap` only counts if there is something next to the text,
 * so the measured width differs per state.
 *
 * The icon differs per variant, as in the usage examples in
 * `status-badge.css`. That is why there is no instance swap property: it would let the designer
 * choose an icon that does not belong to the variant.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

const ICON_NAMES = {
  neutral: 'info-circle',
  info: 'info-circle',
  positive: 'circle-check',
  negative: 'exclamation-circle',
  warning: 'alert-triangle',
};

export default {
  component: 'StatusBadge',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/status-badge/status-badge.css',
  ],

  axes: {
    variant: axisValues('StatusBadge', 'variant'),
    icon: ['with-icon', 'no-icon'],
  },

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render({ variant, icon: iconAxis }) {
    const classes = [
      'dsn-status-badge',
      variant !== 'neutral' && `dsn-status-badge--${variant}`,
    ]
      .filter(Boolean)
      .join(' ');

    const iconMarkup =
      iconAxis === 'with-icon'
        ? icon(ICON_NAMES[variant], { modifier: 'sm' })
        : '';

    return `<strong class="${classes}" data-figma-root>
      ${iconMarkup}
      <span data-figma-slot="label">${TEKST}</span>
    </strong>`;
  },
};
