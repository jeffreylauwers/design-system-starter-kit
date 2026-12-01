/**
 * Controleert of elk publiek package vanuit GitHub Actions via npm Trusted
 * Publishing (OIDC) gepubliceerd kan worden, zonder iets te publiceren.
 *
 * Draait in `.github/workflows/publish.yml`: vóór elke publish, en los in de
 * handmatige modus `verify-oidc`. Buiten GitHub Actions werkt hij niet, want
 * het ID-token komt van de runner.
 *
 * Drie controles:
 *
 * 1. De npm op het PATH is minstens 11.5.1. `pnpm publish` geeft de tarball
 *    aan `npm publish`, en npm doet de OIDC-uitwisseling.
 * 2. Elk publiek package heeft een `repository.url` die naar deze repository
 *    wijst. Bij trusted publishing maakt npm zelf provenance aan, en de
 *    registry weigert dan (422) een package waarvan `repository.url`
 *    ontbreekt of naar een andere repository wijst dan de provenance noemt.
 *    Deze controle werkt ook lokaal; zonder `GITHUB_REPOSITORY` kijkt hij
 *    alleen of het veld naar een GitHub-repository wijst.
 * 3. Per publiek package vraagt hij GitHub om een ID-token en wisselt dat bij
 *    npm in, met hetzelfde verzoek dat npm bij het publiceren doet. Mislukt
 *    dat, dan ontbreekt de trusted publisher op npmjs.com of noemt hij een
 *    andere repository, workflow of environment.
 *
 * Het token dat npm teruggeeft mag het package publiceren. Het wordt nooit
 * gelogd of bewaard.
 */

import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const REGISTRY = 'https://registry.npmjs.org';
const MIN_NPM = '11.5.1';
const TIMEOUT_MS = 30_000;

/** `11.6.2` of `11.6.0-pre.1` naar `[11, 6, 2]`. */
function parseVersion(version) {
  return version
    .split('-')[0]
    .split('.')
    .map((part) => Number.parseInt(part, 10) || 0);
}

