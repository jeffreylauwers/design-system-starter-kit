/**
 * Reads which token a computed value came from.
 *
 * The extractor measures the *computed* value (`rgb(27, 89, 164)`), but a
 * Figma binding needs the *name* (`--dsn-button-strong-background-color`).
 * That name only exists in the authored CSS, so that side has to go via the CSSOM.
 *
 * Note the difference with parsing CSS as a replacement for measuring: here the
 * measured value is not replaced, only given an origin. If the
 * origin is wrong, that fails in the verification in `bindings.js` (value of
 * the token against the measured value) and nothing is bound.
 *
 * This module is shot into the browser as text (`Function.prototype
 * .toString`), so everything must live inside the factory: imports and closures over
 * module scope do not survive that crossing.
 */

/**
 * Longhands whose origin is tracked. Anything not listed here
 * can never be bound.
 */
export const TRACKED_PROPERTIES = [
  'background-color',
  'color',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'outline-color',
  'outline-width',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'padding-top',
  'padding-right',
  'padding-bottom',
  'padding-left',
  'row-gap',
  'column-gap',
  'min-width',
  'min-height',
  'font-family',
  'font-size',
  'font-weight',
  // Not for binding, but to see whether the line height is a ratio.
  'line-height',
  // Not for binding, but to know whether the CSS sets the size explicitly.
  // Computed `width` is always a pixel value, so it cannot tell
  // whether it comes from a declaration or from the content. The cascade can.
  'width',
  'height',
  // A shadow becomes an effect style (one token for the whole value) or
  // separate effects with a binding per field; see effects.js.
  'box-shadow',
  // The maximum width of a centered block, and the margins that
  // center it (`margin-inline: auto`); see `maxWidthFrom` in to-figma.js.
  'max-width',
  'margin-left',
  'margin-right',
  // Not for binding, but to see `fr`: computed, every column is a
  // pixel size. See `rowGridLayoutFrom` in to-figma.js.
  'grid-template-columns',
  // The shapes in an SVG that is not an icon, such as the circles of Spinner.
  'fill',
  'stroke',
  'stroke-width',
];

/**
 * Builds the reader that runs in the browser.
 *
 * @returns {(element: Element) => Record<string, {chain: string[], value: string}>}
 */
