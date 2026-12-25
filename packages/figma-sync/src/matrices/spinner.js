/**
 * Variant matrix for Spinner.
 *
 * The only component in this series with its own SVG that is not an icon from the
 * assets folder: two circles, one of which has a `stroke-dasharray`.
 * That is exactly what gives the spinner its shape, so it goes along as markup
 * instead of via the icon helper. The extractor takes the style from
 * `spinner.css` per circle, and the plugin binds the stroke colors to their
 * tokens; see "Een SVG die geen icoon is" in the README.
 *
 * The rotation itself does not come along. The measurement page disables animations, because
 * `getComputedStyle` reads the intermediate value during an animation; in Figma
 * the arc therefore stands still in its initial position. That is the right representation for
 * a static design.
 */

import { axisValues } from '../manifest.js';

const CIRCLE = `<svg class="dsn-spinner__circle" viewBox="0 0 24 24" aria-hidden="true">
  <circle class="dsn-spinner__track" cx="12" cy="12" r="10"></circle>
  <circle class="dsn-spinner__arc" cx="12" cy="12" r="10"></circle>
</svg>`;

export default {
  component: 'Spinner',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/spinner/spinner.css',
  ],

  /**
   * No axis for the hidden label. `hideLabel` makes the label
   * `dsn-visually-hidden`, and the extractor skips those elements: in Figma
   * that would yield a variant without a label layer, and then the
   * `label` property has nothing to attach to there. Whoever wants a spinner
   * without a label in Figma turns the text layer off.
   */
  // The label is wider than the circle of the large size. On FILL it would get
  // the width of the circle in Figma, and wrap.
  hugRoot: true,

  axes: {
    size: axisValues('Spinner', 'size'),
  },

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render({ size }) {
    const classes = ['dsn-spinner', size === 'large' && 'dsn-spinner--large']
      .filter(Boolean)
      .join(' ');

    return `<div class="${classes}" role="status" data-figma-root>
      ${CIRCLE}
      <span class="dsn-spinner__label" data-figma-slot="label">Laden...</span>
    </div>`;
  },
};
