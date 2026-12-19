import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { useFocusTrap } from '../utils/focusTrap';
import './Drawer.css';

// =============================================================================
// Context
// =============================================================================

interface DrawerContextValue {
  headingId: string;
  headingRef: React.MutableRefObject<HTMLHeadingElement | null>;
  onClose?: () => void;
}

const DrawerContext = React.createContext<DrawerContextValue>({
  headingId: '',
  headingRef: { current: null },
});

// =============================================================================
// Drawer (root)
// =============================================================================

export interface DrawerProps extends Omit<
  React.HTMLAttributes<HTMLDialogElement>,
  'children'
> {
  /**
   * Bepaalt of het zijpaneel getoond wordt.
   */
  isOpen: boolean;

  /**
   * Callback die wordt aangeroepen wanneer het zijpaneel sluit
   * (sluitknop, Escape-toets).
   */
  onClose?: () => void;

  /**
   * Modaal of non-modaal gedrag.
   * - `true` (standaard): opent via `.showModal()` — achtergrond geblokkeerd,
   *   focus blijft binnen het paneel, Escape sluit via `cancel`-event.
   * - `false`: `<dialog popover="manual">`, opent via `.showPopover()` —
   *   achtergrond blijft interactief en de gebruiker kan er met Tab naartoe,
   *   Escape sluit via `keydown`-listener. Het paneel staat in de top layer,
   *   dus een sticky header of een voorouder met `transform` valt er niet
   *   overheen.
   * @default true
   */
  modal?: boolean;

  /**
   * Ref naar het element dat het zijpaneel opent. Wanneer je die meegeeft,
   * houdt het zijpaneel `aria-expanded` op dat element synchroon met de
   * open-staat: `false` wanneer het paneel gesloten is, `true` wanneer het
   * open staat.
   */
  triggerRef?: React.RefObject<HTMLElement | null>;

  /**
   * De kant van de viewport vanwaar het zijpaneel inschuift.
   * @default "right"
   */
  side?: 'right' | 'left';

  /**
   * De subcomponenten van het zijpaneel:
   * `DrawerHeader`, `DrawerBody`, `DrawerFooter`
   */
  children?: React.ReactNode;
}

/**
 * Drawer component
 * Side panel that slides into the viewport from the left or right.
 *
 * Use `modal={true}` (default) for focused tasks where the background
 * must be blocked. Use `modal={false}` when the user needs the background page
 * for context.
 *
 * @example
 * ```tsx
 * <Drawer isOpen={isOpen} onClose={() => setIsOpen(false)}>
 *   <DrawerHeader>
 *     <DrawerHeading>Filteropties</DrawerHeading>
 *   </DrawerHeader>
 *   <DrawerBody>
 *     <Paragraph>Inhoud van het zijpaneel</Paragraph>
 *   </DrawerBody>
 *   <DrawerFooter>
 *     <ActionGroup>
 *       <Button variant="strong" onClick={() => setIsOpen(false)}>Toepassen</Button>
 *       <Button variant="default" onClick={() => setIsOpen(false)}>Annuleren</Button>
 *     </ActionGroup>
 *   </DrawerFooter>
 * </Drawer>
 * ```
 */
export const Drawer = React.forwardRef<HTMLDialogElement, DrawerProps>(
  (
    {
      className,
      isOpen,
      onClose,
      modal = true,
      triggerRef,
      side = 'right',
      children,
      ...props
    },
    ref
  ) => {
    const internalRef = React.useRef<HTMLDialogElement>(null);
    const dialogRef =
      (ref as React.RefObject<HTMLDialogElement>) ?? internalRef;
    const headingId = React.useId();
    const headingRef = React.useRef<HTMLHeadingElement | null>(null);

    /*
     * The non-modal variant is a popover (`popover="manual"`), not a dialog
     * opened with `.show()`. `.show()` leaves the panel in the normal
     * stacking order, where a sticky PageHeader or an ancestor with
     * `transform` can cover it; `.showPopover()` puts it in the top layer
     * without making the rest of the page inert.
     *
     * A popover sets no `open` attribute, so we track that state ourselves.
     * And unlike `dialog.close()`, `hidePopover()` does not restore focus
     * here: it stays on a hidden element. So on open we remember where
     * focus was, and put it back there on close.
     */
    const popoverShownRef = React.useRef(false);
    const previousFocusRef = React.useRef<HTMLElement | null>(null);

    React.useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      const isShown = dialog.open || popoverShownRef.current;

      if (isOpen && !isShown) {
        if (modal) {
          dialog.showModal();
        } else {
          previousFocusRef.current =
            document.activeElement instanceof HTMLElement
              ? document.activeElement
              : null;
          dialog.showPopover();
          popoverShownRef.current = true;
        }

        /*
         * Move focus to the heading, not to the close button. On open the
         * browser itself moves focus to the first focusable element, which is
         * the close button. VoiceOver in Safari then reads that button, but
         * not the title from `aria-labelledby`, and because the close button
         * comes after the title, reading on never reaches the title either.
         *
         * With focus on the heading (which has `tabindex="-1"`) the
         * title is read first and the reading order then continues
         * to the close button and the content. This is the pattern from the ARIA
         * Authoring Practices, and it keeps DOM order and visual order
         * the same.
         *
         * Why not the first field or the least destructive button: see
         * docs/decisions/DR-2026-12-dialogs-focus-bij-openen-op-de-heading.md.
         */
        (headingRef.current ?? dialog).focus();
      } else if (!isOpen && isShown) {
        if (popoverShownRef.current) {
          // Only restore if focus was still in the panel; if the user has
          // clicked on the page next to it in the meantime, focus stays there.
          const focusWasInside = dialog.contains(document.activeElement);
          dialog.hidePopover();
          popoverShownRef.current = false;
          if (focusWasInside) {
            previousFocusRef.current?.focus();
          }
        } else {
          dialog.close();
        }
      }
    }, [isOpen, modal, dialogRef]);

    /*
     * Explicit focus trap on top of the native trap of `.showModal()`.
     * See `utils/focusTrap.ts` for why the native trap is not enough.
     * Non-modal deliberately gets no trap: there the user should be able
     * to tab between the panel and the background page.
     */
    useFocusTrap(dialogRef, isOpen && modal);

    // Sync aria-expanded on the trigger element
    React.useEffect(() => {
      const trigger = triggerRef?.current;
      if (!trigger) return;
      trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      return () => {
        trigger.setAttribute('aria-expanded', 'false');
      };
    }, [isOpen, triggerRef]);

    // Non-modaal: handmatige Escape-afhandeling via keydown
    React.useEffect(() => {
      if (modal) return;
      const dialog = dialogRef.current;
      if (!dialog || !isOpen) return;

      const handleKeyDown = (event: KeyboardEvent) => {
        if (event.key === 'Escape') {
          onClose?.();
        }
      };

      dialog.addEventListener('keydown', handleKeyDown);
      return () => dialog.removeEventListener('keydown', handleKeyDown);
    }, [modal, isOpen, onClose, dialogRef]);

    // Modaal: native cancel-event (Escape via browser)
    const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
      event.preventDefault();
      onClose?.();
    };

    const classes = classNames(
      'dsn-drawer',
      side === 'left' ? 'dsn-drawer--side-left' : 'dsn-drawer--side-right',
      className
    );

    return (
      <DrawerContext.Provider value={{ headingId, headingRef, onClose }}>
        <dialog
          ref={dialogRef}
          className={classes}
          aria-labelledby={headingId}
          onCancel={handleCancel}
          tabIndex={-1}
          popover={modal ? undefined : 'manual'}
          {...props}
        >
          {children}
        </dialog>
      </DrawerContext.Provider>
    );
  }
);

