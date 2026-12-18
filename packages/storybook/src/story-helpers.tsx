import type { Decorator } from '@storybook/react';

// =============================================================================
// CANONICAL TEXTS
// =============================================================================

export const TEKST = 'Tekst';
export const WEINIG_TEKST = 'A';
export const VEEL_TEKST =
  'Dit is een tekst om te laten zien hoe dit component zich gedraagt bij veel tekst. ' +
  'Daardoor kunnen we zien wat er gebeurt als tekst over meerdere regels loopt.';

// Arabic (for RTL stories)
export const TEKST_AR = 'نص';
export const WEINIG_TEKST_AR = 'أ';
export const VEEL_TEKST_AR =
  'هذا نص لإظهار كيف يتصرف هذا المكون عند وجود نص كثير. ' +
  'وبذلك يمكننا رؤية ما يحدث عندما ينتقل النص إلى أسطر متعددة.';

// =============================================================================
// DECORATORS
// =============================================================================

/**
 * Simulates right-to-left text direction (e.g. Arabic).
 * Add to a story with: decorators: [rtlDecorator]
 */
export const rtlDecorator: Decorator = (Story) => (
  <div dir="rtl" lang="ar" style={{ textAlign: 'start' }}>
    <Story />
  </div>
);

// =============================================================================
// ACCESSIBILITY TEST EXCEPTIONS
// =============================================================================

/**
 * `a11y` parameter for stories of a bare form control (TextInput, Select, …).
 * These stories show the control on its own, without a label: the label
 * comes from FormField, which has its own stories. Only the rules about a
 * missing label are switched off; every other axe rule still fails the test.
 *
 * @example
 * ```tsx
 * parameters: { a11y: BARE_FORM_CONTROL_A11Y }
 * ```
 */
export const BARE_FORM_CONTROL_A11Y = {
  options: {
    rules: {
      label: { enabled: false },
      'select-name': { enabled: false },
    },
  },
};

/**
 * `a11y` parameter for an overview story that renders the same landmark more
 * than once (several PageFooters, several TableOfContents). On a real page
 * each landmark appears once, so only the rules about duplicate landmarks are
 * switched off.
 */
export const REPEATED_LANDMARK_A11Y = {
  options: {
    rules: {
      'landmark-unique': { enabled: false },
      'landmark-no-duplicate-contentinfo': { enabled: false },
    },
  },
};
