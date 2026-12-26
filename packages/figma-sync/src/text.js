/**
 * Canonical sample texts.
 *
 * The same values as `packages/storybook/src/story-helpers.tsx`, which is the
 * original. They are here separately because that file is TSX and belongs to the
 * storybook package; this generator runs as a plain Node script.
 * If story-helpers changes, update this as well.
 */

export const TEKST = 'Tekst';
export const WEINIG_TEKST = 'A';

/** For variants that must show how text runs over multiple lines. */
export const VEEL_TEKST =
  'Dit is een tekst om te laten zien hoe dit component zich gedraagt bij veel tekst. ' +
  'Daardoor kunnen we zien wat er gebeurt als tekst over meerdere regels loopt.';

/** For headings (h1 to h6). Storybook uses 'Heading' here too. */
export const HEADING = 'Heading';

/**
 * An element with its margin as padding of a layer around it.
 *
 * Figma has no margins, so the space below a text would be lost: its container
 * became lower than in the browser. The space belongs to the text and not to the
 * container, so it goes on a layer of its own: a designer who replaces the
 * text in a slot replaces the space along with it. The text itself then has the
 * structure of its own set, so it can be an instance.
 *
 * `align-self` makes the layer fill a container that centres its children.
 */
export function withSpace(name, token, markup) {
  return `<div class="${name}" style="align-self: stretch; padding-block-end: var(${token});">
    ${markup}
  </div>`;
}

/** A Paragraph with the space below it. */
export function paragraphWithSpace(text) {
  return withSpace(
    'dsn-paragraph-space',
    '--dsn-paragraph-default-margin-block-end',
    `<p class="dsn-paragraph" style="margin-block-end: 0;">${text}</p>`
  );
}
