import { describe, expect, it } from 'vitest';
import { applyRules, findLeftovers } from '../apply.ts';
import { v8HeadingElements } from './v8-heading-elements.ts';

function run(source: string): string {
  return applyRules(source, v8HeadingElements.rules({})).output;
}

/** Before/after pairs. Each case is code a consumer of 7.x could have. */
const cases: { name: string; before: string; after: string }[] = [
  {
    name: 'HTML: the heading of a ModalDialog and a Drawer',
    before: `<dialog class="dsn-modal-dialog" aria-labelledby="dialog-title">
  <div class="dsn-modal-dialog__header">
    <h2 class="dsn-modal-dialog-heading" id="dialog-title" tabindex="-1" autofocus>Titel</h2>
  </div>
</dialog>
<dialog class="dsn-drawer dsn-drawer--side-right">
  <h2 class="dsn-drawer-heading" id="drawer-heading" tabindex="-1">Filters</h2>
</dialog>`,
    after: `<dialog class="dsn-modal-dialog" aria-labelledby="dialog-title">
  <div class="dsn-modal-dialog__header">
    <h2 class="dsn-modal-dialog__heading" id="dialog-title" tabindex="-1" autofocus>Titel</h2>
  </div>
</dialog>
<dialog class="dsn-drawer dsn-drawer--side-right">
  <h2 class="dsn-drawer__heading" id="drawer-heading" tabindex="-1">Filters</h2>
</dialog>`,
  },
  {
    name: 'CSS: selectors, with the token names left alone',
    before: `.app .dsn-popover-heading { text-transform: uppercase; }
.dsn-drawer-heading:focus-visible { outline-offset: 4px; }
.theme { --dsn-popover-heading-font-size: 1rem; }`,
    after: `.app .dsn-popover__heading { text-transform: uppercase; }
.dsn-drawer__heading:focus-visible { outline-offset: 4px; }
.theme { --dsn-popover-heading-font-size: 1rem; }`,
  },
  {
    name: 'JavaScript: a query selector and a class list',
    before: `const heading = dialog.querySelector('.dsn-modal-dialog-heading');
heading.classList.add('dsn-popover-heading');`,
    after: `const heading = dialog.querySelector('.dsn-modal-dialog__heading');
heading.classList.add('dsn-popover__heading');`,
  },
];

describe('v8/heading-elements', () => {
  for (const testCase of cases) {
    it(testCase.name, () => {
      expect(run(testCase.before)).toBe(testCase.after);
    });

    it(`${testCase.name}: running twice changes nothing`, () => {
      expect(run(testCase.after)).toBe(testCase.after);
    });
  }

  it('leaves names that only look alike alone', () => {
    const source = `.dsn-popover-heading-legacy {}
.my-dsn-drawer-heading {}
<ModalDialogHeading>Titel</ModalDialogHeading>`;
    expect(run(source)).toBe(source);
  });

  it('reports a class built from a variable as a leftover', () => {
    const output = run('const cls = `dsn-${type}-heading`;');
    expect(findLeftovers(output, v8HeadingElements.leftovers ?? [])).toEqual([
      { line: 1, text: output },
    ]);
  });

  it('points out the headings of Alert, Note and TableOfContents', () => {
    expect(v8HeadingElements.notes?.({})).toEqual([
      expect.stringContaining('dsn-alert__heading'),
    ]);
  });
});
