/**
 * Minimal imitation of the Figma Plugin API, enough to run the import logic
 * outside Figma.
 *
 * The mock is deliberately strict on the ordering requirements that cause real errors
 * in Figma, because those are exactly the bugs you otherwise only discover in the app:
 *
 * 1. setting `characters` before the font is loaded
 * 2. `layoutSizing*` on FILL while the parent has no auto layout
 * 3. `layoutSizing*` on HUG while the node itself has no layoutMode (a
 *    text layer is the exception: HUG means auto-width there)
 * 4. `gridColumnAnchorIndex` and `gridRowAnchorIndex` are read-only; placing
 *    in a grid goes via setGridChildPosition(rowIndex, columnIndex)
 * 5. `gridAutoTracks` is about adding rows automatically; the sizes of the
 *    tracks belong in `gridColumnSizes` and `gridRowSizes`
 * 6. `setBoundVariable` only accepts existing fields, and the type of the
 *    variable must fit the field (a color is not a padding)
 * 7. padding, itemSpacing and the minimum sizes only exist on a frame with
 *    auto layout
 * 8. `componentPropertyDefinitions` is keyed on `name#id` and the definition
 *    under it has no `name`; a clashing name is renamed, not
 *    refused
 * 9. a child of a component set carries a valid, unique variant name
 * 10. slots as measured in Figma for issue #450: only via `createSlot()`
 *     on a component, with a SLOT property named after the slot; no
 *     grid; no exposed instance inside; removing it leaves the property
 * 11. a child that enters a grid (appended to it, or the parent becomes a
 *     grid) immediately gets the first free cell, and a cell that is already taken
 *     cannot go to another child. That is how the second import of Note and Alert
 *     went wrong: the reused Heading and Paragraph kept cells occupied
 * 12. an effect is complete (type, color with alpha, offset, radius, visible,
 *     blendMode) and immutable: binding goes via
 *     `setBoundVariableForEffect`, which returns a new effect. An effect
 *     style can only be set under `documentAccess: dynamic-page` with
 *     `setEffectStyleIdAsync`; the synchronous setter throws. Assigning `effects`
 *     detaches a style
 * 13. the spread of a shadow only counts on a frame with clip content;
 *     without it, it drops to 0 (seen in Figma on an empty text field)
 * 14. `textAlignHorizontal` only accepts the values of the enum. An unknown
 *     value (`END` on RangeInput) broke off the import halfway in Figma
 * 15. an image paint refers to a picture by the hash of `createImage`; a paint
 *     with anything else in it, such as the picture itself, is refused
 */

import { createHash } from 'crypto';

/**
 * Fields Figma lets you bind to a variable, with the matching variable
 * type. Anything not listed here gives
 * "cannot bind variable to field" in Figma.
 */
const BINDABLE_FIELDS = {
  width: 'FLOAT',
  height: 'FLOAT',
  minWidth: 'FLOAT',
  maxWidth: 'FLOAT',
  minHeight: 'FLOAT',
  maxHeight: 'FLOAT',
  itemSpacing: 'FLOAT',
  counterAxisSpacing: 'FLOAT',
  paddingTop: 'FLOAT',
  paddingRight: 'FLOAT',
  paddingBottom: 'FLOAT',
  paddingLeft: 'FLOAT',
  topLeftRadius: 'FLOAT',
  topRightRadius: 'FLOAT',
  bottomRightRadius: 'FLOAT',
  bottomLeftRadius: 'FLOAT',
  strokeWeight: 'FLOAT',
  strokeTopWeight: 'FLOAT',
  strokeRightWeight: 'FLOAT',
  strokeBottomWeight: 'FLOAT',
  strokeLeftWeight: 'FLOAT',
  opacity: 'FLOAT',
  fontSize: 'FLOAT',
  letterSpacing: 'FLOAT',
  lineHeight: 'FLOAT',
  paragraphSpacing: 'FLOAT',
  paragraphIndent: 'FLOAT',
  fontWeight: 'FLOAT',
  visible: 'BOOLEAN',
  characters: 'STRING',
  fontFamily: 'STRING',
  fontStyle: 'STRING',
  textDecoration: 'STRING',
};

/** Fields that only exist once the node has auto layout. */
const AUTO_LAYOUT_FIELDS = new Set([
  'itemSpacing',
  'counterAxisSpacing',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'minWidth',
  'maxWidth',
  'minHeight',
  'maxHeight',
]);

/** The page a node is on, or undefined if it is detached. */
function pageOf(node) {
  let current = node;
  while (current && current.type !== 'PAGE') current = current.parent;
  return current;
}

/**
 * Figma refuses to group or flatten layers that are on a different page
 * than the parent: "Grouped nodes must be in the same page as the parent".
 * createNodeFromSvg puts its frame on the current page, so that happens as soon as
 * building happens on another page.
 */
function assertSamePage(nodes, parent) {
  const target = pageOf(parent);
  if (nodes.some((node) => pageOf(node) !== target)) {
    throw new Error('Grouped nodes must be in the same page as the parent');
  }
}

let nextId = 1;
const id = (prefix) => `${prefix}:${nextId++}`;

/** Fields a component property can be linked to. */
const FIELD_FOR_PROPERTY_TYPE = {
  TEXT: 'characters',
  BOOLEAN: 'visible',
  INSTANCE_SWAP: 'mainComponent',
};
const COMPONENT_PROPERTY_FIELDS = new Set(
  Object.values(FIELD_FOR_PROPERTY_TYPE)
);

/**
 * The name of a property from its key, just like in the Plugin API:
 * `componentPropertyDefinitions` is keyed on `name#nodeId:sessionId`.
 */
function propertyNameOf(key) {
  const suffix = key.lastIndexOf('#');
  return suffix === -1 ? key : key.slice(0, suffix);
}

/**
 * A variant is named `axis=value, axis=value`. A component set derives its
 * variant axes from those names, so a child that does not comply, or
 * two children with the same name, breaks the set. Figma fixes that itself
 * by renaming; the mock refuses it, so it stands out here instead of
 * only in Figma.
 */
const VARIANT_NAME = /^[^=,]+=[^=,]*(, [^=,]+=[^=,]*)*$/;

const loadedFonts = new Set();
// Only fonts Figma has by default plus the fonts of this system.
const KNOWN_FONT_FAMILIES = ['Inter', 'Fira Sans', 'Fira Mono', 'Roboto'];

/** Every node by id, like `figma.getNodeById`. For `setProperties`. */
const nodesById = new Map();

/** The pictures in the file, by hash. */
const images = new Map();

/** As in Figma: an image paint has a scale mode and the hash of a known image. */
function assertPaints(paints) {
  for (const paint of Array.isArray(paints) ? paints : []) {
    if (paint.type !== 'IMAGE') continue;
    const unknown = Object.keys(paint).filter(
      (key) => !['type', 'scaleMode', 'imageHash'].includes(key)
    );
    if (unknown.length) {
      throw new Error(
        `in set_fills: Unrecognized key(s) in object: ${unknown.join(', ')}`
      );
    }
    if (!['FILL', 'FIT', 'CROP', 'TILE'].includes(paint.scaleMode)) {
      throw new Error(`in set_fills: ongeldige scaleMode ${paint.scaleMode}`);
    }
    if (!images.has(paint.imageHash)) {
      throw new Error(`in set_fills: onbekende imageHash ${paint.imageHash}`);
    }
  }
}

