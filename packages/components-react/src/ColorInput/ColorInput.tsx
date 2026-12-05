import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { TextInput } from '../TextInput';
import './ColorInput.css';

export interface ColorInputProps extends Omit<
  React.InputHTMLAttributes<HTMLInputElement>,
  'type' | 'value' | 'defaultValue' | 'onChange' | 'size'
> {
  /** Id of the text field; the label of a FormField points at it. */
  id: string;
  /** The color as typed: any CSS color, such as `#0057b0` or `oklch(…)`. */
  value: string;
  /**
   * The same color as `#rrggbb`, for the browser's color picker, which only
   * knows hex. Converting is up to the caller, so this component needs no
   * color library.
   */
  pickerValue: string;
  /** Visually hidden label of the color picker, e.g. "Kleurkiezer voor accent-1". */
  pickerLabel: string;
  /** Called with the typed value. */
  onChange: (value: string) => void;
  /**
   * Called with `#rrggbb` when a color is picked. Defaults to `onChange`, so
   * picking replaces the typed value, `oklch()` included, with hex. Pass
   * `onPick` to convert the color back to the format you want to keep.
   */
  onPick?: (hex: string) => void;
  /**
   * Marks the text field as invalid with `aria-invalid`. The picker always
   * holds a valid color, so it has no invalid state.
   * @default false
   */
  invalid?: boolean;
  /** Additional class names on the wrapper. */
  className?: string;
}

/**
 * ColorInput component
 * A color in any CSS format, typed in a text field or picked with the
 * browser's color picker. The ref points to the text field; other native
 * attributes, such as `aria-describedby` from FormField, go there too.
 *
 * @example
 * ```tsx
 * <FormField label="Basiskleur" htmlFor="accent">
 *   <ColorInput
 *     id="accent"
 *     value={draft}
 *     pickerValue="#0057b0"
 *     pickerLabel="Kleurkiezer voor accent-1"
 *     invalid={!isValidColor(draft)}
 *     onChange={setDraft}
 *   />
 * </FormField>
 * ```
 */
export const ColorInput = React.forwardRef<HTMLInputElement, ColorInputProps>(
  (
    {
      id,
      value,
      pickerValue,
      pickerLabel,
      onChange,
      onPick,
      invalid = false,
      disabled,
      className,
      ...props
    },
    ref
  ) => {
    const pickerId = `${id}-picker`;
    return (
      <div className={classNames('dsn-color-input', className)}>
        <label htmlFor={pickerId} className="dsn-visually-hidden">
          {pickerLabel}
        </label>
        <input
          id={pickerId}
          type="color"
          className="dsn-color-input__picker"
          value={pickerValue}
          disabled={disabled}
          onChange={(event) => (onPick ?? onChange)(event.target.value)}
        />
        <TextInput
          {...props}
          ref={ref}
          id={id}
          type="text"
          className="dsn-color-input__text"
          value={value}
          disabled={disabled}
          invalid={invalid}
          spellCheck={false}
          autoComplete="off"
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    );
  }
);

ColorInput.displayName = 'ColorInput';
