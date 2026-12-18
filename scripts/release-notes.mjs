/**
 * Writes the text of a GitHub Release from `docs/changelog.md`.
 *
 *   node scripts/release-notes.mjs 7.0.0     (or v7.0.0)
 *
 * The text is the introduction of the changelog section `## Version x.y.z`:
 * everything between the heading and the first subheading. Below it goes a
 * link to the whole section, at the tag. The whole section does not fit well
 * in a release: the one for 7.0.0 is well over 60,000 characters.
 *
 * Runs in `.github/workflows/publish.yml`, after a successful publish, and
 * locally to create a release afterwards.
 *
 * From before 1.0.0 the changelog still has its own numbering (2.3.0 to
 * 5.37.0), with headings such as `## Version 4.3.0` that also exist as npm
 * releases. The newest is at the top, so the first heading is the npm release.
 *
 * Exits 1 if the changelog has no section for the version. That means
 * `## Unreleased` was not promoted at the release.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHANGELOG = 'docs/changelog.md';

/**
 * The anchor GitHub makes for a heading: lower case, punctuation removed
 * (except `-` and `_`), spaces to `-`. `Version 7.0.0 (December 1, 2026)`
 * becomes `version-700-december-1-2026`.
 */
export function headingAnchor(heading) {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

/**
 * @param {string} changelog the contents of `docs/changelog.md`
 * @param {string} version `7.0.0` or `v7.0.0`
 * @param {{ repository: string }} options `owner/name` on GitHub
 * @returns {string | null} the release text, or `null` without a section
 */
export function releaseNotes(changelog, version, { repository }) {
  const bare = version.replace(/^v/, '');
  const lines = changelog.split(/\r?\n/);
  const start = lines.findIndex(
    (line) =>
      line === `## Version ${bare}` || line.startsWith(`## Version ${bare} `)
  );
  if (start === -1) return null;

  const heading = lines[start].slice(3);
  const intro = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('#') || line.trim() === '---') break;
    intro.push(line);
  }

  const link = `https://github.com/${repository}/blob/v${bare}/${CHANGELOG}#${headingAnchor(heading)}`;
  const summary = intro.join('\n').trim();
  const footer = `Alle wijzigingen staan in de [changelog](${link}).`;
  return summary ? `${summary}\n\n${footer}\n` : `${footer}\n`;
}

/** `[major, minor, patch]` of `7.0.0`, or `null` for anything else. */
function parseVersion(version) {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(version);
  return match ? match.slice(1).map(Number) : null;
}

function isNewer(version, than) {
  const [a, b] = [parseVersion(version), parseVersion(than)];
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

/** Parts every breaking or deprecation item has, in the template's words. */
const REQUIRED_PARTS = ['**Wat verandert.**', '**Waarom.**', '**Migratie.**'];

/**
 * Checks the breaking and deprecation items in `## Unreleased` and in every
 * release newer than `after` against the template in
 * docs/04-development-workflow.md. Older releases predate the template.
 *
 * An item is a `###` heading ending in `(breaking)` or `(uitgefaseerd)`. It
 * needs the three parts above, and after `**Migratie.**` a code block or a
 * table: the before and after. A deprecation also names its removal
 * (`Verdwijnt in 8.0.0`). A breaking change or deprecation in a bullet under
 * another heading is reported too: it would get no migration example.
 *
 * @param {string} changelog the contents of `docs/changelog.md`
 * @param {{ after: string }} options the last release before the template
 * @returns {string[]} one message per problem, empty when all is well
 */
export function breakingItemProblems(changelog, { after }) {
  const problems = [];
  const items = [];
  let section = null;
  let item = null;
  let fenced = false;

  for (const line of changelog.split(/\r?\n/)) {
    if (line.startsWith('```')) fenced = !fenced;
    if (fenced || line.startsWith('```')) {
      item?.body.push(line);
      continue;
    }
    if (line.startsWith('## ')) {
      const version = /^## Version (\d+\.\d+\.\d+)/.exec(line)?.[1];
      if (version && !isNewer(version, after)) break;
      section = line.slice(3);
      item = null;
      continue;
    }
    if (section === null) continue;

    if (line.startsWith('### ')) {
      const title = line.slice(4);
      const kind = /\((breaking|uitgefaseerd)\)$/.exec(title)?.[1];
      item = kind ? { section, title, kind, body: [] } : null;
      if (item) items.push(item);
      continue;
    }
    if (item) {
      item.body.push(line);
    } else if (/^\s*[-*] \*\*Breaking/i.test(line)) {
      problems.push(
        `${section}: breaking change in a bullet ("${line.trim().slice(0, 60)}"); give it its own heading ending in (breaking)`
      );
    } else if (/^\s*[-*] \*\*(Verouderd|Uitgefaseerd)\b/i.test(line)) {
      problems.push(
        `${section}: deprecation in a bullet ("${line.trim().slice(0, 60)}"); give it its own heading ending in (uitgefaseerd)`
      );
    }
  }

  for (const { section, title, kind, body } of items) {
    const where = `${section} > ${title}`;
    const text = body.join('\n');
    for (const part of REQUIRED_PARTS) {
      if (!text.includes(part)) problems.push(`${where}: missing ${part}`);
    }
    const migration = text.split('**Migratie.**')[1] ?? '';
    if (!/^```/m.test(migration) && !/^\|/m.test(migration)) {
      problems.push(
        `${where}: no code block or table after **Migratie.**, so no before and after`
      );
    }
    if (kind === 'uitgefaseerd' && !/Verdwijnt in \d+\.0\.0/.test(text)) {
      problems.push(`${where}: missing "Verdwijnt in x.0.0"`);
    }
  }
  return problems;
}

/** `owner/name` from `GITHUB_REPOSITORY`, otherwise from the root `package.json`. */
function repositoryName() {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  const { repository } = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8')
  );
  const url = typeof repository === 'string' ? repository : repository?.url;
  const match = url?.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/);
  if (!match) {
    throw new Error('No GitHub repository in the root package.json.');
  }
  return match[1];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const version = process.argv[2];
  if (!version) {
    console.error('Usage: node scripts/release-notes.mjs <version>');
    process.exit(2);
  }
  const changelog = fs.readFileSync(path.join(root, CHANGELOG), 'utf8');
  const notes = releaseNotes(changelog, version, {
    repository: repositoryName(),
  });
  if (notes === null) {
    console.error(
      `${CHANGELOG} has no section "## Version ${version.replace(/^v/, '')}".`
    );
    process.exit(1);
  }
  process.stdout.write(notes);
}