class Node {
  constructor(type) {
    this.type = type;
    this.id = id(type);
    nodesById.set(this.id, this);
    this._name = undefined;
    this.children = [];
    this.parent = null;
    this.width = 0;
    this.height = 0;
    this.x = 0;
    this.y = 0;
    this.layoutMode = 'NONE';
    this.fills = [];
    this._pluginData = new Map();
    // As in Figma: a new grid has FLEX tracks, so whoever does not set them
    // gets equal columns.
    this.gridColumnSizes = [];
    this.gridRowSizes = [];
  }
  set fills(value) {
    assertPaints(value);
    this._fills = value;
  }
  get fills() {
    return this._fills;
  }

  // As in Figma: text a plugin stores on a layer, per key.
  setPluginData(key, value) {
    this._pluginData.set(key, String(value));
  }

  getPluginData(key) {
    return this._pluginData.get(key) ?? '';
  }

  set name(value) {
    const previous = this._name;
    this._name = value;
    this.#assertVariantName();
    if (this._slotPropertyId && previous !== value) renameSlotProperty(this);
  }
  get name() {
    return this._name;
  }

  /**
   * A child of a component set must have a valid, unique variant
   * name. Without this check it stays invisible that the build temporarily
   * renames a variant to the name of its root element while it is
   * already in the set: in the mock that is a name like any other, in Figma
   * the variant axes break.
   */
  #assertVariantName() {
    if (this.parent?.type !== 'COMPONENT_SET') return;
    if (!VARIANT_NAME.test(this._name ?? '')) {
      throw new Error(
        `"${this._name}" is geen geldige variantnaam in een component set (verwacht "as=waarde, as=waarde")`
      );
    }
    const twin = this.parent.children.find(
      (sibling) => sibling !== this && sibling.name === this._name
    );
    if (twin) {
      throw new Error(`twee varianten in dezelfde set heten "${this._name}"`);
    }
  }

  set layoutMode(value) {
    // Gemeten in Figma: "GRID layoutMode cannot be applied to Slot frames".
    if (this.type === 'SLOT' && value === 'GRID') {
      throw new Error(
        'in set_layoutMode: GRID layoutMode cannot be applied to Slot frames'
      );
    }
    const becomesGrid = value === 'GRID' && this._layoutMode !== 'GRID';
    // Measured in Figma: leaving a grid with children in its cells is
    // not possible. That is how the second import of Note and Alert broke off, in the middle of
    // resetting the variant.
    if (this._layoutMode === 'GRID' && value !== 'GRID') {
      const inCells = this.occupiedCells(null);
      if (inCells.size) {
        throw new Error(
          'in set_layoutMode: Cannot set grid row count: Cannot delete occupied row/column'
        );
      }
    }
    this._layoutMode = value;
    // As in Figma: the children already inside each get a cell.
    if (becomesGrid) {
      for (const child of this.children ?? []) {
        child._gridRowAnchorIndex = undefined;
        child._gridColumnAnchorIndex = undefined;
      }
      for (const child of this.children ?? []) this.placeInFreeCell(child);
    }
  }

  // A row or column with a child in it cannot be removed.
  set gridRowCount(value) {
    for (const key of this.occupiedCells?.(null)?.keys() ?? []) {
      if (Number(key.split(',')[0]) >= value) {
        throw new Error(
          'Cannot set grid row count: Cannot delete occupied row/column'
        );
      }
    }
    this._gridRowCount = value;
  }
  get gridRowCount() {
    return this._gridRowCount;
  }
  set gridColumnCount(value) {
    for (const key of this.occupiedCells?.(null)?.keys() ?? []) {
      if (Number(key.split(',')[1]) >= value) {
        throw new Error(
          'Cannot set grid column count: Cannot delete occupied row/column'
        );
      }
    }
    this._gridColumnCount = value;
  }
  get gridColumnCount() {
    return this._gridColumnCount;
  }

  /** The cells the other children in this grid keep occupied. */
  occupiedCells(except) {
    const cells = new Map();
    for (const child of this.children ?? []) {
      if (child === except || child.layoutPositioning === 'ABSOLUTE') continue;
      if (child._gridRowAnchorIndex === undefined) continue;
      cells.set(
        `${child._gridRowAnchorIndex},${child._gridColumnAnchorIndex}`,
        child
      );
    }
    return cells;
  }

  /**
   * As in Figma: a child that enters the flow of a grid gets the
   * first free cell, row by row. If there is no free cell, a row is
   * added.
   */
  placeInFreeCell(child) {
    if (this.layoutMode !== 'GRID' || child.layoutPositioning === 'ABSOLUTE') {
      return;
    }
    const columns = this.gridColumnCount ?? 1;
    const occupied = this.occupiedCells(child);
    for (let row = 0; ; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        if (occupied.has(`${row},${column}`)) continue;
        child._gridRowAnchorIndex = row;
        child._gridColumnAnchorIndex = column;
        if (row >= (this.gridRowCount ?? 1)) this.gridRowCount = row + 1;
        return;
      }
    }
  }
  get layoutMode() {
    return this._layoutMode;
  }

  appendChild(child) {
    if (child.parent) {
      child.parent.children = child.parent.children.filter((c) => c !== child);
    }
    child.parent = this;
    this.children.push(child);
    // A position in a previous grid does not apply here; a new grid gives a new one.
    child._gridRowAnchorIndex = undefined;
    child._gridColumnAnchorIndex = undefined;
    this.placeInFreeCell(child);
    child.#assertVariantName();
    this.recomputeFromChildren();
  }

  /**
   * As in Figma: an auto-layout frame recalculates its size on a HUG axis
   * from its content, and thereby discards what `resize()` set on it
   * earlier. A fresh auto-layout frame hugs by default, so an axis whose
   * sizing has not been set explicitly yet also counts as HUG.
   *
   * Without this imitation a whole class of errors was invisible here. The
   * Checkbox came out 20.08 wide in Figma while the spec said 24, and the
   * smoke test only saw the 24 it had set itself.
   *
   * Absolutely positioned children do not count, exactly as in Figma:
   * that is why the root of the Checkbox collapsed completely.
   */
  recomputeFromChildren() {
    const horizontal = this.layoutMode === 'HORIZONTAL';
    if (!horizontal && this.layoutMode !== 'VERTICAL') return;

    const flow = this.children.filter(
      (child) => child.layoutPositioning !== 'ABSOLUTE'
    );
    const spacing = Math.max(flow.length - 1, 0) * (this.itemSpacing ?? 0);
    const along =
      flow.reduce(
        (total, child) => total + (horizontal ? child.width : child.height),
        0
      ) + spacing;
    const across = flow.reduce(
      (widest, child) =>
        Math.max(widest, horizontal ? child.height : child.width),
      0
    );

    const hugs = (axis) =>
      this[`_${axis}`] === 'HUG' || this[`_${axis}`] === undefined;
    const before = { width: this.width, height: this.height };

    if (hugs('layoutSizingHorizontal')) {
      this.width =
        (horizontal ? along : across) +
        (this.paddingLeft ?? 0) +
        (this.paddingRight ?? 0);
    }
    if (hugs('layoutSizingVertical')) {
      this.height =
        (horizontal ? across : along) +
        (this.paddingTop ?? 0) +
        (this.paddingBottom ?? 0);
    }
    this.shiftPinned(before);

    this.parent?.recomputeFromChildren?.();
  }

  /**
   * As in Figma: a node that already has a parent is moved, not
   * copied. Page sorting relies on that.
   */
  insertChild(index, child) {
    if (index < 0 || index > this.children.length) {
      throw new Error(`insertChild: index ${index} valt buiten de lijst`);
    }
    if (child.parent) {
      child.parent.children = child.parent.children.filter((c) => c !== child);
    }
    child.parent = this;
    this.children.splice(index, 0, child);
  }

  /**
   * As in Figma: a child that becomes ABSOLUTE no longer counts toward the
   * size of a parent that hugs, and the parent recalculates right away.
   */
  set layoutPositioning(value) {
    const rejoins =
      value !== 'ABSOLUTE' && this._layoutPositioning === 'ABSOLUTE';
    this._layoutPositioning = value;
    // Back in the flow of a grid: then the child needs a cell again.
    if (rejoins) this.parent?.placeInFreeCell?.(this);
    this.parent?.recomputeFromChildren?.();
  }
  get layoutPositioning() {
    return this._layoutPositioning;
  }

  resize(width, height) {
    const before = { width: this.width, height: this.height };
    this.width = width;
    this.height = height;
    // Setting a fixed size detaches a binding on that size, just like a
    // designer who overrides a bound width by hand. That shows
    // whether the plugin re-applies the size binding after its last resize.
    if (this.boundVariables) {
      delete this.boundVariables.width;
      delete this.boundVariables.height;
    }
    this.shiftPinned(before);
  }

  /**
   * As in Figma: when a frame changes size, an absolute
   * child moves along according to its constraints. MAX keeps the distance to the right or
   * bottom edge, CENTER moves half as far. That is how the DateInput button ended up
   * outside the field, when its constraint was set before the field
   * got its measured width.
   */
  shiftPinned(before) {
    const dx = this.width - before.width;
    const dy = this.height - before.height;
    if (!dx && !dy) return;
    const shift = { MAX: 1, CENTER: 0.5 };
    for (const child of this.children) {
      if (child.layoutPositioning !== 'ABSOLUTE' || !child.constraints)
        continue;
      child.x += dx * (shift[child.constraints.horizontal] ?? 0);
      child.y += dy * (shift[child.constraints.vertical] ?? 0);
    }
  }

  // Read-only in the real API: assigning to it gives "no setter for property".
  get gridColumnAnchorIndex() {
    return this._gridColumnAnchorIndex;
  }
  set gridColumnAnchorIndex(_value) {
    throw new Error('no setter for property gridColumnAnchorIndex');
  }
  get gridRowAnchorIndex() {
    return this._gridRowAnchorIndex;
  }
  set gridRowAnchorIndex(_value) {
    throw new Error('no setter for property gridRowAnchorIndex');
  }

  set gridAutoTracks(value) {
    if (typeof value === 'object') {
      throw new Error(
        "gridAutoTracks verwacht 'NONE' of 'ROWS'; gebruik gridColumnSizes en gridRowSizes voor trackmaten"
      );
    }
    this._gridAutoTracks = value;
  }
  get gridAutoTracks() {
    return this._gridAutoTracks;
  }

  // Figma knows two settings and refuses everything else. Modeled because an
  // invented value ('AUTO') made the real import break off after the first
  // variant, while the mock without a setter silently accepted it and the smoke
  // test stayed green.
  set gridItemsPositioning(value) {
    if (this.layoutMode !== 'GRID') {
      throw new Error('gridItemsPositioning bestaat alleen op een GRID-frame');
    }
    if (value !== 'MANUAL' && value !== 'ROW_AUTO_FLOW') {
      throw new Error(
        `Property "gridItemsPositioning" failed validation: Invalid enum value. Expected 'MANUAL' | 'ROW_AUTO_FLOW', received '${value}'`
      );
    }
    this._gridItemsPositioning = value;
  }
  get gridItemsPositioning() {
    return this._gridItemsPositioning ?? 'MANUAL';
  }

  // A span only exists in a grid and fits within the number of columns.
  // Modeled because a span that silently does not arrive is invisible outside Figma:
  // the four slots of PageFooter would then each become one column wide.
  set gridColumnSpan(value) {
    if (!this.parent || this.parent.layoutMode !== 'GRID') {
      throw new Error('gridColumnSpan bestaat alleen in een GRID-ouder');
    }
    if (!Number.isInteger(value) || value < 1) {
      throw new Error(
        `gridColumnSpan verwacht een positief geheel getal, kreeg ${value}`
      );
    }
    if (value > (this.parent.gridColumnCount ?? 1)) {
      throw new Error(
        `gridColumnSpan ${value} past niet in een grid van ${this.parent.gridColumnCount ?? 1} kolommen`
      );
    }
    this._gridColumnSpan = value;
  }
  get gridColumnSpan() {
    return this._gridColumnSpan ?? 1;
  }

  setGridChildPosition(rowIndex, columnIndex) {
    if (!this.parent || this.parent.layoutMode !== 'GRID') {
      throw new Error('setGridChildPosition vereist een GRID-ouder');
    }
    if (!Number.isInteger(rowIndex) || !Number.isInteger(columnIndex)) {
      throw new Error('setGridChildPosition verwacht (rowIndex, columnIndex)');
    }
    if (columnIndex >= (this.parent.gridColumnCount ?? 1)) {
      throw new Error(`kolomindex ${columnIndex} valt buiten het grid`);
    }
    if (this.parent.gridItemsPositioning === 'MANUAL') {
      const taken = this.parent
        .occupiedCells(this)
        .get(`${rowIndex},${columnIndex}`);
      if (taken) {
        throw new Error(
          `cel (${rowIndex}, ${columnIndex}) is al bezet door "${taken.name}"`
        );
      }
    }
    this._gridRowAnchorIndex = rowIndex;
    this._gridColumnAnchorIndex = columnIndex;
  }

  remove() {
    if (this.parent) {
      this.parent.children = this.parent.children.filter((c) => c !== this);
    }
    // As in Figma: a removed node no longer hangs anywhere. Without this
    // a check on `node.parent` after a remove would still see the old parent
    // and be blind to the difference between discarded and kept.
    this.parent = null;
  }

  /**
   * Converts the stroke to a fill; the original stays. Without
   * a stroke there is nothing to convert and null comes back.
   *
   * The new node lands on the **current page** here, not in the parent of
   * the original. That is what Figma does in practice, and the reason an
   * import that builds on another page breaks off with "Grouped nodes must be
   * in the same page as the parent". The documentation is not unambiguous
   * about it, so the mock picks the unfavorable reading: whatever withstands that
   * withstands both.
   */
  outlineStroke() {
    if (!Array.isArray(this.strokes) || !this.strokes.length) return null;
    if (!this.parent) {
      throw new Error('outlineStroke vereist een node in het document');
    }
    const outlined = new Node('VECTOR');
    outlined.name = this.name;
    outlined.width = this.width;
    outlined.height = this.height;
    outlined.x = this.x;
    outlined.y = this.y;
    outlined.fills = this.strokes.map((paint) => ({ ...paint }));
    figma.currentPage.appendChild(outlined);
    return outlined;
  }

  // minWidth and maxWidth only exist in Figma on an auto-layout frame or
  // a direct child of one; assigning to them otherwise throws.
  set minWidth(value) {
    this.#assertAutoLayoutField('minWidth');
    // As in the real API: null removes the minimum size.
    this._minWidth = value === null ? undefined : value;
  }
  get minWidth() {
    return this._minWidth;
  }
  set maxWidth(value) {
    this.#assertAutoLayoutField('maxWidth');
    this._maxWidth = value === null ? undefined : value;
  }
  get maxWidth() {
    return this._maxWidth;
  }
  set minHeight(value) {
    this.#assertAutoLayoutField('minHeight');
    this._minHeight = value === null ? undefined : value;
  }
  get minHeight() {
    return this._minHeight;
  }

  #assertAutoLayoutField(field) {
    const inAutoLayout =
      this.layoutMode !== 'NONE' ||
      (this.parent && this.parent.layoutMode !== 'NONE');
    if (!inAutoLayout) {
      throw new Error(`${field} vereist auto layout`);
    }
  }

  /**
   * Figma refuses a reference to a property that is not on the enclosing
   * component set, and to a field this node does not have: a
   * `mainComponent` only exists on an instance, `characters` only on
   * text.
   */
  /**
   * Resets the nested layers to what the component prescribes. That is what
   * Figma does on an instance swap: the overrides on the old layers no longer
   * apply to the new ones.
   */
  resetOverrides() {
    if (this.type !== 'INSTANCE') {
      throw new Error(
        `resetOverrides bestaat alleen op een instance, niet op een ${this.type}`
      );
    }
    this.#resetOverrides();
  }

  /**
   * As in Figma: only an instance directly inside a component can be
   * "exposed", not an instance inside another instance. Its
   * properties then appear in the panel of that component.
   */
  set isExposedInstance(value) {
    if (this.type !== 'INSTANCE') {
      throw new Error(`isExposedInstance bestaat alleen op een instance`);
    }
    let ancestor = this.parent;
    while (ancestor && ancestor.type !== 'COMPONENT') {
      // Measured in Figma for issue #450.
      if (ancestor.type === 'SLOT') {
        throw new Error(
          'in set_isExposedInstance: Cannot expose instances within slots.'
        );
      }
      if (ancestor.type === 'INSTANCE') {
        throw new Error(
          'een instance binnen een andere instance kan niet exposed worden'
        );
      }
      ancestor = ancestor.parent;
    }
    if (!ancestor) {
      throw new Error(
        'alleen een instance binnen een component kan exposed worden'
      );
    }
    this._isExposedInstance = Boolean(value);
  }
  get isExposedInstance() {
    return this._isExposedInstance ?? false;
  }

  #resetOverrides() {
    if (this.type !== 'INSTANCE' || !this.mainComponent) return;
    this._properties = undefined;
    for (const child of [...this.children]) child.remove();
    for (const child of this.mainComponent.children) {
      const mirror = cloneNode(child);
      mirror._source = child;
      this.appendChild(mirror);
    }
  }

  /** The set or standalone component the properties of an instance live on. */
  #propertyOwner() {
    const main = this.mainComponent;
    return main?.parent?.type === 'COMPONENT_SET' ? main.parent : main;
  }

  /**
   * As in Figma: per property the type and the value in this instance. A
   * property that is not set has the default value.
   */
  get componentProperties() {
    if (this.type !== 'INSTANCE') return undefined;
    const definitions = this.#propertyOwner()?.componentPropertyDefinitions;
    return Object.fromEntries(
      Object.entries(definitions ?? {}).map(([key, definition]) => [
        key,
        {
          type: definition.type,
          value: this._properties?.[key] ?? definition.defaultValue,
        },
      ])
    );
  }

  /**
   * As in Figma: only existing properties, and for an instance swap the
   * id of a component. The layer bound to that property gets that
   * component as its mainComponent.
   */
  setProperties(values) {
    if (this.type !== 'INSTANCE') {
      throw new Error(`setProperties bestaat alleen op een instance`);
    }
    const definitions =
      this.#propertyOwner()?.componentPropertyDefinitions ?? {};
    for (const [key, value] of Object.entries(values)) {
      const definition = definitions[key];
      if (!definition) {
        throw new Error(`property ${key} bestaat niet op dit component`);
      }
      if (definition.type === 'INSTANCE_SWAP') {
        const component = nodesById.get(value);
        if (component?.type !== 'COMPONENT') {
          throw new Error(`${value} is geen component-id`);
        }
        const swap = (node) => {
          if (
            node._source?.componentPropertyReferences?.mainComponent === key
          ) {
            node.mainComponent = component;
          }
          for (const child of node.children) swap(child);
        };
        swap(this);
      }
      this._properties = { ...this._properties, [key]: value };
    }
  }

  set componentPropertyReferences(value) {
    for (const [field, propertyId] of Object.entries(value ?? {})) {
      if (!COMPONENT_PROPERTY_FIELDS.has(field)) {
        throw new Error(`onbekend veld voor een component property: ${field}`);
      }
      if (field === 'mainComponent' && this.type !== 'INSTANCE') {
        throw new Error(
          `mainComponent bestaat alleen op een instance, niet op een ${this.type}`
        );
      }
      if (field === 'characters' && this.type !== 'TEXT') {
        throw new Error(
          `characters bestaat alleen op een tekstnode, niet op een ${this.type}`
        );
      }

      // The properties belong to the nearest component set, or, if this layer
      // hangs in a standalone component, to that component itself. That second case is
      // a matrix without axes: a set in Figma must have an axis, so such a
      // component stands alone, with its properties on itself.
      let ancestor = this.parent;
      while (
        ancestor &&
        ancestor.type !== 'COMPONENT_SET' &&
        !(
          ancestor.type === 'COMPONENT' &&
          ancestor.parent?.type !== 'COMPONENT_SET'
        )
      ) {
        ancestor = ancestor.parent;
      }
      if (!ancestor) {
        throw new Error(
          `${field}: deze laag hangt niet in een component set of een los component, dus er is geen property om naar te wijzen`
        );
      }
      if (!ancestor.componentPropertyDefinitions?.[propertyId]) {
        throw new Error(
          `property ${propertyId} bestaat niet op ${ancestor.type === 'COMPONENT_SET' ? 'de set' : 'het component'}`
        );
      }
      if (field === 'mainComponent') {
        // As in Figma: from now on the mainComponent of this layer comes from the
        // property, and Figma applies that default value right away. That is a
        // swap, and a swap discards the overrides on the nested
        // layers: the icon falls back to the color of its own
        // component. Observed in Figma Desktop, where the icon color jumped back
        // to color/neutral/color-default after a second import.
        this.#resetOverrides();
      }
      const expected =
        FIELD_FOR_PROPERTY_TYPE[
          ancestor.componentPropertyDefinitions[propertyId].type
        ];
      if (expected !== field) {
        throw new Error(
          `${propertyId} is een ${ancestor.componentPropertyDefinitions[propertyId].type}-property en hoort aan ${expected}, niet aan ${field}`
        );
      }
    }
    this._componentPropertyReferences = value;
  }
  get componentPropertyReferences() {
    return this._componentPropertyReferences;
  }

  /**
   * Properties belong on a component or a component set. The name must be unique,
   * and the type of the default value must fit the property type.
   */
  addComponentProperty(name, type, defaultValue, options) {
    if (this.type !== 'COMPONENT_SET' && this.type !== 'COMPONENT') {
      throw new Error(`addComponentProperty bestaat niet op een ${this.type}`);
    }
    if (!FIELD_FOR_PROPERTY_TYPE[type]) {
      throw new Error(`onbekend propertytype ${type}`);
    }

    this.componentPropertyDefinitions = this.componentPropertyDefinitions ?? {};

    // As in Figma, and this is deliberately not an error: a name that is already taken
    // is renamed to "label 2", the next time to "label 3".
    // Observed in Figma Desktop when the plugin recreated an existing property
    // instead of updating it. The mock threw an error there at first, and that
    // is exactly why the bug stayed invisible here.
    const names = new Set(
      Object.keys(this.componentPropertyDefinitions).map(propertyNameOf)
    );
    let unique = name;
    for (let suffix = 2; names.has(unique); suffix += 1) {
      unique = `${name} ${suffix}`;
    }

    const expected = { TEXT: 'string', BOOLEAN: 'boolean' }[type];
    if (expected && typeof defaultValue !== expected) {
      throw new Error(
        `${type} verwacht een ${expected} als standaardwaarde, kreeg ${typeof defaultValue}`
      );
    }
    if (type === 'INSTANCE_SWAP') {
      // The real API accepts a reference to a component here; whatever
      // the plugin supplies must at least be a non-empty string.
      if (typeof defaultValue !== 'string' || !defaultValue) {
        throw new Error(
          'INSTANCE_SWAP verwacht een verwijzing naar een component als standaardwaarde'
        );
      }
    }

    // As in Figma: the key carries the name plus a suffix, and the
    // definition under it has no `name` field. Whoever tries to read the name from the
    // definition gets undefined everywhere.
    const propertyId = `${unique}#${id('PROP')}`;
    this.componentPropertyDefinitions[propertyId] = {
      type,
      defaultValue,
      preferredValues: options?.preferredValues,
    };
    return propertyId;
  }

  /**
   * Updates an existing property. The real API returns the (possibly
   * changed) property id; it stays the same as long as the name stays
   * the same, and that is exactly what an instance stores its value under.
   */
  editComponentProperty(propertyId, changes) {
    // Counted so the smoke test can see that something is written. Setting an
    // INSTANCE_SWAP default again makes Figma swap the nested instance
    // again and wipes the overrides on it, so an import that changes nothing
    // should not come through here.
    state.propertyEdits += 1;
    const definition = this.componentPropertyDefinitions?.[propertyId];
    if (!definition) {
      throw new Error(`property ${propertyId} bestaat niet op deze set`);
    }
    if (definition.type === 'VARIANT') {
      throw new Error('een variant-as is geen component property');
    }

    const next = { ...definition };
    const currentName = propertyNameOf(propertyId);
    const nextName = changes.name ?? currentName;
    if (changes.preferredValues !== undefined) {
      next.preferredValues = changes.preferredValues;
    }
    if (changes.defaultValue !== undefined) {
      const expected = { TEXT: 'string', BOOLEAN: 'boolean' }[next.type];
      if (expected && typeof changes.defaultValue !== expected) {
        throw new Error(
          `${next.type} verwacht een ${expected} als standaardwaarde, kreeg ${typeof changes.defaultValue}`
        );
      }
      if (
        next.type === 'INSTANCE_SWAP' &&
        (typeof changes.defaultValue !== 'string' || !changes.defaultValue)
      ) {
        throw new Error(
          'INSTANCE_SWAP verwacht een verwijzing naar een component als standaardwaarde'
        );
      }
      next.defaultValue = changes.defaultValue;
    }

    const nextId =
      nextName === currentName ? propertyId : `${nextName}#${id('PROP')}`;
    delete this.componentPropertyDefinitions[propertyId];
    this.componentPropertyDefinitions[nextId] = next;
    return nextId;
  }

  deleteComponentProperty(propertyId) {
    if (!this.componentPropertyDefinitions?.[propertyId]) {
      throw new Error(`property ${propertyId} bestaat niet op deze set`);
    }
    delete this.componentPropertyDefinitions[propertyId];
  }

  set effects(value) {
    if (!Array.isArray(value)) throw new Error('effects verwacht een lijst');
    value.forEach(assertEffect);
    this._effects = value.map((effect) => ({ ...effect }));
    // As in Figma: own effects mean no style anymore.
    this._effectStyleId = '';
    this.#dropSpreadWithoutClip();
  }

  // Seen in Figma (#326): on a frame without clip content the spread
  // of a shadow is grayed out at 0. That is how the border of an empty text field disappeared.
  set clipsContent(value) {
    this._clipsContent = value;
    this.#dropSpreadWithoutClip();
  }
  get clipsContent() {
    return this._clipsContent;
  }

  #dropSpreadWithoutClip() {
    if (!['FRAME', 'COMPONENT', 'INSTANCE'].includes(this.type)) return;
    if (this._clipsContent !== false || !this._effects) return;
    this._effects = this._effects.map((effect) =>
      effect.spread ? { ...effect, spread: 0 } : effect
    );
  }
  get effects() {
    return this._effects ?? [];
  }

  // Under `documentAccess: dynamic-page` (see manifest.json) the synchronous
  // setter is replaced by `setEffectStyleIdAsync`.
  set effectStyleId(_value) {
    throw new Error(
      'in set_effectStyleId: Cannot call with documentAccess: dynamic-page. Use node.setEffectStyleIdAsync instead.'
    );
  }
  get effectStyleId() {
    return this._effectStyleId ?? '';
  }

  async setEffectStyleIdAsync(styleId) {
    if (styleId === '') {
      this._effectStyleId = '';
      return;
    }
    const style = state.effectStyles.find(
      (candidate) => candidate.id === styleId
    );
    if (!style) throw new Error(`effect style ${styleId} bestaat niet`);
    this._effects = style.effects.map((effect) => ({ ...effect }));
    this._effectStyleId = styleId;
  }

  setBoundVariable(field, variable) {
    const expected = BINDABLE_FIELDS[field];
    if (!expected) {
      throw new Error(`cannot bind variable to field ${field}`);
    }
    // As in the real API: null detaches the binding.
    if (variable === null) {
      if (this.boundVariables) delete this.boundVariables[field];
      return;
    }
    if (variable.resolvedType !== expected) {
      throw new Error(
        `${field} verwacht een ${expected}-variable, kreeg ${variable.resolvedType}`
      );
    }
    if (AUTO_LAYOUT_FIELDS.has(field) && this.layoutMode === 'NONE') {
      throw new Error(`${field} bestaat niet zonder auto layout`);
    }
    this.boundVariables = {
      ...this.boundVariables,
      [field]: { type: 'VARIABLE_ALIAS', id: variable.id },
    };
  }

  // Figma rotates around the center of the node and refuses anything that is not a number.
  // Modeled because a rotation that silently does not arrive is invisible outside Figma:
  // the chevron of Details then points the same way in both
  // variants.
  set rotation(value) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      throw new Error(`rotation verwacht een getal, kreeg ${value}`);
    }
    this._rotation = value;
  }
  get rotation() {
    return this._rotation ?? 0;
  }

  set layoutSizingHorizontal(value) {
    this.#assertSizing('layoutSizingHorizontal', value);
    this._layoutSizingHorizontal = value;
  }
  get layoutSizingHorizontal() {
    return this._layoutSizingHorizontal;
  }

  set layoutSizingVertical(value) {
    this.#assertSizing('layoutSizingVertical', value);
    this._layoutSizingVertical = value;
  }
  get layoutSizingVertical() {
    return this._layoutSizingVertical;
  }

  #assertSizing(axis, value) {
    // A text layer has no layoutMode but can hug: that is
    // auto-width, and Figma sets `textAutoResize` for it. That way the value in
    // a TextInput hugs and text that is too long runs out of the field instead of
    // wrapping.
    if (value === 'HUG' && this.type === 'TEXT') return;
    if (value === 'HUG' && this.layoutMode === 'NONE') {
      throw new Error(`${axis}=HUG vereist een layoutMode op de node zelf`);
    }
    if (
      value === 'FILL' &&
      (!this.parent || this.parent.layoutMode === 'NONE')
    ) {
      throw new Error(`${axis}=FILL vereist een auto-layout ouder`);
    }
  }
}

