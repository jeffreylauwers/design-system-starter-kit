/**
 * Schrijft de tekst van een GitHub Release uit `docs/changelog.md`.
 *
 *   node scripts/release-notes.mjs 7.0.0     (of v7.0.0)
 *
 * De tekst is de inleiding van de changelog-sectie `## Version x.y.z`: alles
 * tussen de kop en de eerste subkop. Daaronder staat een link naar de hele
 * sectie, op de tag. De hele sectie past niet goed in een release: die van
 * 7.0.0 is ruim 60.000 tekens.
 *
 * Draait in `.github/workflows/publish.yml`, na een geslaagde publish, en
 * lokaal om een release achteraf aan te maken.
 *
 * De changelog heeft van vóór 1.0.0 nog een eigen nummering (2.3.0 t/m
 * 5.37.0), met koppen als `## Version 4.3.0` die ook als npm-release
 * voorkomen. De nieuwste staat bovenaan, dus de eerste kop is de npm-release.
 *
 * Exit 1 als de changelog geen sectie voor de versie heeft. Dat betekent dat
 * `## Unreleased` bij de release niet is gepromoveerd.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHANGELOG = 'docs/changelog.md';

/**
 * Het anker dat GitHub voor een kop maakt: kleine letters, leestekens weg
 * (behalve `-` en `_`), spaties naar `-`. `Version 7.0.0 (December 1, 2026)`
 * wordt `version-700-december-1-2026`.
 */
export function headingAnchor(heading) {
  return heading
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}\p{Pc} -]/gu, '')
    .replace(/ /g, '-');
}

/**
 * @param {string} changelog de inhoud van `docs/changelog.md`
 * @param {string} version `7.0.0` of `v7.0.0`
 * @param {{ repository: string }} options `owner/naam` op GitHub
 * @returns {string | null} de release-tekst, of `null` zonder sectie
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

/** `owner/naam` uit `GITHUB_REPOSITORY`, anders uit de root-`package.json`. */
function repositoryName() {
  if (process.env.GITHUB_REPOSITORY) return process.env.GITHUB_REPOSITORY;
  const { repository } = JSON.parse(
    fs.readFileSync(path.join(root, 'package.json'), 'utf8')
  );
  const url = typeof repository === 'string' ? repository : repository?.url;
  const match = url?.match(/github\.com[/:]([^/]+\/[^/]+?)(?:\.git)?$/);
  if (!match) {
    throw new Error('Geen GitHub-repository in de root-package.json.');
  }
  return match[1];
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const version = process.argv[2];
  if (!version) {
    console.error('Gebruik: node scripts/release-notes.mjs <versie>');
    process.exit(2);
  }
  const changelog = fs.readFileSync(path.join(root, CHANGELOG), 'utf8');
  const notes = releaseNotes(changelog, version, {
    repository: repositoryName(),
  });
  if (notes === null) {
    console.error(
      `${CHANGELOG} heeft geen sectie "## Version ${version.replace(/^v/, '')}".`
    );
    process.exit(1);
  }
  process.stdout.write(notes);
}