Drawer.displayName = 'Drawer';

// =============================================================================
// DrawerHeader
// =============================================================================

export interface DrawerHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Inhoud van de header — doorgaans een `DrawerHeading`
   */
  children?: React.ReactNode;
}

/**
 * DrawerHeader
 * The header strip of the side panel with heading and close button.
 */
export const DrawerHeader = React.forwardRef<HTMLDivElement, DrawerHeaderProps>(
  ({ className, children, ...props }, ref) => {
    const { onClose } = React.useContext(DrawerContext);

    return (
      <div
        ref={ref}
        className={classNames('dsn-drawer__header', className)}
        {...props}
      >
        {children}
        <Button
          variant="subtle"
          size="small"
          iconOnly
          onClick={onClose}
          iconStart={<Icon name="x" aria-hidden />}
        >
          Sluiten
        </Button>
      </div>
    );
  }
);

DrawerHeader.displayName = 'DrawerHeader';

// =============================================================================
// DrawerHeading
// =============================================================================

export interface DrawerHeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /**
   * Semantisch heading-niveau. Kies op basis van documenthiërarchie, niet visuele grootte.
   * @default 2
   */
  level?: 1 | 2 | 3 | 4 | 5 | 6;

  /**
   * De zichtbare heading-tekst
   */
  children?: React.ReactNode;
}

/**
 * DrawerHeading
 * The heading of the side panel. Its ID is generated automatically for aria-labelledby.
 * Gets `tabindex="-1"` so the Drawer can move focus to it on open.
 */
export const DrawerHeading = React.forwardRef<
  HTMLHeadingElement,
  DrawerHeadingProps
>(({ className, level = 2, children, ...props }, ref) => {
  const { headingId, headingRef } = React.useContext(DrawerContext);
  const Tag = `h${level}` as React.ElementType;

  // The Drawer needs the heading to move focus to it on open;
  // a ref passed in keeps working alongside.
  const setRef = React.useCallback(
    (node: HTMLHeadingElement | null) => {
      headingRef.current = node;
      if (typeof ref === 'function') {
        ref(node);
      } else if (ref) {
        (ref as React.MutableRefObject<HTMLHeadingElement | null>).current =
          node;
      }
    },
    [headingRef, ref]
  );

  return (
    <Tag
      ref={setRef}
      id={headingId}
      className={classNames('dsn-drawer__heading', className)}
      tabIndex={-1}
      {...props}
    >
      {children}
    </Tag>
  );
});

DrawerHeading.displayName = 'DrawerHeading';

// =============================================================================
// DrawerBody
// =============================================================================

export interface DrawerBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * De hoofdinhoud van het zijpaneel
   */
  children?: React.ReactNode;
}

/**
 * DrawerBody
 * The scrollable content section of the side panel with a scroll-affordance shadow.
 */
export const DrawerBody = React.forwardRef<HTMLDivElement, DrawerBodyProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={classNames('dsn-drawer__body', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

DrawerBody.displayName = 'DrawerBody';

// =============================================================================
// DrawerFooter
// =============================================================================

export interface DrawerFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * De acties van het zijpaneel — doorgaans een `ActionGroup` met knoppen
   */
  children?: React.ReactNode;
}

/**
 * DrawerFooter
 * The footer of the side panel with action buttons.
 */
export const DrawerFooter = React.forwardRef<HTMLDivElement, DrawerFooterProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={classNames('dsn-drawer__footer', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

DrawerFooter.displayName = 'DrawerFooter';
