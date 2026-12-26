/**
 * Variant matrix for Note.
 *
 * The same grid structure as Alert (`<icon> 1fr` with explicit `grid-column` and
 * `grid-row`), but with a border on the inline-start instead of a fully
 * filled area, and with `neutral` as the default variant.
 *
 * The `no-heading` axis exists because it does not only leave out a layer: without
 * a heading the content shifts to row 1 and the row distribution of the grid changes.
 * That is a measured difference and so belongs on an axis, not on a boolean.
 *
 * The text is an instance of `dsn-paragraph`, just like with Alert. The heading
 * is an element of the Note with its own tokens (DR-2026-22), so a text layer
 * bound to the `note/heading/*` variables. Its text property is called
 * `headingText`, because `heading` is already the name of the variant axis.
 */

import { icon } from '../icons.js';
import { HEADING, TEKST, paragraphWithSpace } from '../text.js';
import { axisValues } from '../manifest.js';

/** The icon per variant; equal to PREFERRED_ICONS in Note.tsx. */
const ICON_NAMES = {
  neutral: 'info-circle',
  info: 'info-circle',
  positive: 'circle-check',
  negative: 'exclamation-circle',
  warning: 'alert-triangle',
};

/** The screen reader label Note puts before the heading; visually hidden. */
const LABELS = {
  neutral: '',
  info: 'Informatie: ',
  positive: 'Succes: ',
  negative: 'Foutmelding: ',
  warning: 'Let op: ',
};

export default {
  component: 'Note',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
    '@dsn-starter-kit/components-html/src/note/note.css',
  ],

  // Mobile-first: 360px viewport with 16px padding on either side.
  wrapperStyle: 'width: 328px;',

  axes: {
    variant: axisValues('Note', 'variant'),
    heading: ['with-heading', 'no-heading'],
  },

  // The icon is on by default, with the icon of the variant. In code it can
  // be removed (`iconStart={null}`): the grid column then also stays in the browser
  // (unlike Alert, which has `--no-icon`), so a hidden
  // layer is the same. No INSTANCE_SWAP property: that has one
  // default value for the whole set, and put every variant on
  // the same icon in Figma. A designer swaps a custom icon on the layer itself.
  componentProperties: [
    // Optional: the no-heading variants have no heading layer.
    {
      name: 'headingText',
      type: 'TEXT',
      slot: 'heading',
      optional: true,
    },
    {
      name: 'showIconStart',
      type: 'BOOLEAN',
      slot: 'icon-start',
      default: true,
    },
  ],

  render({ variant, heading }) {
    const classes = [
      'dsn-note',
      variant !== 'neutral' && `dsn-note--${variant}`,
      heading === 'no-heading' && 'dsn-note--no-heading',
    ]
      .filter(Boolean)
      .join(' ');

    const label = LABELS[variant]
      ? `<span class="dsn-visually-hidden">${LABELS[variant]}</span>`
      : '';

    const headingMarkup =
      heading === 'with-heading'
        ? `<h3 class="dsn-note__heading" data-figma-slot="heading">${label}${HEADING}</h3>`
        : label;

    // Without a heading the icon spans two rows in CSS. The second one is empty
    // and has no counterpart in Figma, but the gap before it does count. The
    // icon also has a margin there. Both are padding here.
    const noHeading = heading === 'no-heading';
    const contentSpace = noHeading
      ? ' style="padding-block-end: var(--dsn-note-row-gap);"'
      : '';
    const iconSpace = noHeading
      ? ' style="margin-block-start: 0; block-size: auto; padding-block-start: var(--dsn-space-block-xs);"'
      : '';

    return `<div class="${classes}" data-figma-root>
      <span class="dsn-note__icon" aria-hidden="true"${iconSpace}>
        ${icon(ICON_NAMES[variant], { modifier: 'xl', slot: 'icon-start' })}
      </span>
      ${headingMarkup}
      <div class="dsn-note__content"${contentSpace}>
        ${paragraphWithSpace(TEKST)}
      </div>
    </div>`;
  },
};
