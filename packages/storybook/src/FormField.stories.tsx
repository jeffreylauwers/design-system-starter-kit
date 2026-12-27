import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  FormField,
  FormFieldLabel,
  Heading,
  TextInput,
  TextArea,
} from '@dsn-starter-kit/components-react';
import DocsPage from './FormField.docs.mdx';
import {
  TEKST,
  WEINIG_TEKST,
  VEEL_TEKST,
  TEKST_AR,
  VEEL_TEKST_AR,
  rtlDecorator,
} from './story-helpers';

const meta: Meta<typeof FormField> = {
  title: 'Components/FormField',
  component: FormField,
  parameters: {
    docs: {
      page: DocsPage,
    },
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => {
        const cls = ['dsn-form-field', args.error && 'dsn-form-field--invalid']
          .filter(Boolean)
          .join(' ');
        const id = args.htmlFor || 'field';
        const suffix = args.labelSuffix
          ? `<span class="dsn-form-field-label-suffix">${args.labelSuffix}</span>`
          : '';
        // The extra texts get an id and are linked to the control through
        // aria-describedby, in the same order as they appear visually.
        const describedBy = [
          args.description && `${id}-description`,
          args.error && `${id}-error`,
          args.status && `${id}-status`,
        ]
          .filter(Boolean)
          .join(' ');
        let html = `<div class="${cls}">\n`;
        html += `  <label class="dsn-form-field-label" for="${id}">${args.label ?? 'Label'}${suffix}</label>\n`;
        if (args.description)
          html += `  <p class="dsn-form-field-description" id="${id}-description">${args.description}</p>\n`;
        if (args.error)
          html += `  <p class="dsn-form-field-error-message" id="${id}-error"><!-- exclamation-circle icon -->${args.error}</p>\n`;
        html += `  <input\n    type="text"\n    class="dsn-text-input"\n    id="${id}"${args.error ? '\n    aria-invalid="true"' : ''}${describedBy ? `\n    aria-describedby="${describedBy}"` : ''}\n  />\n`;
        if (args.status) {
          const variantCls =
            args.statusVariant && args.statusVariant !== 'default'
              ? ` dsn-form-field-status--${args.statusVariant}`
              : '';
          html += `  <p class="dsn-form-field-status${variantCls}" id="${id}-status">${args.status}</p>\n`;
        }
        html += `</div>`;
        return html;
      },
    },
  },
  argTypes: {
    label: { control: 'text' },
    labelSuffix: { control: 'text' },
    htmlFor: { control: 'text' },
    description: { control: 'text' },
    error: { control: 'text' },
    status: { control: 'text' },
    statusVariant: {
      control: 'select',
      options: ['default', 'positive', 'warning'],
    },
    statusLive: { control: 'boolean' },
  },
  args: {
    label: TEKST,
    htmlFor: 'demo-field',
  },
};

export default meta;
type Story = StoryObj<typeof FormField>;

// =============================================================================
// DEFAULT
// =============================================================================

export const Default: Story = {
  args: {
    label: TEKST,
    htmlFor: 'input-1',
  },
  render: (args) => (
    <FormField {...args}>
      <TextInput id="input-1" />
    </FormField>
  ),
};

// =============================================================================
// VARIANTS
// =============================================================================

export const WithDescription: Story = {
  args: {
    description: 'Tekst',
  },

  name: 'With description',

  render: (args) => (
    <FormField {...args} label={TEKST} htmlFor="input-desc" description={TEKST}>
      <TextInput id="input-desc" />
    </FormField>
  ),
};

export const WithError: Story = {
  name: 'With error',
  render: (args) => (
    <FormField {...args} label={TEKST} htmlFor="input-err" error={TEKST}>
      <TextInput id="input-err" invalid />
    </FormField>
  ),
};

export const WithStatus: Story = {
  name: 'With status',
  render: (args) => (
    <FormField {...args} label={TEKST} htmlFor="input-status" status={TEKST}>
      <TextInput id="input-status" />
    </FormField>
  ),
};

