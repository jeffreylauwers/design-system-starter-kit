import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { Button } from '../Button';
import { Icon } from '../Icon';
import { usePopover, type PopoverPlacement } from '../utils/popover';
import './Popover.css';

// =============================================================================
// Context
// =============================================================================

interface PopoverContextValue {
  headingId: string;
  headingRef: React.MutableRefObject<HTMLHeadingElement | null>;
  onClose?: () => void;
}

const PopoverContext = React.createContext<PopoverContextValue>({
  headingId: '',
  headingRef: { current: null },
});

// =============================================================================
// Popover (root)
// =============================================================================

export interface PopoverProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children'
> {
  /**
   * Bepaalt of de popover getoond wordt.
   */
  isOpen: boolean;

  /**
   * Callback bij sluiten (Escape, klik buiten, sluitknop in header).
   */
  onClose?: () => void;

  /**
   * Referentie naar het triggerelement voor positionering en focus-herstel.
   */
  triggerRef: React.RefObject<HTMLElement | null>;

  /**
   * Gewenste plaatsing relatief aan het triggerelement.
   * @default 'bottom'
   */
  placement?: PopoverPlacement;

  /**
   * Toegankelijke naam voor een popover zonder `PopoverHeader`/`PopoverHeading`.
   * Een zichtbare heading heeft de voorkeur; die koppelt via `aria-labelledby`.
   */
  label?: string;

  /**
   * Subcomponenten: `PopoverHeader`, `PopoverBody`, `PopoverFooter`
   */
  children?: React.ReactNode;
}

/**
 * Popover component
 * Non-modal dialog anchored to a trigger element
 * (`role="dialog"`, `aria-modal="false"`).
 *
 * Based on the HTML Popover API (`popover="auto"`) for built-in
 * light-dismiss and top-layer behavior. CSS Anchor Positioning places it
 * at the trigger, with JavaScript as a fallback in older browsers.
 *
 * For a list of actions or links: use `PopoverMenu`. A list is
 * not a dialog.
 *
 * @example
 * ```tsx
 * const triggerRef = useRef<HTMLButtonElement>(null);
 * const [isOpen, setIsOpen] = useState(false);
 *
 * <Button ref={triggerRef} onClick={() => setIsOpen((v) => !v)}>Filters</Button>
 * <Popover isOpen={isOpen} onClose={() => setIsOpen(false)} triggerRef={triggerRef}>
 *   <PopoverHeader>
 *     <PopoverHeading>Filters</PopoverHeading>
 *   </PopoverHeader>
 *   <PopoverBody>...</PopoverBody>
 * </Popover>
 * ```
 */
export const Popover = React.forwardRef<HTMLDivElement, PopoverProps>(
  (
    {
      className,
      isOpen,
      onClose,
      triggerRef,
      placement = 'bottom',
      label,
      children,
      ...props
    },
    ref
  ) => {
    const internalRef = React.useRef<HTMLDivElement>(null);
    const popoverRef = (ref as React.RefObject<HTMLDivElement>) ?? internalRef;
    const headingId = React.useId();
    const headingRef = React.useRef<HTMLHeadingElement | null>(null);

    /*
     * On open the heading gets focus, not the close button: that way the
     * title is read first, just like in ModalDialog and Drawer. Without a
     * heading the popover itself gets focus (it has `tabindex="-1"`).
     * See docs/decisions/DR-2026-12-dialogs-focus-bij-openen-op-de-heading.md.
     */
    usePopover({
      popoverRef,
      triggerRef,
      isOpen,
      onClose,
      placement,
      initialFocusRef: headingRef,
    });

    const classes = classNames(
      'dsn-popover',
      `dsn-popover--placement-${placement}`,
      className
    );

    const ariaProps = label
      ? { 'aria-label': label }
      : { 'aria-labelledby': headingId };

    return (
      <PopoverContext.Provider value={{ headingId, headingRef, onClose }}>
        <div
          ref={popoverRef}
          popover="auto"
          className={classes}
          role="dialog"
          aria-modal="false"
          tabIndex={-1}
          {...ariaProps}
          {...props}
        >
          {children}
        </div>
      </PopoverContext.Provider>
    );
  }
);

Popover.displayName = 'Popover';

// =============================================================================
// PopoverHeader
// =============================================================================

export interface PopoverHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Inhoud van de header — doorgaans een `PopoverHeading`.
   * De sluitknop wordt automatisch geïnjecteerd.
   */
  children?: React.ReactNode;
}

/**
 * PopoverHeader
 * The header strip of the popover with heading and close button.
 */
export const PopoverHeader = React.forwardRef<
  HTMLDivElement,
  PopoverHeaderProps
>(({ className, children, ...props }, ref) => {
  const { onClose } = React.useContext(PopoverContext);

  return (
    <div
      ref={ref}
      className={classNames('dsn-popover__header', className)}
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

PopoverHeader.displayName = 'PopoverHeader';

// =============================================================================
// PopoverHeading
// =============================================================================

export interface PopoverHeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /**
   * Semantisch heading-niveau. Kies op basis van documenthiërarchie.
   * @default 2
   */
  level?: 1 | 2 | 3 | 4 | 5 | 6;

  /**
   * De zichtbare heading-tekst.
   */
  children?: React.ReactNode;
}

/**
 * PopoverHeading
 * The heading of the popover. Its ID is generated automatically for aria-labelledby.
 * Gets `tabindex="-1"` so the Popover can move focus to it on open.
 */
export const PopoverHeading = React.forwardRef<
  HTMLHeadingElement,
  PopoverHeadingProps
>(({ className, level = 2, children, ...props }, ref) => {
  const { headingId, headingRef } = React.useContext(PopoverContext);
  const Tag = `h${level}` as React.ElementType;

  // The Popover needs the heading to move focus to it on open;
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
      className={classNames('dsn-popover__heading', className)}
      tabIndex={-1}
      {...props}
    >
      {children}
    </Tag>
  );
});

PopoverHeading.displayName = 'PopoverHeading';

// =============================================================================
// PopoverBody
// =============================================================================

export interface PopoverBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * De hoofdinhoud van de popover — willekeurige slot-content.
   */
  children?: React.ReactNode;
}

/**
 * PopoverBody
 * The content section of the popover.
 */
export const PopoverBody = React.forwardRef<HTMLDivElement, PopoverBodyProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={classNames('dsn-popover__body', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

PopoverBody.displayName = 'PopoverBody';

// =============================================================================
// PopoverFooter
// =============================================================================

export interface PopoverFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Actieknoppen of slotzin van de popover.
   */
  children?: React.ReactNode;
}

/**
 * PopoverFooter
 * The footer of the popover with action buttons.
 */
export const PopoverFooter = React.forwardRef<
  HTMLDivElement,
  PopoverFooterProps
>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={classNames('dsn-popover__footer', className)}
      {...props}
    >
      {children}
    </div>
  );
});

PopoverFooter.displayName = 'PopoverFooter';
