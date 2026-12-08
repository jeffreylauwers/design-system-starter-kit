// @vitest-environment node
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
// @ts-expect-error: JavaScript module without types
import { discoverThemes } from '../packages/design-tokens/src/config/themes.js';
// @ts-expect-error: JavaScript module without types
import { checkModes } from '../packages/design-tokens/src/config/figma.js';

/**
 * The token build finds the themes in src/tokens/themes/ by itself. Tested
 * here on made-up folders: the order, the display name and the errors for a
 * folder that cannot be a theme. Plus the limit Figma does impose.
 */

let dir: string;

afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

/** Creates a theme folder with the required files, and optionally a config. */
function themes(
  spec: Record<string, { config?: object; skip?: string[] } | null>
) {
  dir = mkdtempSync(path.join(os.tmpdir(), 'dsn-themes-'));
  for (const [id, options] of Object.entries(spec)) {
    mkdirSync(path.join(dir, id));
    for (const file of ['base.json', 'colors-light.json', 'colors-dark.json']) {
      if (options?.skip?.includes(file)) continue;
      writeFileSync(path.join(dir, id, file), '{}');
    }
    if (options?.config) {
      writeFileSync(
        path.join(dir, id, 'theme.config.json'),
        JSON.stringify(options.config)
      );
    }
  }
  return dir;
}

describe('discoverThemes', () => {
  it('zet Start voorop en de rest op naam', () => {
    const found = discoverThemes(
      themes({ wireframe: null, acme: null, start: null })
    );
    expect(found.map((theme: { id: string }) => theme.id)).toEqual([
      'start',
      'acme',
      'wireframe',
    ]);
  });

  it('neemt de naam uit theme.config.json, anders de mapnaam', () => {
    const found = discoverThemes(
      themes({
        start: { config: { name: 'Start huisstijl', colors: {} } },
        'gemeente-utrecht': null,
        zonder: { config: { colors: {} } },
      })
    );
    expect(found).toEqual([
      { id: 'start', name: 'Start huisstijl' },
      { id: 'gemeente-utrecht', name: 'Gemeente utrecht' },
      { id: 'zonder', name: 'Zonder' },
    ]);
  });

  it('meldt elke map die geen thema kan zijn in één keer', () => {
    const run = () =>
      discoverThemes(
        themes({
          wireframe: { skip: ['colors-dark.json'] },
          Mijn_Thema: null,
        })
      );
    expect(run).toThrow('wireframe: colors-dark.json ontbreekt');
    expect(run).toThrow('Mijn_Thema: een themanaam bestaat uit kleine letters');
    expect(run).toThrow('start ontbreekt');
  });

  it('vindt in de repository elke themamap, met Start voorop', () => {
    // Deliberately without names: a fork that adds a theme or replaces Start
    // does not need to change this test.
    const themesDir = path.resolve(
      __dirname,
      '../packages/design-tokens/src/tokens/themes'
    );
    const found = discoverThemes(themesDir) as { id: string; name: string }[];
    const folders = readdirSync(themesDir, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    expect(found[0].id).toBe('start');
    expect(found.map((theme) => theme.id).sort()).toEqual(folders.sort());
    for (const theme of found) expect(theme.name.trim()).not.toBe('');
  });
});

describe('checkModes', () => {
  /** Density: per theme default on two viewports plus information-dense. */
  const density = (count: number): [string, string[]] => [
    'dsn/Density',
    Array.from({ length: count }, (_, index) => `t${index}`).flatMap(
      (theme) => [
        `${theme}-default-vp-small`,
        `${theme}-default-vp-large`,
        `${theme}-information-dense`,
      ]
    ),
  ];

  it('laat drie thema’s door, binnen de 10 modes van Figma Professional', () => {
    expect(() => checkModes([density(3)], 3)).not.toThrow();
  });

  it('legt bij een vierde thema uit dat de indeling anders moet', () => {
    const run = () => checkModes([density(4)], 4);
    expect(run).toThrow('dsn/Density krijgt 12 modes');
    expect(run).toThrow("er passen 3 thema's in en er zijn er 4");
    expect(run).toThrow('DR-2026-14');
    expect(run).toThrow('alleen de Figma-export stopt');
  });
});
