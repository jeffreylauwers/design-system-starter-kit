/**
 * Reads the *computed* layout of a component from a real browser.
 *
 * Parsing the CSS would be unreliable: cascade, custom properties, clamp() and
 * media queries together determine the final value. By rendering the component
 * and reading getComputedStyle we get exactly what the user sees, and
 * moreover flexbox information that maps almost 1-to-1 onto Figma auto layout.
 */

import fs from 'fs';
import { createRequire } from 'module';
import path from 'path';

import { createTokenReader, TRACKED_PROPERTIES } from './browser-tokens.js';
import {
  CAPTURED_PROPERTIES,
  domWalker,
  VISUALLY_HIDDEN_CLASS,
} from './dom-walker.js';
import { chromium } from 'playwright';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const monorepoRoot = path.resolve(__dirname, '..', '..', '..');

/**
 * `@dsn-starter-kit/x/y/z.css` -> absolute path within the monorepo.
 *
 * First the literal path: the matrices write
 * `@dsn-starter-kit/components-html/src/button/button.css`, and that is not
 * in the exports map. Otherwise Node resolves it the way a bundler does for a
 * consumer, via the `exports` map of the package, wildcards included.
 * The component CSS declares its dependencies that way: `hero.css` does
 * `@import '@dsn-starter-kit/design-tokens/css/scoped/hero-image'`, and that
 * points via `./css/scoped/*` to `dist/css/scoped/hero-image.css`.
 *
 * @param {string} specifier
 * @param {string} from the importing file; Node searches for the package
 *   from there, just like with a normal import
 */
function resolveCssPath(specifier, from = fileURLToPath(import.meta.url)) {
  const match = specifier.match(/^@dsn-starter-kit\/([^/]+)\/(.+)$/);
  if (!match) return path.resolve(monorepoRoot, specifier);

  const [, packageName, subpath] = match;
  const direct = path.join(monorepoRoot, 'packages', packageName, subpath);
  if (fs.existsSync(direct)) return direct;

  try {
    return createRequire(from).resolve(specifier);
  } catch {
    // readStylesheet reports a path that does not exist with a clear error.
    return direct;
  }
}

/**
 * Reads a stylesheet and replaces its `@import` rules with the content they
 * point to.
 *
 * The stylesheets go as text into a `<style>` block, and there a
 * relative `@import` never resolves: there is no base URL to resolve it against.
 * That failed silently. Since the form controls moved,
 * `components-react/src/Checkbox/Checkbox.css` is only a single line, namely an
 * `@import` of the real CSS in `components-html`, and the Checkbox was therefore
 * measured completely unstyled: no colors, no borders, not a single binding.
 * The build was green, because a component without tokens also yields no
 * missed bindings.
 *
 * An import that cannot be found therefore throws, instead of disappearing.
 * Better a build that breaks than a Figma component that exists but is empty.
 */
function readStylesheet(file, seen = new Set()) {
  if (seen.has(file)) return '';
  seen.add(file);

  const source = fs.readFileSync(file, 'utf8');

  return source.replace(
    /@import\s+(?:url\()?['"]([^'"]+)['"]\)?\s*;/g,
    (statement, specifier) => {
      const target = specifier.startsWith('@dsn-starter-kit/')
        ? resolveCssPath(specifier, file)
        : path.resolve(path.dirname(file), specifier);

      if (!fs.existsSync(target)) {
        throw new Error(
          `${file} doet \`${statement}\`, maar ${target} bestaat niet. Een @import lost in een inline <style> niet op, dus dit zou een component zonder stijl opleveren.`
        );
      }

      return readStylesheet(target, seen);
    }
  );
}

/**
 * Document styles that are always loaded.
 *
 * body.css sets the base font-family. Without it every element that does not
 * declare a font-family itself (a <div>, a <p> without its own token) inherits the
 * browser default font, and the generator measures Times instead of the
 * font of the design system.
 */
const BASE_CSS = ['@dsn-starter-kit/components-html/src/body/body.css'];

/**
 * body.css hangs on the class `.dsn-body`, not on the element. A consumer
 * puts that class on their body themselves, so the measurement page does too.
 */
const BODY_CLASS = 'dsn-body';

/**
 * Measurement viewport. Mobile-first: a small-viewport design is 360px wide, and
 * there the fluid clamps resolve to their lower bound. The measured typography thus
 * matches the `start-default-vp-small` mode of the Density collection.
 */
const DEFAULT_VIEWPORT = { width: 360, height: 900 };

/**
 * Extra width for the second measurement used to recognise flexible grid tracks.
 * The browser resolves `1fr` to pixels before we can measure, so
 * the only way to tell `fr` from a fixed size is to see which
 * track grows when the container gets wider.
 */
const GRID_PROBE_DELTA = 240;

