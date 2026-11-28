import { useState } from 'react';
import type { ReactNode } from 'react';
import {
  FormField,
  FormFieldErrorMessage,
  NumberInput,
} from '@dsn-starter-kit/components-react';

/** A number in Dutch notation, without thousands separator: `0,875`. */
export function formatNumber(value: number, decimals = 3): string {
  return new Intl.NumberFormat('nl-NL', {
    maximumFractionDigits: decimals,
    useGrouping: false,
  }).format(value);
}

/**
 * Reads `0,875` as well as `0.875`, and `16,` while it is being typed.
 * Returns null for anything that is not a plain, positive number.
 */
export function parseNumber(text: string): number | null {
  const normalized = text.trim().replace(',', '.');
  if (!/^\d+(\.\d*)?$|^\.\d+$/.test(normalized)) return null;
  return Number(normalized);
}

export interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  /** Decimals kept; more are rounded away. */
  decimals?: number;
  description?: ReactNode;
  /**
   * Hide the label visually, for a field in a table whose row and column
   * already say what it is. Screen readers still read the label.
   */
  hideLabel?: boolean;
  /** One more check on a number within range: the problem, or null. */
  check?: (value: number) => string | null;
  onChange: (value: number) => void;
}

/**
 * A number with a range, typed as text: a NumberInput with decimals. Only a
 * valid number reaches `onChange`; anything else shows an error and leaves
 * the setting as it was.
 */
export function NumberField({
  id,
  label,
  value,
  min,
  max,
  decimals = 2,
  description,
  hideLabel = false,
  check,
  onChange,
}: NumberFieldProps) {
  const [draft, setDraft] = useState(() => formatNumber(value, decimals));
  const [error, setError] = useState<string | null>(null);

  // Follow the value when it changes elsewhere (back to Start, another
  // scale), but not while the draft already says it: `16,` stays `16,`.
  const [shown, setShown] = useState(value);
  if (value !== shown) {
    setShown(value);
    if (parseNumber(draft) !== value) {
      setDraft(formatNumber(value, decimals));
      setError(null);
    }
  }

  function handleChange(text: string) {
    setDraft(text);
    const number = parseNumber(text);
    const problem =
      number === null
        ? `Vul een getal in, bijvoorbeeld ${formatNumber(value, decimals)}.`
        : number < min || number > max
          ? `Kies een getal van ${formatNumber(min)} tot en met ${formatNumber(max)}.`
          : (check?.(number) ?? null);
    setError(problem);
    if (number !== null && !problem) {
      onChange(Number(number.toFixed(decimals)));
    }
  }

  const input = (
    <NumberInput
      id={id}
      value={draft}
      allowDecimals={decimals > 0}
      inlineSize="xs"
      invalid={!!error}
      onChange={(event) => handleChange(event.target.value)}
      {...(hideLabel && error ? { 'aria-describedby': `${id}-error` } : {})}
    />
  );

  if (hideLabel) {
    return (
      <div className="tc-cell-field">
        <label htmlFor={id} className="dsn-visually-hidden">
          {label}
        </label>
        {input}
        {error && (
          <FormFieldErrorMessage id={`${id}-error`}>
            {error}
          </FormFieldErrorMessage>
        )}
      </div>
    );
  }

  return (
    <FormField
      label={label}
      htmlFor={id}
      description={description}
      error={error ?? undefined}
    >
      {input}
    </FormField>
  );
}
