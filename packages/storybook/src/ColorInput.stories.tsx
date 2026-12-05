import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ColorInput,
  FormField,
  Stack,
  type ColorInputProps,
} from '@dsn-starter-kit/components-react';
import DocsPage from './ColorInput.docs.mdx';
import { rtlDecorator } from './story-helpers';

const HEX = /^#[0-9a-f]{6}$/i;

/**
 * Keeps the value in state, so typing and picking work. Storybook has no
 * color library: the picker follows the text only while it is `#rrggbb`.
 * Give it `key={args.value}` to start again from the value control.
 */
function ControlledColor(props: ColorInputProps) {
  const [value, setValue] = useState(props.value);
  const [picker, setPicker] = useState(props.pickerValue);
  return (
    <ColorInput
      {...props}
      value={value}
      pickerValue={picker}
      onChange={(next) => {
        setValue(next);
        if (HEX.test(next)) setPicker(next.toLowerCase());
      }}
    />
  );
}

function colorHtml(args: ColorInputProps) {
  const disabled = args.disabled ? ' disabled' : '';
  const invalid = args.invalid ? ' aria-invalid="true"' : '';
  return `<label class="dsn-form-field-label" for="${args.id}">Basiskleur</label>
<div class="dsn-color-input">
  <label for="${args.id}-picker" class="dsn-visually-hidden">${args.pickerLabel}</label>
  <input id="${args.id}-picker" type="color" class="dsn-color-input__picker"
    value="${args.pickerValue}"${disabled} />
  <input id="${args.id}" type="text" class="dsn-text-input dsn-color-input__text"
    value="${args.value}" spellcheck="false" autocomplete="off"${disabled}${invalid} />
</div>`;
}

const meta: Meta<typeof ColorInput> = {
  title: 'Components/ColorInput',
  component: ColorInput,
  parameters: {
    docs: { page: DocsPage },
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => colorHtml(args),
    },
  },
  argTypes: {
    value: { control: 'text' },
    pickerValue: { control: 'color' },
    pickerLabel: { control: 'text' },
    invalid: { control: 'boolean' },
    disabled: { control: 'boolean' },
    id: { control: false },
    onChange: { control: false },
    onPick: { control: false },
  },
  args: {
    id: 'accent',
    value: '#0057b0',
    pickerValue: '#0057b0',
    pickerLabel: 'Kleurkiezer voor accent-1',
    invalid: false,
    disabled: false,
  },
  render: (args) => (
    <FormField label="Basiskleur" htmlFor={args.id}>
      <ControlledColor key={args.value} {...args} />
    </FormField>
  ),
};

export default meta;
type Story = StoryObj<typeof ColorInput>;

// =============================================================================
// DEFAULT
// =============================================================================

export const Default: Story = {};

// =============================================================================
// VARIANTEN
// =============================================================================

export const Oklch: Story = {
  args: {
    value: 'oklch(0.468 0.164 255.8)',
  },
};

export const Invalid: Story = {
  args: {
    value: 'oklch(0.4',
    invalid: true,
  },
  render: (args) => (
    <FormField
      label="Basiskleur"
      htmlFor={args.id}
      error="Dit is geen kleur. Gebruik bijvoorbeeld #0057b0 of oklch(0.47 0.16 256)."
    >
      <ControlledColor key={args.value} {...args} />
    </FormField>
  ),
  parameters: {
    dsn: {
      htmlTemplate: () => `<div class="dsn-form-field dsn-form-field--invalid">
  <label class="dsn-form-field-label" for="accent">Basiskleur</label>
  <p class="dsn-form-field-error-message" id="accent-error">Dit is geen kleur. Gebruik bijvoorbeeld #0057b0 of oklch(0.47 0.16 256).</p>
  <div class="dsn-color-input">
    <label for="accent-picker" class="dsn-visually-hidden">Kleurkiezer voor accent-1</label>
    <input id="accent-picker" type="color" class="dsn-color-input__picker" value="#0057b0" />
    <input id="accent" type="text" class="dsn-text-input dsn-color-input__text"
      value="oklch(0.4" spellcheck="false" autocomplete="off"
      aria-invalid="true" aria-describedby="accent-error" />
  </div>
</div>`,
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
    value: 'oklch(0.468 0.164 255.8)',
  },
  render: (args) => (
    <FormField
      label="Basiskleur"
      htmlFor={args.id}
      description="Elke CSS-kleur, bijvoorbeeld #0057b0 of oklch(0.47 0.16 256)."
    >
      <ControlledColor key={args.value} {...args} />
    </FormField>
  ),
  parameters: {
    dsn: {
      htmlTemplate: () => `<div class="dsn-form-field">
  <label class="dsn-form-field-label" for="accent">Basiskleur</label>
  <p class="dsn-form-field-description" id="accent-description">Elke CSS-kleur, bijvoorbeeld #0057b0 of oklch(0.47 0.16 256).</p>
  <div class="dsn-color-input">
    <label for="accent-picker" class="dsn-visually-hidden">Kleurkiezer voor accent-1</label>
    <input id="accent-picker" type="color" class="dsn-color-input__picker" value="#0057b0" />
    <input id="accent" type="text" class="dsn-text-input dsn-color-input__text"
      value="oklch(0.468 0.164 255.8)" spellcheck="false" autocomplete="off"
      aria-describedby="accent-description" />
  </div>
</div>`,
    },
  },
};

// =============================================================================
// OVERZICHTSSTORIES
// =============================================================================

export const AllStates: Story = {
  render: () => (
    <Stack space="lg">
      <FormField label="Standaard" htmlFor="all-default">
        <ControlledColor
          id="all-default"
          value="#0057b0"
          pickerValue="#0057b0"
          pickerLabel="Kleurkiezer, standaard"
          onChange={() => {}}
        />
      </FormField>
      <FormField label="In oklch()" htmlFor="all-oklch">
        <ControlledColor
          id="all-oklch"
          value="oklch(0.468 0.164 255.8)"
          pickerValue="#0057b0"
          pickerLabel="Kleurkiezer, in oklch()"
          onChange={() => {}}
        />
      </FormField>
      <FormField
        label="Ongeldig"
        htmlFor="all-invalid"
        error="Dit is geen kleur."
      >
        <ControlledColor
          id="all-invalid"
          value="oklch(0.4"
          pickerValue="#0057b0"
          pickerLabel="Kleurkiezer, ongeldig"
          invalid
          onChange={() => {}}
        />
      </FormField>
      <FormField label="Uitgeschakeld" htmlFor="all-disabled">
        <ControlledColor
          id="all-disabled"
          value="#0057b0"
          pickerValue="#0057b0"
          pickerLabel="Kleurkiezer, uitgeschakeld"
          disabled
          onChange={() => {}}
        />
      </FormField>
    </Stack>
  ),
};

export const RTL: Story = {
  decorators: [rtlDecorator],
  args: {
    pickerLabel: 'منتقي الألوان',
  },
  render: (args) => (
    <FormField label="اللون الأساسي" htmlFor={args.id}>
      <ControlledColor key={args.value} {...args} />
    </FormField>
  ),
};
