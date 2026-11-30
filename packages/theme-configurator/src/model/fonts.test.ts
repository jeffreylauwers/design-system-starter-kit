import { describe, it, expect } from 'vitest';
import { themeSettings, defaultConfig } from './theme';
import { fontInstructions, fontLinks, usedFonts } from './fonts';

function typography() {
  return structuredClone(themeSettings(defaultConfig()).typography);
}

describe('fonts', () => {
  it('laadt niets extra voor Start: core laadt Fira Sans en Fira Mono al', () => {
    const start = typography();
    expect(
      usedFonts(start).map(({ font, weights }) => [font.id, weights])
    ).toEqual([
      ['fira-sans', [400, 700]],
      ['fira-mono', [400]],
    ]);
    expect(fontLinks(start)).toEqual([]);
    expect(fontInstructions(start)).toEqual([]);
  });

  it('laadt een andere font in de gebruikte gewichten via Fontsource', () => {
    const config = typography();
    config.fonts.body = { font: 'inter', weight: 300, boldWeight: 600 };
    config.fonts.heading = { font: 'inter', weight: 800 };
    config.fonts.monospace = { font: 'fira-mono' };
    expect(fontLinks(config).map((link) => link.href)).toEqual([
      'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.3.0/300.css',
      'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.3.0/600.css',
      'https://cdn.jsdelivr.net/npm/@fontsource/inter@5.3.0/800.css',
      // Fira Mono heeft geen 300; de dichtstbijzijnde is 400, en die laadt core.
    ]);
    expect(fontInstructions(config)).toEqual([
      {
        package: '@fontsource/inter',
        imports: [
          '@fontsource/inter/300.css',
          '@fontsource/inter/600.css',
          '@fontsource/inter/800.css',
        ],
      },
    ]);
  });

  it('noemt een Start-font in een gewicht dat core niet laadt', () => {
    const config = typography();
    config.fonts.heading = { font: 'fira-sans', weight: 600 };
    expect(fontInstructions(config)).toEqual([
      {
        package: '@fontsource/fira-sans',
        imports: ['@fontsource/fira-sans/600.css'],
      },
    ]);
  });
});
