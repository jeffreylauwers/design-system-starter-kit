import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  FormField,
  RangeInput,
  Stack,
  type RangeInputProps,
} from '@dsn-starter-kit/components-react';
import DocsPage from './RangeInput.docs.mdx';
import { rtlDecorator } from './story-helpers';

const NUMBER = new Intl.NumberFormat('nl-NL', {
  maximumFractionDigits: 2,
  useGrouping: false,
});

const multiplier = (value: number) => `${NUMBER.format(value)}×`;

/**
 * Keeps the value in state, so the slider moves. Give it `key={args.value}`
 * to start again from the value control.
 */
function ControlledRange(props: RangeInputProps) {
  const [value, setValue] = useState(props.value);
  return <RangeInput {...props} value={value} onChange={setValue} />;
}

function rangeHtml(
  args: RangeInputProps,
  format: (value: number) => string = (value) => NUMBER.format(value)
) {
  const value = args.value ?? 1.2;
  const shown = NUMBER.format(value);
  const valueText = format(value);
  const disabled = args.disabled ? ' disabled' : '';
  if (args.editable) {
    return `<label class="dsn-form-field-label" for="intensity-number" id="intensity-label">Intensiteit</label>
<div class="dsn-range-input dsn-range-input--editable">
  <input id="intensity" class="dsn-range-input__input" type="range"
    min="${args.min}" max="${args.max}" step="${args.step}" value="${value}"
    aria-valuetext="${valueText}" aria-labelledby="intensity-label"${disabled} />
  <input id="intensity-number" type="text" inputmode="decimal" autocomplete="off"
    class="dsn-text-input dsn-text-input--inline-size-sm dsn-range-input__number"
    value="${shown}"${disabled} />
</div>`;
  }
  return `<label class="dsn-form-field-label" for="intensity">Intensiteit</label>
<div class="dsn-range-input">
  <input id="intensity" class="dsn-range-input__input" type="range"
    min="${args.min}" max="${args.max}" step="${args.step}" value="${value}"
    aria-valuetext="${valueText}"${disabled} />
  <span class="dsn-range-input__value" aria-hidden="true">${valueText}</span>
</div>`;
}

const meta: Meta<typeof RangeInput> = {
  title: 'Components/RangeInput',
  component: RangeInput,
  parameters: {
    docs: { page: DocsPage },
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => rangeHtml(args),
    },
  },
  argTypes: {
    value: { control: 'number' },
    min: { control: 'number' },
    max: { control: 'number' },
    step: { control: 'number' },
    editable: { control: 'boolean' },
    disabled: { control: 'boolean' },
    id: { control: false },
    onChange: { control: false },
    formatValue: { control: false },
  },
  args: {
    id: 'intensity',
    value: 1.2,
    min: 0.3,
    max: 2,
    step: 0.1,
    editable: false,
    disabled: false,
  },
  render: (args) => (
    <FormField
      label="Intensiteit"
      htmlFor={args.editable ? `${args.id}-number` : args.id}
    >
      <ControlledRange key={args.value} {...args} />
    </FormField>
  ),
};

export default meta;
type Story = StoryObj<typeof RangeInput>;

// =============================================================================
// DEFAULT
// =============================================================================

export const Default: Story = {};

// =============================================================================
// VARIANTEN
// =============================================================================

export const WithUnit: Story = {
  args: {
    formatValue: multiplier,
  },
  parameters: {
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => rangeHtml(args, multiplier),
    },
  },
};

export const Disabled: Story = {
  args: {
    disabled: true,
  },
};

export const InFormField: Story = {
  args: {
    id: 'hue',
    value: 0,
    min: -30,
    max: 30,
    step: 1,
    formatValue: (value) => `${value}°`,
  },
  render: (args) => (
    <FormField
      label="Tintverschuiving"
      htmlFor={args.id}
      description="Draait de tint van de kleurgroep, tussen -30° en 30°."
    >
      <ControlledRange key={args.value} {...args} />
    </FormField>
  ),
  parameters: {
    dsn: {
      htmlTemplate: () => `<div class="dsn-form-field">
  <label class="dsn-form-field-label" for="hue">Tintverschuiving</label>
  <p class="dsn-form-field-description" id="hue-description">Draait de tint van de kleurgroep, tussen -30° en 30°.</p>
  <div class="dsn-range-input">
    <input id="hue" class="dsn-range-input__input" type="range"
      min="-30" max="30" step="1" value="0" aria-valuetext="0°"
      aria-describedby="hue-description" />
    <span class="dsn-range-input__value" aria-hidden="true">0°</span>
  </div>
</div>`,
    },
  },
};

export const Editable: Story = {
  args: {
    editable: true,
  },
  render: (args) => (
    <FormField
      label="Intensiteit"
      htmlFor={`${args.id}-number`}
      description="Tussen 0,3 en 2."
    >
      <ControlledRange key={args.value} {...args} />
    </FormField>
  ),
};

// =============================================================================
// OVERZICHTSSTORIES
// =============================================================================

export const AllStates: Story = {
  render: () => (
    <Stack space="lg">
      <FormField label="Standaard" htmlFor="all-default">
        <ControlledRange
          id="all-default"
          value={1.2}
          min={0.3}
          max={2}
          step={0.1}
          onChange={() => {}}
        />
      </FormField>
      <FormField label="Met eenheid" htmlFor="all-unit">
        <ControlledRange
          id="all-unit"
          value={1.2}
          min={0.3}
          max={2}
          step={0.1}
          formatValue={multiplier}
          onChange={() => {}}
        />
      </FormField>
      <FormField label="Uitgeschakeld" htmlFor="all-disabled">
        <ControlledRange
          id="all-disabled"
          value={1.2}
          min={0.3}
          max={2}
          step={0.1}
          disabled
          onChange={() => {}}
        />
      </FormField>
      <FormField label="Met invulveld" htmlFor="all-editable-number">
        <ControlledRange
          id="all-editable"
          editable
          value={1.2}
          min={0.3}
          max={2}
          step={0.1}
          onChange={() => {}}
        />
      </FormField>
      <FormField
        label="Met invulveld, uitgeschakeld"
        htmlFor="all-editable-disabled-number"
      >
        <ControlledRange
          id="all-editable-disabled"
          editable
          disabled
          value={1.2}
          min={0.3}
          max={2}
          step={0.1}
          onChange={() => {}}
        />
      </FormField>
    </Stack>
  ),
};

export const RTL: Story = {
  decorators: [rtlDecorator],
  args: {
    editable: true,
  },
  render: (args) => (
    <FormField label="الشدة" htmlFor={`${args.id}-number`}>
      <ControlledRange key={args.value} {...args} />
    </FormField>
  ),
};
