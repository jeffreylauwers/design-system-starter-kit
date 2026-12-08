// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: JavaScript module without types
import { headingAnchor, releaseNotes } from '../scripts/release-notes.mjs';

/**
 * The publish workflow creates a GitHub Release for every tag with the
 * introduction of the changelog section. Tested here on a made-up changelog,
 * plus a check that every npm release in the real changelog has an
 * introduction.
 */

const repository = 'owner/repo';

const changelog = `# Changelog

## Unreleased

Nog niet gepubliceerd.

### Iets nieuws

## Version 2.0.0 (July 12, 2026)

Major release. Eerste alinea.

Tweede alinea.

### Een wijziging

- Detail

## Version 1.0.0 (May 15, 2026)

### Alleen subkoppen

---

## Version 2.0.0 (January 1, 2026)

Oude nummering, van vóór 1.0.0.
`;

describe('headingAnchor', () => {
  it('maakt hetzelfde anker als GitHub', () => {
    expect(headingAnchor('Version 7.0.0 (December 1, 2026)')).toBe(
      'version-700-december-1-2026'
    );
  });
});

describe('releaseNotes', () => {
  it('geeft de inleiding van de sectie met een link naar de changelog', () => {
    expect(releaseNotes(changelog, '2.0.0', { repository })).toBe(
      'Major release. Eerste alinea.\n\nTweede alinea.\n\n' +
        'Alle wijzigingen staan in de [changelog](https://github.com/owner/repo/blob/v2.0.0/docs/changelog.md#version-200-july-12-2026).\n'
    );
  });

  it('accepteert een tag met v', () => {
    expect(releaseNotes(changelog, 'v2.0.0', { repository })).toBe(
      releaseNotes(changelog, '2.0.0', { repository })
    );
  });

  it('neemt de bovenste kop als een versie twee keer voorkomt', () => {
    const notes = releaseNotes(changelog, '2.0.0', { repository });
    expect(notes).not.toContain('Oude nummering');
  });

  it('geeft alleen de link als de sectie geen inleiding heeft', () => {
    expect(releaseNotes(changelog, '1.0.0', { repository })).toBe(
      'Alle wijzigingen staan in de [changelog](https://github.com/owner/repo/blob/v1.0.0/docs/changelog.md#version-100-may-15-2026).\n'
    );
  });

  it('geeft null zonder sectie voor de versie', () => {
    expect(releaseNotes(changelog, '3.0.0', { repository })).toBeNull();
    expect(releaseNotes(changelog, '2.0', { repository })).toBeNull();
  });

  it('vindt een inleiding voor de recente releases in de echte changelog', () => {
    const real = readFileSync(
      path.resolve(__dirname, '../docs/changelog.md'),
      'utf8'
    );
    for (const version of ['5.0.0', '6.0.0', '7.0.0']) {
      expect(releaseNotes(real, version, { repository })).toMatch(
        /^Major release\./
      );
    }
  });
});
