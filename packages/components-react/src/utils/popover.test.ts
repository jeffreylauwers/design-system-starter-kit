import { describe, it, expect, vi, afterEach } from 'vitest';
import { supportsAnchoredPopover } from './popover';

/*
 * jsdom does not know CSS Anchor Positioning or the Popover API. These tests
 * mimic what a browser returns with and without support.
 */

const originalShowPopover = HTMLElement.prototype.showPopover;

function stubPositionArea(supported: boolean): void {
  vi.stubGlobal('CSS', {
    supports: vi.fn(
      (property: string) => supported && property === 'position-area'
    ),
  });
}

/** A showPopover that reads the `source` option, like Chrome 137+. */
function stubShowPopoverWithSource(): void {
  HTMLElement.prototype.showPopover = vi.fn(function (
    this: HTMLElement,
    options?: ShowPopoverOptions
  ) {
    void options?.source;
    throw new DOMException('Geen popover', 'NotSupportedError');
  });
}

/** A showPopover without options, like Chrome before 137. */
function stubShowPopoverWithoutSource(): void {
  HTMLElement.prototype.showPopover = vi.fn(function (this: HTMLElement) {
    throw new DOMException('Geen popover', 'NotSupportedError');
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  HTMLElement.prototype.showPopover = originalShowPopover;
});

describe('supportsAnchoredPopover', () => {
  it('is false without CSS.supports', () => {
    vi.stubGlobal('CSS', undefined);
    stubShowPopoverWithSource();
    expect(supportsAnchoredPopover()).toBe(false);
  });

  it('is false when position-area is not supported', () => {
    stubPositionArea(false);
    stubShowPopoverWithSource();
    expect(supportsAnchoredPopover()).toBe(false);
  });

  it('is false when showPopover ignores the source option', () => {
    stubPositionArea(true);
    stubShowPopoverWithoutSource();
    expect(supportsAnchoredPopover()).toBe(false);
  });

  it('is true when position-area and the source option are supported', () => {
    stubPositionArea(true);
    stubShowPopoverWithSource();
    expect(supportsAnchoredPopover()).toBe(true);
  });
});
