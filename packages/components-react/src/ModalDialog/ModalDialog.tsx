import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { useFocusTrap } from '../utils/focusTrap';
import './ModalDialog.css';

// =============================================================================
// Context
// =============================================================================

interface ModalDialogContextValue {
  headingId: string;
  bodyId: string;
  headingRef: React.MutableRefObject<HTMLHeadingElement | null>;
  onClose?: () => void;
}

const ModalDialogContext = React.createContext<ModalDialogContextValue>({
  headingId: '',
  bodyId: '',
  headingRef: { current: null },
});

// =============================================================================
// ModalDialog (root)
// =============================================================================

export interface ModalDialogProps extends Omit<
  React.HTMLAttributes<HTMLDialogElement>,
  'children'
> {
  /**
   * Bepaalt of het dialoogvenster getoond wordt.
   * Het dialoogvenster wordt via `.showModal()` geopend — nooit via `.show()`.
   */
  isOpen: boolean;

  /**
   * Callback die wordt aangeroepen wanneer het dialoogvenster sluit
   * (sluitknop of Escape-toets). Een klik op de backdrop sluit het venster
   * bewust niet.
   */
  onClose?: () => void;

  /**
   * Ref naar het element dat het dialoogvenster opent. Wanneer je die meegeeft,
   * houdt het dialoogvenster `aria-expanded` op dat element synchroon met de
   * open-staat: `false` wanneer het venster gesloten is, `true` wanneer het
   * open staat.
   */
  triggerRef?: React.RefObject<HTMLElement | null>;

  /**
   * Markeert het venster als alertdialog: een dringende melding die een
   * reactie vraagt, zoals de bevestiging van een destructieve actie. Zet
   * `role="alertdialog"` op het `<dialog>` en koppelt de `ModalDialogBody`
   * via `aria-describedby`, zodat de boodschap bij openen wordt voorgelezen.
   * De focus komt net als anders op de heading.
   * @default false
   */
  alert?: boolean;

  /**
   * De subcomponenten van het dialoogvenster:
   * `ModalDialogHeader`, `ModalDialogBody`, `ModalDialogFooter`
   */
  children?: React.ReactNode;
}

/**
 * ModalDialog component
 * Modal dialog based on the native `<dialog>` element.
 *
 * Always uses `.showModal()` (handled internally via the `isOpen` prop), never `.show()`.
 * This guarantees aria-modal semantics and the inert attribute on the background.
 * Focus stays inside the dialog via the native focus trap plus an
 * explicit trap, and lands on the heading on open.
 *
 * @example
 * ```tsx
 * <ModalDialog alert isOpen={isOpen} onClose={() => setIsOpen(false)}>
 *   <ModalDialogHeader>
 *     <ModalDialogHeading>Bevestig verwijderen</ModalDialogHeading>
 *   </ModalDialogHeader>
 *   <ModalDialogBody>
 *     <Paragraph>Weet u zeker dat u dit item wilt verwijderen?</Paragraph>
 *   </ModalDialogBody>
 *   <ModalDialogFooter>
 *     <ActionGroup>
 *       <Button variant="strong-negative" onClick={() => setIsOpen(false)}>Verwijderen</Button>
 *       <Button variant="default" onClick={() => setIsOpen(false)}>Annuleren</Button>
 *     </ActionGroup>
 *   </ModalDialogFooter>
 * </ModalDialog>
 * ```
 */
export const ModalDialog = React.forwardRef<
  HTMLDialogElement,
  ModalDialogProps
