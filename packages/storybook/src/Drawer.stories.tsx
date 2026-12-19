import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  Drawer,
  DrawerHeader,
  DrawerHeading,
  DrawerBody,
  DrawerFooter,
  ActionGroup,
  Button,
  Paragraph,
} from '@dsn-starter-kit/components-react';
import {
  TEKST,
  VEEL_TEKST,
  TEKST_AR,
  VEEL_TEKST_AR,
  rtlDecorator,
} from './story-helpers';

const meta: Meta<typeof Drawer> = {
  title: 'Components/Drawer',
  component: Drawer,
  parameters: {
    dsn: {
      htmlTemplate: () => {
        return `<button type="button" class="dsn-button dsn-button--default dsn-button--size-default" aria-expanded="false" commandfor="drawer" command="show-modal">
  <span class="dsn-button__label">Zijpaneel openen</span>
</button>
<dialog id="drawer" class="dsn-drawer dsn-drawer--side-right" tabindex="-1" aria-labelledby="drawer-title">
  <div class="dsn-drawer__header">
    <h2 class="dsn-drawer__heading" id="drawer-title" tabindex="-1" autofocus>Zijpaneel titel</h2>
    <button type="button" class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only" commandfor="drawer" command="close">
      <svg class="dsn-icon" aria-hidden="true"><!-- x --></svg>
      <span class="dsn-button__label">Sluiten</span>
    </button>
  </div>
  <div class="dsn-drawer__body">
    <p class="dsn-paragraph">${TEKST}</p>
  </div>
  <div class="dsn-drawer__footer">
    <ul class="dsn-action-group" aria-label="Acties">
      <li class="dsn-action-group__item">
        <button type="button" class="dsn-button dsn-button--strong dsn-button--size-default" commandfor="drawer" command="close">
          <span class="dsn-button__label">Toepassen</span>
        </button>
      </li>
      <li class="dsn-action-group__item">
        <button type="button" class="dsn-button dsn-button--default dsn-button--size-default" commandfor="drawer" command="close">
          <span class="dsn-button__label">Annuleren</span>
        </button>
      </li>
    </ul>
  </div>
</dialog>`;
      },
    },
  },
  argTypes: {
    isOpen: { control: false },
    onClose: { control: false },
    children: { control: false },
    modal: {
      control: 'boolean',
      description:
        'Modaal (`true`): achtergrond geblokkeerd via `.showModal()`. Non-modaal (`false`): achtergrond blijft interactief.',
    },
    side: {
      control: 'radio',
      options: ['right', 'left'],
      description: 'De kant van de viewport vanwaar het zijpaneel inschuift.',
    },
  },
};

export default meta;
type Story = StoryObj<typeof Drawer>;

/**
 * HTML example for the non-modal variant: `<dialog popover="manual">`,
 * opened with `popovertarget`. A manual popover does not close on Escape and
 * does not return focus on close, so a short script handles those two.
 */
const nonModalHtmlTemplate =
  () => `<button type="button" id="drawer-non-modal-trigger" class="dsn-button dsn-button--default dsn-button--size-default" popovertarget="drawer-non-modal">
  <span class="dsn-button__label">Non-modal zijpaneel openen</span>
</button>
<dialog id="drawer-non-modal" class="dsn-drawer dsn-drawer--side-right" popover="manual" tabindex="-1" aria-labelledby="drawer-non-modal-title">
  <div class="dsn-drawer__header">
    <h2 class="dsn-drawer__heading" id="drawer-non-modal-title" tabindex="-1" autofocus>Filteropties</h2>
    <button type="button" class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only" popovertarget="drawer-non-modal" popovertargetaction="hide">
      <svg class="dsn-icon" aria-hidden="true"><!-- x --></svg>
      <span class="dsn-button__label">Sluiten</span>
    </button>
  </div>
  <div class="dsn-drawer__body">
    <p class="dsn-paragraph">De achtergrondpagina blijft interactief.</p>
  </div>
</dialog>
<script>
  // popover="manual" does not close on Escape and does not return focus on close.
  const drawer = document.getElementById('drawer-non-modal');
  const trigger = document.getElementById('drawer-non-modal-trigger');
  drawer.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') drawer.hidePopover();
  });
  drawer.addEventListener('beforetoggle', (event) => {
    if (event.newState === 'closed' && drawer.contains(document.activeElement)) {
      trigger.focus();
    }
  });
</script>`;

// =============================================================================
// Helper: trigger + drawer wrapper
// =============================================================================

