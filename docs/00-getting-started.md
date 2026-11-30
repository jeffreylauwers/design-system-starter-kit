# Getting started

This guide takes you from zero to a working component in under five minutes. It covers installation, CSS setup, a first component, theming, and where to go next.

---

## 1. Install

Install the component library and core styles from npm:

```bash
npm install @dsn-starter-kit/components-react @dsn-starter-kit/core
# or
pnpm add @dsn-starter-kit/components-react @dsn-starter-kit/core
```

`@dsn-starter-kit/core` provides the design tokens (as CSS custom properties) and a CSS reset. `@dsn-starter-kit/components-react` provides the React components and their styles.

---

## 2. Import the CSS

Import both CSS files once in your application entry point — before any component imports.

**Vite / plain React:**

```tsx
// main.tsx
import '@dsn-starter-kit/core/css';
import '@dsn-starter-kit/components-react/css';
```

**Next.js (App Router):**

```tsx
// app/layout.tsx
import '@dsn-starter-kit/core/css';
import '@dsn-starter-kit/components-react/css';
```

**Next.js (Pages Router):**

```tsx
// pages/_app.tsx
import '@dsn-starter-kit/core/css';
import '@dsn-starter-kit/components-react/css';
```

The order matters: core first (tokens), then components (which reference those tokens).

Both imports are required. The JavaScript ships without CSS imports of its own, so
nothing arrives on its own if you skip this step. That is a deliberate trade-off: it
is what makes the packages loadable by Node, and therefore usable in server-side
rendering. See step 7.

These imports type-check out of the box, including with
`noUncheckedSideEffectImports` enabled: every CSS and SCSS export carries a `types`
condition. You do not need a local `declare module '@dsn-starter-kit/core/css'`.

---

## 3. Use your first component

```tsx
import {
  Stack,
  Heading,
  Paragraph,
  Button,
} from '@dsn-starter-kit/components-react';

export function MyPage() {
  return (
    <Stack space="lg">
      <Heading level={1}>Hello, design system</Heading>
      <Paragraph>You are up and running.</Paragraph>
      <Button variant="strong" onClick={() => alert('clicked')}>
        Get started
      </Button>
    </Stack>
  );
}
```

That is all you need. No additional configuration, no theme provider, no CSS module setup.

---

## 4. Theming

The system ships with two themes: **Start** (blue accent) and **Wireframe** (monochrome), each in light and dark mode.

`@dsn-starter-kit/design-tokens/css` gives you Start light on `:root`. That is the baseline, and if it is the only theme you need you are already done.

### Switching at runtime

To switch theme or mode without swapping stylesheets, import the scoped token files you need. Each one applies its tokens under a class selector, so you switch by changing classes:

```tsx
import '@dsn-starter-kit/design-tokens/css'; // baseline: Start light
import '@dsn-starter-kit/design-tokens/css/scoped/start-dark';
import '@dsn-starter-kit/design-tokens/css/scoped/wireframe-light';
import '@dsn-starter-kit/design-tokens/css/scoped/wireframe-dark';
```

The classes are `dsn-theme-{theme}` and `dsn-mode-{mode}`:

```html
<!-- Start theme, light mode: the baseline, no classes required -->
<body>
  ...
</body>

<!-- Start theme, dark mode -->
<body class="dsn-theme-start dsn-mode-dark">
  ...
</body>

<!-- Wireframe theme, dark mode -->
<body class="dsn-theme-wireframe dsn-mode-dark">
  ...
</body>
```

To toggle dark mode at runtime:

```tsx
document.body.classList.add('dsn-theme-start');
document.body.classList.toggle('dsn-mode-dark');
```

The classes can be set on any container, not just `<body>`, which is what makes side-by-side theme previews possible. Import `css/scoped/start-light` as well if you nest a Start container inside a Wireframe one: without it, the Wireframe tokens are inherited and the nested container keeps the Wireframe look.

Density works the same way, with `dsn-density-dense`, and `dsn-density-default` to switch back inside a dense container:

```tsx
import '@dsn-starter-kit/design-tokens/css/scoped/density-information-dense';
import '@dsn-starter-kit/design-tokens/css/scoped/density-default'; // only for dsn-density-default
```

Classes from both axes combine, on one element or nested, in any import order: `<body class="dsn-theme-wireframe dsn-mode-dark dsn-density-dense">` gives exactly the values of the Wireframe dark dense configuration. Each scoped file repeats every token that depends on its classes, component tokens included, so a button inside a dark container really is a dark-mode button.

Three limits:

- Mode is inherited. Every theme container below a `dsn-mode-dark` element is dark; light inside dark is not possible.
- Prefer the density class on the same element as the theme class, or above it. Deeper down works too, unless two different themes are nested above it: form-field padding then follows the Wireframe theme.
- With a theme that has its own type scale or space, avoid a dense container inside a default container inside a dense container, all above a theme class: the element with the theme class then gets the default sizes. A density class on the theme element itself, a density container above it, and `dsn-density-default` inside a dense container all work.

