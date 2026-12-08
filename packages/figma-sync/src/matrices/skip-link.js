/**
 * Variant matrix for SkipLink.
 *
 * SkipLink is clipped away by default with `clip-path: inset(50%)` and only gets its
 * full appearance on `:focus-visible`. Measuring the invisible state makes
 * no sense (it yields an empty area), so the matrix only renders the
 * focused state, with `focus` as the pseudo state.
 *
 * That pseudo state comes from a real Tab key press and not from a
 * programmatic `.focus()`: Chromium only sets `:focus-visible` with
 * keyboard focus. The matrix therefore renders exactly one focusable element.
 */

export default {
  component: 'SkipLink',

  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/skip-link/skip-link.css',
  ],

  axes: {
    state: ['focus'],
  },

  pseudoStates: { focus: 'focus' },

  componentProperties: [{ name: 'label', type: 'TEXT', slot: 'label' }],

  render() {
    // The slot marker belongs on the text layer, and the link itself is a
    // frame in Figma; see the explanation for NumberBadge.
    return `<a href="#main" class="dsn-skip-link" data-figma-root><span data-figma-slot="label">Ga direct naar de hoofdinhoud</span></a>`;
  },
};
