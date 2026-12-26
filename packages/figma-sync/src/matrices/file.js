/**
 * Variant matrix for File.
 *
 * A file with a media area, a name, metadata and an action column. The
 * structure follows File.tsx: what is in the action column depends on the status
 * and on the actions, and those two are the axes here.
 *
 * - `status`: default, loading (Spinner), uploaded (check mark) and error (red border
 *   and a FormFieldErrorMessage below the name).
 * - `actions`: none, delete (delete button, `onDelete`), view (the whole row is
 *   clickable: the name is a stretched link) and download (a separate
 *   download button). In React these follow from `onDelete`, `href` and `ctaVariant`.
 * - `state`: hover and active, only with view; only there does the CSS have them.
 *
 * Only the combinations React actually renders are included. With loading and
 * uploaded React shows no delete button, and view and download only exist
 * in the resting state of the upload.
 *
 * The media area shows the icon of `mediaType` (instance swap `mediaIcon`).
 * `showPreview` puts a preview layer over it, without a fill: a designer
 * puts their own image in it as an image fill. In code the `<img>` replaces the
 * icon; here the layer lies absolutely over it, so the icon disappears
 * as soon as there is an image in it. That is a choice for Figma, not simulated
 * CSS: that is why the positioning is inline in the matrix.
 *
 * The buttons in the action column are instances of the Link set (see
 * `actionLink`), the error message an instance of FormFieldErrorMessage. The
 * name carries `dsn-link` but has a different structure than the Link set, and the
 * Spinner has no visible label here: those stay measured layers
 * (`data-figma-instance="none"`).
 */

import { icon } from '../icons.js';
import { hiddenIcon } from '../nested.js';
import { TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

/** The circle of the Spinner, as in the Spinner matrix. */
const SPINNER = `<div class="dsn-spinner" role="status" data-figma-instance="none">
  <svg class="dsn-spinner__circle" viewBox="0 0 24 24" aria-hidden="true">
    <circle class="dsn-spinner__track" cx="12" cy="12" r="10"></circle>
    <circle class="dsn-spinner__arc" cx="12" cy="12" r="10"></circle>
  </svg>
</div>`;

/**
 * A button in the action column as an instance of the Link set: the delete button is
 * a LinkButton in code (`<button class="dsn-link dsn-link-button">`), the
 * download button an `<a class="dsn-link">`. LinkButton has no set of its own; in
 * Figma it is a Link (see "Welke componenten wel en niet een matrix
 * krijgen").
 *
 * The structure is that of the Link set: icon at the start, label, icon at the end.
 * The start icon is on (`data-figma-properties`) and becomes the icon of
 * the button via the instance swap. The end icon is off in the set, and
 * is visually hidden in the markup here, so it takes up no space
 * in the browser.
 */
function actionLink(tag, iconName, label) {
  const href = tag === 'a' ? ' href="#"' : ' type="button"';
  return `<${tag}${href} class="dsn-link${tag === 'button' ? ' dsn-link-button' : ''} dsn-link--size-default" data-figma-instance="dsn-link" data-figma-properties="showIconStart=true">
      ${icon(iconName, { slot: 'icon-start' })}
      <span data-figma-slot="label">${label}</span>
      ${hiddenIcon('chevron-right', 'icon-end')}
    </${tag}>`;
}

export default {
  component: 'File',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/link/link.css',
    '@dsn-starter-kit/components-html/src/link-button/link-button.css',
    '@dsn-starter-kit/components-html/src/spinner/spinner.css',
    '@dsn-starter-kit/components-html/src/form-field-error-message/form-field-error-message.css',
    '@dsn-starter-kit/components-html/src/file/file.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    status: axisValues('File', 'status'),
    actions: ['none', 'delete', 'view', 'download'],
    state: ['default', 'hover', 'active'],
  },

  skipVariant: ({ status, actions, state }) => {
    if (state !== 'default' && actions !== 'view') return true;
    if (actions === 'delete')
      return status === 'loading' || status === 'uploaded';
    if (actions === 'view' || actions === 'download')
      return status !== 'default';
    return false;
  },

  pseudoStates: { hover: 'hover', active: 'active' },
  // The active style hangs on `:has(.dsn-file__name--stretched:active)`: the
  // mouse must press on the link itself. In the middle of the row only
  // hover was measured.
  pseudoTarget: '.dsn-file__name',

  // The preview layer stretches with the media area.
  absoluteConstraints: {
    preview: { horizontal: 'STRETCH', vertical: 'STRETCH' },
  },

  componentProperties: [
    { name: 'fileName', type: 'TEXT', slot: 'file-name' },
    { name: 'meta', type: 'TEXT', slot: 'meta' },
    {
      name: 'mediaIcon',
      type: 'INSTANCE_SWAP',
      slot: 'media-icon',
      default: 'file-description',
    },
    { name: 'showPreview', type: 'BOOLEAN', slot: 'preview', default: false },
  ],

  render({ status, actions }) {
    const interactive = actions === 'view' || actions === 'download';
    const stretched = actions === 'view';

    const classes = [
      'dsn-file',
      status === 'loading' && 'dsn-file--loading',
      status === 'uploaded' && 'dsn-file--uploaded',
      status === 'error' && 'dsn-file--error',
      stretched && 'dsn-file--interactive',
    ]
      .filter(Boolean)
      .join(' ');

    const name = interactive
      ? `<a href="#" class="dsn-file__name dsn-link${stretched ? ' dsn-file__name--stretched' : ''}" data-figma-instance="none" data-figma-slot="file-name">${TEKST}</a>`
      : `<span class="dsn-file__name" data-figma-slot="file-name">${TEKST}</span>`;

    const errorMessage =
      status === 'error'
        ? `<p class="dsn-form-field-error-message" style="margin-block-end: 0;">
             ${icon('exclamation-circle', { slot: 'icon' })}
             <span data-figma-slot="label">${TEKST}</span>
           </p>`
        : '';

    // The margin below the error message, as padding of the column.
    const errorSpace =
      status === 'error'
        ? ' style="padding-block-end: var(--dsn-form-field-error-message-margin-block-end);"'
        : '';

    // Without an action React renders an empty column. It stays in the grid,
    // but does not become a layer: Figma refuses an empty 0x0 frame.
    let action = '';
    if (actions === 'delete') {
      action = actionLink('button', 'trash', 'Verwijder');
    } else if (actions === 'download') {
      action = actionLink('a', 'download', 'Download');
    } else if (actions === 'none' && status === 'loading') {
      action = SPINNER;
    } else if (actions === 'none' && status === 'uploaded') {
      action = icon('check', { className: 'dsn-file__status-icon' });
    }

    return `<div class="${classes}" data-figma-root>
      <div class="dsn-file__media" aria-hidden="true" style="position: relative;">
        ${icon('file-description', { slot: 'media-icon' })}
        <div class="dsn-file__preview" data-figma-slot="preview" style="position: absolute; inset: 0;"></div>
      </div>
      <div class="dsn-file__content"${errorSpace}>
        ${name}
        <span class="dsn-file__meta" data-figma-slot="meta">${TEKST}</span>
        ${errorMessage}
      </div>
      <div class="dsn-file__actions"${action ? '' : ' data-figma-unwrap'}>${action}</div>
    </div>`;
  },
};
