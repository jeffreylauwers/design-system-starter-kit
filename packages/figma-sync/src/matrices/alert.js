/**
 * Variant matrix for Alert.
 *
 * Alert is the test for CSS Grid: the component uses
 * `grid-template-columns: <icon> 1fr` with explicit `grid-column` and
 * `grid-row` per child. That maps onto Figma's GRID layout mode with anchors.
 *
 * The `dsn-visually-hidden` variant labels in the heading are skipped by the
 * extractor: they have no counterpart in Figma.
 *
 * The text is an instance of `dsn-paragraph`. The generator recognises it by
 * its class and chooses the variant itself. The heading is not an instance of
 * Heading: it is an element of the Alert with its own tokens (DR-2026-22), so
 * it becomes a text layer bound to the `alert/heading/*` variables, with a
 * `heading` text property on the set.
 */

import { icon as renderIcon } from '../icons.js';
import { HEADING, TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

/** The icon per variant; the name also becomes the name of the layer in Figma. */
const ICON_NAMES = {
  info: 'info-circle',
  positive: 'circle-check',
  negative: 'exclamation-circle',
  warning: 'alert-triangle',
};

const LABELS = {
  info: 'Informatie: ',
  positive: 'Succes: ',
  negative: 'Foutmelding: ',
  warning: 'Let op: ',
};

export default {
  component: 'Alert',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
    '@dsn-starter-kit/components-html/src/alert/alert.css',
  ],

  componentProperties: [{ name: 'heading', type: 'TEXT', slot: 'heading' }],

  axes: {
    variant: axisValues('Alert', 'variant'),
    icon: ['with-icon', 'no-icon'],
  },

  /**
   * Mobile-first: a small-viewport design is 360px wide with 16px padding
   * left and right, so a block component is 328px at its base.
   */
  wrapperStyle: 'width: 328px;',

  render({ variant, icon }) {
    const classes = [
      'dsn-alert',
      variant !== 'info' && `dsn-alert--${variant}`,
      icon === 'no-icon' && 'dsn-alert--no-icon',
    ]
      .filter(Boolean)
      .join(' ');

    const iconMarkup =
      icon === 'with-icon'
        ? `<span class="dsn-alert__icon" aria-hidden="true">
             ${renderIcon(ICON_NAMES[variant], { modifier: 'xl' })}
           </span>`
        : '';

    return `<div class="${classes}" role="alert" data-figma-root>
      ${iconMarkup}
      <h2 class="dsn-alert__heading" data-figma-slot="heading"><span class="dsn-visually-hidden">${LABELS[variant]}</span>${HEADING}</h2>
      <div class="dsn-alert__content" style="padding-block-end: var(--dsn-paragraph-default-margin-block-end);">
        <p class="dsn-paragraph" style="margin-block-end: 0;">${TEKST}</p>
      </div>
    </div>`;
  },
};
