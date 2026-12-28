import React, { useId } from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { Heading, HeadingAppearance, HeadingLevel } from '../Heading';
import { FormFieldLegend } from '../FormFieldLegend';
import { FormFieldDescription } from '../FormFieldDescription';
import { FormFieldErrorMessage } from '../FormFieldErrorMessage';
import { FormFieldStatus, FormFieldStatusVariant } from '../FormFieldStatus';
import './FormFieldset.css';

export interface FormFieldsetProps {
  /**
   * Tekst van de legend
   */
  legend: string;

  /**
   * Optionele tekst na de legend, bijvoorbeeld "(niet verplicht)" of "(verplicht)"
   */
  legendSuffix?: string;

  /**
   * Maakt van de legend een heading van dit niveau (h1 tot en met h6). Gebruik dit
   * als de vraag ook de titel van de pagina of de stap is.
   */
  legendHeadingLevel?: HeadingLevel;

  /**
   * Uiterlijk van de heading, los van het niveau. Standaard gelijk aan
   * `legendHeadingLevel`. Werkt alleen samen met `legendHeadingLevel`.
   */
  legendHeadingAppearance?: HeadingAppearance;

  /**
   * Optionele hulptekst
   */
  description?: React.ReactNode;

  /**
   * Optionele foutmelding, voor een ongeldig veld
   */
  error?: React.ReactNode;

  /**
   * Optionele statusmelding
   */
  status?: React.ReactNode;

  /**
   * Variant van de statusmelding
   * @default 'default'
   */
  statusVariant?: FormFieldStatusVariant;

  /**
   * Laat een screenreader wijzigingen in de status voorlezen (aria-live).
   * Zet dit alleen aan voor een status die tijdens het invullen verandert.
   * @default false
   */
  statusLive?: boolean;

  /**
   * Optioneel ID van het fieldset. Is de basis voor de ID's van description,
   * error en status. Zonder `id` komen die uit useId().
   */
  id?: string;

  /**
   * Extra CSS-klassen
   */
  className?: string;

  /**
   * De groep controls, zoals een CheckboxGroup, RadioGroup of DateInputGroup
   */
  children: React.ReactNode;
}

/**
 * Form Fieldset component
 * Container that combines FormFieldLegend, FormFieldDescription, Control, FormFieldErrorMessage, and FormFieldStatus
 * Uses fieldset/legend structure for group controls (CheckboxGroup, RadioGroup, DateInputGroup)
 *
 * Description, error and status are linked via aria-describedby on the fieldset
 * itself: a group has no single control to hang the association on.
 *
 * @example
 * ```tsx
 * // Checkbox group
 * <FormFieldset legend="Interesses" description="Selecteer minimaal één interesse">
 *   <CheckboxGroup>
 *     <CheckboxOption label="Sport" value="sport" />
 *     <CheckboxOption label="Muziek" value="music" />
 *     <CheckboxOption label="Reizen" value="travel" />
 *   </CheckboxGroup>
 * </FormFieldset>
 *
 * // Radio group with error
 * <FormFieldset
 *   legend="Geslacht"
 *   legendSuffix="(verplicht)"
 *   error="Selecteer een optie"
 * >
 *   <RadioGroup>
 *     <RadioOption name="gender" label="Man" value="male" />
 *     <RadioOption name="gender" label="Vrouw" value="female" />
 *     <RadioOption name="gender" label="Anders" value="other" />
 *   </RadioGroup>
 * </FormFieldset>
 *
 * // With status
 * <FormFieldset
 *   legend="Voorkeuren"
 *   status="Minimaal 2 opties vereist"
 *   statusVariant="warning"
 * >
 *   <CheckboxGroup>
 *     <CheckboxOption label="E-mail" value="email" />
 *     <CheckboxOption label="SMS" value="sms" />
 *     <CheckboxOption label="Push" value="push" />
 *   </CheckboxGroup>
 * </FormFieldset>
 *
 * // Legend as page heading, when it is the only question on the page
 * <FormFieldset legend="Welke interesses heb je?" legendHeadingLevel={1}>
 *   <CheckboxGroup>
 *     <CheckboxOption label="Sport" value="sport" />
 *     <CheckboxOption label="Muziek" value="music" />
 *   </CheckboxGroup>
 * </FormFieldset>
 * ```
 */
export const FormFieldset = React.forwardRef<
  HTMLFieldSetElement,
  FormFieldsetProps
>(
  (
    {
      legend,
      legendSuffix,
      legendHeadingLevel,
      legendHeadingAppearance,
      description,
      error,
      status,
      statusVariant = 'default',
      statusLive = false,
      id,
      className,
      children,
    },
    ref
  ) => {
    const generatedId = useId();
    const idBase = id ?? generatedId;

    const descriptionId = description ? `${idBase}-description` : undefined;
    const errorId = error ? `${idBase}-error` : undefined;
    const statusId = status ? `${idBase}-status` : undefined;

    // For a group of controls the association hangs on the fieldset itself: there is
    // no single control to hang it on. The order follows the visual
    // order, so a screen reader takes the same route as the eye.
    const describedBy =
      [descriptionId, errorId, statusId].filter(Boolean).join(' ') || undefined;

    const containerClasses = classNames(
      'dsn-form-field',
      {
        'dsn-form-field--invalid': !!error,
      },
      className
    );

    return (
      <fieldset
        ref={ref}
        id={id}
        className={containerClasses}
        aria-describedby={describedBy}
      >
        {legendHeadingLevel ? (
          <FormFieldLegend>
            <Heading
              level={legendHeadingLevel}
              appearance={legendHeadingAppearance}
            >
              {legend}
              {/* Inside the heading, just like the suffix of a label. The CSS
                  puts it on its own line. */}
              {legendSuffix && (
                <>
                  {' '}
                  <span className="dsn-form-field-label-suffix">
                    {legendSuffix}
                  </span>
                </>
              )}
            </Heading>
          </FormFieldLegend>
        ) : (
          <FormFieldLegend suffix={legendSuffix}>{legend}</FormFieldLegend>
        )}

        {description && (
          <FormFieldDescription id={descriptionId}>
            {description}
          </FormFieldDescription>
        )}

        {error && (
          <FormFieldErrorMessage id={errorId}>{error}</FormFieldErrorMessage>
        )}

        {children}

        {status && (
          <FormFieldStatus
            id={statusId}
            variant={statusVariant}
            live={statusLive}
          >
            {status}
          </FormFieldStatus>
        )}
      </fieldset>
    );
  }
);

FormFieldset.displayName = 'FormFieldset';
