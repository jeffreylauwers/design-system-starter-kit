import type { Meta, StoryObj } from '@storybook/react-vite';
import { CodeBlock, Paragraph } from '@dsn-starter-kit/components-react';
import DocsPage from './CodeBlock.docs.mdx';
import {
  WEINIG_TEKST,
  VEEL_TEKST,
  TEKST_AR,
  VEEL_TEKST_AR,
  rtlDecorator,
} from './story-helpers';

const COMMAND = 'pnpm add @fontsource/fira-sans';

const MULTIPLE_LINES = [
  'pnpm add @fontsource/fira-sans',
  '',
  "import '@fontsource/fira-sans/400.css';",
  "import '@fontsource/fira-sans/700.css';",
].join('\n');

const LONG_LINE =
  'pnpm add @fontsource/fira-sans @fontsource/fira-mono @fontsource/source-serif-4 @fontsource/ibm-plex-sans @fontsource/ibm-plex-mono';

const escapeHtml = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const meta: Meta<typeof CodeBlock> = {
  title: 'Components/CodeBlock',
  component: CodeBlock,
  parameters: {
    docs: {
      page: DocsPage,
    },
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => {
        // A named block can scroll, so it becomes a focusable region.
        const region = args['aria-label']
          ? ` tabindex="0" role="region" aria-label="${args['aria-label']}"`
          : '';
        return `<pre class="dsn-code-block" dir="ltr"${region}><code>${escapeHtml(
          String(args.children ?? COMMAND)
        )}</code></pre>`;
      },
    },
  },
  argTypes: {
    children: { control: 'text' },
  },
  args: {
    children: COMMAND,
  },
};

export default meta;
type Story = StoryObj<typeof CodeBlock>;

// =============================================================================
// DEFAULT
// =============================================================================

export const Default: Story = {};

export const MultipleLines: Story = {
  args: { children: MULTIPLE_LINES },
};

// =============================================================================
// SCROLLING
// =============================================================================

// A block that can scroll gets a name, and so becomes a focusable region.
export const LongLine: Story = {
  args: { children: LONG_LINE },
  parameters: {
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) =>
        `<p id="code-long-line-label" class="dsn-paragraph">Installeer de lettertypen</p>
<pre class="dsn-code-block" dir="ltr" tabindex="0" role="region" aria-labelledby="code-long-line-label"><code>${escapeHtml(
          String(args.children ?? LONG_LINE)
        )}</code></pre>`,
    },
  },
  render: (args) => (
    <>
      <Paragraph id="code-long-line-label">Installeer de lettertypen</Paragraph>
      <CodeBlock {...args} aria-labelledby="code-long-line-label" />
    </>
  ),
};

// =============================================================================
// TEXT VARIANTS
// =============================================================================

export const ShortText: Story = {
  args: { children: WEINIG_TEKST },
};

// Long text scrolls, so the block gets a name (WCAG 2.1.1).
export const LongText: Story = {
  args: { children: VEEL_TEKST, 'aria-label': 'Voorbeeldcode' },
};

// =============================================================================
// RTL
// =============================================================================

// The page runs right to left; the code keeps running left to right.
export const RTL: Story = {
  decorators: [rtlDecorator],
  args: { children: `const label = '${TEKST_AR}';` },
};

export const RTLLongText: Story = {
  name: 'RTL long text',
  decorators: [rtlDecorator],
  args: {
    children: `const label = '${VEEL_TEKST_AR}';`,
    'aria-label': 'Voorbeeldcode',
  },
};
