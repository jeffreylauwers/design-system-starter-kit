/**
 * Variant matrix for ColorSwatch.
 *
 * Two shapes in one set: the swatch as a button with a color area, name,
 * value and optionally contrast, and the compact form with only the color
 * area (`compact=true`). The compact form has different tokens (size, no
 * padding, border of the color area), so it is an axis and not a boolean.
 *
 * `contrast` is an axis too: without contrast, pass and fail differ in
 * layout, color, icon and font weight. The ratio itself is text on the
 * layer. The compact form has no contrast, so only `contrast=none` exists
 * for it.
 *
 * The color in the area is data, not a token: a fixed sample color here,
 * measured as a fill. How a designer changes it is an open question in the
 * manifest.
 *
 * `size` only applies to the compact form: it is as high as a Button of the
 * same size. The swatch with text only exists with `size=default`.
 *
 * `name`, `value` and `note` only exist in the swatch with text, so they are
 * `optional`: the compact variant has no layer for them.
 */

import { icon } from '../icons.js';
import { FLAG } from '../flags.js';
import { axisValues } from '../manifest.js';

/** Sample color in the color area: the default accent color of Start. */
const SAMPLE_COLOR = '#2f3a8c';

const CONTRAST = {
  pass: { icon: 'check', ratio: '7,82:1', modifier: '' },
  fail: {
    icon: 'alert-triangle',
    ratio: '3,1:1',
    modifier: ' dsn-color-swatch__contrast--fail',
  },
};

export default {
  component: 'ColorSwatch',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&family=Fira+Mono&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/color-swatch/color-swatch.css',
  ],

  // A swatch in a list of swatches: one column of a grid on a narrow screen.
  wrapperStyle: 'width: 160px;',

  axes: {
    compact: FLAG,
    contrast: ['none', 'pass', 'fail'],
    size: axisValues('ColorSwatch', 'size'),
  },

  // The compact form has no contrast; only the compact form has a size.
  skipVariant: ({ compact, contrast, size }) =>
    compact === 'true' ? contrast !== 'none' : size !== 'default',

  componentProperties: [
    { name: 'name', type: 'TEXT', slot: 'name', optional: true },
    { name: 'value', type: 'TEXT', slot: 'value', optional: true },
    {
      name: 'showNote',
      type: 'BOOLEAN',
      slot: 'note',
      default: false,
      optional: true,
    },
    { name: 'note', type: 'TEXT', slot: 'note', optional: true },
  ],

  render({ compact, contrast, size }) {
    const style = `style="--dsn-color-swatch-color: ${SAMPLE_COLOR}"`;

    if (compact === 'true') {
      return `<span class="dsn-color-swatch dsn-color-swatch--compact${size === 'small' ? ' dsn-color-swatch--size-small' : ''}" ${style} aria-hidden="true" data-figma-root></span>`;
    }

    const shown = CONTRAST[contrast];
    const contrastMarkup = shown
      ? `<span class="dsn-color-swatch__contrast${shown.modifier}" aria-hidden="true">${icon(shown.icon, { modifier: 'sm' })}${shown.ratio}</span>`
      : '';

    return `<button type="button" class="dsn-color-swatch" ${style} data-figma-root>
      <span class="dsn-color-swatch__chip" aria-hidden="true"></span>
      <span class="dsn-color-swatch__name" aria-hidden="true" data-figma-slot="name">color-default</span>
      <span class="dsn-color-swatch__value" aria-hidden="true" data-figma-slot="value">${SAMPLE_COLOR}</span>
      ${contrastMarkup}
      <span class="dsn-color-swatch__note" aria-hidden="true" data-figma-slot="note">gelijk aan color-default</span>
    </button>`;
  },
};
