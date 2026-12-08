/**
 * States that should be an axis of their own in Figma.
 *
 * In code `disabled` and `invalid` are not a value of one state but a
 * toggle of their own: a field can be hover and invalid at the same time. As long as they were
 * values of the `state` axis, a designer had to choose.
 *
 * They become variant axes with `false` and `true`, not BOOLEAN properties: those
 * can only show or hide a layer in Figma, and these states
 * change colors and borders. Figma shows an axis with exactly these two values
 * as a toggle, so in the properties panel there is no difference.
 */

export const FLAG = ['false', 'true'];

/**
 * Leaves out the combinations that mean nothing.
 *
 * A disabled button has no hover, and a field is not disabled and invalid
 * at the same time. Without this exclusion every axis would double the number of
 * variants with states a designer never chooses.
 *
 * @param {{flags: string[], base?: Record<string, string>}} options
 *   `flags` are the axes with `false`/`true`; `base` is the state the other
 *   axes must have as soon as one of those flags is on.
 */
export function skipFlagCombinations({ flags, base = {} }) {
  return (combination) => {
    const active = flags.filter((flag) => combination[flag] === 'true');
    if (active.length > 1) return true;
    if (!active.length) return false;
    return Object.entries(base).some(
      ([axis, value]) => combination[axis] !== value
    );
  };
}
