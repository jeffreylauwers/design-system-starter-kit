/**
 * The part of the measurement that runs in the browser.
 *
 * `domWalker` goes to the measurement page with `page.evaluate`, and Playwright
 * only sends the source code of the function along for that. So it may not
 * use anything from outside: no imports, no other functions from this file.
 * What it needs (`CAPTURED_PROPERTIES`, `VISUALLY_HIDDEN_CLASS`) it gets
 * as an argument.
 */

/**
 * Properties we read. Anything not listed here does not exist for the
 * generator, so this list is the actual scope of the conversion.
 */
export const CAPTURED_PROPERTIES = [
  'display',
  'flexDirection',
  'flexWrap',
  'gap',
  'rowGap',
  'columnGap',
  'alignItems',
  'justifyContent',
  'alignSelf',
  // Only read to recognise FILL: a child with `flex: 1` in a row
  // fills the rest of that row, like the heading in the header of ModalDialog.
  'flexGrow',
  'gridTemplateColumns',
  'gridTemplateRows',
  'gridColumnStart',
  'gridColumnEnd',
  'gridRowStart',
  'gridRowEnd',
  'top',
  'right',
  'bottom',
  'left',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'minWidth',
  'minHeight',
  // A block centred with a maximum width (the inner of
  // PageHeader and PageFooter); see `maxWidthFrom` in to-figma.js.
  'maxWidth',
  'backgroundColor',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderTopColor',
  'borderRightColor',
  'borderBottomColor',
  'borderLeftColor',
  // Per side, not the shorthand: with different borders the browser returns
  // "none none none solid" there and nothing can be derived from it.
  'borderTopStyle',
  'borderRightStyle',
  'borderBottomStyle',
  'borderLeftStyle',
  // The focus ring; see `focusRingFrom` in styles-from-css.js.
  'outlineStyle',
  'outlineWidth',
  'outlineColor',
  'outlineOffset',
  'borderTopLeftRadius',
  'borderTopRightRadius',
  'borderBottomLeftRadius',
  'borderBottomRightRadius',
  'color',
  'fontFamily',
  'fontSize',
  'fontWeight',
  'fontStyle',
  'lineHeight',
  'letterSpacing',
  'textAlign',
  'textDecorationLine',
  'textTransform',
  'opacity',
  'boxShadow',
  'position',
  'overflow',
  // Only read to recognise the visually-hidden technique, like the
  // label of an icon-only Button. See `isVisuallyHidden` in to-figma.js.
  'clipPath',
  // A height that follows from the width, like the image placeholder of Card:
  // not the height of the content.
  'aspectRatio',
  // The scale mode of the image fill of an `<img>`.
  'objectFit',
  // `transform` is only read to extract a rotation from it, like the
  // chevron of Details that flips as soon as the panel is open. See
  // `rotationFrom` in to-figma.js.
  'transform',
];

/**
 * Class that makes an element meant for screen readers only. Such
 * elements are clipped off screen at 1x1px and have no counterpart
 * in Figma; they would only yield an invisible 1px node.
 */
export const VISUALLY_HIDDEN_CLASS = 'dsn-visually-hidden';

/**
 * Walks the DOM inside the browser and returns a tree with, per element,
 * the computed styles and the position relative to the root.
 */
