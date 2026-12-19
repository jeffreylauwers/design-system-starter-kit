// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, type Browser, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

/**
 * The accessible name of `<dsn-button>`, measured in a real browser.
 *
 * jsdom applies no Shadow DOM styles to slotted content and computes no
 * accessible name through slots. So this test loads the built bundle in
 * Chromium, and needs `pnpm build` first.
 */

const bundle = readFileSync(
  path.resolve(__dirname, '../packages/components-web/dist/index.mjs'),
  'utf8'
);

const icon = (slot = '') =>
  `<svg ${slot} width="20" height="20" aria-hidden="true"></svg>`;

let browser: Browser;
let page: Page;

beforeAll(async () => {
  browser = await chromium.launch();
  page = await browser.newPage();
  await page.setContent(`
    <dsn-button id="icon-only" icon-only>${icon('slot="icon-start"')}Close</dsn-button>
    <dsn-button id="icon-end" icon-only>${icon('slot="icon-end"')}Next</dsn-button>
    <dsn-button id="with-text">${icon('slot="icon-start"')}Save</dsn-button>
    <dsn-button id="default-slot" icon-only>${icon()}</dsn-button>
  `);
  await page.addScriptTag({
    type: 'module',
    content: `${bundle}\ndefineButton();`,
  });
  await page.waitForFunction(() => customElements.get('dsn-button'));
}, 60_000);

afterAll(async () => {
  await browser?.close();
});

const labelStyle = (id: string) =>
  page.evaluate((elementId) => {
    const host = document.getElementById(elementId)!;
    const label = host.shadowRoot!.querySelector('.dsn-button__label')!;
    const { display, position, clipPath } = getComputedStyle(label);
    return { display, position, clipPath };
  }, id);

describe('dsn-button accessible name', () => {
  it.each(['Close', 'Next', 'Save'])(
    'has a button named "%s"',
    async (name) => {
      const button = page.getByRole('button', { name, exact: true });
      expect(await button.count()).toBe(1);
    }
  );

  it.each(['icon-only', 'icon-end'])(
    'hides the label visually: %s',
    async (id) => {
      expect(await labelStyle(id)).toEqual({
        display: 'block',
        position: 'absolute',
        clipPath: 'inset(50%)',
      });
    }
  );

  it('shows the label without icon-only', async () => {
    expect(await labelStyle('with-text')).toEqual({
      display: 'contents',
      position: 'static',
      clipPath: 'none',
    });
  });

  it('keeps an icon in the default slot visible', async () => {
    expect((await labelStyle('default-slot')).display).toBe('contents');
    const box = await page.locator('#default-slot svg').boundingBox();
    expect(box).toMatchObject({ width: 20, height: 20 });
  });
});