/**
 * A component has a `key` (the reference an instance swap uses)
 * and can create instances. An instance is a node of its own with a copy of the
 * component's layers; overrides on those layers are what the plugin uses
 * to give an icon the text color.
 */
class ComponentNode extends Node {
  constructor() {
    super('COMPONENT');
    this.key = id('KEY');
    this._instances = [];
  }

  /**
   * Like `ComponentNode.instances` in the Plugin API: the placed instances,
   * updated to what the component is now.
   *
   * The update happens here and not on every change to the layers, because
   * an instance in Figma is a living mirror and not a copy that is adjusted on
   * an event. Whoever looks sees the current state. That is also
   * practical: during the build a layer already hangs in its parent before its
   * fill is set, and a mirror created at that moment would miss a color
   * that is there a moment later.
   */
  get instances() {
    for (const instance of this._instances) syncInstance(this, instance);
    return this._instances;
  }

  createInstance() {
    const instance = new Node('INSTANCE');
    instance.mainComponent = this;
    instance.width = this.width;
    instance.height = this.height;
    // An instance carries the auto layout of its component. Without this nothing
    // inside an instance can be FILL in the mock, while in Figma that is the
    // normal setting for a Heading in a HeadingGroup.
    copyLayout(this, instance);

    // A fresh instance is a copy of what the component is now, including overrides on
    // nested layers. That is why a first import does yield a correctly
    // colored icon. Things only go wrong when re-deriving;
    // see `deriveMirror`.
    for (const child of this.children) {
      const mirror = cloneNode(child);
      mirror._source = child;
      instance.appendChild(mirror);
    }

    this._instances.push(instance);
    return instance;
  }