### Switching at build time

If the theme is fixed for your application, import that one stylesheet instead and skip the classes entirely. `css/dark` is Start dark on `:root`:

```tsx
import '@dsn-starter-kit/design-tokens/css/dark';
```

### Your own theme

The npm packages contain Start and Wireframe. With the [theme configurator](https://jeffreylauwers.github.io/design-system-starter-kit/theme-configurator/) you make a theme of your own, and export it in one of two ways.

**As CSS, for a project that uses the npm packages.** Download `{name}.css` and import it after the tokens of the package:

```tsx
import '@dsn-starter-kit/design-tokens/css';
import './my-theme.css';
```

Then set `dsn-theme-my-theme` on `<body>` or a container, with `dsn-mode-dark` for dark mode. The file holds every token that differs between themes, component tokens included, the same set the package's own scoped files have. Its header names the version of `@dsn-starter-kit/design-tokens` it was made for: tokens a later version adds keep Start's value until you export again. The link in the header opens the theme in the configurator.

**As a zip, for a fork of the starter kit.** The theme either replaces Start (the default) or comes next to it:

1. Unpack the zip. It has a README with these steps.
2. Replace the files in `packages/design-tokens/src/tokens/themes/start/` with those in `start/`, or put the theme's own folder, for example `my-theme/`, next to `start/`.
3. Run `pnpm build`.

Without the configurator, copy `themes/start/` to a folder of your own, set `name` in its `theme.config.json` and adjust the tokens.

The build finds the folder by itself. `css/scoped/my-theme-light` and `-dark`, the class `dsn-theme-my-theme` and the Storybook theme toolbar follow without registering the theme anywhere.

To make Start itself your theme, change the files in `themes/start/` instead of adding a folder: Start is what `css` and `css/dark` put on `:root`. More detail, including the limit Figma puts on the number of themes, is under "Adding a New Theme" in [`packages/design-tokens/README.md`](../packages/design-tokens/README.md).

---

## 5. HTML/CSS (no framework)

All components are available as plain CSS classes if you are not using React:

```bash
npm install @dsn-starter-kit/components-html @dsn-starter-kit/core
```

```html
<link
  rel="stylesheet"
  href="node_modules/@dsn-starter-kit/core/dist/core.css"
/>
<link
  rel="stylesheet"
  href="node_modules/@dsn-starter-kit/components-html/dist/components.css"
/>

<div class="dsn-stack dsn-stack--space-lg">
  <h1 class="dsn-heading dsn-heading--level-1">Hello, design system</h1>
  <p class="dsn-paragraph">You are up and running.</p>
  <button type="button" class="dsn-button dsn-button--strong">
    <span class="dsn-button__label">Get started</span>
  </button>
</div>
```

A machine-readable index of all components and their CSS classes is available at:

```ts
import manifest from '@dsn-starter-kit/components-html/manifest';
```

---

## 6. Web Components

A subset of components is available as framework-agnostic Web Components:

```bash
npm install @dsn-starter-kit/components-web @dsn-starter-kit/core
```

```html
<script
  type="module"
  src="node_modules/@dsn-starter-kit/components-web/dist/index.mjs"
></script>

<dsn-button variant="strong">Get started</dsn-button>
<dsn-heading level="1">Hello, design system</dsn-heading>
```

Available Web Components: `Button`, `Heading`, `Icon`, `Link`, `OrderedList`, `Paragraph`, `UnorderedList`.

---

## 7. Module formats and server-side rendering

`@dsn-starter-kit/components-react`, `@dsn-starter-kit/core` and
`@dsn-starter-kit/design-tokens` ship both ESM and CommonJS builds, with matching
type declarations per format. Your bundler or Node picks the right one through the
`exports` field, so all of these work:

```js
import { Button } from '@dsn-starter-kit/components-react'; // ESM
const { Button } = require('@dsn-starter-kit/components-react'); // CommonJS
```

The JavaScript contains no CSS imports. That is what makes the packages loadable
by Node itself, so server-side rendering works without a bundler:

```js
// werkt in kaal Node, zonder build-stap
import { renderToString } from 'react-dom/server';
import { Button } from '@dsn-starter-kit/components-react';
```

The trade-off: styles never arrive on their own. Import the CSS once in your entry
point, as described in step 2.

---

## Where to go next

- **[Live Storybook](https://jeffreylauwers.github.io/design-system-starter-kit/)** — browse all 73 components with interactive examples and usage guidelines
- **[Design Tokens Reference](./02-design-tokens-reference.md)** — all token values, scales, and how to use them in your own CSS
- **[Components Reference](./03-components.md)** — component API specifications
- **[Contributing](../CONTRIBUTING.md)** — how to add or change components
- **[Upgrading from 2.x](./changelog.md#upgraden-van-2x-naar-300)** — the four breaking changes in 3.0.0, two of which only affect hand-written HTML/CSS