function DrawerWithTrigger({
  triggerLabel = 'Zijpaneel openen',
  modal = true,
  side = 'right' as const,
  children,
}: {
  triggerLabel?: string;
  modal?: boolean;
  side?: 'right' | 'left';
  children: (close: () => void) => React.ReactNode;
}) {
  const [isOpen, setIsOpen] = React.useState(false);
  // Through triggerRef the Drawer keeps aria-expanded on the button in sync
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  return (
    <>
      <Button
        ref={triggerRef}
        variant="default"
        onClick={() => setIsOpen(true)}
      >
        {triggerLabel}
      </Button>
      <Drawer
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        modal={modal}
        side={side}
        triggerRef={triggerRef}
      >
        {children(() => setIsOpen(false))}
      </Drawer>
    </>
  );
}

// =============================================================================
// DEFAULT (modal, side-right)
// =============================================================================

export const Default: Story = {
  args: {
    modal: true,
    side: 'right',
  },
  render: (args) => (
    <DrawerWithTrigger modal={args.modal} side={args.side}>
      {(close) => (
        <>
          <DrawerHeader>
            <DrawerHeading>Zijpaneel titel</DrawerHeading>
          </DrawerHeader>
          <DrawerBody>
            <Paragraph>{TEKST}</Paragraph>
          </DrawerBody>
          <DrawerFooter>
            <ActionGroup>
              <Button variant="strong" onClick={close}>
                Toepassen
              </Button>
              <Button variant="default" onClick={close}>
                Annuleren
              </Button>
            </ActionGroup>
          </DrawerFooter>
        </>
      )}
    </DrawerWithTrigger>
  ),
};

// =============================================================================
// NON-MODAL
// =============================================================================

export const NonModal: Story = {
  name: 'Non-modal (achtergrond interactief)',
  parameters: { dsn: { htmlTemplate: nonModalHtmlTemplate } },
  render: () => (
    <DrawerWithTrigger triggerLabel="Non-modal zijpaneel openen" modal={false}>
      {(close) => (
        <>
          <DrawerHeader>
            <DrawerHeading>Filteropties</DrawerHeading>
          </DrawerHeader>
          <DrawerBody>
            <Paragraph>
              De achtergrondpagina blijft interactief. Gebruik dit voor
              filtervensters waarbij de gebruiker de resultaten live wil
              bijwerken.
            </Paragraph>
          </DrawerBody>
          <DrawerFooter>
            <ActionGroup>
              <Button variant="strong" onClick={close}>
                Filters toepassen
              </Button>
              <Button variant="default" onClick={close}>
                Wissen
              </Button>
            </ActionGroup>
          </DrawerFooter>
        </>
      )}
    </DrawerWithTrigger>
  ),
};

/**
 * The situation in which a panel opened with `.show()` used to break: a
 * sticky bar with a high z-index, and the Drawer inside an ancestor with
 * `transform`. That ancestor creates its own stacking context and a new
 * containing block for `position: fixed`. In the top layer
 * (`popover="manual"`) neither has any effect any more: the panel lies over
 * the bar and fills the whole viewport height.
 */
export const NonModalOverStickyContent: Story = {
  name: 'Non-modal over sticky content',
  parameters: { dsn: { htmlTemplate: nonModalHtmlTemplate } },
  render: () => (
    <div style={{ minBlockSize: '150vh' }}>
      <div
        style={{
          position: 'sticky',
          insetBlockStart: 0,
          zIndex: 900,
          padding: 'var(--dsn-space-block-xl) var(--dsn-space-inline-xl)',
          background: 'var(--dsn-color-accent-1-inverse-bg-default)',
          color: 'var(--dsn-color-accent-1-inverse-color-default)',
        }}
      >
        Sticky balk (z-index 900)
      </div>
      <div
        style={{
          transform: 'translateZ(0)',
          padding: 'var(--dsn-space-block-xl) var(--dsn-space-inline-xl)',
        }}
      >
        <DrawerWithTrigger
          triggerLabel="Non-modal zijpaneel openen"
          modal={false}
        >
          {(close) => (
            <>
              <DrawerHeader>
                <DrawerHeading>Filteropties</DrawerHeading>
              </DrawerHeader>
              <DrawerBody>
                <Paragraph>
                  Dit paneel staat in een voorouder met transform, onder een
                  sticky balk met z-index 900, en ligt er toch overheen.
                </Paragraph>
              </DrawerBody>
              <DrawerFooter>
                <ActionGroup>
                  <Button variant="strong" onClick={close}>
                    Filters toepassen
                  </Button>
                </ActionGroup>
              </DrawerFooter>
            </>
          )}
        </DrawerWithTrigger>
      </div>
    </div>
  ),
};