  /**
   * As measured in Figma: a SLOT child named "Slot" and a
   * SLOT property named after the slot. The property lives on the set if the
   * component hangs in a set, otherwise on the component itself.
   */
  createSlot() {
    const slot = new Node('SLOT');
    slot._name = 'Slot';
    this.appendChild(slot);
    slot._slotPropertyId = attachSlotProperty(slotOwnerOf(this), 'Slot');
    return slot;
  }
}

/** Where the SLOT property of a component belongs: the set, or the component. */
function slotOwnerOf(component) {
  return component.parent?.type === 'COMPONENT_SET'
    ? component.parent
    : component;
}

/**
 * A SLOT property with this name on `owner`. If one exists already, they share
 * it: that way a set with a slot "slot" in every variant yields one property
 * (measured in Figma for issue #450).
 */
function attachSlotProperty(owner, name) {
  owner.componentPropertyDefinitions = owner.componentPropertyDefinitions ?? {};
  const shared = Object.keys(owner.componentPropertyDefinitions).find(
    (key) =>
      owner.componentPropertyDefinitions[key].type === 'SLOT' &&
      propertyNameOf(key) === name
  );
  if (shared) return shared;
  const key = `${name}#${id('PROP')}`;
  owner.componentPropertyDefinitions[key] = {
    type: 'SLOT',
    defaultValue: undefined,
    description: '',
    preferredValues: [],
  };
  return key;
}

