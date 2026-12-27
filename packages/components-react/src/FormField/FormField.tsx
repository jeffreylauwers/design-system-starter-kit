import React, { useId } from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { Heading, HeadingAppearance, HeadingLevel } from '../Heading';
import { FormFieldLabel } from '../FormFieldLabel';
import { FormFieldDescription } from '../FormFieldDescription';
import { FormFieldErrorMessage } from '../FormFieldErrorMessage';
import { FormFieldStatus, FormFieldStatusVariant } from '../FormFieldStatus';
import { describeControl } from '../utils/describeControl';
import './FormField.css';

export interface FormFieldProps {
  /**
   * Tekst van het label
   */
  label: string;

  /**
   * ID van de control. Koppelt het label en is de basis voor de ID's van
   * description, error en status. Zonder `htmlFor` komen die ID's uit useId(),
   * maar is het label niet meer gekoppeld.
   */
  htmlFor?: string;

  /**
   * Optionele tekst na het label, bijvoorbeeld "(niet verplicht)" of "(verplicht)"
   */
  labelSuffix?: string;

  /**
   * Maakt van het label een heading van dit niveau (h1 tot en met h6). Gebruik dit
   * als de vraag ook de titel van de pagina of de stap is.
   */
  labelHeadingLevel?: HeadingLevel;

  /**
   * Uiterlijk van de heading, los van het niveau. Standaard gelijk aan
   * `labelHeadingLevel`. Werkt alleen samen met `labelHeadingLevel`.
   */
  labelHeadingAppearance?: HeadingAppearance;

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
   * Zet dit alleen aan voor een status die tijdens het invullen verandert,
   * zoals een tekenteller.
   * @default false
   */
  statusLive?: boolean;

  /**
   * Extra CSS-klassen
   */
  className?: string;

  /**
   * De control, zoals een TextInput, TextArea of Select
   */
  children: React.ReactNode;
}

/**
 * Form Field component
 * Container that combines FormFieldLabel, FormFieldDescription, Control, FormFieldErrorMessage, and FormFieldStatus
 * Uses div/label structure (for fieldset/legend use FormFieldset component)
 *
 * Description, error and status are linked to the control via aria-describedby.
 * FormField clones the child element to add the attribute, so the child must be
 * a single element that forwards props to its DOM node. An aria-describedby the
 * consumer already set on the control is preserved.
 *
 * @example
 * ```tsx
 * // Text input field
 * <FormField label="E-mailadres" htmlFor="email" description="We sturen hier geen spam naartoe">
 *   <TextInput id="email" type="email" />
 * </FormField>
 *
 * // With error
 * <FormField
 *   label="Wachtwoord"
 *   htmlFor="password"
 *   error="Wachtwoord moet minimaal 8 tekens bevatten"
 * >
 *   <PasswordInput id="password" invalid />
 * </FormField>
 *
 * // With status (character counter): statusLive announces each change
 * <FormField
 *   label="Bio"
 *   htmlFor="bio"
 *   status="280 van 500 karakters gebruikt"
 *   statusLive
 * >
 *   <TextArea id="bio" rows={4} />
 * </FormField>
 *
 * // With positive status
 * <FormField
 *   label="Wachtwoord"
 *   htmlFor="password"
 *   status="Wachtwoord is sterk genoeg"
 *   statusVariant="positive"
 * >
 *   <PasswordInput id="password" />
 * </FormField>
 *
 * // Label as page heading, when it is the only question on the page
 * <FormField label="Wat is je naam?" htmlFor="name" labelHeadingLevel={1}>
 *   <TextInput id="name" />
 * </FormField>
 * ```
 */
export const FormField = React.forwardRef<HTMLDivElement, FormFieldProps>(
  (
    {
      label,
      htmlFor,
      labelSuffix,
      labelHeadingLevel,
      labelHeadingAppearance,
      description,
      error,
      status,
      statusVariant = 'default',
      statusLive = false,
      className,
      children,
    },
    ref
  ) => {
    const generatedId = useId();
    const idBase = htmlFor ?? generatedId;

    const descriptionId = description ? `${idBase}-description` : undefined;
    const errorId = error ? `${idBase}-error` : undefined;
    const statusId = status ? `${idBase}-status` : undefined;

    // Link the extra texts to the control itself. The order follows the
    // visual order, so a screen reader takes the same route as the eye.
    const control = describeControl(children, [
      descriptionId,
      errorId,
      statusId,
    ]);

    const containerClasses = classNames(
      'dsn-form-field',
      {
        'dsn-form-field--invalid': !!error,
      },
      className
    );

    const labelElement = (
      <FormFieldLabel htmlFor={htmlFor} suffix={labelSuffix}>
        {label}
      </FormFieldLabel>
    );

    return (
      <div ref={ref} className={containerClasses}>
        {labelHeadingLevel ? (
          <Heading
            level={labelHeadingLevel}
            appearance={labelHeadingAppearance}
          >
            {labelElement}
          </Heading>
        ) : (
          labelElement
        )}

        {description && (
          <FormFieldDescription id={descriptionId}>
            {description}
          </FormFieldDescription>
        )}

        {error && (
          <FormFieldErrorMessage id={errorId}>{error}</FormFieldErrorMessage>
        )}

        {control}

        {status && (
          <FormFieldStatus
            id={statusId}
            variant={statusVariant}
            live={statusLive}
          >
            {status}
          </FormFieldStatus>
        )}
      </div>
    );
  }
);

FormField.displayName = 'FormField';