>(
  (
    {
      className,
      isOpen,
      onClose,
      triggerRef,
      alert = false,
      children,
      ...props
    },
    ref
  ) => {
    const internalRef = React.useRef<HTMLDialogElement>(null);
    const dialogRef =
      (ref as React.RefObject<HTMLDialogElement>) ?? internalRef;
    const headingId = React.useId();
    const bodyId = React.useId();
    const headingRef = React.useRef<HTMLHeadingElement | null>(null);

    React.useEffect(() => {
      const dialog = dialogRef.current;
      if (!dialog) return;

      if (isOpen && !dialog.open) {
        dialog.showModal();

        /*
         * Move focus to the heading, not to the close button. On open the
         * browser itself moves focus to the first focusable element, which is
         * the close button. VoiceOver in Safari then reads that button, but
         * not the title from `aria-labelledby`, and because the close button
         * comes after the title, reading on never reaches the title either.
         *
         * With focus on the heading (which has `tabindex="-1"`) the title
         * is read first and the reading order then continues to the
         * close button and the content. This is the pattern from the ARIA Authoring
         * Practices, and it keeps DOM order and visual order the same.
         *
         * Why not the first field or the least destructive button: see
         * docs/decisions/DR-2026-12-dialogs-focus-bij-openen-op-de-heading.md.
         */
        (headingRef.current ?? dialog).focus();
      } else if (!isOpen && dialog.open) {
        dialog.close();
      }
    }, [isOpen, dialogRef]);

    /*
     * Explicit focus trap on top of the native trap of `.showModal()`.
     * See `utils/focusTrap.ts` for why the native trap is not enough.
     */
    useFocusTrap(dialogRef, isOpen);

    // Sync aria-expanded on the trigger element
    React.useEffect(() => {
      const trigger = triggerRef?.current;
      if (!trigger) return;
      trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      return () => {
        trigger.setAttribute('aria-expanded', 'false');
      };
    }, [isOpen, triggerRef]);

    const handleCancel = (event: React.SyntheticEvent<HTMLDialogElement>) => {
      event.preventDefault();
      onClose?.();
    };

    const classes = classNames('dsn-modal-dialog', className);

    return (
      <ModalDialogContext.Provider
        value={{ headingId, bodyId, headingRef, onClose }}
      >
        <dialog
          ref={dialogRef}
          className={classes}
          role={alert ? 'alertdialog' : undefined}
          aria-labelledby={headingId}
          aria-describedby={alert ? bodyId : undefined}
          onCancel={handleCancel}
          tabIndex={-1}
          {...props}
        >
          {children}
        </dialog>
      </ModalDialogContext.Provider>
    );
  }
);

ModalDialog.displayName = 'ModalDialog';

// =============================================================================
// ModalDialogHeader
// =============================================================================

export interface ModalDialogHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Inhoud van de header — doorgaans een `ModalDialogHeading`
   */
  children?: React.ReactNode;
}

/**
 * ModalDialogHeader
 * The header strip of the dialog with heading and close button.
 */
export const ModalDialogHeader = React.forwardRef<
  HTMLDivElement,
  ModalDialogHeaderProps
>(({ className, children, ...props }, ref) => {
  const { onClose } = React.useContext(ModalDialogContext);

  return (
    <div
      ref={ref}
      className={classNames('dsn-modal-dialog__header', className)}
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
});

ModalDialogHeader.displayName = 'ModalDialogHeader';

// =============================================================================
// ModalDialogHeading
// =============================================================================

export interface ModalDialogHeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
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
 * ModalDialogHeading
 * The heading of the dialog. Its ID is generated automatically for aria-labelledby.
 * Gets `tabindex="-1"` so the ModalDialog can move focus to it on open.
 */
export const ModalDialogHeading = React.forwardRef<
  HTMLHeadingElement,
  ModalDialogHeadingProps
>(({ className, level = 2, children, ...props }, ref) => {
  const { headingId, headingRef } = React.useContext(ModalDialogContext);
  const Tag = `h${level}` as React.ElementType;

  // The ModalDialog needs the heading to move focus to it on
  // open; a ref passed in keeps working alongside.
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
      className={classNames('dsn-modal-dialog__heading', className)}
      tabIndex={-1}
      {...props}
    >
      {children}
    </Tag>
  );
});

ModalDialogHeading.displayName = 'ModalDialogHeading';

// =============================================================================
// ModalDialogBody
// =============================================================================

export interface ModalDialogBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * De hoofdinhoud van het dialoogvenster
   */
  children?: React.ReactNode;
}

/**
 * ModalDialogBody
 * The scrollable content section of the dialog with a scroll-affordance shadow.
 */
export const ModalDialogBody = React.forwardRef<
  HTMLDivElement,
  ModalDialogBodyProps
>(({ className, children, ...props }, ref) => {
  const { bodyId } = React.useContext(ModalDialogContext);

  return (
    <div
      ref={ref}
      id={bodyId}
      className={classNames('dsn-modal-dialog__body', className)}
      {...props}
    >
      {children}
    </div>
  );
});

ModalDialogBody.displayName = 'ModalDialogBody';

// =============================================================================
// ModalDialogFooter
// =============================================================================

export interface ModalDialogFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * De acties van het dialoogvenster — doorgaans een `ActionGroup` met knoppen
   */
  children?: React.ReactNode;
}

/**
 * ModalDialogFooter
 * The footer of the dialog with action buttons.
 */
export const ModalDialogFooter = React.forwardRef<
  HTMLDivElement,
  ModalDialogFooterProps
>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={classNames('dsn-modal-dialog__footer', className)}
      {...props}
    >
      {children}
    </div>
  );
});

ModalDialogFooter.displayName = 'ModalDialogFooter';