/** Renaming a slot renames its property, as in Figma. */
function renameSlotProperty(slot) {
  let component = slot.parent;
  while (component && component.type !== 'COMPONENT') {
    component = component.parent;
  }
  if (!component) return;
  const owner = slotOwnerOf(component);
  const definitions = owner.componentPropertyDefinitions ?? {};
  const old = slot._slotPropertyId;
  const stillUsed = (key) => {
    const walk = (node) =>
      (node.children ?? []).some(
        (child) =>
          (child !== slot && child._slotPropertyId === key) || walk(child)
      );
    return walk(owner);
  };
  const definition = definitions[old];
  if (definition && !stillUsed(old)) delete definitions[old];
  slot._slotPropertyId = attachSlotProperty(owner, slot._name);
}

/**
 * Re-derives the layer of a placed instance from the component.
 *
 * This holds the behavior the mock lacked for four bugs. For an ordinary layer
 * this is a copy and done: a text layer carries its own fill, so it
 * simply mirrors along. A **nested instance** is different. Its color is not a
 * property of the layer but an override on it, and Figma finds that back via
 * the layer path. If that path has been rebuilt, the override no longer lands
 * anywhere and the layer falls back to what its own component prescribes.
 *
 * That is why a nested instance is not copied here but rebuilt
 * from `mainComponent`. The icon then gets the neutral text color
 * of the icon component instead of the color from the spec.
 *
 * Measured in Figma Desktop for issue #388: after a second import of link.json
 * all 27 bound layers inside the variants carried the color from the spec, and on
 * a placed instance exactly the two icon layers were wrong while the
 * text layer on that same variable stayed correct.
 */
