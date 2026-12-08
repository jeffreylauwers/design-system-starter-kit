import React from 'react';

/**
 * Shared behavior for components based on the HTML Popover API.
 *
 * `Popover` (non-modal dialog) and `PopoverMenu` (list without a role) look
 * different and have different semantics, but opening, positioning, closing and
 * restoring focus work the same for both. That behavior lives here in one
 * place. This module is not exported from the package.
 */

// =============================================================================
// Types
// =============================================================================

export type PopoverPlacement = 'top' | 'bottom' | 'start' | 'end';

// =============================================================================
// Placement: CSS Anchor Positioning, with JavaScript as a fallback
// =============================================================================

/**
 * Whether the browser can place the popover at the trigger itself with CSS Anchor
 * Positioning. That needs two things: `position-area` in CSS (the
 * rules are in popover.css and popover-menu.css), and the `source` option of
 * `showPopover()`, which makes the trigger the implicit anchor of the popover.
 * Both ship in Chrome 137, Safari 26 and Firefox 147.
 *
 * `source` cannot be tested with `CSS.supports()`. The browser does read the options
 * of `showPopover()` before it checks whether the element is a popover:
 * a getter on `source` therefore shows whether it knows that option. On a bare
 * element without a `popover` attribute the call then throws, and
 * nothing opens.
 */
export function supportsAnchoredPopover(): boolean {
  if (
    typeof CSS === 'undefined' ||
    typeof CSS.supports !== 'function' ||
    !CSS.supports('position-area', 'self-block-end span-self-inline-end')
  ) {
    return false;
  }

  let readsSource = false;
  try {
    document.createElement('div').showPopover({
      get source() {
        readsSource = true;
        return undefined;
      },
    });
  } catch {
    // Expected: the element is not a popover.
  }
  return readsSource;
}

const GAP = 4; // px distance between trigger and popover

/**
 * Fallback for browsers without Anchor Positioning: places the popover at the
 * trigger with `top` and `left`, once on open.
 */
function positionPopover(
  popover: HTMLElement,
  trigger: HTMLElement,
  placement: PopoverPlacement
): void {
  const triggerRect = trigger.getBoundingClientRect();
  // offsetWidth/offsetHeight: unaffected by CSS transforms (such as the @starting-style scale).
  // getBoundingClientRect returns the transformed dimensions, which leads to incorrect clamping.
  const popoverWidth = popover.offsetWidth;
  const popoverHeight = popover.offsetHeight;
  const popoverRect = { width: popoverWidth, height: popoverHeight };
  const isRTL =
    document.documentElement.dir === 'rtl' ||
    getComputedStyle(trigger).direction === 'rtl';

  let top: number;
  let left: number;

  switch (placement) {
    case 'bottom':
      top = triggerRect.bottom + GAP;
      left = isRTL ? triggerRect.right - popoverRect.width : triggerRect.left;
      break;
    case 'top':
      top = triggerRect.top - popoverRect.height - GAP;
      left = isRTL ? triggerRect.right - popoverRect.width : triggerRect.left;
      break;
    case 'end':
      top = triggerRect.top;
      left = isRTL
        ? triggerRect.left - popoverRect.width - GAP
        : triggerRect.right + GAP;
      break;
    case 'start':
      top = triggerRect.top;
      left = isRTL
        ? triggerRect.right + GAP
        : triggerRect.left - popoverRect.width - GAP;
      break;
    default:
      top = triggerRect.bottom + GAP;
      left = triggerRect.left;
  }

  // Clamp within the viewport (8px margin)
  const margin = 8;
  left = Math.max(
    margin,
    Math.min(left, window.innerWidth - popoverRect.width - margin)
  );
  top = Math.max(
    margin,
    Math.min(top, window.innerHeight - popoverRect.height - margin)
  );

  popover.style.top = `${top}px`;
  popover.style.left = `${left}px`;
  popover.style.right = 'auto';
  popover.style.bottom = 'auto';

  /*
   * The distance to the trigger is already in GAP. The margin and position-area from the
   * CSS do not count here: Chrome 129 through 136 knows position-area
   * but not yet source, and so ends up here too.
   */
  popover.style.margin = '0';
  popover.style.positionArea = 'none';
}

// Move focus to the first interactive element in the popover
function focusFirstInteractive(container: HTMLElement): void {
  const selector = [
    'button:not(:disabled)',
    'a[href]',
    'input:not(:disabled)',
    'select:not(:disabled)',
    'textarea:not(:disabled)',
    '[tabindex]:not([tabindex="-1"])',
  ].join(', ');
  const first = container.querySelector<HTMLElement>(selector);
  if (first) {
    first.focus();
  } else {
    container.focus();
  }
}

// =============================================================================
// Hook
// =============================================================================

