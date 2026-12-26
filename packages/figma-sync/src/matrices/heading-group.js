/**
 * Variant matrix for HeadingGroup.
 *
 * A heading with a pre-heading above it, as one block. The root carries three
 * classes (`dsn-heading dsn-heading--{appearance} dsn-heading-group`) and the
 * set name normally comes from the first; without `setName` this set would therefore
 * be called `dsn-heading` and could not be told apart from the Heading set.
 *
 * This is also the component the rule about inverse containers from CLAUDE.md
 * applies to: PreHeading has its own color token, and that is exactly the
 * token that is forgotten on a dark background. In Figma it is now a
 * layer of its own with its own binding, so visible.
 *
 * This is the first matrix on `instances: true`: in Figma HeadingGroup is a
 * frame with an instance of `dsn-pre-heading` and one of `dsn-heading`, not
 * its own rebuilt typography. The generator recognises the PreHeading by its
 * class. Not the Heading, because here it is the root itself and not a child: the
 * text sits directly in the `<h2>`. Hence `data-figma-instance` on the span
 * around it. The generator works out the appearance itself by comparing. Not the
 * level: the Heading takes that from the tag, and the span is not an `<h*>`. The
 * level is that of the `<h2>` around it, so `data-figma-variant="level=2"`. A
 * designer switches it in the panel, because the Heading is exposed.
 *
 * No component properties of its own anymore. Both instances are "exposed", so
 * the `label` of the Heading and that of the PreHeading simply appear in the
 * panel of the HeadingGroup.
 */

import { HEADING, TEKST } from '../text.js';
import { axisValues } from '../manifest.js';

export default {
  component: 'HeadingGroup',
  setName: 'dsn-heading-group',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/heading/heading.css',
    '@dsn-starter-kit/components-html/src/pre-heading/pre-heading.css',
    '@dsn-starter-kit/components-html/src/heading-group/heading-group.css',
  ],

  wrapperStyle: 'width: 328px;',

  axes: {
    appearance: axisValues('HeadingGroup', 'appearance'),
  },

  instances: true,

  render({ appearance }) {
    return `<h2 class="dsn-heading dsn-heading--${appearance} dsn-heading-group" data-figma-root style="row-gap: var(--dsn-pre-heading-margin-block-end);">
      <span class="dsn-pre-heading" style="margin-block-end: 0;">${TEKST}</span>
      <span data-figma-instance="dsn-heading" data-figma-variant="level=2">${HEADING}</span>
    </h2>`;
  },
};