/* c8 ignore start - runs in the browser context, not in Node */
export function domWalker([properties, hiddenClass]) {
  const root = document.querySelector('[data-figma-root]');
  if (!root) throw new Error('geen [data-figma-root] gevonden');

  // `text-decoration` does not inherit, but the browser does draw an underline
  // across the text in an element: the `<span>` with the label of Link
  // itself has `none`, and is still underlined because the `<a>` around it
  // is. This finds the ancestor the line comes from. An absolute,
  // floating or atomic inline element (inline-block, inline-flex) gets
  // no line from outside, so the search stops there; also at the root, so
  // the wrapper of the matrix does not count.
  const blocksDecoration = (style) =>
    style.position === 'absolute' ||
    style.position === 'fixed' ||
    style.float !== 'none' ||
    /^inline-(block|flex|grid|table)$/.test(style.display);

  const propagatedDecoration = (element, computed) => {
    let current = element;
    let style = computed;
    while (current !== root && !blocksDecoration(style)) {
      const parent = current.parentElement;
      if (!parent) break;
      const parentStyle = getComputedStyle(parent);
      if (parentStyle.textDecorationLine !== 'none') {
        return parentStyle.textDecorationLine;
      }
      current = parent;
      style = parentStyle;
    }
    return 'none';
  };

  // An SVG shape that gets its style from the CSS. What goes along per shape:
  // the presentation properties that draw the shape.
  const SHAPE_SELECTOR = 'circle, ellipse, line, path, polygon, polyline, rect';
  const SHAPE_STYLES = [
    ['fill', 'fill'],
    ['fillOpacity', 'fill-opacity'],
    ['stroke', 'stroke'],
    ['strokeOpacity', 'stroke-opacity'],
    ['strokeWidth', 'stroke-width'],
    ['strokeDasharray', 'stroke-dasharray'],
    ['strokeDashoffset', 'stroke-dashoffset'],
    ['strokeLinecap', 'stroke-linecap'],
    ['strokeLinejoin', 'stroke-linejoin'],
  ];
  // Lengths are in px in the computed style, and in an SVG attribute they are
  // user units of the viewBox: `2px` becomes `2`.
  const userUnits = (value) =>
    String(value).replace(/px/g, '').replace(/,\s*/g, ' ');

  /**
   * The shapes of an SVG that is not an icon, with their style from the CSS.
   *
   * An icon carries its drawing in the markup and takes its color from
   * `currentColor`. The circles of Spinner do not: color, stroke width and dashes
   * are in `spinner.css`, and `outerHTML` has none of that. This writes
   * that style as attributes into a copy of the SVG, with the measured size as
   * `width` and `height`, so Figma scales the strokes along like the browser.
   *
   * Per shape the colors and the stroke width go along too, with their tokens, so the
   * generator can bind the strokes per shape. The stroke width is what is on
   * screen: the value from the CSS times the scale of the viewBox.
   */
  /**
   * A circle with a single dash (the arc of Spinner) as an arc path.
   *
   * Figma applies a dash pattern per curve segment of the vector, and a
   * circle consists of four segments there: `47 16` became four short
   * dashes instead of one arc. If only one dash fits on the circumference,
   * it is an arc, and that draws a path without dashes the same in every
   * program. It starts where the browser starts a circle (right,
   * at three o'clock) and runs clockwise.
   */
  const singleDashArc = (shape, computed) => {
    if (shape.tagName.toLowerCase() !== 'circle') return null;
    const dashes = userUnits(computed.strokeDasharray).split(/\s+/).map(Number);
    if (dashes.length !== 2 || dashes.some(Number.isNaN)) return null;
    if (Number.parseFloat(computed.strokeDashoffset) !== 0) return null;

    const cx = shape.cx.baseVal.value;
    const cy = shape.cy.baseVal.value;
    const r = shape.r.baseVal.value;
    const [dash, gap] = dashes;
    if (dash + gap < 2 * Math.PI * r - 0.5 || dash >= 2 * Math.PI * r) {
      return null;
    }

    const angle = dash / r;
    const round = (value) => Math.round(value * 1000) / 1000;
    const endX = round(cx + r * Math.cos(angle));
    const endY = round(cy + r * Math.sin(angle));
    const large = angle > Math.PI ? 1 : 0;
    return `M${round(cx + r)} ${round(cy)}A${r} ${r} 0 ${large} 1 ${endX} ${endY}`;
  };

  const readShapes = (svg) => {
    const shapes = Array.from(svg.querySelectorAll(SHAPE_SELECTOR));
    if (!shapes.length) return null;

    const rect = svg.getBoundingClientRect();
    const copy = svg.cloneNode(true);
    copy.setAttribute('width', String(Math.round(rect.width * 100) / 100));
    copy.setAttribute('height', String(Math.round(rect.height * 100) / 100));
    const copies = Array.from(copy.querySelectorAll(SHAPE_SELECTOR));

    const measured = shapes.map((shape, index) => {
      const computed = getComputedStyle(shape);
      for (const [property, attribute] of SHAPE_STYLES) {
        copies[index].setAttribute(attribute, userUnits(computed[property]));
      }
      const arc = singleDashArc(shape, computed);
      if (arc) {
        const path = document.createElementNS(svg.namespaceURI, 'path');
        for (const { name, value } of copies[index].attributes) {
          if (!['cx', 'cy', 'r', 'stroke-dasharray'].includes(name)) {
            path.setAttribute(name, value);
          }
        }
        path.setAttribute('d', arc);
        copies[index].replaceWith(path);
      }
      const scale = shape.getScreenCTM()?.a ?? 1;
      return {
        name: shape.classList[0] ?? shape.tagName.toLowerCase(),
        fill: computed.fill,
        stroke: computed.stroke,
        strokeWeight:
          Math.round(Number.parseFloat(computed.strokeWidth) * scale * 100) /
          100,
        tokens: window.__dsnReadTokenSources(shape),
      };
    });

    // Only after measuring: the attributes are then on the copy.
    return { svg: copy.outerHTML, shapes: measured };
  };

  const readStyles = (element, pseudo = null) => {
    const computed = getComputedStyle(element, pseudo);
    const result = {};
    for (const property of properties) result[property] = computed[property];
    if (!pseudo && result.textDecorationLine === 'none') {
      result.textDecorationLine = propagatedDecoration(element, computed);
    }
    return result;
  };

  const px = (value) => Number.parseFloat(value) || 0;
  const round = (value) => Math.round(value * 100) / 100;

  // ---------------------------------------------------------------------------
  // List markers
  //
  // `::marker` is a pseudo-element and so not a DOM node, but it is part
  // of what the user sees. Here it becomes a layer: the list item becomes a
  // row with a marker column and the text next to it. In the browser that column sits
  // in the `padding-inline-start` of the list, so that padding moves to
  // the item, as `minWidth` of the column and with the same token.
  // ---------------------------------------------------------------------------

  // `list-style-type` -> the character the browser renders. Only what the design
  // system uses plus the common neighbours; anything else produces a warning
  // instead of an invented character.
  const SYMBOLS = { disc: '•', circle: '◦', square: '▪' };
  const roman = (value) => {
    const table = [
      [1000, 'm'],
      [900, 'cm'],
      [500, 'd'],
      [400, 'cd'],
      [100, 'c'],
      [90, 'xc'],
      [50, 'l'],
      [40, 'xl'],
      [10, 'x'],
      [9, 'ix'],
      [5, 'v'],
      [4, 'iv'],
      [1, 'i'],
    ];
    let rest = value;
    let out = '';
    for (const [amount, letters] of table) {
      while (rest >= amount) {
        out += letters;
        rest -= amount;
      }
    }
    return out;
  };
  const alpha = (value) => {
    let rest = value;
    let out = '';
    while (rest > 0) {
      rest -= 1;
      out = String.fromCharCode(97 + (rest % 26)) + out;
      rest = Math.floor(rest / 26);
    }
    return out;
  };
  const ORDINALS = {
    decimal: (n) => `${n}`,
    'decimal-leading-zero': (n) => (n < 10 && n >= 0 ? `0${n}` : `${n}`),
    'lower-roman': roman,
    'upper-roman': (n) => roman(n).toUpperCase(),
    'lower-alpha': alpha,
    'lower-latin': alpha,
    'upper-alpha': (n) => alpha(n).toUpperCase(),
    'upper-latin': (n) => alpha(n).toUpperCase(),
  };

  const isListItem = (element) =>
    element?.nodeType === Node.ELEMENT_NODE &&
    getComputedStyle(element).display === 'list-item';

  // A marker we draw: a list item with a character outside the text.
  // `inside` and `list-style-image` belong to the text itself and are left out
  // of consideration; they are not used in this design system either.
  const hasOutsideMarker = (element) => {
    if (!isListItem(element)) return false;
    const computed = getComputedStyle(element);
    return (
      computed.listStyleType !== 'none' &&
      computed.listStylePosition === 'outside' &&
      computed.listStyleImage === 'none'
    );
  };

  // The ordinal as the browser counts it: `start` and `reversed` on the
  // list, `value` on an item. The computed style does not expose the counter.
  const ordinalOf = (element) => {
    const list = element.parentElement;
    const items = Array.from(list?.children ?? []).filter(isListItem);
    const reversed = list?.tagName === 'OL' && list.reversed;
    const start =
      list?.tagName === 'OL' && list.hasAttribute('start')
        ? list.start
        : reversed
          ? items.length
          : 1;
    let value = start;
    for (const [index, item] of items.entries()) {
      if (item.hasAttribute('value'))
        value = Number(item.getAttribute('value'));
      else if (index > 0) value += reversed ? -1 : 1;
      if (item === element) return value;
    }
    return start;
  };

  const markerTextOf = (element) => {
    const type = getComputedStyle(element).listStyleType;
    if (SYMBOLS[type]) return SYMBOLS[type];
    const format = ORDINALS[type];
    return format ? `${format(ordinalOf(element))}.` : null;
  };

  // Width of a piece of text in the style of the marker. A space only
  // counts with `white-space: pre`.
  const textWidth = (element, text) => {
    const probe = document.createElement('span');
    const marker = getComputedStyle(element, '::marker');
    probe.style.cssText = `position:absolute;visibility:hidden;white-space:pre;font-family:${marker.fontFamily};font-size:${marker.fontSize};font-weight:${marker.fontWeight};font-style:${marker.fontStyle};letter-spacing:${marker.letterSpacing}`;
    probe.textContent = text;
    document.body.appendChild(probe);
    const width = probe.getBoundingClientRect().width;
    probe.remove();
    return width;
  };

  // The indentation the marker of an item sits in: the padding at the
  // inline-start of its list.
  const indentOf = (element) =>
    px(getComputedStyle(element.parentElement).paddingLeft);

  // The lists the root of the matrix is nested in. An item on the
  // second level sits in the marker column of the item above it; that is the
  // indentation the nested item must carry itself in Figma.
  const ancestorItems = (element) => {
    const found = [];
    for (
      let node = element.parentElement;
      node && node !== document.body;
      node = node.parentElement
    ) {
      if (hasOutsideMarker(node)) found.unshift(node);
    }
    return found;
  };

  const rootIndents =
    hasOutsideMarker(root) && getComputedStyle(root).direction === 'ltr'
      ? [...ancestorItems(root), root].map(indentOf)
      : [];

  // In Figma the root starts where its marker column starts, so the origin
  // shifts left along with it.
  const rootRect = root.getBoundingClientRect();
  const origin = {
    x: rootRect.x - rootIndents.reduce((sum, value) => sum + value, 0),
    y: rootRect.y,
  };

  // Styles for a layer the walker creates itself: everything neutral, except
  // what the layer has to do.
  const neutralStyles = (base, overrides) => ({
    ...base,
    display: 'block',
    flexDirection: 'row',
    flexWrap: 'nowrap',
    gap: '0px',
    rowGap: '0px',
    columnGap: '0px',
    alignItems: 'normal',
    justifyContent: 'normal',
    alignSelf: 'auto',
    flexGrow: '0',
    paddingTop: '0px',
    paddingRight: '0px',
    paddingBottom: '0px',
    paddingLeft: '0px',
    minWidth: 'auto',
    minHeight: 'auto',
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderTopWidth: '0px',
    borderRightWidth: '0px',
    borderBottomWidth: '0px',
    borderLeftWidth: '0px',
    borderTopStyle: 'none',
    borderRightStyle: 'none',
    borderBottomStyle: 'none',
    borderLeftStyle: 'none',
    borderTopLeftRadius: '0px',
    borderTopRightRadius: '0px',
    borderBottomLeftRadius: '0px',
    borderBottomRightRadius: '0px',
    opacity: '1',
    boxShadow: 'none',
    position: 'static',
    overflow: 'visible',
    transform: 'none',
    ...overrides,
  });

  /**
   * Turns a list item into a row: [indentation...] [marker] [content].
   *
   * Works on the already measured node. The marker column is exactly as wide as
   * the indentation of the list (a `minWidth` with the token of that padding), the marker
   * is right-aligned in it, with the space of one space character to the text. That is how the
   * browser places it too: the character plus a space, against the text.
   */
  const withMarker = (element, node, indents) => {
    const text = markerTextOf(element);
    if (text === null) {
      node.notes = [
        ...(node.notes ?? []),
        `list-style-type ${getComputedStyle(element).listStyleType} kent de generator niet, de marker is weggelaten`,
      ];
      return;
    }
    if (getComputedStyle(element).direction !== 'ltr') {
      node.notes = [
        ...(node.notes ?? []),
        'een marker in een rechts-naar-links lijst wordt nog niet getekend',
      ];
      return;
    }

    const own = indents[indents.length - 1];
    const before = indents.slice(0, -1);
    const total = indents.reduce((sum, value) => sum + value, 0);
    const lineHeight =
      px(node.styles.lineHeight) || px(node.styles.fontSize) * 1.2;
    // Measured separately and not as the difference between "1. " and "1.": that difference
    // depends on the kerning with the preceding character, and then each item would get
    // a slightly different padding and each instance an override.
    const space = round(textWidth(element, ' '));

    const markerStyles = readStyles(element, '::marker');
    const parentTokens = window.__dsnReadTokenSources(element.parentElement);

    const x = node.rect.x - total;
    const ancestors = ancestorItems(element);
    // The padding token of the list the item sits in at level `index`.
    const indentToken = (index) =>
      window.__dsnReadTokenSources(ancestors[index].parentElement)[
        'padding-left'
      ];

    const marker = {
      tag: 'marker',
      classes: [],
      synthetic: 'marker',
      rect: {
        x: round(x + before.reduce((s, v) => s + v, 0)),
        y: node.rect.y,
        width: round(Math.max(own, textWidth(element, `${text} `))),
        height: round(lineHeight),
      },
      styles: neutralStyles(node.styles, {
        display: 'inline-flex',
        alignItems: 'flex-start',
        justifyContent: 'flex-end',
        paddingRight: `${space}px`,
        minWidth: `${own}px`,
      }),
      tokens: parentTokens['padding-left']
        ? { 'min-width': parentTokens['padding-left'] }
        : {},
      slot: null,
      instance: null,
      instanceVariant: null,
      children: [
        {
          kind: 'text',
          text,
          slot: element.dataset.figmaMarkerSlot || null,
          textStyles: {
            ...node.styles,
            ...markerStyles,
            lineHeight:
              markerStyles.lineHeight === 'normal'
                ? node.styles.lineHeight
                : markerStyles.lineHeight,
            textAlign: 'right',
          },
          textTokens: window.__dsnReadTokenSources(element, '::marker'),
        },
      ],
    };

    // More than one child (text with a link in it, a nested list) goes into
    // a block of its own next to the marker, so it wraps together and the marker
    // stays with the first line.
    const content =
      node.children.length > 1
        ? [
            {
              tag: 'content',
              classes: [],
              synthetic: 'content',
              rect: { ...node.rect },
              styles: neutralStyles(node.styles, { flexGrow: '1' }),
              tokens: node.tokens,
              slot: null,
              instance: null,
              instanceVariant: null,
              children: node.children,
            },
          ]
        : node.children;

    // A row: marker and content side by side, aligned to the top so the
    // marker stays with the first line.
    const row = {
      display: 'flex',
      flexDirection: 'row',
      flexWrap: 'nowrap',
      alignItems: 'flex-start',
      justifyContent: 'flex-start',
      gap: '0px',
      rowGap: '0px',
      columnGap: '0px',
    };

    // The indentation of the lists above. The first is the padding of the
    // item itself; each following level is a frame around marker and content, with
    // the padding of its list. That way each level uses its own token, and
    // every layer has content to hug: an empty layer consisting only of
    // padding does not hug in Figma, and stayed at 100 by 100 there.
    let children = [marker, ...content];
    for (let index = before.length - 1; index >= 1; index -= 1) {
      const start = x + before.slice(0, index).reduce((s, v) => s + v, 0);
      const token = indentToken(index);
      children = [
        {
          tag: 'indent',
          classes: [],
          synthetic: 'indent',
          rect: {
            x: round(start),
            y: node.rect.y,
            width: round(x + node.rect.width + total - start),
            height: node.rect.height,
          },
          styles: neutralStyles(node.styles, {
            ...row,
            flexGrow: '1',
            paddingLeft: `${before[index]}px`,
          }),
          tokens: token ? { 'padding-left': token } : {},
          slot: null,
          instance: null,
          instanceVariant: null,
          children,
        },
      ];
    }

    node.styles = { ...node.styles, ...row };
    node.rect = {
      ...node.rect,
      x: round(x),
      width: round(node.rect.width + total),
    };
    if (before.length) {
      const token = indentToken(0);
      node.styles.paddingLeft = `${before[0]}px`;
      node.tokens = { ...node.tokens };
      if (token) node.tokens['padding-left'] = token;
      else delete node.tokens['padding-left'];
    }
    node.children = children;
    node.drawsMarker = true;
  };

  // Only these fields render a `::placeholder`. A `type="date"` or
  // `type="time"` shows its format hint (`dd-mm-jjjj`) in the text color of
  // the field itself, so there the style and tokens of the element apply.
  const PLACEHOLDER_TYPES = new Set([
    'text',
    'search',
    'email',
    'tel',
    'url',
    'password',
    'number',
  ]);
  const showsPlaceholder = (element) =>
    element.tagName === 'TEXTAREA' ||
    (element.tagName === 'INPUT' && PLACEHOLDER_TYPES.has(element.type));

  // The style of `::placeholder`, on top of the style of the field. For a
  // pseudo-element Chromium sometimes returns `line-height: normal` while the text
  // uses the line height of the field; that then comes from the field.
  const placeholderStyles = (element) => {
    const own = readStyles(element);
    const pseudo = readStyles(element, '::placeholder');
    return {
      ...own,
      ...pseudo,
      lineHeight:
        pseudo.lineHeight === 'normal' ? own.lineHeight : pseudo.lineHeight,
    };
  };

  // The picture in an `<img>` as a PNG, because `figma.createImage` does not
  // accept SVG. Only an embedded source: the canvas refuses to give back the
  // pixels of a picture from another origin.
  const PICTURE_WIDTH = 800;
  const pictureOf = (image) => {
    if (!image.src.startsWith('data:') || !image.naturalWidth) return null;
    const canvas = document.createElement('canvas');
    canvas.width = PICTURE_WIDTH;
    canvas.height = Math.round(
      (PICTURE_WIDTH * image.naturalHeight) / image.naturalWidth
    );
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/png').split(',')[1];
  };

  const visit = (element) => {
    const rect = element.getBoundingClientRect();
    const node = {
      tag: element.tagName.toLowerCase(),
      classes: Array.from(element.classList),
      rect: {
        x: Math.round((rect.x - origin.x) * 100) / 100,
        y: Math.round((rect.y - origin.y) * 100) / 100,
        width: Math.round(rect.width * 100) / 100,
        height: Math.round(rect.height * 100) / 100,
      },
      styles: readStyles(element),
      // Which token supplied each measured property; the basis for the
      // variable bindings in Figma.
      tokens: window.__dsnReadTokenSources(element),
      // The layer a component property will be attached to. The matrix sets
      // this attribute; without a marker in the markup the plugin would have to guess the layer
      // by class name, and that breaks as soon as the markup changes.
      slot: element.dataset.figmaSlot || null,
      // A subtree that is another component. Normally the generator recognises
      // that itself by the block class (`dsn-checkbox` in a CheckboxOption);
      // these two attributes are for what cannot be read from that. See
      // "Geneste componenten" in the README.
      instance: element.dataset.figmaInstance || null,
      instanceVariant: element.dataset.figmaVariant || null,
      instanceProperties: element.dataset.figmaProperties || null,
      // The children of this element go into a Figma slot, so a
      // designer can add or remove items or options themselves. The value is the
      // name of the slot. See "Slots" in the README.
      contentSlot: element.dataset.figmaChildren || null,
      // `data-figma-frame`: this element stays a frame, also if it only contains
      // text. A text layer has no minimum width in Figma, so without this the
      // value of RangeInput loses its. Padding keeps the frame by itself.
      keepFrame: element.dataset.figmaFrame !== undefined,
      children: [],
    };

    if (node.tag === 'img') node.image = pictureOf(element);

    // A text field has no text in the DOM: an entered value is a
    // property of the element, and a placeholder a pseudo-element. So there
    // is nothing to walk. The matrix uses `data-figma-value` or
    // `data-figma-placeholder` to say which text is there, and here it becomes a
    // text layer in the content box of the field.
    //
    // A value wins over a placeholder, just like in the browser. The
    // placeholder gets the style and tokens of `::placeholder`; a value
    // those of the field itself, and the text layer already inherits those from its parent.
    const fieldText =
      element.dataset.figmaValue ?? element.dataset.figmaPlaceholder;
    if (fieldText !== undefined) {
      const isValue = element.dataset.figmaValue !== undefined;
      const computed = getComputedStyle(element);
      const px = (value) => Number.parseFloat(value) || 0;
      const left = px(computed.borderLeftWidth) + px(computed.paddingLeft);
      const top = px(computed.borderTopWidth) + px(computed.paddingTop);
      const width =
        rect.width -
        left -
        px(computed.borderRightWidth) -
        px(computed.paddingRight);
      const lineHeight = px(computed.lineHeight) || px(computed.fontSize) * 1.2;

      node.children.push({
        kind: 'text',
        text: fieldText,
        slot: isValue ? 'value' : 'placeholder',
        rect: {
          x: Math.round((node.rect.x + left) * 100) / 100,
          y: Math.round((node.rect.y + top) * 100) / 100,
          width: Math.round(width * 100) / 100,
          height: Math.round(lineHeight * 100) / 100,
        },
        ...(isValue || !showsPlaceholder(element)
          ? {}
          : {
              textStyles: placeholderStyles(element),
              textTokens: window.__dsnReadTokenSources(
                element,
                '::placeholder'
              ),
            }),
      });
      return node;
    }

    // SVG is not walked: it becomes a single vector node in Figma.
    if (node.tag === 'svg') {
      node.kind = 'vector';
      node.svg = element.outerHTML;
      // Without a name every icon layer in Figma is called "icon" and a designer spends
      // the rest of the file opening them up to see which icon it is.
      node.iconName = element.dataset.icon || null;
      // An SVG that is not an icon (the circles of Spinner) gets its style
      // from the CSS, and that does not go along in `outerHTML`. See `readShapes`.
      if (!node.iconName) {
        const shapes = readShapes(element);
        if (shapes) {
          node.shapes = shapes.shapes;
          node.svg = shapes.svg;
        }
      }
      return node;
    }

    // Figma places children in auto layout in the order of the array, so
    // that must be the visual order and not the DOM order. In a flex
    // or grid container `order` changes it, as with the pre-header of
    // Card (DR-2026-11). The sort is stable: equal `order` keeps the
    // DOM order, and text nodes count as `order: 0`, just like in the browser.
    const display = getComputedStyle(element).display;
    const ordersChildren = /flex|grid/.test(display);
    const orderOf = (child) =>
      ordersChildren && child.nodeType === Node.ELEMENT_NODE
        ? Number.parseInt(getComputedStyle(child).order, 10) || 0
        : 0;
    const childNodes = Array.from(element.childNodes)
      .map((child, index) => ({ child, index, order: orderOf(child) }))
      .sort((a, b) => a.order - b.order || a.index - b.index)
      .map(({ child }) => child);

    for (const child of childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        const text = child.textContent.trim();
        if (text) {
          // The width of the text itself, so the generator can check whether
          // a flex item fits exactly around its content (`shrinksInRow`). Deliberately
          // not `rect`: that is how the placement recognises an element.
          const range = document.createRange();
          range.selectNodeContents(child);
          const bounds = range.getBoundingClientRect();
          node.children.push({
            kind: 'text',
            text,
            textRect: { width: Math.round(bounds.width * 100) / 100 },
          });
        }
        continue;
      }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      if (child.classList.contains(hiddenClass)) continue;

      const childStyles = getComputedStyle(child);
      // Fully transparent elements (like the native input under a
      // custom control) only yield an invisible node in Figma.
      if (childStyles.opacity === '0') continue;
      // `display: none` does not render, so there is nothing to measure: without this
      // rule such an element ends up in Figma as a 0x0 layer, with its
      // children below it. Visible in the compact BreadcrumbNavigation, where
      // a container query hides all items but one.
      if (childStyles.display === 'none') continue;
      // `visibility: hidden` does take up space but draws nothing. A layer
      // that only takes up space is not a layer in Figma but padding.
      if (childStyles.visibility === 'hidden') continue;
      // A closed `<details>` does not hide its content with `display: none`
      // but in a slot the browser does not render: the computed display
      // stays `block` and the three rules above therefore do not catch it. Without
      // this rule that content ends up in Figma as a 0x0 frame, and because
      // such a frame grows around its text on HUG, the closed state looks
      // open in Figma.
      //
      // This is deliberately based on the tag and not on "rect is 0x0": an `<option>`
      // in a `<select>` has no box either, and that one does carry the text and the
      // slot marker of Select.
      if (
        element.tagName === 'DETAILS' &&
        !element.open &&
        child.tagName !== 'SUMMARY'
      ) {
        continue;
      }
      // `data-figma-unwrap`: this element does not become a layer in Figma, its
      // children move up one level. For a wrapper that only exists for the
      // semantics, like the `<li>` around a button in ActionGroup: in a
      // slot a designer drags a Button, not an `<li>` with a Button in it.
      // Only if the element itself draws nothing or takes up no space, otherwise
      // something visible disappears.
      if (child.dataset.figmaUnwrap !== undefined) {
        const drawn = [
          'paddingTop',
          'paddingRight',
          'paddingBottom',
          'paddingLeft',
          'marginTop',
          'marginRight',
          'marginBottom',
          'marginLeft',
          'borderTopWidth',
          'borderRightWidth',
          'borderBottomWidth',
          'borderLeftWidth',
        ].filter((field) => Number.parseFloat(childStyles[field]) !== 0);
        const background = childStyles.backgroundColor;
        if (background !== 'rgba(0, 0, 0, 0)' && background !== 'transparent') {
          drawn.push('backgroundColor');
        }
        if (childStyles.backgroundImage !== 'none') {
          drawn.push('backgroundImage');
        }
        if (drawn.length) {
          throw new Error(
            `data-figma-unwrap op .${child.classList[0] ?? child.tagName.toLowerCase()}, maar dat element tekent zelf iets (${drawn.join(', ')}). Weglaten zou dat uit Figma halen.`
          );
        }
        const unwrapped = visit(child);
        // A block with one inline child, like the heading of Card with the
        // stretched link in it: the child takes the place of the block. An
        // inline element is as wide as its text, so without this the heading lost
        // its FILL and long text no longer wrapped in Figma.
        const [only] = unwrapped.children;
        if (
          unwrapped.children.length === 1 &&
          only.rect &&
          only.styles?.display === 'inline' &&
          !childStyles.display.startsWith('inline')
        ) {
          only.rect = { ...unwrapped.rect };
        }
        node.children.push(...unwrapped.children);
        continue;
      }
      node.children.push(visit(child));
    }

    if (hasOutsideMarker(element)) {
      withMarker(
        element,
        node,
        element === root ? rootIndents : [indentOf(element)]
      );
    }

    // The indentation of this list now sits in the marker column of its items.
    // If the list kept it too, everything would be indented twice.
    if (node.children.some((child) => child.drawsMarker)) {
      node.styles = { ...node.styles, paddingLeft: '0px' };
      if (node.tokens) delete node.tokens['padding-left'];
    }

    return node;
  };

  return visit(root);
}
/* c8 ignore stop */
