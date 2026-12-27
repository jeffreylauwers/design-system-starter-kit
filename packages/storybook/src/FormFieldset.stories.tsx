import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  FormFieldset,
  FormFieldLegend,
  Heading,
  CheckboxGroup,
  CheckboxOption,
  RadioGroup,
  RadioOption,
} from '@dsn-starter-kit/components-react';
import DocsPage from './FormFieldset.docs.mdx';
import {
  TEKST,
  WEINIG_TEKST,
  VEEL_TEKST,
  TEKST_AR,
  VEEL_TEKST_AR,
  rtlDecorator,
} from './story-helpers';

const meta: Meta<typeof FormFieldset> = {
  title: 'Components/FormFieldset',
  component: FormFieldset,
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
        const suffix = args.legendSuffix
          ? `<span class="dsn-form-field-label-suffix">${args.legendSuffix}</span>`
          : '';
        // For a group the link hangs on the fieldset itself: there is no
        // single control to hang it on.
        const describedBy = [
          args.description && 'group-description',
          args.error && 'group-error',
          args.status && 'group-status',
        ]
          .filter(Boolean)
          .join(' ');
        let html = `<fieldset class="${cls}"${describedBy ? ` aria-describedby="${describedBy}"` : ''}>\n`;
        html += `  <legend class="dsn-form-field-label">${args.legend ?? 'Legenda'}${suffix}</legend>\n`;
        if (args.description)
          html += `  <p class="dsn-form-field-description" id="group-description">${args.description}</p>\n`;
        if (args.error)
          html += `  <p class="dsn-form-field-error-message" id="group-error"><svg class="dsn-icon" aria-hidden="true"><!-- exclamation-circle --></svg>${args.error}</p>\n`;
        const option = (
          value: string
        ) => `    <label class="dsn-checkbox-option">
      <div class="dsn-checkbox">
        <input type="checkbox" class="dsn-checkbox__input" value="${value}" />
        <span class="dsn-checkbox__control" aria-hidden="true">
          <svg class="dsn-icon dsn-checkbox__icon" aria-hidden="true"><!-- check --></svg>
        </span>
      </div>
      <span class="dsn-option-label">Tekst</span>
    </label>`;
        html += `  <div class="dsn-checkbox-group">\n${[option('1'), option('2'), option('3')].join('\n')}\n  </div>\n`;
        if (args.status) {
          const variantCls =
            args.statusVariant && args.statusVariant !== 'default'
              ? ` dsn-form-field-status--${args.statusVariant}`
              : '';
          html += `  <p class="dsn-form-field-status${variantCls}" id="group-status">${args.status}</p>\n`;
        }
        html += `</fieldset>`;
        return html;
      },
    },
  },
  argTypes: {
    legend: { control: 'text' },
    legendSuffix: { control: 'text' },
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
    legend: TEKST,
  },
};

export default meta;
type Story = StoryObj<typeof FormFieldset>;

// =============================================================================
// DEFAULT
// =============================================================================

export const Default: Story = {
  render: (args) => (
    <FormFieldset {...args}>
      <CheckboxGroup>
        <CheckboxOption label={TEKST} value="1" />
        <CheckboxOption label={TEKST} value="2" />
        <CheckboxOption label={TEKST} value="3" />
      </CheckboxGroup>
    </FormFieldset>
  ),
};

// =============================================================================
// VARIANTS
// =============================================================================

export const WithDescription: Story = {
  name: 'With description',
  render: (args) => (
    <FormFieldset {...args} legend={TEKST} description={TEKST}>
      <CheckboxGroup>
        <CheckboxOption label={TEKST} value="1" />
        <CheckboxOption label={TEKST} value="2" />
        <CheckboxOption label={TEKST} value="3" />
      </CheckboxGroup>
    </FormFieldset>
  ),
};

export const WithError: Story = {
  name: 'With error (invalid)',
  render: (args) => (
    <FormFieldset {...args} legend={TEKST} error={TEKST}>
      <CheckboxGroup>
        <CheckboxOption label={TEKST} value="1" />
        <CheckboxOption label={TEKST} value="2" />
        <CheckboxOption label={TEKST} value="3" />
      </CheckboxGroup>
    </FormFieldset>
  ),
};

export const WithRadioGroup: Story = {
  name: 'With RadioGroup',
  render: (args) => (
    <FormFieldset {...args} legend={TEKST}>
      <RadioGroup>
        <RadioOption name="opts" label={TEKST} value="1" />
        <RadioOption name="opts" label={TEKST} value="2" />
        <RadioOption name="opts" label={TEKST} value="3" />
      </RadioGroup>
    </FormFieldset>
  ),
};