// The question is also the page heading. Composed by hand, because the `label`
// of FormField only takes a string. The heading wraps the label.
export const LabelAsHeading: Story = {
  name: 'Label as heading',
  parameters: {
    controls: { include: ['label', 'htmlFor'] },
    dsn: {
      htmlTemplate: (args: { label: string; htmlFor: string }) =>
        `<div class="dsn-form-field">
  <h1 class="dsn-heading dsn-heading--heading-1">
    <label class="dsn-form-field-label" for="${args.htmlFor}">${args.label}</label>
  </h1>
  <input type="text" class="dsn-text-input" id="${args.htmlFor}" />
</div>`,
    },
  },
  args: {
    htmlFor: 'input-heading',
  },
  render: (args) => (
    <div className="dsn-form-field">
      <Heading level={1}>
        <FormFieldLabel htmlFor={args.htmlFor}>{args.label}</FormFieldLabel>
      </Heading>
      <TextInput id={args.htmlFor} />
    </div>
  ),
};

// =============================================================================
// OVERVIEW STORIES
// =============================================================================

export const AllStates: Story = {
  name: 'All states',
  render: () => (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>Basic</h3>
        <FormField label={TEKST} htmlFor="s1">
          <TextInput id="s1" />
        </FormField>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With description</h3>
        <FormField label={TEKST} htmlFor="s2" description={TEKST}>
          <TextInput id="s2" />
        </FormField>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With optional suffix</h3>
        <FormField label={TEKST} htmlFor="s3" labelSuffix="(niet verplicht)">
          <TextInput id="s3" />
        </FormField>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With error</h3>
        <FormField label={TEKST} htmlFor="s4" error={TEKST}>
          <TextInput id="s4" invalid />
        </FormField>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With status (positive)</h3>
        <FormField
          label={TEKST}
          htmlFor="s5"
          status={TEKST}
          statusVariant="positive"
        >
          <TextInput id="s5" />
        </FormField>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With status (warning)</h3>
        <FormField
          label={TEKST}
          htmlFor="s6"
          status={TEKST}
          statusVariant="warning"
        >
          <TextInput id="s6" />
        </FormField>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With TextArea</h3>
        <FormField label={TEKST} htmlFor="s7" description={TEKST}>
          <TextArea id="s7" rows={4} />
        </FormField>
      </div>
    </div>
  ),
};

// =============================================================================
// LIVE STATUS
// =============================================================================

export const LiveStatus: Story = {
  name: 'Live status',
  parameters: {
    docs: {
      description: {
        story:
          'Een status die tijdens het typen verandert, hoort een live region te zijn. Zet daarvoor `statusLive`. Laat het uit bij een status die niet verandert: die wordt dan dubbel voorgelezen.',
      },
    },
  },
  render: () => {
    const MAX = 50;
    const CharacterCounter = () => {
      const [waarde, setWaarde] = React.useState('');
      return (
        <FormField
          label={TEKST}
          htmlFor="live-status"
          description={TEKST}
          status={`${waarde.length} van ${MAX} tekens gebruikt`}
          statusLive
        >
          <TextArea
            id="live-status"
            rows={3}
            maxLength={MAX}
            value={waarde}
            onChange={(event) => setWaarde(event.target.value)}
          />
        </FormField>
      );
    };
    return <CharacterCounter />;
  },
};

// =============================================================================
// TEXT VARIANTS
// =============================================================================

export const ShortText: Story = {
  name: 'Short text',
  render: (args) => (
    <FormField {...args} label={WEINIG_TEKST} htmlFor="st-1">
      <TextInput id="st-1" defaultValue={WEINIG_TEKST} />
    </FormField>
  ),
};

export const LongText: Story = {
  name: 'Long text',
  render: (args) => (
    <FormField
      {...args}
      label={VEEL_TEKST}
      htmlFor="lt-1"
      description={VEEL_TEKST}
    >
      <TextInput id="lt-1" defaultValue={VEEL_TEKST} />
    </FormField>
  ),
};

// =============================================================================
// RTL
// =============================================================================

export const RTL: Story = {
  decorators: [rtlDecorator],
  render: (args) => (
    <FormField
      {...args}
      label={TEKST_AR}
      htmlFor="rtl-1"
      description={TEKST_AR}
    >
      <TextInput id="rtl-1" defaultValue={TEKST_AR} />
    </FormField>
  ),
};

export const RTLLongText: Story = {
  name: 'RTL long text',
  decorators: [rtlDecorator],
  render: (args) => (
    <FormField
      {...args}
      label={VEEL_TEKST_AR}
      htmlFor="rtl-2"
      description={VEEL_TEKST_AR}
      error={VEEL_TEKST_AR}
    >
      <TextInput id="rtl-2" defaultValue={VEEL_TEKST_AR} invalid />
    </FormField>
  ),
};
