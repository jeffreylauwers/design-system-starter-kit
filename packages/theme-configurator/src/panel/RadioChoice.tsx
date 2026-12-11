import { useId } from 'react';
import {
  FormFieldset,
  RadioGroup,
  RadioOption,
} from '@dsn-starter-kit/components-react';

export interface RadioChoiceOption<T extends string> {
  value: T;
  label: string;
  disabled?: boolean;
}

export interface RadioChoiceProps<T extends string> {
  /** Name of the group, shown as the legend. */
  legend: string;
  options: RadioChoiceOption<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Description under the legend. */
  description?: string;
  /** Radio group name; generated when omitted. */
  name?: string;
  className?: string;
}

/**
 * One choice out of a few options, as radio buttons in a fieldset: the
 * system's FormFieldset, RadioGroup and RadioOption, typed on the value.
 */
export function RadioChoice<T extends string>({
  legend,
  options,
  value,
  onChange,
  description,
  name,
  className,
}: RadioChoiceProps<T>) {
  const generatedId = useId();
  const groupName = name ?? generatedId;

  return (
    <FormFieldset
      legend={legend}
      description={description}
      className={className}
    >
      <RadioGroup>
        {options.map((option) => (
          <RadioOption
            key={option.value}
            name={groupName}
            label={option.label}
            value={option.value}
            checked={option.value === value}
            disabled={option.disabled}
            onChange={() => onChange(option.value)}
          />
        ))}
      </RadioGroup>
    </FormFieldset>
  );
}
