import type { Meta, StoryObj } from '@storybook/react-vite';
import { TelephoneInput } from '@dsn-starter-kit/components-react';
import DocsPage from './TelephoneInput.docs.mdx';
import {
  WEINIG_TEKST,
  VEEL_TEKST,
  TEKST_AR,
  VEEL_TEKST_AR,
  rtlDecorator,
  BARE_FORM_CONTROL_A11Y,
} from './story-helpers';

const meta: Meta<typeof TelephoneInput> = {
  title: 'Components/TelephoneInput',
  component: TelephoneInput,
  parameters: {
    a11y: BARE_FORM_CONTROL_A11Y,
    docs: {
      page: DocsPage,
    },
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => {
        const cls = [
          'dsn-text-input',
          args.inlineSize && `dsn-text-input--inline-size-${args.inlineSize}`,
        ]
          .filter(Boolean)
          .join(' ');
        const attrs = [
          args.disabled && 'disabled',
          args.readOnly && 'readonly',
          args.required && 'required',
          args.invalid && 'aria-invalid="true"',
          args.placeholder && `placeholder="${args.placeholder}"`,
        ]
          .filter(Boolean)
          .join(' ');
        return `<input type="tel" inputmode="tel" class="${cls}" autocomplete="tel"${attrs ? ' ' + attrs : ''} />`;
      },
    },
  },
  argTypes: {
    placeholder: { control: 'text' },
    disabled: { control: 'boolean' },
    readOnly: { control: 'boolean' },
    invalid: { control: 'boolean' },
    required: { control: 'boolean' },
    inlineSize: {
      control: 'select',
      options: ['md', 'lg', 'xl', 'full'],
    },
  },
  args: {
    inlineSize: 'md',
    disabled: false,
    readOnly: false,
    invalid: false,
    required: false,
  },
};

export default meta;
type Story = StoryObj<typeof TelephoneInput>;

// =============================================================================
// DEFAULT
// =============================================================================

export const Default: Story = {};

// =============================================================================
// VARIANTS
// =============================================================================

export const WithValue: Story = {
  name: 'With value',
  args: { defaultValue: '06 12345678' },
};

export const International: Story = {
  name: 'International format',
  args: { defaultValue: '+31 6 12345678' },
};

export const WithPlaceholder: Story = {
  name: 'With placeholder',
  args: { placeholder: '06 12345678' },
};

export const Disabled: Story = {
  args: { disabled: true, value: '06 12345678' },
};

export const ReadOnly: Story = {
  name: 'Read-only',
  args: { readOnly: true, value: '06 12345678' },
};

export const Invalid: Story = {
  args: { invalid: true, value: 'geen nummer' },
};

export const InlineSizes: Story = {
  name: 'Inline-size variants',
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {(['md', 'lg', 'xl', 'full'] as const).map((w) => (
        <div key={w}>
          <p
            style={{
              margin: '0 0 0.25rem',
              fontWeight: 'bold',
              fontSize: '0.875rem',
            }}
          >
            {w}
          </p>
          <TelephoneInput inlineSize={w} />
        </div>
      ))}
    </div>
  ),
};

// =============================================================================
// OVERVIEW STORIES
// =============================================================================

export const AllStates: Story = {
  name: 'All states',
  render: () => (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1rem',
        maxWidth: '400px',
      }}
    >
      <div>
        <label
          style={{
            display: 'block',
            marginBottom: '0.5rem',
            fontWeight: 'bold',
          }}
        >
          Default
        </label>
        <TelephoneInput />
      </div>
      <div>
        <label
          style={{
            display: 'block',
            marginBottom: '0.5rem',
            fontWeight: 'bold',
          }}
        >
          With value
        </label>
        <TelephoneInput defaultValue="06 12345678" />
      </div>
      <div>
        <label
          style={{
            display: 'block',
            marginBottom: '0.5rem',
            fontWeight: 'bold',
          }}
        >
          Disabled
        </label>
        <TelephoneInput disabled value="06 12345678" />
      </div>
      <div>
        <label
          style={{
            display: 'block',
            marginBottom: '0.5rem',
            fontWeight: 'bold',
          }}
        >
          Read-only
        </label>
        <TelephoneInput readOnly value="06 12345678" />
      </div>
      <div>
        <label
          style={{
            display: 'block',
            marginBottom: '0.5rem',
            fontWeight: 'bold',
          }}
        >
          Invalid
        </label>
        <TelephoneInput invalid value="geen nummer" />
      </div>
    </div>
  ),
};

// =============================================================================
// TEXT VARIANTS
// =============================================================================

export const ShortText: Story = {
  name: 'Short text',
  args: { defaultValue: WEINIG_TEKST },
};

export const LongText: Story = {
  name: 'Long text',
  args: { defaultValue: VEEL_TEKST },
};

// =============================================================================
// RTL
// =============================================================================

export const RTL: Story = {
  decorators: [rtlDecorator],
  args: { defaultValue: TEKST_AR },
};

export const RTLLongText: Story = {
  name: 'RTL long text',
  decorators: [rtlDecorator],
  args: { defaultValue: VEEL_TEKST_AR },
};