// =============================================================================
// SIDE LEFT
// =============================================================================

export const SideLeft: Story = {
  name: 'Side: Left',
  render: () => (
    <DrawerWithTrigger triggerLabel="Zijpaneel links openen" side="left">
      {(close) => (
        <>
          <DrawerHeader>
            <DrawerHeading>Navigatie</DrawerHeading>
          </DrawerHeader>
          <DrawerBody>
            <Paragraph>{TEKST}</Paragraph>
          </DrawerBody>
          <DrawerFooter>
            <ActionGroup>
              <Button variant="default" onClick={close}>
                Sluiten
              </Button>
            </ActionGroup>
          </DrawerFooter>
        </>
      )}
    </DrawerWithTrigger>
  ),
};

// =============================================================================
// WITH LONG CONTENT
// =============================================================================

export const WithLongContent: Story = {
  name: 'With long content (scrollable body)',
  render: () => (
    <DrawerWithTrigger triggerLabel="Uitgebreid zijpaneel openen">
      {(close) => (
        <>
          <DrawerHeader>
            <DrawerHeading>Uitgebreide informatie</DrawerHeading>
          </DrawerHeader>
          <DrawerBody>
            <Paragraph>{VEEL_TEKST}</Paragraph>
            <Paragraph>{VEEL_TEKST}</Paragraph>
            <Paragraph>{VEEL_TEKST}</Paragraph>
            <Paragraph>{VEEL_TEKST}</Paragraph>
            <Paragraph>{VEEL_TEKST}</Paragraph>
          </DrawerBody>
          <DrawerFooter>
            <ActionGroup>
              <Button variant="strong" onClick={close}>
                Toepassen
              </Button>
              <Button variant="default" onClick={close}>
                Annuleren
              </Button>
            </ActionGroup>
          </DrawerFooter>
        </>
      )}
    </DrawerWithTrigger>
  ),
};

// =============================================================================
// SHORT TEXT
// =============================================================================

export const ShortText: Story = {
  name: 'Short text',
  render: () => (
    <DrawerWithTrigger triggerLabel="A">
      {(close) => (
        <>
          <DrawerHeader>
            <DrawerHeading>A</DrawerHeading>
          </DrawerHeader>
          <DrawerBody>
            <Paragraph>A</Paragraph>
          </DrawerBody>
          <DrawerFooter>
            <ActionGroup>
              <Button variant="strong" onClick={close}>
                A
              </Button>
            </ActionGroup>
          </DrawerFooter>
        </>
      )}
    </DrawerWithTrigger>
  ),
};

// =============================================================================
// RTL
// =============================================================================

export const RTL: Story = {
  decorators: [rtlDecorator],
  render: () => (
    <div dir="rtl" lang="ar">
      <DrawerWithTrigger triggerLabel={TEKST_AR}>
        {(close) => (
          <>
            <DrawerHeader>
              <DrawerHeading>{TEKST_AR}</DrawerHeading>
            </DrawerHeader>
            <DrawerBody>
              <Paragraph>{TEKST_AR}</Paragraph>
            </DrawerBody>
            <DrawerFooter>
              <ActionGroup>
                <Button variant="strong" onClick={close}>
                  {TEKST_AR}
                </Button>
              </ActionGroup>
            </DrawerFooter>
          </>
        )}
      </DrawerWithTrigger>
    </div>
  ),
};

export const RTLLongText: Story = {
  name: 'RTL long text',
  decorators: [rtlDecorator],
  render: () => (
    <div dir="rtl" lang="ar">
      <DrawerWithTrigger triggerLabel={TEKST_AR}>
        {(close) => (
          <>
            <DrawerHeader>
              <DrawerHeading>{TEKST_AR}</DrawerHeading>
            </DrawerHeader>
            <DrawerBody>
              <Paragraph>{VEEL_TEKST_AR}</Paragraph>
              <Paragraph>{VEEL_TEKST_AR}</Paragraph>
              <Paragraph>{VEEL_TEKST_AR}</Paragraph>
            </DrawerBody>
            <DrawerFooter>
              <ActionGroup>
                <Button variant="strong" onClick={close}>
                  {TEKST_AR}
                </Button>
              </ActionGroup>
            </DrawerFooter>
          </>
        )}
      </DrawerWithTrigger>
    </div>
  ),
};