function deriveMirror(source) {
  const copy = cloneNode(source);
  // A derived mirror carries nothing of its own and is re-derived on every next
  // look, so it follows the layer it hangs from. Only a
  // mirror from `createInstance` stays as it is: that is where whatever a
  // designer or the plugin put on it lives.
  const markDerived = (node) => {
    node._derived = true;
    for (const child of node.children ?? []) markDerived(child);
  };
  markDerived(copy);

  if (source.type === 'INSTANCE' && source.mainComponent) {
    copy.mainComponent = source.mainComponent;
    copy.children = [];
    for (const child of source.mainComponent.children) {
      copy.appendChild(deriveMirror(child));
    }
  }

  return copy;
}

/**
 * Makes the layers of `instance` match those of `component` again.
 *
 * A layer that keeps the same source stays as it is, with everything
 * on it. A source that has disappeared takes its mirror with it, and a new
 * source gets a fresh mirror. That is exactly where the color of an icon
 * is lost, and exactly why `resetVariant` reuses the icon instances
 * instead of discarding them.
 *
 * The list is set directly and not via `appendChild`, otherwise every
 * step would call this function again.
 */
function syncInstance(component, instance) {
  // At every depth, on the layer itself and not on the path to it: a layer that
  // moves to another parent in the component keeps what was on it in the instance.
  // That is how it turned out in Figma for #388: a reused icon instance
  // that `resetVariant` re-parents keeps its color override. A slot that the
  // plugin re-parents this way (the navigation of PageHeader) therefore also keeps what a
  // designer put in it. Nothing is searched inside a nested instance: those
  // layers belong to its own component.
  const kept = new Map();
  const collect = (node) => {
    for (const mirror of node.children ?? []) {
      if (!mirror._source || mirror._derived) continue;
      kept.set(mirror._source, mirror);
      if (mirror.type !== 'INSTANCE' && mirror.type !== 'SLOT') collect(mirror);
    }
  };
  collect(instance);

  // A kept layer keeps what is on it. A slot also keeps its content:
  // that belongs to the designer. A frame gets its layers again from the
  // component, with the kept layers in their new place.
  const build = (source, parent) => {
    let mirror = kept.get(source);
    if (!mirror) {
      if (source.type === 'INSTANCE' || source.type === 'SLOT') {
        mirror = deriveMirror(source);
      } else {
        mirror = cloneNode(source);
        mirror._derived = true;
        mirror.children = [];
      }
    }
    mirror._source = source;
    mirror.parent = parent;
    if (mirror.type !== 'INSTANCE' && mirror.type !== 'SLOT') {
      mirror.children = source.children.map((child) => build(child, mirror));
    }
    return mirror;
  };

  instance.children = component.children.map((source) =>
    build(source, instance)
  );
}

