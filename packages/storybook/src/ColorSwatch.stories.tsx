import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Button,
  ColorSwatch,
  type ColorSwatchProps,
} from '@dsn-starter-kit/components-react';
import DocsPage from './ColorSwatch.docs.mdx';
import {
  WEINIG_TEKST,
  VEEL_TEKST,
  TEKST_AR,
  VEEL_TEKST_AR,
  rtlDecorator,
} from './story-helpers';

const COLOR = '#2f3a8c';

const formatRatio = (ratio: number) =>
  new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 }).format(ratio);

/** The HTML/CSS equivalent of the React swatch, for the HTML tab. */
function swatchHtml({
  color = COLOR,
  compact,
  size,
  name = '',
  value = '',
  contrast,
  note,
  actionLabel = 'kopieer',
}: Partial<ColorSwatchProps>): string {
  const style = `style="--dsn-color-swatch-color: ${color}"`;
  if (compact) {
    const sizeClass = size === 'small' ? ' dsn-color-swatch--size-small' : '';
    return `<span class="dsn-color-swatch dsn-color-swatch--compact${sizeClass}" ${style} aria-hidden="true"></span>`;
  }
  const pass = contrast ? contrast.ratio >= contrast.required : true;
  const contrastText = contrast
    ? `, contrast ${formatRatio(contrast.ratio)}:1, haalt ${formatRatio(contrast.required)}:1${pass ? '' : ' niet'}`
    : '';
  const contrastMarkup = contrast
    ? `
  <span class="dsn-color-swatch__contrast${pass ? '' : ' dsn-color-swatch__contrast--fail'}" aria-hidden="true">
    <svg class="dsn-icon dsn-icon--sm" aria-hidden="true"><!-- ${pass ? 'check' : 'alert-triangle'} --></svg>${formatRatio(contrast.ratio)}:1
  </span>`
    : '';
  const noteMarkup = note
    ? `
  <span class="dsn-color-swatch__note" aria-hidden="true">${note}</span>`
    : '';
  return `<button type="button" class="dsn-color-swatch" ${style}>
  <span class="dsn-visually-hidden">${name}: ${value}${contrastText}${note ? `, ${note}` : ''}, ${actionLabel}</span>
  <span class="dsn-color-swatch__chip" aria-hidden="true"></span>
  <span class="dsn-color-swatch__name" aria-hidden="true">${name}</span>
  <span class="dsn-color-swatch__value" aria-hidden="true">${value}</span>${contrastMarkup}${noteMarkup}
</button>`;
}

const meta: Meta<typeof ColorSwatch> = {
  title: 'Components/ColorSwatch',
  component: ColorSwatch,
  parameters: {
    docs: {
      page: DocsPage,
    },
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => swatchHtml(args),
    },
  },
  argTypes: {
    color: { control: 'color' },
    compact: { control: 'boolean' },
    size: { control: 'inline-radio', options: ['small', 'default'] },
    name: { control: 'text' },
    value: { control: 'text' },
    contrast: { control: 'object' },
    note: { control: 'text' },
    actionLabel: { control: 'text' },
    onClick: { action: 'clicked' },
  },
  args: {
    color: COLOR,
    name: 'color-default',
    value: COLOR,
  },
  // A swatch sits in a list of swatches; give it the width of one column,
  // unless the story lays out several elements itself (parameters.wide).
  decorators: [
    (Story, context) =>
      context.parameters.wide ? (
        <Story />
      ) : (
        <div style={{ maxInlineSize: '10rem' }}>
          <Story />
        </div>
      ),
  ],
};

export default meta;
type Story = StoryObj<typeof ColorSwatch>;

// =============================================================================
// DEFAULT
// =============================================================================

export const Default: Story = {};

export const WithContrast: Story = {
  args: {
    contrast: { ratio: 7.82, required: 4.5, apca: 85 },
  },
};

export const FailingContrast: Story = {
  args: {
    color: '#8a94d6',
    name: 'color-subtle',
    value: '#8a94d6',
    contrast: { ratio: 3.1, required: 4.5 },
  },
};

export const WithNote: Story = {
  args: {
    name: 'color-subtle',
    note: 'gelijk aan color-default',
  },
};

// =============================================================================
// COMPACT
// =============================================================================

export const Compact: Story = {
  args: { compact: true },
};

export const CompactSmall: Story = {
  args: { compact: true, size: 'small' },
};

const rowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--dsn-space-inline-sm)',
};

const rowHtml = (size: 'small' | 'default') =>
  `<div style="display: flex; align-items: center; gap: var(--dsn-space-inline-sm);">
  ${swatchHtml({ compact: true, size })}
  <button type="button" class="dsn-button dsn-button--default dsn-button--size-${size}">
    <span class="dsn-button__label">Gebruik ${COLOR}</span>
  </button>
</div>`;

// The compact swatch is decorative: the button next to it names the color.
// Per size it is as high as the button, so the two line up.
export const CompactWithButton: Story = {
  name: 'Compact with button',
  parameters: {
    wide: true,
    dsn: {
      htmlTemplate: () => `${rowHtml('small')}\n${rowHtml('default')}`,
    },
  },
  render: () => (
    <div
      style={{
        display: 'grid',
        gap: 'var(--dsn-space-block-md)',
        justifyItems: 'start',
      }}
    >
      {(['small', 'default'] as const).map((size) => (
        <div key={size} style={rowStyle}>
          <ColorSwatch color={COLOR} compact size={size} />
          <Button variant="default" size={size}>
            Gebruik {COLOR}
          </Button>
        </div>
      ))}
    </div>
  ),
};

// =============================================================================
// OVERVIEW
// =============================================================================

export const AllVariants: Story = {
  name: 'All variants',
  parameters: { wide: true },
  render: () => (
    <ul
      role="list"
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(10rem, 1fr))',
        gap: 'var(--dsn-space-inline-sm)',
        margin: 0,
        padding: 0,
        listStyle: 'none',
      }}
    >
      <li style={{ display: 'grid' }}>
        <ColorSwatch color={COLOR} name="color-default" value={COLOR} />
      </li>
      <li style={{ display: 'grid' }}>
        <ColorSwatch
          color={COLOR}
          name="color-default"
          value={COLOR}
          contrast={{ ratio: 7.82, required: 4.5, apca: 85 }}
        />
      </li>
      <li style={{ display: 'grid' }}>
        <ColorSwatch
          color="#8a94d6"
          name="color-subtle"
          value="#8a94d6"
          contrast={{ ratio: 3.1, required: 4.5 }}
        />
      </li>
      <li style={{ display: 'grid' }}>
        <ColorSwatch
          color={COLOR}
          name="color-subtle"
          value={COLOR}
          note="gelijk aan color-default"
        />
      </li>
      <li>
        <ColorSwatch color={COLOR} compact size="small" />
      </li>
      <li>
        <ColorSwatch color={COLOR} compact />
      </li>
    </ul>
  ),
};

// =============================================================================
// TEXT VARIANTS
// =============================================================================

export const ShortText: Story = {
  args: { name: WEINIG_TEKST, value: WEINIG_TEKST },
};

export const LongText: Story = {
  args: { name: VEEL_TEKST, value: COLOR, note: VEEL_TEKST },
};

// =============================================================================
// RTL
// =============================================================================

export const RTL: Story = {
  decorators: [rtlDecorator],
  args: {
    name: TEKST_AR,
    contrast: { ratio: 7.82, required: 4.5 },
  },
};

export const RTLLongText: Story = {
  name: 'RTL long text',
  decorators: [rtlDecorator],
  args: { name: VEEL_TEKST_AR, note: VEEL_TEKST_AR },
};
