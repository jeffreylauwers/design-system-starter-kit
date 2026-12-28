import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  BreakoutSection,
  Heading,
  PageBody,
  Paragraph,
} from '@dsn-starter-kit/components-react';
import DocsPage from './BreakoutSection.docs.mdx';

const meta: Meta<typeof BreakoutSection> = {
  title: 'Layout Components/BreakoutSection',
  component: BreakoutSection,
  parameters: {
    layout: 'fullscreen',
    docs: { page: DocsPage },
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => {
        const as = args.as ?? 'section';
        return `<${as} class="dsn-breakout-section" style="background-color: var(--dsn-color-accent-1-bg-default); padding-block: var(--dsn-space-block-4xl);">\n  <div class="dsn-page-body__inner">\n    <h2 class="dsn-heading dsn-heading--heading-2">Uitgeslagen sectie</h2>\n    <p class="dsn-paragraph">Deze sectie breekt buiten de beperkte paginabreedte en beslaat de volledige viewportbreedte. De inhoud erin is herbeperkt via een inner wrapper.</p>\n  </div>\n</${as}>`;
      },
    },
  },
  argTypes: {
    as: {
      control: 'select',
      options: ['div', 'section', 'article', 'aside'],
    },
    children: { control: false },
  },
  args: {
    as: 'section',
  },
};

export default meta;
type Story = StoryObj<typeof BreakoutSection>;

// The section on a real page: PageBody limits the content and clips the
// overflow, the BreakoutSection breaks out of it.
function ConstrainedPage({ children }: { children: React.ReactNode }) {
  return (
    <PageBody>
      <div style={{ paddingBlock: 'var(--dsn-space-block-4xl)' }}>
        {children}
      </div>
    </PageBody>
  );
}

// =============================================================================
// DEFAULT
// =============================================================================

export const Default: Story = {
  render: (args) => (
    <ConstrainedPage>
      <Paragraph>Normale paginainhoud voor de uitgeslagen sectie.</Paragraph>
      <BreakoutSection
        {...args}
        style={{
          backgroundColor: 'var(--dsn-color-accent-1-bg-default)',
          paddingBlock: 'var(--dsn-space-block-4xl)',
        }}
      >
        <div className="dsn-page-body__inner">
          <Heading level={2}>Uitgeslagen sectie</Heading>
          <Paragraph>
            Deze sectie breekt buiten de beperkte paginabreedte en beslaat de
            volledige viewportbreedte. De inhoud erin is herbeperkt via een
            inner wrapper.
          </Paragraph>
        </div>
      </BreakoutSection>
      <Paragraph>Normale paginainhoud na de uitgeslagen sectie.</Paragraph>
    </ConstrainedPage>
  ),
};

// =============================================================================
// WITHOUT INNER CONSTRAINT
// =============================================================================

export const WithoutInnerConstraint: Story = {
  name: 'Without inner constraint',
  render: (args) => (
    <ConstrainedPage>
      <Paragraph>Normale paginainhoud voor de uitgeslagen sectie.</Paragraph>
      <BreakoutSection
        {...args}
        style={{
          backgroundColor: 'var(--dsn-color-accent-1-bg-default)',
          paddingBlock: 'var(--dsn-space-block-4xl)',
          paddingInline: 'var(--dsn-space-inline-3xl)',
        }}
      >
        <Heading level={2}>Uitgeslagen sectie zonder inner wrapper</Heading>
        <Paragraph>
          Inhoud loopt hier van rand tot rand mee, inclusief de tekst. Dit is
          passend voor visuele elementen zoals afbeeldingen of video, maar
          minder leesbaar voor lopende tekst.
        </Paragraph>
      </BreakoutSection>
      <Paragraph>Normale paginainhoud na de uitgeslagen sectie.</Paragraph>
    </ConstrainedPage>
  ),
};
