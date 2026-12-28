import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './FormFieldLegend.css';

export interface FormFieldLegendProps extends React.HTMLAttributes<HTMLLegendElement> {
  /**
   * Optionele tekst na de legend, bijvoorbeeld "(niet verplicht)" of "(verplicht)"
   */
  suffix?: string;

  /**
   * Extra CSS-klassen, naast `dsn-form-field-label`
   */
  className?: string;

  /**
   * Inhoud van de legend
   */
  children?: React.ReactNode;
}

/**
 * Form Field Legend component
 * Legend for fieldsets with optional suffix for "(niet verplicht)" or "(verplicht)"
 * Uses the same CSS classes as FormFieldLabel for consistent styling
 *
 * @example
 * ```tsx
 * // Basic usage
 * <FormFieldLegend>Interesses</FormFieldLegend>
 *
 * // With suffix for optional fields
 * <FormFieldLegend suffix="(niet verplicht)">
 *   Hobby's
 * </FormFieldLegend>
 *
 * // With suffix for required fields
 * <FormFieldLegend suffix="(verplicht)">
 *   Geslacht
 * </FormFieldLegend>
 * ```
 */
export const FormFieldLegend = React.forwardRef<
  HTMLLegendElement,
  FormFieldLegendProps
>(({ suffix, className, children, ...props }, ref) => {
  const classes = classNames('dsn-form-field-label', className);

  return (
    <legend ref={ref} className={classes} {...props}>
      {children}
      {suffix && (
        <>
          {/* The space separates the words in the accessible name */}{' '}
          <span className="dsn-form-field-label-suffix">{suffix}</span>
        </>
      )}
    </legend>
  );
});

FormFieldLegend.displayName = 'FormFieldLegend';
