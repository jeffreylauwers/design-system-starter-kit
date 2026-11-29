/**
 * The fonts a theme can choose from: open source (all SIL Open Font License
 * 1.1), self-hostable through Fontsource. The weights are the ones the font
 * really has, as Fontsource publishes them; a theme can only pick those.
 *
 * The version is the `@fontsource/{id}` package the configurator's preview
 * loads from jsDelivr. Pinned, so the preview does not change under you.
 */

export type FontCategory = 'sans-serif' | 'serif' | 'monospace';

export interface FontInfo {
  /** Fontsource id: the npm package is `@fontsource/{id}`. */
  id: string;
  /** The family name, as the font's `@font-face` rules declare it. */
  family: string;
  /** Also the generic family after the name in the CSS font stack. */
  category: FontCategory;
  /** The weights the font has, from light to heavy. */
  weights: number[];
  /** Whether the font has italics. */
  italic: boolean;
  /** Version of `@fontsource/{id}`. */
  version: string;
}

export const FONT_CATEGORIES: { category: FontCategory; label: string }[] = [
  { category: 'sans-serif', label: 'Sans-serif' },
  { category: 'serif', label: 'Serif' },
  { category: 'monospace', label: 'Monospace' },
];

const ALL = [100, 200, 300, 400, 500, 600, 700, 800, 900];
const FROM_200 = [200, 300, 400, 500, 600, 700, 800, 900];
const TO_700 = [100, 200, 300, 400, 500, 600, 700];

export const FONTS: FontInfo[] = [
  // Sans-serif
  {
    id: 'atkinson-hyperlegible',
    family: 'Atkinson Hyperlegible',
    category: 'sans-serif',
    weights: [400, 700],
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'fira-sans',
    family: 'Fira Sans',
    category: 'sans-serif',
    weights: ALL,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'ibm-plex-sans',
    family: 'IBM Plex Sans',
    category: 'sans-serif',
    weights: TO_700,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'inter',
    family: 'Inter',
    category: 'sans-serif',
    weights: ALL,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'noto-sans',
    family: 'Noto Sans',
    category: 'sans-serif',
    weights: ALL,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'open-sans',
    family: 'Open Sans',
    category: 'sans-serif',
    weights: [300, 400, 500, 600, 700, 800],
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'public-sans',
    family: 'Public Sans',
    category: 'sans-serif',
    weights: ALL,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'source-sans-3',
    family: 'Source Sans 3',
    category: 'sans-serif',
    weights: FROM_200,
    italic: true,
    version: '5.3.1',
  },
  // Serif
  {
    id: 'ibm-plex-serif',
    family: 'IBM Plex Serif',
    category: 'serif',
    weights: TO_700,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'literata',
    family: 'Literata',
    category: 'serif',
    weights: FROM_200,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'lora',
    family: 'Lora',
    category: 'serif',
    weights: [400, 500, 600, 700],
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'merriweather',
    family: 'Merriweather',
    category: 'serif',
    weights: [300, 400, 500, 600, 700, 800, 900],
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'noto-serif',
    family: 'Noto Serif',
    category: 'serif',
    weights: ALL,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'source-serif-4',
    family: 'Source Serif 4',
    category: 'serif',
    weights: FROM_200,
    italic: true,
    version: '5.3.1',
  },
  // Monospace
  {
    id: 'fira-mono',
    family: 'Fira Mono',
    category: 'monospace',
    weights: [400, 500, 700],
    italic: false,
    version: '5.3.0',
  },
  {
    id: 'ibm-plex-mono',
    family: 'IBM Plex Mono',
    category: 'monospace',
    weights: TO_700,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'jetbrains-mono',
    family: 'JetBrains Mono',
    category: 'monospace',
    weights: [100, 200, 300, 400, 500, 600, 700, 800],
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'roboto-mono',
    family: 'Roboto Mono',
    category: 'monospace',
    weights: TO_700,
    italic: true,
    version: '5.3.0',
  },
  {
    id: 'source-code-pro',
    family: 'Source Code Pro',
    category: 'monospace',
    weights: FROM_200,
    italic: true,
    version: '5.3.1',
  },
];

export function getFont(id: string): FontInfo | undefined {
  return FONTS.find((font) => font.id === id);
}

/** The font with this family name, as it is written in a font stack. */
export function findFontByFamily(family: string): FontInfo | undefined {
  return FONTS.find(
    (font) => font.family.toLowerCase() === family.toLowerCase()
  );
}

const IDENTIFIER = /^-?[A-Za-z_][A-Za-z0-9_-]*$/;

/**
 * The font stack for a token: the family, then its generic family. A name
 * whose words are not all CSS identifiers is quoted: `Source Sans 3` without
 * quotes is not valid CSS, because `3` is a number.
 */
export function fontFamilyValue(font: FontInfo): string {
  const name = font.family.split(' ').every((word) => IDENTIFIER.test(word))
    ? font.family
    : `'${font.family}'`;
  return `${name}, ${font.category}`;
}

/** The first family of a font stack, without quotes. */
export function parseFontFamily(stack: string): string {
  return stack
    .split(',')[0]
    .trim()
    .replace(/^['"]|['"]$/g, '');
}

/** The weight of the font closest to `weight`; the lighter one on a tie. */
export function nearestWeight(font: FontInfo, weight: number): number {
  return font.weights.reduce((best, candidate) =>
    Math.abs(candidate - weight) < Math.abs(best - weight) ? candidate : best
  );
}

export function fontsourcePackage(font: FontInfo): string {
  return `@fontsource/${font.id}`;
}

/** The Fontsource style sheet of one weight, as a file in the package. */
export function fontsourceFile(weight: number, italic = false): string {
  return `${weight}${italic ? '-italic' : ''}.css`;
}

/** The same style sheet on jsDelivr, at the pinned version. */
export function fontsourceUrl(
  font: FontInfo,
  weight: number,
  italic = false
): string {
  return `https://cdn.jsdelivr.net/npm/${fontsourcePackage(font)}@${font.version}/${fontsourceFile(weight, italic)}`;
}
