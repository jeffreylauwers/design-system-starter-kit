import type { Preview } from '@storybook/react-vite';
import themeList from '@dsn-starter-kit/design-tokens/themes.json';
import { getTokenLoader, toConfigName } from '../src/token-loader';

// NOTE: We do NOT import the token CSS statically here anymore.
// The tokens are loaded dynamically by the loader in preview-head.html, so
// theme/mode/density can switch at runtime. That loader is the only one that
// knows the path to the token CSS; the decorator below only tells it which
// configuration the toolbar globals ask for.

// Core styles (layout, resets, etc. - NOT tokens)
import '../../core/dist/core.css';
import './preview-body.css';

const preview: Preview = {
  parameters: {
    // Fail the test-runner (and so CI) on every axe violation. addon-a11y
    // defaults to 'todo', which only logs a warning. For an exception, switch
    // off only the rule that does not apply (see story-helpers.tsx), or
    // temporarily set `test: 'todo'` on the story, with a comment why.
    // docs/05-storybook-configuration.md, "Toegankelijkheid testen".
    a11y: { test: 'error' },
    backgrounds: { disabled: true },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    options: {
      // @ts-expect-error storySort is serialized to manager, avoid TS annotations
      storySort: (story1, story2) => {
        // @ts-expect-error: storybook-multilevel-sort registers itself on globalThis, outside TS checks
        return globalThis['storybook-multilevel-sort:storySort'](
          story1,
          story2
        );
      },
    },
  },
  globalTypes: {
    // Theme selector (affects all tokens except colors and font-sizes).
    // The themes come from the token build: every folder in
    // design-tokens/src/tokens/themes/, with Start first.
    theme: {
      name: 'Theme',
      description: 'Design system theme (branding/visual identity)',
      defaultValue: themeList.themes[0].id,
      toolbar: {
        icon: 'paintbrush',
        items: themeList.themes.map(({ id, name }) => ({
          value: id,
          title: name,
        })),
        dynamicTitle: true,
      },
    },
    // Mode selector (affects only colors)
    mode: {
      name: 'Mode',
      description: 'Color mode (light/dark)',
      defaultValue: 'light',
      toolbar: {
        icon: 'circlehollow',
        items: [
          { value: 'light', title: 'Light Mode', icon: 'sun' },
          { value: 'dark', title: 'Dark Mode', icon: 'moon' },
        ],
        dynamicTitle: true,
      },
    },
    // Project type selector (which scales grow fluidly with the viewport)
    projectType: {
      name: 'Density',
      description: 'Density (fluid or fixed font-sizes and spacing)',
      defaultValue: 'default',
      toolbar: {
        icon: 'listunordered',
        items: [
          { value: 'default', title: 'Default (Fluid)', icon: 'expand' },
          {
            value: 'information-dense',
            title: 'Information Dense (Fixed)',
            icon: 'collapse',
          },
        ],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    // Theme switching decorator - loads appropriate CSS based on globals
    (Story, context) => {
      // Use defaults if globals are undefined or empty strings
      const theme = context.globals.theme || 'start';
      const mode = context.globals.mode || 'light';
      const projectType = context.globals.projectType || 'default';

      const loader = getTokenLoader();
      if (loader) {
        // The loader deduplicates itself; asking for the same config again is free.
        void loader.load(toConfigName(theme, mode, projectType));
        loader.applyBodyClasses(theme, mode, projectType);

        // Stories render on a body that behaves like dsn-body.
        // Docs pages deliberately do not: they keep the Storybook typography.
        document.body.classList.add('dsn-body');
      }

      return Story();
    },
  ],
};

export default preview;
