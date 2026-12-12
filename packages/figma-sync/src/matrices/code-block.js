/**
 * Variant matrix for CodeBlock.
 *
 * One variant: the block has no props that change its appearance. The code
 * is a text property on the <code> layer, in the monospace font of the
 * theme. Horizontal scrolling and the focus ring are browser behaviour and
 * have no variant; see the manifest for the reasons.
 */

export default {
  component: 'CodeBlock',

  fonts: ['https://fonts.googleapis.com/css2?family=Fira+Mono&display=swap'],

  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/code-block/code-block.css',
  ],

  // Mobile-first: 360px viewport with 16px padding on either side.
  wrapperStyle: 'width: 328px;',

  // No axes: this component has nothing that differs per variant. A
  // component set in Figma must have an axis, so this becomes not a set but a
  // standalone component. See "Een matrix zonder assen" in the README.
  componentProperties: [{ name: 'code', type: 'TEXT', slot: 'code' }],

  render() {
    return `<pre class="dsn-code-block" dir="ltr" data-figma-root><code data-figma-slot="code">pnpm add @dsn-starter-kit/core</code></pre>`;
  },
};
