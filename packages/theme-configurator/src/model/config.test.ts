import { describe, it, expect } from 'vitest';
import {
  configFromHash,
  decodeConfig,
  encodeConfig,
  hashFor,
  parseThemeConfig,
} from './config';
import { defaultConfig, themeSettings } from './theme';
import type { ThemeConfig } from './theme';

/** Start met een andere accentkleur, eigen fonts en een eigen schaal. */
function changed(): ThemeConfig {
  const config = defaultConfig();
  config.name = 'Gemeente';
  config.colors.groups['accent-1'] = { base: '#7c3aed' };
  const typography = structuredClone(themeSettings(config).typography);
  typography.fonts.body = { font: 'inter', weight: 400, boldWeight: 600 };
  return { ...config, typography };
}

describe('de link', () => {
  it('zet de config in de hash en leest hem terug', () => {
    const config = changed();
    const hash = hashFor(config);
    expect(hash).toMatch(/^thema=[\w-]+$/);
    expect(configFromHash(`#${hash}`)).toEqual(config);
    expect(decodeConfig(encodeConfig(config))).toEqual(config);
  });

  it('blijft kort genoeg om te delen', () => {
    expect(encodeConfig(changed()).length).toBeLessThan(1000);
  });

  it('geeft null zonder thema in de hash, en invalid bij een kapotte', () => {
    expect(configFromHash('')).toBeNull();
    expect(configFromHash('#iets=anders')).toBeNull();
    expect(configFromHash('#thema=kapot')).toBe('invalid');
    // Geldige JSON, maar zonder de groepen van Start.
    expect(
      decodeConfig(encodeConfig({ colors: { intensity: 1, groups: {} } }))
    ).toBeNull();
  });
});

describe('theme.config.json inlezen', () => {
  it('leest een export terug, zonder instellingen die gelijk zijn aan Start', () => {
    const config = changed();
    const text = JSON.stringify({
      ...config,
      shape: themeSettings(config).shape,
    });
    expect(parseThemeConfig(text)).toEqual({ config });
  });

  it('meldt wat er mis is', () => {
    expect(parseThemeConfig('{')).toEqual({
      errors: ['Dit is geen geldige JSON.'],
    });
    expect(parseThemeConfig('{"name": "x"}')).toEqual({
      errors: ['`colors` ontbreekt'],
    });
    const withoutInfo = defaultConfig();
    delete withoutInfo.colors.groups.info;
    expect(parseThemeConfig(JSON.stringify(withoutInfo))).toEqual({
      errors: ['De kleurgroepen van Start ontbreken: info'],
    });
  });
});
