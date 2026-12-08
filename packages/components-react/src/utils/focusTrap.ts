import React from 'react';

/**
 * Focus trap helpers for dialog-like components.
 *
 * Based on the technique by Hidde de Vries:
 * https://hidde.blog/using-javascript-to-trap-focus-in-an-element/
 *
 * The native `<dialog>` element traps focus itself as soon as it is opened via
 * `.showModal()`. That native trap is not reliable everywhere, though: as soon as the
 * dialog sits in an `<iframe>` (Storybook, embeds, previews),
 * Safari still lets focus escape across the iframe boundary to the surrounding
 * page. This explicit trap sits on top of it and makes the behavior
 * browser-independent.
 */

/**
 * Selector for elements that are in the tab order by default.
 * Disabled controls and `tabindex="-1"` are deliberately excluded.
 */
export const FOCUSABLE_SELECTOR = [
  'a[href]',
  'area[href]',
  'button:not(:disabled)',
  'input:not(:disabled):not([type="hidden"])',
  'select:not(:disabled)',
  'textarea:not(:disabled)',
  'details > summary:first-of-type',
  'iframe',
  'audio[controls]',
  'video[controls]',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]:not([tabindex^="-"])',
].join(', ');

/**
 * Elements that cannot receive focus because they (or an ancestor) are
 * hidden or inert. `[hidden]` and `[inert]` remove an element from the
 * tab order; `[aria-hidden="true"]` should not contain focusable content.
 */
function isReachable(element: HTMLElement): boolean {
  return !element.closest('[hidden], [inert], [aria-hidden="true"]');
}

/**
 * All reachable focusable elements inside a container, in DOM order.
 *
 * The trap stands or falls with that order: the first and last element
 * determine where Tab and Shift+Tab wrap around. That is why we walk all elements
 * and test them with `matches`, instead of `querySelectorAll` with the whole
 * selector list. Browsers return document order for that, but jsdom
 * groups the result per individual selector, and then the trap would behave
 * differently in tests than for real.
 */
export function getFocusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>('*')).filter(
    (element) => element.matches(FOCUSABLE_SELECTOR) && isReachable(element)
  );
}

/**
 * Keeps keyboard focus inside `containerRef` as long as `active` is true.
 *
 * The listener hangs on the container itself, not on the document: it only
 * steps in when focus is already inside the container, and leaves the rest of the
 * page alone.
 *
 * Elements with `tabindex="-1"` (such as the heading that gets focus on open)
 * are not in the tab order. From such an element Shift+Tab wraps to the
 * last focusable element, so focus does not fall out there either.
 */
export function useFocusTrap(
  containerRef: React.RefObject<HTMLElement | null>,
  active: boolean
): void {
  React.useEffect(() => {
    if (!active) return;
    const container = containerRef.current;
    if (!container) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Tab') return;

      const focusable = getFocusableElements(container);

      // No focusable content: keep focus where it is
      if (focusable.length === 0) {
        event.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement as HTMLElement | null;
      const isInTabOrder = current ? focusable.includes(current) : false;

      if (event.shiftKey) {
        // Going back from the first element, or from an element outside the
        // tab order such as the heading, wraps to the last element
        if (current === first || !isInTabOrder) {
          event.preventDefault();
          last.focus();
        }
      } else if (current === last) {
        event.preventDefault();
        first.focus();
      }
    };

    container.addEventListener('keydown', handleKeyDown);
    return () => container.removeEventListener('keydown', handleKeyDown);
  }, [active, containerRef]);
}