/** The auto layout of a layer, as an instance inherits it from its component. */
function copyLayout(source, target) {
  target.layoutMode = source.layoutMode;
  for (const field of [
    'itemSpacing',
    'paddingTop',
    'paddingRight',
    'paddingBottom',
    'paddingLeft',
    'primaryAxisAlignItems',
    'counterAxisAlignItems',
  ]) {
    if (source[field] !== undefined) target[field] = source[field];
  }
}

/** Deep copy of a layer, enough to put overrides on. */
function cloneNode(node) {
  const copy = node.type === 'TEXT' ? new TextNode() : new Node(node.type);
  copyLayout(node, copy);
  if (node.type === 'TEXT') {
    // Directly, not via the setter: a mirror takes over the text from
    // its source, and the font was already loaded for that. Whoever then sets `characters`
    // on the mirror must have loaded the font, just like in Figma.
    copy.fontName = node.fontName;
    copy._characters = node._characters;
    if (node.fontSize !== undefined) copy.fontSize = node.fontSize;
    if (node._layoutSizingHorizontal !== undefined) {
      copy._layoutSizingHorizontal = node._layoutSizingHorizontal;
    }
  }
  copy.name = node.name;
  copy.width = node.width;
  copy.height = node.height;
  copy.x = node.x;
  copy.y = node.y;
  copy.fills = node.fills ? node.fills.map((paint) => ({ ...paint })) : [];
  if (node._effects)
    copy._effects = node._effects.map((effect) => ({ ...effect }));
  if (node._effectStyleId) copy._effectStyleId = node._effectStyleId;
  if (node.strokes) copy.strokes = node.strokes.map((paint) => ({ ...paint }));
  // A mirrored instance stays attached to the same component; without this
  // a nested instance in a copy can no longer be recognized as an instance.
  if (node.mainComponent) copy.mainComponent = node.mainComponent;
  // Which layer this copy is a mirror of, at every depth; see
  // `syncInstance`.
  copy._source = node;
  for (const child of node.children) copy.appendChild(cloneNode(child));
  return copy;
}

const TEXT_ALIGNMENTS = ['LEFT', 'CENTER', 'RIGHT', 'JUSTIFIED'];

class TextNode extends Node {
  constructor() {
    super('TEXT');
    this._characters = '';
  }

  set textAlignHorizontal(value) {
    if (!TEXT_ALIGNMENTS.includes(value)) {
      throw new Error(
        `in set_textAlignHorizontal: Property "textAlignHorizontal" failed validation: Invalid enum value. Expected ${TEXT_ALIGNMENTS.map((option) => `'${option}'`).join(' | ')}, received '${value}'`
      );
    }
    this._textAlignHorizontal = value;
  }
  get textAlignHorizontal() {
    return this._textAlignHorizontal;
  }

  set characters(value) {
    const font = this.fontName;
    if (!font || !loadedFonts.has(`${font.family}|${font.style}`)) {
      throw new Error(
        `characters gezet zonder geladen font (${font ? `${font.family} ${font.style}` : 'geen fontName'})`
      );
    }
    this._characters = value;
  }
  get characters() {
    return this._characters;
  }
}

/** Fields of an effect that can be bound to a variable, with the type. */
const EFFECT_BINDABLE_FIELDS = {
  color: 'COLOR',
  radius: 'FLOAT',
  spread: 'FLOAT',
  offsetX: 'FLOAT',
  offsetY: 'FLOAT',
};

/** Refuses an effect Figma would refuse too. */
function assertEffect(effect) {
  if (!['DROP_SHADOW', 'INNER_SHADOW'].includes(effect?.type)) {
    // The plugin only creates shadows; a blur would be something new here.
    throw new Error(`onverwacht effecttype ${effect?.type}`);
  }
  const { color, offset } = effect;
  if (
    !color ||
    !['r', 'g', 'b', 'a'].every((key) => Number.isFinite(color[key]))
  ) {
    throw new Error('een schaduw verwacht color als {r, g, b, a}');
  }
  if (!offset || !Number.isFinite(offset.x) || !Number.isFinite(offset.y)) {
    throw new Error('een schaduw verwacht offset als {x, y}');
  }
  if (!Number.isFinite(effect.radius)) {
    throw new Error('een schaduw verwacht een radius');
  }
  if (typeof effect.visible !== 'boolean' || !effect.blendMode) {
    throw new Error('een schaduw verwacht visible en blendMode');
  }
}

class EffectStyle {
  constructor() {
    this.id = id('S');
    this.type = 'EFFECT';
    this.name = '';
    this.description = '';
    this._effects = [];
  }
  set effects(value) {
    value.forEach(assertEffect);
    this._effects = value.map((effect) => ({ ...effect }));
  }
  get effects() {
    return this._effects;
  }
}

class Variable {
  constructor(name, collection, resolvedType) {
    this.id = id('VAR');
    this.name = name;
    this.resolvedType = resolvedType;
    this.variableCollectionId = collection.id;
    this.valuesByMode = {};
    this.description = '';
  }

  setValueForMode(modeId, value) {
    if (!modeId) throw new Error(`onbekende modeId voor ${this.name}`);
    // Figma converts text layers bound to a font-family variable right away,
    // and refuses that with "unloaded font" as long as the typeface is not loaded.
    if (
      this.resolvedType === 'STRING' &&
      /(^|\/)font-family(\/|$)/.test(this.name) &&
      KNOWN_FONT_FAMILIES.includes(value) &&
      ![...loadedFonts].some((font) => font.startsWith(`${value}|`))
    ) {
      throw new Error(
        `in setValueForMode: unloaded font "${value} Regular". Please call figma.loadFontAsync({ family: "${value}", style: "Regular" }) and await the returned promise first.`
      );
    }
    this.valuesByMode[modeId] = value;
  }

  remove() {
    state.variables = state.variables.filter((v) => v !== this);
  }
}

/**
 * Figma refuses a mode name longer than 40 characters, both when adding and when
 * renaming. Established in Figma itself (#328): without this check the
 * smoke test stayed green while the import broke off there.
 */
function assertModeName(name) {
  if (name.length > 40) {
    throw new Error(`Mode-naam "${name}" is langer dan 40 tekens`);
  }
}

class VariableCollection {
  constructor(name) {
    this.id = id('COL');
    this.name = name;
    this.modes = [{ modeId: id('MODE'), name: 'Mode 1' }];
  }

  addMode(name) {
    assertModeName(name);
    // Figma limits the number of modes per plan; Professional allows 10.
    if (this.modes.length >= 10) {
      throw new Error('Limiet van 10 modes per collection bereikt');
    }
    const mode = { modeId: id('MODE'), name };
    this.modes.push(mode);
    return mode.modeId;
  }

