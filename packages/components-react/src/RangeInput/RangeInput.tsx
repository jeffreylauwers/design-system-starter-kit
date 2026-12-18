import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { NumberInput } from '../NumberInput';
import {
  decimalsOf,
  formatNumber,
  parseNumber,
  snapToStep,
} from './rangeValue';
import './RangeInput.css';

export interface RangeInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  | 'type'
  | 'value'
  | 'defaultValue'
  | 'onChange'
  | 'min'
  | 'max'
  | 'step'
  | 'size'
> {
  /**
   * Id of the slider. With `editable`, the number field gets `${id}-number`;
   * point the FormField label at that one.
   */
  id: string;

  /** The value */
  value: number;

  /** The minimum */
  min: number;

  /** The maximum */
  max: number;

  /** The step size */
  step: number;

  /** Called with the new value */
  onChange: (value: number) => void;

  /**
   * The value as shown next to the slider and read by screen readers, e.g.
   * "1,2×" or "-20°". With `editable` it is only read by screen readers: the
   * number field shows the plain number. Defaults to the number in Dutch
   * notation.
   */
  formatValue?: (value: number) => string;

  /**
   * Shows a number field instead of the visible value, so the value can also
   * be typed. The field commits on blur and Enter: within min and max, rounded
   * to the step.
   * @default false
   */
  editable?: boolean;

  /**
   * Additional CSS class names
   */
  className?: string;
}

/** Which of the two inputs the label points at, in an editable RangeInput. */
type SharedLabel = { id: string; labelledInput: 'range' | 'number' } | null;

function assignRef<T>(ref: React.ForwardedRef<T>, node: T | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) ref.current = node;
}

/**
 * Range Input component
 * A number within a range: the browser's own slider, with the value next to
 * it, or with `editable` a number field. Arrow keys, Page Up/Down, Home and
 * End come from the browser.
 *
 * @example
 * ```tsx
 * <FormField label="Intensiteit" htmlFor="intensity">
 *   <RangeInput id="intensity" value={value} min={0.3} max={2} step={0.1} onChange={setValue} />
 * </FormField>
 *
 * // With a number field: the label points at the field
 * <FormField label="Intensiteit" htmlFor="intensity-number" description="Tussen 0,3 en 2">
 *   <RangeInput id="intensity" editable value={value} min={0.3} max={2} step={0.1} onChange={setValue} />
 * </FormField>
 * ```
 */
export const RangeInput = React.forwardRef<HTMLInputElement, RangeInputProps>(
  (
    {
      id,
      value,
      min,
      max,
      step,
      onChange,
      formatValue,
      editable = false,
      disabled,
      className,
      'aria-describedby': describedBy,
      'aria-labelledby': labelledBy,
      ...props
    },
    ref
  ) => {
    const decimals = Math.max(decimalsOf(step), decimalsOf(min));
    const plain = formatNumber(value, decimals);
    const text = formatValue ? formatValue(value) : plain;
    const numberId = `${id}-number`;

    const rangeRef = React.useRef<HTMLInputElement | null>(null);
    const numberRef = React.useRef<HTMLInputElement | null>(null);

    // What the user is typing, until it is committed on blur or Enter.
    const [draft, setDraft] = React.useState<string | null>(null);

    // One visible label names both inputs. It points at one of them with
    // `for`; the other gets `aria-labelledby`, so no `aria-label` is needed.
    // A layout effect, so the second input has its name before the first
    // paint: assistive technology and axe never see it without one.
    const [sharedLabel, setSharedLabel] = React.useState<SharedLabel>(null);
    React.useLayoutEffect(() => {
      const numberLabel = editable ? numberRef.current?.labels?.[0] : undefined;
      const rangeLabel = editable ? rangeRef.current?.labels?.[0] : undefined;
      const label = numberLabel ?? rangeLabel;
      if (!label) {
        setSharedLabel(null);
        return;
      }
      if (!label.id) label.id = `${id}-label`;
      setSharedLabel({
        id: label.id,
        labelledInput: numberLabel ? 'number' : 'range',
      });
    }, [editable, id]);

    const commit = () => {
      if (draft === null) return;
      const typed = parseNumber(draft);
      if (typed !== null) {
        const next = snapToStep(typed, min, max, step);
        if (next !== value) onChange(next);
      }
      setDraft(null);
    };

    const setRangeRef = React.useCallback(
      (node: HTMLInputElement | null) => {
        rangeRef.current = node;
        assignRef(ref, node);
      },
      [ref]
    );

    const range = (
      <input
        {...props}
        ref={setRangeRef}
        id={id}
        type="range"
        className="dsn-range-input__input"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        aria-valuetext={text}
        aria-describedby={describedBy}
        aria-labelledby={
          labelledBy ??
          (sharedLabel?.labelledInput === 'number' ? sharedLabel.id : undefined)
        }
        onChange={(event) => {
          setDraft(null);
          onChange(Number(event.target.value));
        }}
      />
    );

    return (
      <div
        className={classNames(
          'dsn-range-input',
          editable && 'dsn-range-input--editable',
          className
        )}
      >
        {range}
        {editable ? (
          <NumberInput
            ref={numberRef}
            id={numberId}
            className="dsn-range-input__number"
            inlineSize="sm"
            allowDecimals={decimals > 0 || min < 0}
            // The decimal and numeric keyboards have no minus sign.
            {...(min < 0 && { inputMode: 'text' as const })}
            value={draft ?? plain}
            disabled={disabled}
            aria-describedby={describedBy}
            aria-labelledby={
              labelledBy ??
              (sharedLabel?.labelledInput === 'range'
                ? sharedLabel.id
                : undefined)
            }
            onChange={(event) => {
              const typed = event.target.value;
              setDraft(typed);
              // Move the slider along as soon as the number is complete and
              // within range; rounding to the step happens on commit too.
              const number = parseNumber(typed);
              if (number !== null && number >= min && number <= max) {
                const next = snapToStep(number, min, max, step);
                if (next !== value) onChange(next);
              }
            }}
            onBlur={commit}
            onKeyDown={(event) => {
              if (event.key === 'Enter') commit();
            }}
          />
        ) : (
          // The slider announces its own value (aria-valuetext); the visible
          // number would only repeat it.
          <span className="dsn-range-input__value" aria-hidden="true">
            {text}
          </span>
        )}
      </div>
    );
  }
);

RangeInput.displayName = 'RangeInput';