export interface UsePopoverOptions {
  /** The element with the `popover` attribute. */
  popoverRef: React.RefObject<HTMLElement | null>;
  /** The element that opens the popover. */
  triggerRef: React.RefObject<HTMLElement | null>;
  /** Whether the popover is open. */
  isOpen: boolean;
  /** Called when the popover closes. */
  onClose?: () => void;
  /** Placement relative to the trigger. */
  placement: PopoverPlacement;
  /**
   * Element that gets focus on open. If the ref is empty, the
   * popover itself gets focus. Without this option focus goes to the first
   * interactive element.
   *
   * `Popover` passes the heading here, just like ModalDialog and Drawer: see
   * docs/decisions/DR-2026-12-dialogs-focus-bij-openen-op-de-heading.md.
   * `PopoverMenu` leaves it out: that panel has no title.
   */
  initialFocusRef?: React.RefObject<HTMLElement | null>;
}

/**
 * Opens and closes an element with `popover="auto"` in sync with `isOpen`,
 * places it at the trigger and keeps `aria-expanded` on the trigger up to date.
 *
 * The CSS does the placement, with Anchor Positioning: the popover opens with
 * `showPopover({ source: trigger })`, so the trigger is its anchor. It then
 * moves along when the page scrolls, and flips when there is no room.
 * If the browser does not support that, `positionPopover()` places it with
 * JavaScript on open. See
 * docs/decisions/DR-2026-19-popover-plaatsing-met-css-anchor-positioning.md.
 *
 * On open focus goes to `initialFocusRef` (or the popover itself if that
 * ref is empty), and otherwise to the first interactive element. On close
 * focus only returns to the trigger when that makes sense: if
 * focus was still in the popover at that moment (Escape, a close button, an
 * action in the popover). If the user clicks somewhere else, focus stays
 * there; jumping back to the trigger would undo that click.
 */
export function usePopover({
  popoverRef,
  triggerRef,
  isOpen,
  onClose,
  placement,
  initialFocusRef,
}: UsePopoverOptions): void {
  /*
   * `restoreFocusRef` is set in `beforetoggle`, which fires synchronously before
   * hiding. In `toggle` it is too late to measure: the popover
   * is already hidden and the browser has already moved focus.
   */
  const restoreFocusRef = React.useRef(false);
  const dismissedByPointerRef = React.useRef(false);

  // Use a ref for onClose so the listeners stay stable and are never stale.
  const onCloseRef = React.useRef(onClose);
  React.useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  // Show/hide the popover via the Popover API
  React.useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    if (isOpen) {
      dismissedByPointerRef.current = false;
      const trigger = triggerRef.current;
      if (trigger && supportsAnchoredPopover()) {
        el.showPopover({ source: trigger });
      } else {
        el.showPopover();
        if (trigger) {
          positionPopover(el, trigger, placement);
        }
      }
      if (initialFocusRef) {
        (initialFocusRef.current ?? el).focus();
      } else {
        focusFirstInteractive(el);
      }
    } else {
      // hidePopover throws if the popover is already closed
      try {
        el.hidePopover();
      } catch {
        // popover was already closed: no action needed
      }
    }
  }, [isOpen, placement, triggerRef, popoverRef, initialFocusRef]);

  // Sync aria-expanded on the trigger element
  React.useEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    trigger.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    return () => {
      trigger.setAttribute('aria-expanded', 'false');
    };
  }, [isOpen, triggerRef]);

  // Handle the Popover API's toggle events (Escape / click outside within the same document).
  // onToggle is not available as a JSX prop on div in React 18: use addEventListener.
  React.useEffect(() => {
    const el = popoverRef.current;
    if (!el) return;

    const handleBeforeToggle = (event: Event) => {
      const toggleEvent = event as Event & { newState?: string };
      if (toggleEvent.newState === 'closed') {
        restoreFocusRef.current =
          !dismissedByPointerRef.current && el.contains(document.activeElement);
      }
    };

    const handleToggle = (event: Event) => {
      const toggleEvent = event as Event & { newState?: string };
      if (toggleEvent.newState === 'closed') {
        onCloseRef.current?.();
        if (restoreFocusRef.current) {
          triggerRef.current?.focus();
        }
        restoreFocusRef.current = false;
      }
    };

    el.addEventListener('beforetoggle', handleBeforeToggle);
    el.addEventListener('toggle', handleToggle);
    return () => {
      el.removeEventListener('beforetoggle', handleBeforeToggle);
      el.removeEventListener('toggle', handleToggle);
    };
  }, [triggerRef, popoverRef]);

  // Fallback light-dismiss via pointerdown: catches clicks outside the popover
  // in contexts where the Popover API's native light-dismiss cannot be reached
  // (e.g. iframe boundaries, or older browsers without the Popover API).
  React.useEffect(() => {
    if (!isOpen) return;
    const el = popoverRef.current;
    if (!el) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      // Do not close when the popover itself or the trigger element is clicked
      if (el.contains(target) || triggerRef.current?.contains(target)) return;
      // Light dismiss: focus follows the click, not the trigger
      dismissedByPointerRef.current = true;
      onCloseRef.current?.();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isOpen, triggerRef, popoverRef]);
}
