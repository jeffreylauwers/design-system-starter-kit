/**
 * Variant matrix for FormFieldStatus.
 *
 * Status line below a field, for example the number of remaining characters. The
 * three variants differ structurally and not only in color: `default` is
 * a block without an icon, while `positive` and `warning` are a flex row with an
 * icon. That makes this the test of whether one component set can carry two different
 * layout models side by side.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

const ICON_NAMES = {
  positive: 'check',
  warning: 'alert-triangle',
};

export default {
  component: 'FormFieldStatus',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/form-field-status/form-field-status.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    variant: axisValues('FormFieldStatus', 'variant'),
  },

  // `showIcon` only turns the icon layer on or off, so a property and not an
  // axis. `default` has no icon, hence `optional`.
  componentProperties: [
    { name: 'label', type: 'TEXT', slot: 'label' },
    {
      name: 'showIcon',
      type: 'BOOLEAN',
      slot: 'icon',
      default: true,
      optional: true,
    },
  ],

  render({ variant }) {
    const classes = [
      'dsn-form-field-status',
      variant !== 'default' && `dsn-form-field-status--${variant}`,
    ]
      .filter(Boolean)
      .join(' ');

    const iconMarkup = ICON_NAMES[variant]
      ? icon(ICON_NAMES[variant], { slot: 'icon' })
      : '';

    return `<p class="${classes}" data-figma-root>
      ${iconMarkup}
      <span data-figma-slot="label">${TEKST}</span>
    </p>`;
  },
};
