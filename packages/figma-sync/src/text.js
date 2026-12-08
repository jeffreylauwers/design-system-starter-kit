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
