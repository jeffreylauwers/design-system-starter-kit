import { describe, it, expect, vi, afterEach } from 'vitest';
import { supportsAnchoredPopover } from './popover';

/*
 * jsdom kent CSS Anchor Positioning en de Popover API niet. Deze tests doen
 * na wat een browser met en zonder ondersteuning teruggeeft.
 */

const originalShowPopover = HTMLElement.prototype.showPopover;

function stubPositionArea(supported: boolean): void {
  vi.stubGlobal('CSS', {
    supports: vi.fn(
      (property: string) => supported && property === 'position-area'
    ),
  });
}

/** Een showPopover die de optie `source` leest, zoals Chrome 137+. */
function stubShowPopoverWithSource(): void {
  HTMLElement.prototype.showPopover = vi.fn(function (
    this: HTMLElement,
    options?: ShowPopoverOptions
  ) {
    void options?.source;
    throw new DOMException('Geen popover', 'NotSupportedError');
  });
}

/** Een showPopover zonder opties, zoals Chrome vóór 137. */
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