/**
 * Checks whether the matrix loads every `@dsn-depends-on` of its components.
 *
 * Since DR-2026-09 every component CSS declares at the top which other
 * layers it depends on. A matrix that does not load such a layer measures a component
 * that looks half finished, and that goes unnoticed: the measurement simply succeeds, only with
 * the wrong values.
 *
 * That is exactly what happened with Table. `table.css` depends on `button`,
 * the matrix did not load it, and the sort button was measured with the browser's
 * button chrome: 13.33px Arial and an `outset` border. Three warnings that
 * looked like a generator error, while the matrix simply loaded too little CSS.
 * After adding button.css Table went from 97 to 181
 * bindings.
 *
 * A warning and not an error: a matrix may deliberately leave out a dependency,
 * for example because that layer is not rendered in that variant.
 */
function checkDeclaredDependencies(files, warnings) {
  const loaded = new Set(files.map((file) => path.basename(file, '.css')));

  for (const file of files) {
    const source = fs.readFileSync(file, 'utf8');
    const declared = source.match(/\/\*\s*@dsn-depends-on:\s*([^*]+?)\s*\*\//);
    if (!declared) continue;

    const missing = declared[1]
      .split(',')
      .map((name) => name.trim())
      .filter((name) => name && !loaded.has(name));

    if (missing.length) {
      warnings.push(
        `${path.basename(file)} declareert @dsn-depends-on: ${missing.join(', ')}, maar die CSS staat niet in de css-lijst van de matrix. Het component wordt dan gemeten zonder die laag.`
      );
    }
  }
}

/**
 * Lets the CSS of a pseudo-element apply to a real element.
 *
 * The button of FileInput (`::file-selector-button`) and the fill of
 * ProgressBar (`::-webkit-progress-value`) are drawn by the browser in the
 * shadow DOM, so there is no node to measure. A matrix that lists such a
 * pseudo-element in `pseudoElements` renders a stand-in for it with
 * `data-pseudo="file-selector-button"`, as a direct child of the element. The
 * rules themselves stay those of the component CSS: only the selector is
 * rewritten, so the stand-in cannot drift away from the code.
 *
 * A name that no rule uses throws: the stand-in would be measured unstyled.
 */
function drawPseudoElements(css, names = []) {
  return names.reduce((result, name) => {
    if (!result.includes(`::${name}`)) {
      throw new Error(
        `pseudoElements noemt ::${name}, maar geen enkele regel in de geladen CSS gebruikt dat pseudo-element`
      );
    }
    return result.replaceAll(`::${name}`, ` > [data-pseudo='${name}']`);
  }, css);
}

/**
 * Renders each cell of the matrix and returns the computed tree per variant.
 *
 * @param {object} matrix A matrix definition from src/matrices/
 * @returns {Promise<Array<{variant: object, tree: object}>>}
 */
export async function extractMatrix(matrix) {
  const files = [...BASE_CSS, ...matrix.css].map((specifier) =>
    resolveCssPath(specifier)
  );
  checkDeclaredDependencies(files, matrix.warnings ?? (matrix.warnings = []));

  const stylesheets = drawPseudoElements(
    files.map((file) => readStylesheet(file)).join('\n'),
    matrix.pseudoElements
  );

  const fontLinks = (matrix.fonts ?? [])
    .map((href) => `<link rel="stylesheet" href="${href}">`)
    .join('');

  const viewport = matrix.viewport ?? DEFAULT_VIEWPORT;

  /**
   * The measurement viewport of one variant.
   *
   * Normally `matrix.viewport` applies to the whole matrix. A component with
   * layouts that take over from each other per viewport needs more: the
   * large layout of PageHeader is `display: none` below 64em and yields
   * nothing to measure at 360. Such a matrix sets `viewports` and uses
   * `viewportAxis` to point at the axis that chooses between them, and then each variant is
   * measured at its own width.
   */
  const viewportFor = (combination) => {
    if (!matrix.viewports) {
      return { ...viewport, wrapperStyle: matrix.wrapperStyle };
    }

    const key = combination[matrix.viewportAxis];
    const entry = matrix.viewports[key];
    if (!entry) {
      throw new Error(
        `${matrix.component}: geen viewport voor ${matrix.viewportAxis}=${key}; bekende waarden: ${Object.keys(matrix.viewports).join(', ')}`
      );
    }

    return {
      width: entry.width,
      height: entry.height ?? viewport.height,
      wrapperStyle: entry.wrapperStyle ?? matrix.wrapperStyle,
    };
  };

  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport });

  // The token reader goes into the page as text. It is reinstalled per
  // variant: `setContent` replaces the stylesheets, and the reader builds
  // a cascade index from them on first use.
  const installTokenReader = `window.__dsnReadTokenSources = (${createTokenReader.toString()})(${JSON.stringify(TRACKED_PROPERTIES)});`;

  // `skipVariant` leaves out combinations that mean nothing: a disabled
  // button has no hover. See `flags.js`.
  const combinations = cartesian(matrix.axes ?? {}).filter(
    (combination) => !matrix.skipVariant?.(combination)
  );
  const results = [];

  const documentFor = (combination, wrapperStyle) =>
    `<!doctype html><html><head><meta charset="utf-8"><style>
       /* Neutral background so the component itself is the only source of
          layout and no body margins leak in. */
       *, *::before, *::after { box-sizing: border-box; }

       /* Disable transitions and animations. During a transition
          getComputedStyle reads the intermediate value, not the final value, and then we measure
          halfway through a hover color or an icon that is still fading in. */
       *, *::before, *::after {
         transition: none !important;
         animation: none !important;
       }

       /* With the wide second measurement the wrapper sticks out of the viewport;
          without this a scrollbar shifts the layout. */
       body { margin: 0; padding: 40px; background: #fff; overflow: hidden; }
     </style>${fontLinks}<style>${stylesheets}</style></head>
     <body class="${BODY_CLASS}"><div style="${wrapperStyle}">${matrix.render(combination)}</div></body></html>`;

  /**
   * Puts one variant in the page and measures it.
   * `extraWidth` only widens the wrapper, not the viewport, so the
   * fluid typography stays pinned to the measurement viewport.
   */
  const render = async (combination, extraWidth) => {
    const variantViewport = viewportFor(combination);

    // Only set it if it changes: every setViewportSize forces a
    // layout recalculation.
    const current = page.viewportSize();
    if (
      current.width !== variantViewport.width ||
      current.height !== variantViewport.height
    ) {
      await page.setViewportSize({
        width: variantViewport.width,
        height: variantViewport.height,
      });
    }

    const wrapperStyle = extraWidth
      ? `${variantViewport.wrapperStyle ?? ''};width:${variantViewport.width + extraWidth}px`
      : (variantViewport.wrapperStyle ?? '');

    await page.setContent(documentFor(combination, wrapperStyle), {
      waitUntil: 'load',
    });

    // States that cannot be expressed in markup (like the
    // indeterminate property of a checkbox) are set here.
    if (matrix.domSetup) {
      await page.evaluate(`(() => { ${matrix.domSetup} })()`);
    }

    // Without document.fonts.ready the first variant still measures with a
    // fallback font and the widths differ from the rest.
    await page.evaluate(() => document.fonts.ready);

    // The cursor stays where it was between variants. Without moving it
    // away first, every variant after a hover variant also measures as hover,
    // because the element is in the same spot.
    await page.mouse.move(0, 0);

    // The pseudo state can be on any axis, not necessarily on an axis that
    // happens to be called 'state'.
    const pseudo = Object.values(combination)
      .map((value) => matrix.pseudoStates?.[value])
      .find(Boolean);

    // Where the mouse must go. By default the centre of the root, and that works
    // as long as the root itself carries the style. Not with CheckboxOption: the
    // hover style hangs on the `<input>`, which lies over the control,
    // while the centre of the root falls in the label text. An input is a
    // sibling of the control and not an ancestor, so hovering over the text yields
    // no state there at all. `pseudoTarget` then aims the mouse at the
    // layer that does have the state.
    const target = matrix.pseudoTarget
      ? `[data-figma-root] ${matrix.pseudoTarget}`
      : '[data-figma-root]';

    if (pseudo === 'hover') await page.hover(target);
    // `:focus-visible` only arises with keyboard focus; a
    // programmatic `.focus()` does not set it in Chromium. Tab lands on the
    // first focusable element, so a matrix with a focus axis should render only
    // one.
    if (pseudo === 'focus') await page.keyboard.press('Tab');
    // `:active` is not a state you can set: a mouse button must be
    // pressed over the element. In the browser `:hover` then applies too,
    // and the CSS relies on that (`:hover` first, `:active` after), so this is
    // exactly what a user sees while clicking.
    if (pseudo === 'active') {
      await page.hover(target);
      await page.mouse.down();
    }

    await page.evaluate(installTokenReader);

    const tree = await page.evaluate(domWalker, [
      CAPTURED_PROPERTIES,
      VISUALLY_HIDDEN_CLASS,
    ]);

    // Release the button again. A pressed mouse button persists between variants,
    // just like the cursor position, and then everything after an active variant also measures
    // as active.
    if (pseudo === 'active') await page.mouse.up();

    return tree;
  };

  const hasGrid = (node) =>
    Boolean(node.styles?.display?.endsWith('grid')) ||
    (node.children ?? []).some(hasGrid);

  try {
    for (const combination of combinations) {
      const tree = await render(combination);

      // The second measurement costs an extra render, so only do it if there
      // actually is a grid in it whose tracks can be interpreted.
      const wideTree = hasGrid(tree)
        ? await render(combination, GRID_PROBE_DELTA)
        : undefined;

      results.push({
        variant: combination,
        tree,
        wideTree,
        // Which index the bindings of this variant must use: the modes
        // of `dsn/Density` depend on the measured width.
        viewportWidth: viewportFor(combination).width,
      });
    }
  } finally {
    await browser.close();
  }

  return results;
}

/** All combinations of the axes, in stable order. */
export function cartesian(axes) {
  return Object.entries(axes).reduce(
    (accumulator, [name, values]) =>
      accumulator.flatMap((base) =>
        values.map((value) => ({ ...base, [name]: value }))
      ),
    [{}]
  );
}
