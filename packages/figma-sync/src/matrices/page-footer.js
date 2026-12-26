/**
 * Variant matrix for PageFooter.
 *
 * A full-width bar with a constrained inner part. The structure inside is not
 * free: `PageFooter.tsx` puts a `Grid` with four `GridItem`s in `__inner`, one
 * per slot, each with `colSpan={12}` and `colSpanLg={3}`. Those `lg` classes are
 * in `grid.css` behind `@media (min-width: 64em)`, so the four slots stack
 * on a phone and sit in four columns side by side from 64em.
 *
 * That is why this matrix measures at two viewports: `small` at 360px and `large` at
 * 1440px. A footer runs from edge to edge and sets its own
 * `padding-inline`, so the wrapper is as wide as the viewport.
 *
 * The four slots are filled the way the Storybook template fills them: a logo, a
 * paragraph with a link, and two lists of links. That is not an arbitrary
 * choice. The inverse variant overrides exactly the color tokens of those four
 * components (`--dsn-logo-color-primary`, `--dsn-logo-color-label`,
 * `--dsn-paragraph-color`, `--dsn-link-color`, `--dsn-link-hover-color`,
 * `--dsn-link-text-decoration-color`, `--dsn-unordered-list-color` and
 * `--dsn-unordered-list-marker-color`), so with this content it can be seen per layer in
 * Figma whether that override really exists.
 *
 * A Heading or PreHeading in a slot would not get that override; those
 * are not in the footer's list. That is a question for the code side and
 * not for the generator, so only the content the inverse
 * variant does cover is here.
 *
 * The logo, the links and the sentence are instances of their own sets, with the
 * inverse colors as overrides. The lists are not: an item of UnorderedList holds
 * only text, so a Link does not fit in it.
 *
 * Grid and GridItem are layout components and have no set of their own in Figma
 * (they draw nothing). They come along here as a measured layer, just like in any
 * other composite component; see issue #369.
 */

import { axisValues } from '../manifest.js';
import { logo } from '../logo.js';
import { linkInstance } from '../nested.js';

/** The logo as PageFooter gets it in slot 1. */
const LOGO = `<a href="/">
  ${logo('data-figma-instance="dsn-logo"')}
</a>`;

const linkList = (
  items
) => `<ul class="dsn-unordered-list" data-figma-instance="none" style="margin-block-end: 0; padding-block-end: var(--dsn-unordered-list-margin-block-end);">
  ${items.map((label) => `<li>${linkInstance(label)}</li>`).join('\n  ')}
</ul>`;

/**
 * Text with a link in it is three text layers in Figma, and those do not flow
 * as one text. At both viewports the link starts on a new line, so the sentence
 * and the line with the link are stacked here: the same picture, in auto layout.
 */
const PARAGRAPH = `<div class="dsn-paragraph-space" style="display: flex; flex-direction: column; padding-block-end: var(--dsn-paragraph-default-margin-block-end);">
  <p class="dsn-paragraph" data-figma-variant="appearance=default" style="margin-block-end: 0;">Dit is een voorbeeldorganisatie.</p>
  <div class="dsn-paragraph" data-figma-instance="none" style="display: flex; margin-block-end: 0;">${linkInstance('Meer informatie')}<span>.</span></div>
</div>`;

const SLOTS = [
  LOGO,
  PARAGRAPH,
  linkList(['Nieuws', 'Over ons', 'Werken bij', 'Klachten']),
  linkList(['Privacyverklaring', 'Toegankelijkheid', 'Cookies', 'Contact']),
];

export default {
  component: 'PageFooter',

  instances: true,

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/grid/grid.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/logo/logo.css',
    '@dsn-starter-kit/components-html/src/paragraph/paragraph.css',
    '@dsn-starter-kit/components-html/src/link/link.css',
    '@dsn-starter-kit/components-html/src/unordered-list/unordered-list.css',
    '@dsn-starter-kit/components-html/src/page-footer/page-footer.css',
  ],

  axes: {
    colorScheme: axisValues('PageFooter', 'colorScheme'),
    viewport: ['small', 'large'],
  },

  viewportAxis: 'viewport',
  viewports: {
    small: { width: 360, wrapperStyle: 'width: 360px;' },
    large: { width: 1440, wrapperStyle: 'width: 1440px;' },
  },

  render({ colorScheme }) {
    const classes = [
      'dsn-page-footer',
      colorScheme === 'inverse' && 'dsn-page-footer--inverse',
    ]
      .filter(Boolean)
      .join(' ');

    const items = SLOTS.map(
      (content) => `<div class="dsn-col-12 dsn-col-lg-3">${content}</div>`
    ).join('\n        ');

    return `<footer class="${classes}" data-figma-root>
      <div class="dsn-page-footer__inner">
        <div class="dsn-grid">
        ${items}
        </div>
      </div>
    </footer>`;
  },
};