// The question is also the page heading. Composed by hand, because the `legend`
// of FormFieldset only takes a string. The heading sits inside the legend.
export const LegendAsHeading: Story = {
  name: 'Legend as heading',
  parameters: {
    controls: { include: ['legend'] },
    dsn: {
      htmlTemplate: (args: { legend: string }) => {
        const option = (value: string) => `    <label class="dsn-radio-option">
      <div class="dsn-radio">
        <input type="radio" class="dsn-radio__input" name="legend-heading" value="${value}" />
        <span class="dsn-radio__control" aria-hidden="true">
          <span class="dsn-radio__inner-circle"></span>
        </span>
      </div>
      <span class="dsn-option-label">Tekst</span>
    </label>`;
        return `<fieldset class="dsn-form-field">
  <legend class="dsn-form-field-label">
    <h1 class="dsn-heading dsn-heading--heading-1">${args.legend}</h1>
  </legend>
  <div class="dsn-radio-group">
${[option('1'), option('2'), option('3')].join('\n')}
  </div>
</fieldset>`;
      },
    },
  },
  render: (args) => (
    <fieldset className="dsn-form-field">
      <FormFieldLegend>
        <Heading level={1}>{args.legend}</Heading>
      </FormFieldLegend>
      <RadioGroup>
        <RadioOption name="legend-heading" label={TEKST} value="1" />
        <RadioOption name="legend-heading" label={TEKST} value="2" />
        <RadioOption name="legend-heading" label={TEKST} value="3" />
      </RadioGroup>
    </fieldset>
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
        <FormFieldset legend={TEKST}>
          <CheckboxGroup>
            <CheckboxOption label={TEKST} value="1" />
            <CheckboxOption label={TEKST} value="2" />
          </CheckboxGroup>
        </FormFieldset>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With description</h3>
        <FormFieldset legend={TEKST} description={TEKST}>
          <CheckboxGroup>
            <CheckboxOption label={TEKST} value="1" />
            <CheckboxOption label={TEKST} value="2" />
          </CheckboxGroup>
        </FormFieldset>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With optional suffix</h3>
        <FormFieldset legend={TEKST} legendSuffix="(niet verplicht)">
          <CheckboxGroup>
            <CheckboxOption label={TEKST} value="1" />
            <CheckboxOption label={TEKST} value="2" />
          </CheckboxGroup>
        </FormFieldset>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With error</h3>
        <FormFieldset legend={TEKST} error={TEKST}>
          <CheckboxGroup>
            <CheckboxOption label={TEKST} value="1" />
            <CheckboxOption label={TEKST} value="2" />
          </CheckboxGroup>
        </FormFieldset>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>With status (positive)</h3>
        <FormFieldset legend={TEKST} status={TEKST} statusVariant="positive">
          <CheckboxGroup>
            <CheckboxOption label={TEKST} value="1" defaultChecked />
            <CheckboxOption label={TEKST} value="2" defaultChecked />
          </CheckboxGroup>
        </FormFieldset>
      </div>
      <div>
        <h3 style={{ marginBlockEnd: '0.5rem' }}>RadioGroup</h3>
        <FormFieldset legend={TEKST} legendSuffix="(verplicht)">
          <RadioGroup>
            <RadioOption name="r1" label={TEKST} value="1" />
            <RadioOption name="r1" label={TEKST} value="2" />
            <RadioOption name="r1" label={TEKST} value="3" />
          </RadioGroup>
        </FormFieldset>
      </div>
    </div>
  ),
};

// =============================================================================
// TEXT VARIANTS
// =============================================================================

export const ShortText: Story = {
  name: 'Short text',
  render: (args) => (
    <FormFieldset {...args} legend={WEINIG_TEKST}>
      <CheckboxGroup>
        <CheckboxOption label={WEINIG_TEKST} value="1" />
        <CheckboxOption label={WEINIG_TEKST} value="2" />
      </CheckboxGroup>
    </FormFieldset>
  ),
};

export const LongText: Story = {
  name: 'Long text',
  render: (args) => (
    <FormFieldset {...args} legend={VEEL_TEKST} description={VEEL_TEKST}>
      <CheckboxGroup>
        <CheckboxOption label={VEEL_TEKST} value="1" />
        <CheckboxOption label={VEEL_TEKST} value="2" />
      </CheckboxGroup>
    </FormFieldset>
  ),
};

// =============================================================================
// RTL
// =============================================================================

export const RTL: Story = {
  decorators: [rtlDecorator],
  render: (args) => (
    <FormFieldset {...args} legend={TEKST_AR} description={TEKST_AR}>
      <CheckboxGroup>
        <CheckboxOption label={TEKST_AR} value="1" />
        <CheckboxOption label={TEKST_AR} value="2" />
        <CheckboxOption label={TEKST_AR} value="3" />
      </CheckboxGroup>
    </FormFieldset>
  ),
};

export const RTLLongText: Story = {
  name: 'RTL long text',
  decorators: [rtlDecorator],
  render: (args) => (
    <FormFieldset
      {...args}
      legend={VEEL_TEKST_AR}
      description={VEEL_TEKST_AR}
      error={VEEL_TEKST_AR}
    >
      <CheckboxGroup>
        <CheckboxOption label={VEEL_TEKST_AR} value="1" />
        <CheckboxOption label={VEEL_TEKST_AR} value="2" />
      </CheckboxGroup>
    </FormFieldset>
  ),
};