/* c8 ignore start - runs in the browser context, not in Node */
export function createTokenReader(trackedProperties) {
  const TRACKED = new Set(trackedProperties);

  /** Properties that inherit; without a declaration of its own, the parent's counts. */
  const INHERITED = new Set([
    'color',
    'font-family',
    'font-size',
    'font-weight',
    'line-height',
    'fill',
    'stroke',
    'stroke-width',
  ]);

  const BORDER_STYLES = new Set([
    'none',
    'hidden',
    'dotted',
    'dashed',
    'solid',
    'double',
    'groove',
    'ridge',
    'inset',
    'outset',
  ]);

  const BORDER_WIDTH_KEYWORDS = new Set(['thin', 'medium', 'thick']);

  // ===========================================================================
  // TEXT HELPERS
  // ===========================================================================

  /**
   * Splits on a separator outside parentheses and quotes.
   * `var(--a, 1px) solid` must not fall apart in the middle of a var().
   */
  function splitTop(input, separator) {
    const parts = [];
    let depth = 0;
    let quote = null;
    let current = '';

    for (const char of String(input)) {
      if (quote) {
        current += char;
        if (char === quote) quote = null;
        continue;
      }
      if (char === '"' || char === "'") {
        quote = char;
        current += char;
        continue;
      }
      if (char === '(') depth += 1;
      if (char === ')') depth -= 1;

      const isSeparator =
        depth === 0 &&
        (separator === ' ' ? /\s/.test(char) : char === separator);
      if (isSeparator) {
        parts.push(current);
        current = '';
        continue;
      }
      current += char;
    }
    parts.push(current);
    return parts.map((part) => part.trim()).filter(Boolean);
  }

  /**
   * Specificity of one selector branch.
   *
   * An approximation, not a full implementation: `:is()` and `:has()` count their
   * arguments instead of taking the maximum. They do not occur in this design
   * system, and a miscalculation cannot yield a wrong binding here:
   * the chosen candidate is still checked against the
   * measured value in `bindings.js`.
   */
  function specificityOf(selector) {
    let rest = selector.replace(/:where\([^)]*\)/g, '');
    rest = rest.replace(/:(?:is|not|has|matches|any)\(/g, '(');

    const ids = rest.match(/#[\w-]+/g) ?? [];
    rest = rest.replace(/#[\w-]+/g, '');

    const pseudoElements = rest.match(/::[\w-]+/g) ?? [];
    rest = rest.replace(/::[\w-]+/g, '');

    const classes = rest.match(/\.[\w-]+/g) ?? [];
    const attributes = rest.match(/\[[^\]]*\]/g) ?? [];
    const pseudoClasses = rest.match(/:[\w-]+/g) ?? [];
    rest = rest.replace(/\.[\w-]+|\[[^\]]*\]|:[\w-]+/g, '');

    const elements = rest.match(/[a-zA-Z][\w-]*/g) ?? [];

    return (
      ids.length * 10000 +
      (classes.length + attributes.length + pseudoClasses.length) * 100 +
      (elements.length + pseudoElements.length)
    );
  }

  /**
   * Reads the authored declarations from a rule.
   *
   * Not via `rule.style.getPropertyValue`: as soon as a shorthand contains a `var()`
   * the browser postpones the expansion, and the longhands return an empty
   * string. The shorthand text itself is still in `cssText`.
   */
  function parseDeclarations(cssText) {
    const declarations = [];

    for (const part of splitTop(cssText, ';')) {
      const colon = part.indexOf(':');
      if (colon < 1) continue;

      const rawName = part.slice(0, colon).trim();
      // Custom properties are case-sensitive, ordinary properties are not.
      const name = rawName.startsWith('--') ? rawName : rawName.toLowerCase();

      let value = part.slice(colon + 1).trim();
      const important = /!\s*important$/i.test(value);
      if (important) value = value.replace(/!\s*important$/i, '').trim();

      declarations.push({ name, value, important });
    }

    return declarations;
  }

  // ===========================================================================
  // SHORTHAND EXPANSION
  // ===========================================================================

  /**
   * `1px 2px` -> [top, right, bottom, left].
   * Also works for the corners of border-radius, which follow the same 1-2-3-4 rule
   * (top-left, top-right, bottom-right, bottom-left).
   */
  function fourValues(parts) {
    const [a, b = a, c = a, d = b] = parts;
    return [a, b, c, d];
  }

  /** Physical name of a logical side, within writing-mode horizontal-tb. */
  function physicalSides(direction) {
    const rtl = direction === 'rtl';
    return {
      'block-start': 'top',
      'block-end': 'bottom',
      'inline-start': rtl ? 'right' : 'left',
      'inline-end': rtl ? 'left' : 'right',
    };
  }

  /** Physical corner of a logical corner name (`start-start` -> `top-left`). */
  function physicalCorners(direction) {
    const sides = physicalSides(direction);
    const corner = (block, inline) =>
      `${sides[`block-${block}`]}-${sides[`inline-${inline}`]}`;
    return {
      'start-start': corner('start', 'start'),
      'start-end': corner('start', 'end'),
      'end-start': corner('end', 'start'),
      'end-end': corner('end', 'end'),
    };
  }

  /**
   * `border: var(--w) solid var(--c)` -> width and color longhands.
   *
   * The grammar allows any order, so whatever is not a style keyword is
   * first classified by form (a number is a width, a color name a
   * color). Whatever is still a bare `var()` is then placed by name
   * (`-width` / `-color`) and otherwise in the usual order.
   * A wrong guess cannot become a wrong binding: `bindings.js` requires the
   * variable type to fit the field.
   */
  function expandBorder(sides, value) {
    const slots = { width: null, color: null };
    const pending = [];

    for (const part of splitTop(value, ' ')) {
      const lower = part.toLowerCase();
      if (BORDER_STYLES.has(lower)) continue;

      if (/^var\(/i.test(part)) {
        pending.push(part);
        continue;
      }
      if (/^-?[\d.]/.test(part) || BORDER_WIDTH_KEYWORDS.has(lower)) {
        slots.width = part;
        continue;
      }
      slots.color = part;
    }

    for (const part of pending) {
      const named = /--[\w-]*-width\s*[,)]/.test(part)
        ? 'width'
        : /--[\w-]*-color\s*[,)]/.test(part)
          ? 'color'
          : null;
      const slot = named ?? (slots.width === null ? 'width' : 'color');
      if (slots[slot] === null) slots[slot] = part;
    }

    const expanded = [];
    for (const side of sides) {
      if (slots.width) expanded.push([`border-${side}-width`, slots.width]);
      if (slots.color) expanded.push([`border-${side}-color`, slots.color]);
    }
    return expanded;
  }

  const ALL_SIDES = ['top', 'right', 'bottom', 'left'];
  const ALL_CORNERS = ['top-left', 'top-right', 'bottom-right', 'bottom-left'];

  /**
   * Converts one authored declaration to the longhands we track.
   * @returns {Array<[string, string]>}
   */
  function expand(name, value, direction) {
    const sides = physicalSides(direction);
    const corners = physicalCorners(direction);
    const parts = splitTop(value, ' ');

    // -- padding --------------------------------------------------------------
    if (name === 'padding') {
      return fourValues(parts).map((part, index) => [
        `padding-${ALL_SIDES[index]}`,
        part,
      ]);
    }
    if (name === 'padding-block' || name === 'padding-inline') {
      const axis = name.slice('padding-'.length);
      const [start, end = start] = parts;
      return [
        [`padding-${sides[`${axis}-start`]}`, start],
        [`padding-${sides[`${axis}-end`]}`, end],
      ];
    }
    const paddingLogical = name.match(
      /^padding-((?:block|inline)-(?:start|end))$/
    );
    if (paddingLogical) {
      return [[`padding-${sides[paddingLogical[1]]}`, value]];
    }

    // -- border-radius --------------------------------------------------------
    if (name === 'border-radius') {
      // The elliptical form (`10px / 20px`) has two radii per corner; Figma
      // knows only one, so there is nothing to bind there.
      if (value.includes('/')) return [];
      return fourValues(parts).map((part, index) => [
        `border-${ALL_CORNERS[index]}-radius`,
        part,
      ]);
    }
    const cornerLogical = name.match(
      /^border-((?:start|end)-(?:start|end))-radius$/
    );
    if (cornerLogical) {
      return [[`border-${corners[cornerLogical[1]]}-radius`, value]];
    }

    // -- border ---------------------------------------------------------------
    if (name === 'border') return expandBorder(ALL_SIDES, value);
    // `outline` has the same three parts, but no sides.
    if (name === 'outline') {
      return expandBorder(['top'], value).map(([longhand, part]) => [
        longhand.replace('border-top', 'outline'),
        part,
      ]);
    }
    if (name === 'border-width' || name === 'border-color') {
      const slot = name.slice('border-'.length);
      return fourValues(parts).map((part, index) => [
        `border-${ALL_SIDES[index]}-${slot}`,
        part,
      ]);
    }
    const borderSide = name.match(/^border-(top|right|bottom|left)$/);
    if (borderSide) return expandBorder([borderSide[1]], value);

    const borderLogicalAxis = name.match(/^border-(block|inline)$/);
    if (borderLogicalAxis) {
      const axis = borderLogicalAxis[1];
      return expandBorder(
        [sides[`${axis}-start`], sides[`${axis}-end`]],
        value
      );
    }
    const borderLogicalSide = name.match(
      /^border-((?:block|inline)-(?:start|end))(-(?:width|color))?$/
    );
    if (borderLogicalSide) {
      const side = sides[borderLogicalSide[1]];
      if (!borderLogicalSide[2]) return expandBorder([side], value);
      return [[`border-${side}${borderLogicalSide[2]}`, value]];
    }

    // -- margin ---------------------------------------------------------------
    if (name === 'margin') {
      return fourValues(parts).map((part, index) => [
        `margin-${ALL_SIDES[index]}`,
        part,
      ]);
    }
    if (name === 'margin-block' || name === 'margin-inline') {
      const axis = name.slice('margin-'.length);
      const [start, end = start] = parts;
      return [
        [`margin-${sides[`${axis}-start`]}`, start],
        [`margin-${sides[`${axis}-end`]}`, end],
      ];
    }
    const marginLogical = name.match(
      /^margin-((?:block|inline)-(?:start|end))$/
    );
    if (marginLogical) {
      return [[`margin-${sides[marginLogical[1]]}`, value]];
    }

    // -- max-size -------------------------------------------------------------
    const maxLogical = name.match(/^max-(block|inline)-size$/);
    if (maxLogical) {
      return [[maxLogical[1] === 'block' ? 'max-height' : 'max-width', value]];
    }

    // -- min-size -------------------------------------------------------------
    const minLogical = name.match(/^min-(block|inline)-size$/);
    if (minLogical) {
      // Within writing-mode horizontal-tb block is the height and inline the
      // width; the direction (ltr/rtl) does not matter for a size.
      return [[minLogical[1] === 'block' ? 'min-height' : 'min-width', value]];
    }

    // -- size -----------------------------------------------------------------
    // Only to know whether the CSS fixes a size (see `width` in
    // TRACKED_PROPERTIES). The design system writes logical properties, so
    // without this translation the generator did not see the width of Drawer and
    // ModalDialog and let them shrink to their content.
    const sizeLogical = name.match(/^(block|inline)-size$/);
    if (sizeLogical) {
      return [[sizeLogical[1] === 'block' ? 'height' : 'width', value]];
    }

    // -- background -----------------------------------------------------------
    // `background: var(--dsn-modal-dialog-background-color)` sets the
    // background color, just like the longhand. Without this translation the
    // root of ModalDialog, Popover and Drawer kept a fixed white fill, which
    // stayed white in dark mode; and because there is no winner then, also without
    // a message. The color is in the last layer. A guess at the wrong part
    // cannot become a wrong binding: bindings.js compares the value.
    if (name === 'background') {
      const layers = splitTop(value, ',');
      const last = splitTop(layers[layers.length - 1] ?? '', ' ');
      const colors = last.filter(
        (part) =>
          /^var\(/i.test(part) ||
          /^(#|rgba?\(|hsla?\(|oklch\(|color\(|color-mix\()/i.test(part)
      );
      return colors.length === 1 ? [['background-color', colors[0]]] : [];
    }

    // -- gap ------------------------------------------------------------------
    if (name === 'gap') {
      const [row, column = row] = parts;
      return [
        ['row-gap', row],
        ['column-gap', column],
      ];
    }

    return TRACKED.has(name) ? [[name, value]] : [];
  }

  // ===========================================================================
  // CASCADE
  // ===========================================================================

  let rules = null;

  /** All style rules in document order, media queries included. */
  function collectRules() {
    const collected = [];

    const visit = (list) => {
      for (const rule of list) {
        if (
          typeof CSSMediaRule !== 'undefined' &&
          rule instanceof CSSMediaRule
        ) {
          if (matchMedia(rule.conditionText).matches) visit(rule.cssRules);
          continue;
        }
        if (
          typeof CSSSupportsRule !== 'undefined' &&
          rule instanceof CSSSupportsRule
        ) {
          if (CSS.supports(rule.conditionText)) visit(rule.cssRules);
          continue;
        }
        if (rule.cssRules && !rule.selectorText) {
          // @layer en andere groeperende at-rules: gewoon doorlopen.
          visit(rule.cssRules);
          continue;
        }
        if (!rule.selectorText) continue;
        collected.push({
          selectorText: rule.selectorText,
          declarations: parseDeclarations(rule.style.cssText),
        });
      }
    };

    for (const sheet of document.styleSheets) {
      // A cross-origin stylesheet (the webfont CDN) cannot be read.
      try {
        visit(sheet.cssRules);
      } catch {
        continue;
      }
    }

    return collected;
  }

  const winnerCache = new WeakMap();

  /**
   * Pseudo-elements the reader knows. A rule like
   * `.dsn-text-input::placeholder` does not match the element itself
   * (`element.matches` even throws on it), so it is read separately:
   * the pseudo part removed, and the rest checked against the element.
   */
  const PSEUDO_ELEMENTS = new Set(['::placeholder', '::marker']);

  /**
   * The winning declaration per longhand for one element.
   *
   * Order as in the cascade: `!important` first, then specificity, then
   * document order. All rules have the same origin (author), so nothing else
   * plays a role.
   */
  function winnersFor(element, pseudo = null) {
    const byPseudo = winnerCache.get(element) ?? new Map();
    winnerCache.set(element, byPseudo);
    const cached = byPseudo.get(pseudo);
    if (cached) return cached;

    if (!rules) rules = collectRules();
    const direction = getComputedStyle(element).direction;
    const winners = new Map();

    let order = 0;
    const beats = (rank, previous) => {
      for (let index = 0; index < rank.length; index += 1) {
        if (rank[index] !== previous[index])
          return rank[index] > previous[index];
      }
      return false;
    };
    const consider = (name, value, important, specificity) => {
      order += 1;
      const rank = [important ? 1 : 0, specificity, order];
      const previous = winners.get(name);
      if (previous && !beats(rank, previous.rank)) return;
      winners.set(name, { value, rank });
    };

    const apply = (declarations, specificity) => {
      for (const declaration of declarations) {
        if (declaration.name.startsWith('--')) {
          consider(
            declaration.name,
            declaration.value,
            declaration.important,
            specificity
          );
          continue;
        }
        for (const [longhand, value] of expand(
          declaration.name,
          declaration.value,
          direction
        )) {
          if (!TRACKED.has(longhand)) continue;
          consider(longhand, value, declaration.important, specificity);
        }
      }
    };

    for (const rule of rules) {
      let specificity = -1;
      for (const branch of splitTop(rule.selectorText, ',')) {
        const trimmed = branch.trim();
        let target = trimmed;
        if (pseudo) {
          // Only rules for this pseudo-element, and then without that part.
          if (!trimmed.endsWith(pseudo)) continue;
          target = trimmed.slice(0, -pseudo.length);
          // `.dsn-unordered-list ::marker` has a space before the
          // pseudo part: that is `.dsn-unordered-list *::marker`, the marker of
          // every element inside it. Without the `*` the rest matches on the list
          // itself, and the item does not get the marker color.
          if (!target.trim() || /[\s>+~]$/.test(target)) target += '*';
        }
        try {
          if (!element.matches(target)) continue;
        } catch {
          continue;
        }
        // A pseudo-element counts as one element in the specificity.
        specificity = Math.max(
          specificity,
          specificityOf(target) + (pseudo ? 1 : 0)
        );
      }
      if (specificity < 0) continue;
      apply(rule.declarations, specificity);
    }

    // A style attribute beats every selector, but does not apply to a
    // pseudo-element.
    if (!pseudo && element.getAttribute('style')) {
      apply(parseDeclarations(element.style.cssText), 1000000);
    }

    byPseudo.set(pseudo, winners);
    return winners;
  }

  /** Value of a custom property: own declaration, otherwise that of an ancestor. */
  function customPropertyValue(element, name) {
    for (let node = element; node; node = node.parentElement) {
      const found = winnersFor(node).get(name);
      if (found) return found.value;
    }
    return null;
  }

  /**
   * Follows `var(--a)` -> `--a: var(--b)` until the chain stops.
   *
   * Only a value that consists *entirely* of one `var()` counts. A
   * `calc(var(--a) + var(--b))` combines two tokens and has no single
   * variable that can supply the value; it belongs in the report, not in a
   * binding.
   */
  function chainFor(element, value) {
    const chain = [];
    let current = value;

    for (let guard = 0; guard < 10; guard += 1) {
      const match = String(current)
        .trim()
        .match(/^var\(\s*--([A-Za-z0-9_-]+)\s*(?:,[\s\S]*)?\)$/);
      if (!match) break;

      const name = match[1];
      if (chain.includes(name)) break;
      chain.push(name);

      const next = customPropertyValue(element, `--${name}`);
      if (next === null) break;
      current = next;
    }

    return chain;
  }

  /**
   * Origin of every tracked property on this element.
   * @returns {Record<string, {chain: string[], value: string}>}
   */
  return function readTokenSources(element, pseudo = null) {
    if (pseudo && !PSEUDO_ELEMENTS.has(pseudo)) return {};
    const sources = {};

    for (const property of TRACKED) {
      let owner = element;
      // A pseudo-element inherits from its own element. Without a declaration of its own
      // for that property, the element's applies, and after that ordinary
      // inheritance.
      let winner =
        (pseudo && winnersFor(owner, pseudo).get(property)) ||
        winnersFor(owner).get(property);

      // `color: inherit` is not a value but a reference: the element takes over
      // the computed value of its parent. Without this step it would come in as a
      // winner without a var() chain and so drop out as "the value does not come
      // from one token". An icon in a StatusBadge got a fixed color that way
      // and did not follow the theme switch.
      const isInherit = (candidate) =>
        candidate && candidate.value.trim().toLowerCase() === 'inherit';

      while (
        (!winner || isInherit(winner)) &&
        INHERITED.has(property) &&
        owner.parentElement
      ) {
        owner = owner.parentElement;
        winner = winnersFor(owner).get(property);
      }
      if (!winner || isInherit(winner)) continue;

      sources[property] = {
        chain: chainFor(owner, winner.value),
        value: winner.value,
      };

      // A shadow with separate tokens per field (`inset 0 0 0
      // var(--spread) var(--color)`) has no chain as a whole, but each
      // part does. Per layer, per part, in the order of the declaration.
      if (property === 'box-shadow') {
        sources[property].layers = splitTop(winner.value, ',').map((layer) =>
          splitTop(layer, ' ').map((part) => ({
            text: part,
            chain: chainFor(owner, part),
          }))
        );
      }
    }

    return sources;
  };
}
/* c8 ignore stop */
