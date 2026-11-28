import {
  fontsourceFile,
  fontsourcePackage,
  fontsourceUrl,
  getFont,
  nearestWeight,
} from '@dsn-starter-kit/theme-engine';
import type { FontInfo, TypographyConfig } from '@dsn-starter-kit/theme-engine';

/**
 * Which font files a theme needs, and which of them still have to be loaded.
 *
 * `@dsn-starter-kit/core` already loads Start's fonts (reset.css): Fira Sans
 * in 400 and 700 and Fira Mono in 400. Everything else comes from Fontsource:
 * in the preview from jsDelivr, in a project from the npm package.
 */

/** Font and weights `@dsn-starter-kit/core` loads by itself. */
export const CORE_FONTS: Record<string, number[]> = {
  'fira-sans': [400, 700],
  'fira-mono': [400],
};

export interface FontFiles {
  font: FontInfo;
  /** Weights to load, from light to heavy; normal style. */
  weights: number[];
}

/**
 * The fonts and weights the theme uses: text in its normal and bold weight,
 * headings in theirs, and code in the weight of the text (or the nearest
 * one the monospace font has). Italics are left to the browser, as Start
 * does; a project can add `{weight}-italic.css`.
 */
export function usedFonts(typography: TypographyConfig): FontFiles[] {
  const { body, heading, monospace } = typography.fonts;
  const wanted = new Map<string, Set<number>>();
  const add = (id: string, weight: number) => {
    const font = getFont(id);
    if (!font) return;
    const weights = wanted.get(id) ?? new Set<number>();
    weights.add(nearestWeight(font, weight));
    wanted.set(id, weights);
  };
  add(body.font, body.weight);
  add(body.font, body.boldWeight);
  add(heading.font, heading.weight);
  add(monospace.font, body.weight);

  return [...wanted].map(([id, weights]) => ({
    font: getFont(id) as FontInfo,
    weights: [...weights].sort((a, b) => a - b),
  }));
}

/** The used fonts and weights that `@dsn-starter-kit/core` does not load. */
export function fontsToLoad(typography: TypographyConfig): FontFiles[] {
  return usedFonts(typography).flatMap(({ font, weights }) => {
    const missing = weights.filter(
      (weight) => !CORE_FONTS[font.id]?.includes(weight)
    );
    return missing.length ? [{ font, weights: missing }] : [];
  });
}

/** Style sheets for the preview, one per font and weight. */
export function fontLinks(
  typography: TypographyConfig
): { id: string; href: string }[] {
  return fontsToLoad(typography).flatMap(({ font, weights }) =>
    weights.map((weight) => ({
      id: `font-${font.id}-${weight}`,
      href: fontsourceUrl(font, weight),
    }))
  );
}

export interface FontInstruction {
  /** The npm package, e.g. `@fontsource/inter`. */
  package: string;
  /** What to import, e.g. `@fontsource/inter/400.css`. */
  imports: string[];
}

/**
 * What a project installs and imports for the fonts. Start's own fonts in
 * the weights core loads need nothing; a Start font in another weight does.
 */
export function fontInstructions(
  typography: TypographyConfig
): FontInstruction[] {
  return fontsToLoad(typography).map(({ font, weights }) => ({
    package: fontsourcePackage(font),
    imports: weights.map(
      (weight) => `${fontsourcePackage(font)}/${fontsourceFile(weight)}`
    ),
  }));
}
