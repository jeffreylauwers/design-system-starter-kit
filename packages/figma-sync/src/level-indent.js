/**
 * The indentation of a MenuLink, for a matrix.
 *
 * In CSS it is a `margin-inline-start` on the link. Figma has no margins, so
 * here it is the padding of the item around the link, with the same token. Not
 * padding of the link itself: the background and the indicator of the current
 * item start after the indentation.
 *
 * Only level 2 is one token. Levels 3 and 4 multiply it in a `calc()`, and
 * that cannot be bound to a variable: they keep the measured size.
 */
export function levelIndent(level) {
  if (level < 2) return { item: '', link: '' };
  const token = 'var(--dsn-menu-link-level-indent)';
  const size = level === 2 ? token : `calc(${level - 1} * ${token})`;
  return {
    item: ` style="padding-inline-start: ${size};"`,
    link: ' style="margin-inline-start: 0;"',
  };
}
