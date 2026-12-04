/**
 * Helpers for the number field of an editable RangeInput: Dutch notation in,
 * Dutch notation out, and a value that always fits the slider's range and step.
 */

/** Number of decimals of a number as written, e.g. 2 for 0.05. */
export function decimalsOf(number: number): number {
  if (!Number.isFinite(number)) return 0;
  const [mantissa, exponent] = String(number).toLowerCase().split('e');
  const decimals = (mantissa.split('.')[1] ?? '').length;
  return Math.max(0, decimals - Number(exponent ?? 0));
}

/**
 * The number a user typed, or `null` while it is not a complete number yet
 * ("", "-", "1,"). Accepts a comma or a point as decimal separator, and no
 * thousands separators: "1.000" is one, not a thousand.
 */
export function parseNumber(text: string): number | null {
  const normalized = text.trim().replace('−', '-');
  if (!/^-?\d+([.,]\d+)?$/.test(normalized)) return null;
  return Number(normalized.replace(',', '.'));
}

/**
 * The value rounded to the nearest step from `min` and kept within `min` and
 * `max`, as the browser does for the slider: when `max` is not on a step, the
 * highest step below it is the limit. Without floating-point noise
 * (0.30000000000000004).
 */
export function snapToStep(
  value: number,
  min: number,
  max: number,
  step: number
): number {
  if (!(step > 0)) return Math.min(max, Math.max(min, value));
  const decimals = Math.max(decimalsOf(step), decimalsOf(min));
  // The epsilon keeps 1.9999999999999998 steps from flooring to one step.
  const lastStep = Math.floor((max - min) / step + 1e-9);
  const steps = Math.min(
    lastStep,
    Math.max(0, Math.round((value - min) / step))
  );
  return Number((min + steps * step).toFixed(decimals));
}

/** The number in Dutch notation, without thousands separators. */
export function formatNumber(value: number, decimals: number): string {
  return new Intl.NumberFormat('nl-NL', {
    maximumFractionDigits: decimals,
    useGrouping: false,
  }).format(value);
}
