import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button, DotBadge, Icon } from '@dsn-starter-kit/components-react';
import DocsPage from './DotBadge.docs.mdx';

const meta: Meta<typeof DotBadge> = {
  title: 'Components/DotBadge',
  component: DotBadge,
  parameters: {
    docs: { page: DocsPage },
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => {
        const variant = args.variant ?? 'negative';
        const pulse = args.pulse ? ' dsn-dot-badge--pulse' : '';
        return `<span class="dsn-dot-badge dsn-dot-badge--${variant}${pulse}" aria-hidden="true"></span>`;
      },
    },
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['negative', 'positive', 'warning', 'info', 'neutral'],
    },
    pulse: { control: 'boolean' },
  },
  args: {
    variant: 'negative',
    pulse: false,
  },
};

export default meta;
type Story = StoryObj<typeof DotBadge>;

// =============================================================================
// DEFAULT
// =============================================================================

export const Default: Story = {
  decorators: [
    (Story) => (
      <div
        style={{
          position: 'relative',
          display: 'inline-block',
          padding: '0.5rem',
        }}
      >
        <Story />
      </div>
    ),
  ],
};

// =============================================================================
// VARIANTS
// =============================================================================

export const AllVariants: Story = {
  name: 'All variants',
  render: () => (
    <div
      style={{
        display: 'flex',
        gap: '2rem',
        padding: '0.5rem',
        alignItems: 'center',
      }}
    >
      {(['negative', 'positive', 'warning', 'info', 'neutral'] as const).map(
        (variant) => (
          <div
            key={variant}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.5rem',
            }}
          >
            <div
              style={{
                position: 'relative',
                display: 'inline-block',
                padding: '0.5rem',
              }}
            >
              <DotBadge variant={variant} />
            </div>
            <span
              style={{
                fontSize: '0.75rem',
                color: 'var(--dsn-color-neutral-color-default)',
              }}
            >
              {variant}
            </span>
          </div>
        )
      )}
    </div>
  ),
};

/**
 * The pulse runs 3 × 1500ms = 4500ms and then stops by itself, within the 5
 * seconds of WCAG 2.2.2. The button remounts the dots so the animation can be
 * seen again.
 */
const PulseShowcase = () => {
  const [run, setRun] = useState(0);

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '1.5rem',
        alignItems: 'flex-start',
        padding: '0.75rem',
      }}
    >
      <div style={{ display: 'flex', gap: '2rem', alignItems: 'center' }}>
        {(['negative', 'positive', 'warning', 'info', 'neutral'] as const).map(
          (variant) => (
            <div
              key={variant}
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              <div
                style={{
                  position: 'relative',
                  display: 'inline-block',
                  padding: '0.75rem',
                }}
              >
                <DotBadge key={run} variant={variant} pulse />
              </div>
              <span
                style={{
                  fontSize: '0.75rem',
                  color: 'var(--dsn-color-neutral-color-default)',
                }}
              >
                {variant}
              </span>
            </div>
          )
        )}
      </div>

      <Button
        variant="default"
        size="small"
        onClick={() => setRun((value) => value + 1)}
      >
        Animatie opnieuw afspelen
      </Button>
    </div>
  );
};

export const WithPulse: Story = {
  name: 'With pulse',
  render: () => <PulseShowcase />,
};

// =============================================================================
// OVERVIEW STORIES
// =============================================================================

export const WithButton: Story = {
  render: () => (
    <div
      style={{
        display: 'flex',
        gap: '2rem',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
      }}
    >
      {/* Icon-only button with dot */}
      <div style={{ position: 'relative', display: 'inline-flex' }}>
        <Button
          variant="subtle"
          iconOnly
          iconStart={<Icon name="mail" aria-hidden />}
        >
          Inbox
          <span className="dsn-visually-hidden">, 3 ongelezen berichten</span>
        </Button>
        <DotBadge variant="negative" />
      </div>

      {/* Icon-only button with pulsing dot */}
      <div style={{ position: 'relative', display: 'inline-flex' }}>
        <Button
          variant="subtle"
          iconOnly
          iconStart={<Icon name="bell" aria-hidden />}
        >
          Meldingen
          <span className="dsn-visually-hidden">, nieuwe meldingen</span>
        </Button>
        <DotBadge variant="negative" pulse />
      </div>

      {/* Icon-only button with positive dot */}
      <div style={{ position: 'relative', display: 'inline-flex' }}>
        <Button
          variant="subtle"
          iconOnly
          iconStart={<Icon name="circle-check" aria-hidden />}
        >
          Status
          <span className="dsn-visually-hidden">, status bijgewerkt</span>
        </Button>
        <DotBadge variant="positive" />
      </div>
    </div>
  ),
};
