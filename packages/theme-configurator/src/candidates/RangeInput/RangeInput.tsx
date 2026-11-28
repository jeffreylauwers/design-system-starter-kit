import type { InputHTMLAttributes } from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './range-input.css';

const NUMBER = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });

export interface RangeInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'onChange' | 'min' | 'max' | 'step' | 'size'
> {
  /** Id of the input; a FormField label points at it. */
  id: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  /**
   * The value as shown next to the slider and read by screen readers,
   * e.g. "1,2×" or "-20°". Defaults to the number in Dutch notation.
   */
  formatValue?: (value: number) => string;
}

/**
 * A number within a range: the browser's own slider, with the value next to
 * it. Arrow keys, Page Up/Down, Home and End come from the browser.
 *
 * Candidate component: see README.md.
 */
export function RangeInput({
  id,
  value,
  min,
  max,
  step,
  onChange,
  formatValue = (number) => NUMBER.format(number),
  className,
  ...props
}: RangeInputProps) {
  const text = formatValue(value);
  return (
    <div className={classNames('dsn-range-input', className)}>
      <input
        {...props}
        id={id}
        type="range"
        className="dsn-range-input__input"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={text}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {/* The input announces its own value (aria-valuetext); the visible
          number would only repeat it. */}
      <span className="dsn-range-input__value" aria-hidden="true">
        {text}
      </span>
    </div>
  );
}
