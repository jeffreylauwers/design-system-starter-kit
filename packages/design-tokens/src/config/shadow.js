/**
 * Splitting a CSS `box-shadow` into layers.
 *
 * Shared by the variables build (which reads the shadow tokens, `0 1px 2px 0
 * {dsn.color.shadow.direct}`) and `figma-sync` (which reads the measured
 * value, `rgba(0, 0, 0, 0.12) 0px 1px 2px 0px`). The two forms differ in
 * order: a browser puts the colour first, the tokens put it last. The grammar
 * allows both, so here we classify by form and not by position.
 *
 * Nothing is converted: the lengths and the colour come back as text, and
 * each side converts them with its own means (a token reference means
 * nothing to the browser, and a `var()` means nothing to the build).
 */

/** Splits on a separator outside parentheses and braces. */
function splitTop(input, isSeparator) {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of String(input)) {
    if (char === '(' || char === '{') depth += 1;
    if (char === ')' || char === '}') depth -= 1;
    if (depth === 0 && isSeparator(char)) {
      if (current.trim()) parts.push(current.trim());
      current = '';
      continue;
    }
    current += char;
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

/**
 * Is this part a length? A number with or without a unit, or a calculation.
 * A `var()` is not certain to be either; the caller decides that.
 */
export function isLengthPart(part) {
  return (
    /^-?[\d.]+[a-z%]*$/i.test(part) || /^(calc|clamp|min|max)\(/i.test(part)
  );
}

/**
 * @param {string} value a `box-shadow` value
 * @param {(part: string) => boolean} [isColorVar] decides for a `var()`
 *   whether it is the colour. Without it: a `var()` in the last or first
 *   position, next to four lengths, is the colour.
 * @returns {Array<{inset: boolean, lengths: string[], color: string|null,
 *   parts: Array<{text: string, role: string}>}>|null} `[]` for `none`,
 *   `null` if the value cannot be read as a shadow.
 */
export function parseBoxShadow(value, isColorVar) {
  const text = String(value ?? '').trim();
  if (!text || text === 'none') return [];

  const layers = [];
  for (const layer of splitTop(text, (char) => char === ',')) {
    const parts = splitTop(layer, (char) => /\s/.test(char));
    let inset = false;
    let color = null;
    const lengths = [];
    const roles = [];

    const candidates = parts.filter((part) => {
      if (part.toLowerCase() === 'inset') {
        inset = true;
        roles.push({ text: part, role: 'inset' });
        return false;
      }
      return true;
    });

    for (const [index, part] of candidates.entries()) {
      let role;
      if (/^var\(/i.test(part)) {
        const decided = isColorVar?.(part);
        if (decided !== undefined) {
          role = decided ? 'color' : 'length';
        } else {
          // Four lengths is the maximum, so with five parts one of them is
          // the colour: the last, or the first if the last is a length.
          const last = index === candidates.length - 1;
          const colorFirst =
            index === 0 && isLengthPart(candidates[candidates.length - 1]);
          role =
            candidates.length === 5 && (last || colorFirst)
              ? 'color'
              : 'length';
        }
      } else {
        role = isLengthPart(part) ? 'length' : 'color';
      }

      if (role === 'color') {
        if (color !== null) return null;
        color = part;
      } else {
        lengths.push(part);
      }
      roles.push({ text: part, role });
    }

    if (lengths.length < 2 || lengths.length > 4) return null;
    layers.push({ inset, lengths, color, parts: roles });
  }
  return layers;
}
