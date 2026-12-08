/**
 * Typed access to the token loader from `.storybook/preview-head.html`.
 *
 * That script is the single source of truth for the path to the token CSS
 * (`design-tokens/dist/css/`, derived from `document.baseURI`) and for
 * injecting the stylesheet. It runs as a classic inline script in the head of
 * the preview iframe, so before the Storybook bundle: everything this module
 * imports can assume the loader is there.
 *
 * Do not add a second implementation here. Whoever wants to change the path
 * or the injection does so in `preview-head.html`.
 */

export interface DsnTokenLoader {
  /** Full URL to the CSS of a configuration, e.g. `start-dark-default`. */
  configUrl(configName: string): string;
  /**
   * Loads a configuration and injects the tokens. Idempotent: requesting the
   * same configuration twice does nothing (unless `forceReload`).
   */
  load(configName: string, forceReload?: boolean): Promise<void>;
  /** Sets `dsn-theme-*`, `dsn-mode-*` and `dsn-density-*` on `<body>`. */
  applyBodyClasses(theme: string, mode: string, projectType: string): void;
  /** The configuration that is loaded now, or `null` if nothing is loaded yet. */
  getCurrentConfigName(): string | null;
}

declare global {
  interface Window {
    __DSN_TOKENS__?: DsnTokenLoader;
  }
}

/**
 * Returns the loader, or `undefined` outside the preview iframe (SSR, tests).
 */
export function getTokenLoader(): DsnTokenLoader | undefined {
  if (typeof window === 'undefined') return undefined;

  const loader = window.__DSN_TOKENS__;
  if (!loader) {
    console.error(
      'Token loader ontbreekt op window.__DSN_TOKENS__; draait .storybook/preview-head.html wel?'
    );
  }

  return loader;
}

/**
 * Builds a configuration name from the Storybook globals.
 */
export function toConfigName(
  theme: string,
  mode: string,
  projectType: string
): string {
  return `${theme}-${mode}-${projectType}`;
}

/**
 * Splits a configuration name apart again. Both the theme (`gemeente-utrecht`)
 * and `projectType` (`information-dense`) can contain a hyphen, so the mode
 * in the middle is the pivot.
 */
export function fromConfigName(configName: string): {
  theme: string;
  mode: string;
  projectType: string;
} {
  const [, theme, mode, projectType] =
    /^(.+)-(light|dark)-(.+)$/.exec(configName) ?? [];

  return {
    theme: theme || 'start',
    mode: mode || 'light',
    projectType: projectType || 'default',
  };
}
