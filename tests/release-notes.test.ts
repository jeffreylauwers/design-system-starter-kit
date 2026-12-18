// @vitest-environment node
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
// @ts-expect-error: JavaScript module without types
import {
  breakingItemProblems,
  headingAnchor,
  releaseNotes,
} from '../scripts/release-notes.mjs';

/**
 * The publish workflow creates a GitHub Release for every tag with the
 * introduction of the changelog section. Tested here on a made-up changelog,
 * plus a check that every npm release in the real changelog has an
 * introduction. The second half checks breaking and deprecation items against
 * the template in docs/04-development-workflow.md.
 */

const repository = 'owner/repo';

const realChangelog = readFileSync(
  path.resolve(__dirname, '../docs/changelog.md'),
  'utf8'
);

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
  it('makes the same anchor as GitHub', () => {
    expect(headingAnchor('Version 7.0.0 (December 1, 2026)')).toBe(
      'version-700-december-1-2026'
    );
  });
});

describe('releaseNotes', () => {
  it('returns the introduction of the section with a link to the changelog', () => {
    expect(releaseNotes(changelog, '2.0.0', { repository })).toBe(
      'Major release. Eerste alinea.\n\nTweede alinea.\n\n' +
        'Alle wijzigingen staan in de [changelog](https://github.com/owner/repo/blob/v2.0.0/docs/changelog.md#version-200-july-12-2026).\n'
    );
  });

  it('accepts a tag with v', () => {
    expect(releaseNotes(changelog, 'v2.0.0', { repository })).toBe(
      releaseNotes(changelog, '2.0.0', { repository })
    );
  });

  it('takes the top heading when a version occurs twice', () => {
    const notes = releaseNotes(changelog, '2.0.0', { repository });
    expect(notes).not.toContain('Oude nummering');
  });

  it('returns only the link when the section has no introduction', () => {
    expect(releaseNotes(changelog, '1.0.0', { repository })).toBe(
      'Alle wijzigingen staan in de [changelog](https://github.com/owner/repo/blob/v1.0.0/docs/changelog.md#version-100-may-15-2026).\n'
    );
  });

  it('returns null without a section for the version', () => {
    expect(releaseNotes(changelog, '3.0.0', { repository })).toBeNull();
    expect(releaseNotes(changelog, '2.0', { repository })).toBeNull();
  });

  it('finds an introduction for the recent releases in the real changelog', () => {
    for (const version of ['5.0.0', '6.0.0', '7.0.0']) {
      expect(releaseNotes(realChangelog, version, { repository })).toMatch(
        /^Major release\./
      );
    }
  });
});

/** A breaking item that follows the template. */
const goodBreaking = `### Button: \`variant="link"\` verdwijnt (breaking)

**Wat verandert.** De variant \`link\` bestaat niet meer.

**Waarom.** Hij had nooit een stijl.

**Migratie.** Gebruik ButtonLink.

Voor:

\`\`\`tsx
<Button variant="link">Lees meer</Button>
\`\`\`

Na:

\`\`\`tsx
<ButtonLink href="/meer">Lees meer</ButtonLink>
\`\`\`
`;

function withUnreleased(items: string) {
  return `# Changelog

## Unreleased

${items}

## Version 7.0.0 (December 1, 2026)

### Oud (breaking)

Van vóór het sjabloon, wordt niet gecontroleerd.

- **Breaking:** ook dit niet.
`;
}

const after = '7.0.0';

describe('breakingItemProblems', () => {
  it('accepts an item that follows the template', () => {
    expect(
      breakingItemProblems(withUnreleased(goodBreaking), { after })
    ).toEqual([]);
  });

  it('accepts a table as the migration', () => {
    const item = `### DataList: nieuwe naam (breaking)

**Wat verandert.** SummaryList heet DataList.

**Waarom.** De naam volgt wat het is.

**Migratie.** Zoek en vervang:

| Oud           | Nieuw      |
| ------------- | ---------- |
| \`SummaryList\` | \`DataList\` |
`;
    expect(breakingItemProblems(withUnreleased(item), { after })).toEqual([]);
  });

  it('reports every missing part', () => {
    const item = `### Card: andere markup (breaking)

De heading staat nu vóór de afbeelding.
`;
    expect(breakingItemProblems(withUnreleased(item), { after })).toEqual([
      'Unreleased > Card: andere markup (breaking): missing **Wat verandert.**',
      'Unreleased > Card: andere markup (breaking): missing **Waarom.**',
      'Unreleased > Card: andere markup (breaking): missing **Migratie.**',
      'Unreleased > Card: andere markup (breaking): no code block or table after **Migratie.**, so no before and after',
    ]);
  });

  it('wants the example after the migration, not before it', () => {
    const item = goodBreaking
      .replace('**Migratie.** Gebruik ButtonLink.', '')
      .concat('\n**Migratie.** Gebruik ButtonLink.\n');
    expect(breakingItemProblems(withUnreleased(item), { after })).toEqual([
      'Unreleased > Button: `variant="link"` verdwijnt (breaking): no code block or table after **Migratie.**, so no before and after',
    ]);
  });

  it('wants a deprecation to name the major that removes it', () => {
    const item = goodBreaking.replace('(breaking)', '(uitgefaseerd)');
    expect(breakingItemProblems(withUnreleased(item), { after })).toEqual([
      'Unreleased > Button: `variant="link"` verdwijnt (uitgefaseerd): missing "Verdwijnt in x.0.0"',
    ]);
    expect(
      breakingItemProblems(
        withUnreleased(
          item.replace(
            'Gebruik ButtonLink.',
            'Gebruik ButtonLink. Verdwijnt in 8.0.0.'
          )
        ),
        { after }
      )
    ).toEqual([]);
  });

  it('reports a breaking change hidden in a bullet', () => {
    const item = `### Project types

- **Breaking:** \`default-fixed-space\` bestaat niet meer.
`;
    expect(breakingItemProblems(withUnreleased(item), { after })).toEqual([
      'Unreleased: breaking change in a bullet ("- **Breaking:** `default-fixed-space` bestaat niet meer."); give it its own heading ending in (breaking)',
    ]);
  });

  it('reports a deprecation hidden in a bullet', () => {
    const item = `### Popover

- **Verouderd:** \`dsn-popover-wrapper\` verdwijnt in de volgende major.
`;
    expect(breakingItemProblems(withUnreleased(item), { after })).toEqual([
      'Unreleased: deprecation in a bullet ("- **Verouderd:** `dsn-popover-wrapper` verdwijnt in de volge"); give it its own heading ending in (uitgefaseerd)',
    ]);
  });

  it('ignores a heading inside a code block', () => {
    const item = goodBreaking.replace(
      '<Button variant="link">',
      '## Version 1.0.0\n<Button variant="link">'
    );
    expect(breakingItemProblems(withUnreleased(item), { after })).toEqual([]);
  });

  it('checks releases newer than after, and stops at after', () => {
    const changelog = withUnreleased('').replace(
      '## Version 7.0.0',
      '## Version 7.1.0 (January 5, 2027)\n\n### Kapot (breaking)\n\n## Version 7.0.0'
    );
    expect(breakingItemProblems(changelog, { after })).toHaveLength(4);
    expect(breakingItemProblems(changelog, { after: '7.1.0' })).toEqual([]);
  });

  it('finds no problems in the real changelog since 7.0.0', () => {
    expect(breakingItemProblems(realChangelog, { after })).toEqual([]);
  });
});
