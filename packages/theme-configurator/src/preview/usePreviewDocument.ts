import { useEffect, useMemo, useState } from 'react';
import type { ColorMode } from '@dsn-starter-kit/theme-engine';
import { previewHeroCss } from '../model/export';
import { fontLinks } from '../model/fonts';
import { changedTokens, themeSettings } from '../model/theme';
import type { ThemeConfig } from '../model/theme';
import {
  PREVIEW_LINKS,
  loadTokenCss,
  loadedTokenCss,
  previewStyles,
} from './previewStyles';
import type { Density } from './previewStyles';

/** The frame's own page: Start's background behind every scene. */
const FRAME_BASE_CSS = `html, body {
  margin: 0;
  min-block-size: 100%;
  background-color: var(--dsn-color-neutral-bg-document);
}
.dsn-body {
  min-block-size: 100vh;
}`;

/**
 * The style sheets of a frame that shows the theme: Start's tokens for the
 * mode and density, the tokens the config changes, the CSS of core and the
 * components, and the fonts core does not load. Shared by the preview and
 * the component strip in the panel.
 */
export function usePreviewDocument(
  config: ThemeConfig,
  mode: ColorMode,
  density: Density,
  baseCss = FRAME_BASE_CSS
) {
  // Start's tokens for this mode and density. Until a combination has
  // loaded, the previous one stays, so the frame does not flash.
  const [tokensCss, setTokensCss] = useState(
    () => loadedTokenCss(mode, density) ?? ''
  );
  useEffect(() => {
    let current = true;
    loadTokenCss(mode, density).then((css) => {
      if (current) setTokensCss(css);
    });
    return () => {
      current = false;
    };
  }, [mode, density]);

  // In light mode :root already has these colors.
  const heroCss = useMemo(
    () => (mode === 'dark' ? previewHeroCss(config) : ''),
    [config, mode]
  );
  const styles = useMemo(
    () => [
      { id: 'base', css: baseCss },
      ...previewStyles(
        tokensCss,
        changedTokens(config, mode, density),
        heroCss
      ),
    ],
    [config, mode, density, tokensCss, baseCss, heroCss]
  );
  const links = useMemo(
    () => [...PREVIEW_LINKS, ...fontLinks(themeSettings(config).typography)],
    [config]
  );
  return { styles, links };
}