  renameMode(modeId, name) {
    const mode = this.modes.find((m) => m.modeId === modeId);
    if (!mode) throw new Error(`mode ${modeId} bestaat niet`);
    assertModeName(name);
    mode.name = name;
  }
}

const rootPage = new Node('PAGE');
rootPage.name = 'Page 1';

const root = new Node('DOCUMENT');
root.appendChild(rootPage);

const state = {
  collections: [],
  variables: [],
  effectStyles: [],
  propertyEdits: 0,
  page: rootPage,
  root,
};

export const figma = {
  root,
  currentPage: rootPage,
  viewport: { scrollAndZoomIntoView() {} },
  ui: { postMessage() {} },
  showUI() {},
  closePlugin() {},

  variables: {
    async getLocalVariableCollectionsAsync() {
      return state.collections;
    },
    async getLocalVariablesAsync() {
      return state.variables;
    },
    createVariableCollection(name) {
      const collection = new VariableCollection(name);
      state.collections.push(collection);
      return collection;
    },
    createVariable(name, collection, resolvedType) {
      const variable = new Variable(name, collection, resolvedType);
      state.variables.push(variable);
      return variable;
    },
    createVariableAlias(variable) {
      return { type: 'VARIABLE_ALIAS', id: variable.id };
    },
    setBoundVariableForPaint(paint, field, variable) {
      if (field !== 'color') {
        throw new Error(`een paint kent geen veld ${field}`);
      }
      if (variable.resolvedType !== 'COLOR') {
        throw new Error(
          `een paint verwacht een COLOR-variable, kreeg ${variable.resolvedType}`
        );
      }
      // Paints are immutable in the Plugin API: a new one comes out.
      return {
        ...paint,
        boundVariables: {
          ...paint.boundVariables,
          color: { type: 'VARIABLE_ALIAS', id: variable.id },
        },
      };
    },
    setBoundVariableForEffect(effect, field, variable) {
      const expected = EFFECT_BINDABLE_FIELDS[field];
      if (!expected) throw new Error(`een effect kent geen veld ${field}`);
      assertEffect(effect);
      if (variable.resolvedType !== expected) {
        throw new Error(
          `${field} van een effect verwacht een ${expected}-variable, kreeg ${variable.resolvedType}`
        );
      }
      return {
        ...effect,
        boundVariables: {
          ...effect.boundVariables,
          [field]: { type: 'VARIABLE_ALIAS', id: variable.id },
        },
      };
    },
  },

  async getLocalEffectStylesAsync() {
    return state.effectStyles;
  },
  createEffectStyle() {
    const style = new EffectStyle();
    state.effectStyles.push(style);
    return style;
  },

  async listAvailableFontsAsync() {
    return KNOWN_FONT_FAMILIES.flatMap((family) =>
      ['Regular', 'Bold'].map((style) => ({ fontName: { family, style } }))
    );
  },

  async loadFontAsync(font) {
    if (!KNOWN_FONT_FAMILIES.includes(font.family)) {
      throw new Error(`font ${font.family} niet beschikbaar`);
    }
    loadedFonts.add(`${font.family}|${font.style}`);
  },

  createFrame() {
    const frame = new Node('FRAME');
    frame.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
    return frame;
  },
  createText() {
    return new TextNode();
  },
  base64Decode(text) {
    return new Uint8Array(Buffer.from(text, 'base64'));
  },
  createImage(bytes) {
    // Figma takes PNG, JPEG and GIF; the generator sends PNG.
    const isPng = [0x89, 0x50, 0x4e, 0x47].every(
      (byte, index) => bytes[index] === byte
    );
    if (!isPng) throw new Error('in createImage: Image type is unsupported');
    const hash = createHash('sha1').update(bytes).digest('hex');
    images.set(hash, bytes);
    return { hash };
  },
  createComponent() {
    return new ComponentNode();
  },
  createPage() {
    const page = new Node('PAGE');
    root.appendChild(page);
    return page;
  },
  async loadAllPagesAsync() {},
  async setCurrentPageAsync(page) {
    if (page.type !== 'PAGE')
      throw new Error('setCurrentPageAsync verwacht een pagina');
    figma.currentPage = page;
  },
  createNodeFromSvg(svg) {
    const node = new Node('FRAME');
    node.isSvg = true;
    node.svg = svg;
    // As in Figma: the frame is put on the current page, not returned
    // detached. Without this a cross-page error stays invisible here.
    figma.currentPage.appendChild(node);
    // The real API returns vector children. They are needed to
    // check whether the icon color is actually passed on: in the
    // browser an icon inherits `currentColor`, in Figma it turns black.
    // One layer per shape, as in Figma; an icon with one path yields one.
    const shapes =
      svg.match(/<(circle|ellipse|line|path|polygon|polyline|rect)\b/g) ?? [];
    for (let index = 0; index < Math.max(shapes.length, 1); index += 1) {
      const vector = new Node('VECTOR');
      vector.fills = [];
      vector.strokes = [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 } }];
      node.appendChild(vector);
    }
    return node;
  },
  /**
   * Flattens a number of layers into one vector. The real API requires the
   * layers to be in the document, and returns a new node in `parent`.
   */
  flatten(nodes, parent) {
    if (!nodes.length) throw new Error('flatten verwacht minstens één node');
    if (nodes.some((node) => !node.parent)) {
      throw new Error('flatten vereist nodes die in het document staan');
    }
    assertSamePage(nodes, parent ?? nodes[0].parent);

    const flattened = new Node('VECTOR');
    flattened.name = nodes[0].name;
    flattened.x = Math.min(...nodes.map((node) => node.x));
    flattened.y = Math.min(...nodes.map((node) => node.y));
    flattened.width = Math.max(...nodes.map((node) => node.width));
    flattened.height = Math.max(...nodes.map((node) => node.height));
    // The result takes over the style of the bottom layer.
    const source = nodes.find(
      (node) => Array.isArray(node.fills) && node.fills.length
    );
    flattened.fills = source ? source.fills.map((paint) => ({ ...paint })) : [];

    for (const node of nodes) node.remove();
    (parent ?? nodes[0].parent).appendChild(flattened);
    return flattened;
  },

  /** Groups layers that have the same parent. */
  group(nodes, parent) {
    if (!nodes.length) throw new Error('group verwacht minstens één node');
    assertSamePage(nodes, parent);
    const groupNode = new Node('GROUP');
    parent.appendChild(groupNode);
    for (const node of nodes) groupNode.appendChild(node);
    return groupNode;
  },

  combineAsVariants(components, parent) {
    const set = new Node('COMPONENT_SET');
    parent.appendChild(set);
    for (const component of components) set.appendChild(component);
    // The SLOT properties of the variants move to the set, and variants with
    // a slot of the same name share one (measured for #450).
    for (const component of components) {
      for (const [key, definition] of Object.entries(
        component.componentPropertyDefinitions ?? {}
      )) {
        if (definition.type !== 'SLOT') continue;
        delete component.componentPropertyDefinitions[key];
        const shared = attachSlotProperty(set, propertyNameOf(key));
        for (const child of component.children) {
          if (child._slotPropertyId === key) child._slotPropertyId = shared;
        }
      }
    }
    return set;
  },
};

export { state };
