import { vi } from 'vitest';

/*
 * jsdom does not implement the dialog methods or the Popover API, but it
 * does treat the content of a closed <dialog> or [popover] as not
 * visible and therefore not focusable, just like a browser. An empty mock therefore
 * leaves the dialog closed, and then no element inside it can receive focus.
 *
 * So these mocks do what the browser does: they set the open state.
 */

const POPOVER_OPEN_ATTRIBUTE = 'data-test-popover-open';

export function mockDialogApi(): void {
  HTMLDialogElement.prototype.showModal = vi.fn(function (
    this: HTMLDialogElement
  ) {
    this.setAttribute('open', '');
  });
  HTMLDialogElement.prototype.show = vi.fn(function (this: HTMLDialogElement) {
    this.setAttribute('open', '');
  });
  HTMLDialogElement.prototype.close = vi.fn(function (this: HTMLDialogElement) {
    this.removeAttribute('open');
  });
}

export function mockPopoverApi(): void {
  /*
   * jsdom does not know `:popover-open` (jsdom/jsdom#3721), so its own
   * stylesheet hides every [popover]. An open popover gets an
   * attribute here, and this stylesheet makes it visible again. The
   * `!important` is needed because jsdom lets its own rule win on specificity
   * instead of on origin.
   */
  if (!document.getElementById(POPOVER_OPEN_ATTRIBUTE)) {
    const style = document.createElement('style');
    style.id = POPOVER_OPEN_ATTRIBUTE;
    style.textContent = `[popover][${POPOVER_OPEN_ATTRIBUTE}] { display: block !important; }`;
    document.head.appendChild(style);
  }

  HTMLElement.prototype.showPopover = vi.fn(function (this: HTMLElement) {
    this.setAttribute(POPOVER_OPEN_ATTRIBUTE, '');
  });
  HTMLElement.prototype.hidePopover = vi.fn(function (this: HTMLElement) {
    this.removeAttribute(POPOVER_OPEN_ATTRIBUTE);
  });
}
