/**
 * Show Value and Show Placeholder for the text fields.
 *
 * A designer wants to be able to show a text field empty, filled in or with a placeholder,
 * and type the text itself in the properties panel. In the browser
 * that is an attribute of the element, so there is nothing to measure; the
 * matrix therefore sets `data-figma-value` or `data-figma-placeholder`, and the
 * extractor turns that into a text layer. See "Tekst in een tekstveld" in the
 * README.
 *
 * Two axes with `false` and `true`, not booleans: Figma shows such an axis as a
 * toggle, and the placeholder has a different color than the value. A
 * boolean can only show or hide a layer. If both are on, the
 * variant shows the value, just like in the browser.
 */

export const FIELD_TEXT_AXES = {
  showValue: ['false', 'true'],
  showPlaceholder: ['false', 'true'],
};

/**
 * The text properties. `optional`: the layer only exists in the variants where
 * that text is visible.
 */
export const FIELD_TEXT_PROPERTIES = [
  { name: 'value', type: 'TEXT', slot: 'value', optional: true },
  { name: 'placeholder', type: 'TEXT', slot: 'placeholder', optional: true },
];

/**
 * The attributes for the field.
 *
 * @param {{showValue: string, showPlaceholder: string}} variant
 * @param {{value: string, placeholder: string, native?: boolean}} texts
 *   `native: false` for a field where the browser does not show `value` and `placeholder`
 *   as text (`type="date"`, `type="time"`); then only the
 *   measurement attributes go along.
 */
export function fieldTextAttributes(
  { showValue, showPlaceholder },
  { value, placeholder, native = true }
) {
  const attributes = [];
  if (showValue === 'true') {
    if (native) attributes.push(`value="${value}"`);
    attributes.push(`data-figma-value="${value}"`);
  }
  if (showPlaceholder === 'true') {
    if (native) attributes.push(`placeholder="${placeholder}"`);
    attributes.push(`data-figma-placeholder="${placeholder}"`);
  }
  return attributes.length ? ` ${attributes.join(' ')}` : '';
}
