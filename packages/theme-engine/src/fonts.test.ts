import { describe, it, expect } from 'vitest';
import {
  FONTS,
  FONT_CATEGORIES,
  findFontByFamily,
  fontFamilyValue,
  fontsourceUrl,
  getFont,
  nearestWeight,
  parseFontFamily,
} from './fonts.ts';

describe('FONTS', () => {
  it('bevat de Start-fonts', () => {
    expect(getFont('fira-sans')?.family).toBe('Fira Sans');
    expect(getFont('fira-mono')?.family).toBe('Fira Mono');
  });

  it('heeft fonts in elke categorie, met unieke ids en namen', () => {
    for (const { category } of FONT_CATEGORIES) {
      expect(
        FONTS.filter((font) => font.category === category).length
      ).toBeGreaterThanOrEqual(4);
    }
    expect(new Set(FONTS.map((font) => font.id)).size).toBe(FONTS.length);
    expect(new Set(FONTS.map((font) => font.family)).size).toBe(FONTS.length);
  });

  it('heeft per font oplopende gewichten en een vastgezette versie', () => {
    for (const font of FONTS) {
      expect(font.weights, font.id).toEqual(
        [...font.weights].sort((a, b) => a - b)
      );
      expect(font.weights.every((weight) => weight % 100 === 0)).toBe(true);
      expect(font.version, font.id).toMatch(/^\d+\.\d+\.\d+$/);
    }
  });
});

describe('fontFamilyValue', () => {
  it('schrijft de naam en de generieke familie, zoals Start', () => {
    expect(fontFamilyValue(getFont('fira-sans')!)).toBe(
      'Fira Sans, sans-serif'
    );
    expect(fontFamilyValue(getFont('fira-mono')!)).toBe('Fira Mono, monospace');
    expect(fontFamilyValue(getFont('lora')!)).toBe('Lora, serif');
  });

  it('zet een naam met een cijfer tussen quotes', () => {
    expect(fontFamilyValue(getFont('source-sans-3')!)).toBe(
      "'Source Sans 3', sans-serif"
    );
  });
});

describe('parseFontFamily en findFontByFamily', () => {
  it('lezen de eerste familie uit een stack, met of zonder quotes', () => {
    expect(parseFontFamily('Fira Sans, sans-serif')).toBe('Fira Sans');
    expect(parseFontFamily("'Source Sans 3', sans-serif")).toBe(
      'Source Sans 3'
    );
    expect(findFontByFamily('source sans 3')?.id).toBe('source-sans-3');
    expect(findFontByFamily('Comic Neue')).toBeUndefined();
  });
});

describe('nearestWeight', () => {
  it('kiest het dichtstbijzijnde gewicht dat de font heeft', () => {
    const atkinson = getFont('atkinson-hyperlegible')!;
    expect(nearestWeight(atkinson, 300)).toBe(400);
    expect(nearestWeight(atkinson, 600)).toBe(700);
    // On equal distance, the lighter one.
    expect(nearestWeight(getFont('fira-mono')!, 600)).toBe(500);
  });
});

describe('fontsourceUrl', () => {
  it('wijst naar de vastgezette versie op jsDelivr', () => {
    const inter = getFont('inter')!;
    expect(fontsourceUrl(inter, 400)).toBe(
      `https://cdn.jsdelivr.net/npm/@fontsource/inter@${inter.version}/400.css`
    );
    expect(fontsourceUrl(inter, 700, true)).toMatch(/\/700-italic\.css$/);
  });
});