function isAtLeast(version, minimum) {
  const a = parseVersion(version);
  const b = parseVersion(minimum);
  for (let i = 0; i < 3; i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return true;
}

/** De `package.json` van alle packages in `packages/` zonder `private: true`. */
function publicPackages() {
  const packagesDir = path.join(root, 'packages');
  return fs
    .readdirSync(packagesDir)
    .map((dir) => path.join(packagesDir, dir, 'package.json'))
    .filter((file) => fs.existsSync(file))
    .map((file) => JSON.parse(fs.readFileSync(file, 'utf8')))
    .filter((pkg) => pkg.private !== true)
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * `owner/repo` (kleine letters) uit het `repository`-veld, of `null` als het
 * niet naar GitHub wijst. Kent de vormen die npm ook kent:
 * `git+https://github.com/o/r.git`, `git@github.com:o/r.git`, `github:o/r`
 * en `o/r`.
 */
function githubSlug(repository) {
  const url = typeof repository === 'string' ? repository : repository?.url;
  if (!url) return null;
  const match =
    url.match(/github\.com[/:]([^/]+\/[^/#?]+?)(?:\.git)?\/?$/i) ??
    url.match(/^(?:github:)?([\w.-]+\/[\w.-]+?)(?:\.git)?$/i);
  return match ? match[1].toLowerCase() : null;
}

/** Een fout als GitHub-annotatie, zodat hij bovenaan de run staat. */
function annotate(title, message) {
  const escape = (text) =>
    text.replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  console.log(`::error title=${escape(title)}::${escape(message)}`);
}

/** Leest de foutmelding uit een npm-antwoord, zonder iets anders te tonen. */
async function errorMessage(response) {
  const text = await response.text();
  try {
    const body = JSON.parse(text);
    return String(body.message ?? body.error ?? text).slice(0, 300);
  } catch {
    return text.slice(0, 300) || response.statusText;
  }
}

/** Een vers ID-token van GitHub, met npm als audience. Eén per package. */
async function githubIdToken() {
  const url = new URL(process.env.ACTIONS_ID_TOKEN_REQUEST_URL);
  url.searchParams.set('audience', `npm:${new URL(REGISTRY).hostname}`);
  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}`,
    },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(
      `GitHub gaf ${response.status} op de vraag om een ID-token`
    );
  }
  const { value } = await response.json();
  if (!value) throw new Error('GitHub gaf geen ID-token terug');
  return value;
}

/** Wisselt het ID-token in bij npm. Geeft `null` bij succes, anders de fout. */
async function exchange(packageName, idToken) {
  const escapedName = packageName.replace('/', '%2f');
  const response = await fetch(
    `${REGISTRY}/-/npm/v1/oidc/token/exchange/package/${escapedName}`,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }
  );
  if (response.ok) {
    // Het antwoord bevat een publish-token: ongelezen weggooien.
    await response.body?.cancel();
    return null;
  }
  return `${response.status}: ${await errorMessage(response)}`;
}

async function main() {
  let failed = false;

  const npmVersion = execFileSync('npm', ['--version'], {
    encoding: 'utf8',
  }).trim();
  if (isAtLeast(npmVersion, MIN_NPM)) {
    console.log(`✓ npm ${npmVersion} (minimaal ${MIN_NPM})`);
  } else {
    failed = true;
    annotate(
      'npm te oud voor trusted publishing',
      `npm ${npmVersion} op het PATH, minimaal ${MIN_NPM} nodig. Gebruik een nieuwere Node-versie in publish.yml.`
    );
  }

  const packages = publicPackages();
  const expectedRepo = process.env.GITHUB_REPOSITORY?.toLowerCase();
  const wrongRepository = packages.filter((pkg) => {
    const slug = githubSlug(pkg.repository);
    return !slug || (expectedRepo && slug !== expectedRepo);
  });
  if (wrongRepository.length === 0) {
    console.log(
      `✓ repository.url in alle ${packages.length} publieke packages${expectedRepo ? ` (${expectedRepo})` : ''}`
    );
  } else {
    failed = true;
    for (const pkg of wrongRepository) {
      console.log(
        `✗ ${pkg.name}  repository.url: ${githubSlug(pkg.repository) ?? 'ontbreekt'}`
      );
    }
    annotate(
      'repository.url ontbreekt of klopt niet',
      `${wrongRepository.map((pkg) => pkg.name).join(', ')}. Met provenance weigert npm de publish (422) als repository.url niet naar ${expectedRepo ?? 'deze GitHub-repository'} wijst. Zet in package.json: "repository": { "type": "git", "url": "git+https://github.com/${expectedRepo ?? '<owner>/<repo>'}.git", "directory": "packages/<map>" }.`
    );
  }

  if (
    !process.env.ACTIONS_ID_TOKEN_REQUEST_URL ||
    !process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN
  ) {
    annotate(
      'Geen OIDC beschikbaar',
      'Dit script draait alleen in GitHub Actions, in een job met `permissions: id-token: write`.'
    );
    process.exit(1);
  }

  const failures = [];
  for (const { name } of packages) {
    const error = await exchange(name, await githubIdToken());
    if (error) {
      failures.push(name);
      console.log(`✗ ${name}  ${error}`);
    } else {
      console.log(`✓ ${name}`);
    }
  }

  if (failures.length > 0) {
    failed = true;
    const repository = process.env.GITHUB_REPOSITORY ?? '<owner>/<repo>';
    const workflow =
      (process.env.GITHUB_WORKFLOW_REF ?? '').split('@')[0].split('/').pop() ||
      'publish.yml';
    annotate(
      `Trusted publishing faalt voor ${failures.length} van ${packages.length} packages`,
      `${failures.join(', ')}. Stel op npmjs.com per package onder Settings > Trusted publishing een GitHub Actions-publisher in: repository ${repository}, workflow ${workflow}, geen environment.`
    );
  }

  if (failed) process.exit(1);
  console.log(
    `Trusted publishing werkt voor alle ${packages.length} publieke packages.`
  );
}

main().catch((error) => {
  annotate('Controle op trusted publishing mislukt', error.message);
  process.exit(1);
});
