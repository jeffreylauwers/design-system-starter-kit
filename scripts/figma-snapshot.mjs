/**
 * Safety net for a refactor of the Figma generator and plugin.
 *
 *   pnpm figma:snapshot           # builds everything and records the baseline
 *   pnpm figma:snapshot:compare   # builds again and compares with the baseline
 *
 * Two things are recorded, both as text:
 *
 * 1. What the generator writes: `design-tokens/dist/figma/variables.json` and
 *    every `figma-sync/dist/*.json`. Without `generatedAt`, because that
 *    differs on every build and says nothing about the content.
 * 2. What the plugin makes of it: the final state of the mock after the smoke
 *    test, with every layer, variable and property (see `serialize-mock.js`).
 *
 * A refactor that changes no behaviour leaves both identical byte for byte.
 * If anything differs, the comparison names the file and the first line that
 * deviates. The baseline lives in `.figma-snapshot/` and does not belong in
 * git: it is a snapshot of your working copy, not a reference for everyone.
 */

import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const baselineDir = path.join(root, '.figma-snapshot');
const SMOKE_TEST = 'packages/figma-plugin/scripts/smoke-test.js';
const PLUGIN_STATE = 'plugin-state.json';

/** The generator output, without timestamp, by file name. */
function generatorOutput() {
  const files = new Map();
  const add = (name, file) => {
    const payload = JSON.parse(fs.readFileSync(file, 'utf8'));
    delete payload.generatedAt;
    files.set(name, `${JSON.stringify(payload, null, 2)}\n`);
  };

  const variables = path.join(
    root,
    'packages/design-tokens/dist/figma/variables.json'
  );
  if (!fs.existsSync(variables)) {
    throw new Error(`${variables} ontbreekt; draai eerst pnpm build:figma`);
  }
  add('variables.json', variables);

  const specs = path.join(root, 'packages/figma-sync/dist');
  for (const file of fs.readdirSync(specs).sort()) {
    if (file.endsWith('.json'))
      add(`figma-sync/${file}`, path.join(specs, file));
  }
  return files;
}

/** The final state of the mock after the smoke test. */
function pluginState() {
  const file = path.join(baselineDir, '.current-plugin-state.json');
  fs.mkdirSync(baselineDir, { recursive: true });
  const run = spawnSync(process.execPath, [SMOKE_TEST], {
    cwd: root,
    env: { ...process.env, FIGMA_SNAPSHOT: file },
    encoding: 'utf8',
  });
  if (run.status !== 0) {
    process.stdout.write(run.stdout);
    process.stderr.write(run.stderr);
    throw new Error('De smoke test faalt; los dat eerst op');
  }
  const content = fs.readFileSync(file, 'utf8');
  fs.rmSync(file);
  return content;
}

function current() {
  const files = generatorOutput();
  files.set(PLUGIN_STATE, pluginState());
  return files;
}

function readBaseline() {
  const files = new Map();
  const walk = (dir, prefix = '') => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.')) continue;
      const relative = prefix + entry.name;
      if (entry.isDirectory()) walk(path.join(dir, entry.name), `${relative}/`);
      else
        files.set(
          relative,
          fs.readFileSync(path.join(dir, entry.name), 'utf8')
        );
    }
  };
  walk(baselineDir);
  return files;
}

function save() {
  fs.rmSync(baselineDir, { recursive: true, force: true });
  const files = current();
  for (const [name, content] of files) {
    const file = path.join(baselineDir, name);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, content);
  }
  console.log(
    `✓ baseline vastgelegd: ${files.size} bestanden in .figma-snapshot/`
  );
}

/** The first line that differs, with its line number. */
function firstDifference(before, after) {
  const a = before.split('\n');
  const b = after.split('\n');
  for (let line = 0; line < Math.max(a.length, b.length); line += 1) {
    if (a[line] !== b[line]) {
      return `regel ${line + 1}\n      was:  ${a[line]?.trim() ?? '(einde)'}\n      nu:   ${b[line]?.trim() ?? '(einde)'}`;
    }
  }
  return '';
}

function compare() {
  if (!fs.existsSync(baselineDir)) {
    throw new Error('Geen baseline; draai eerst pnpm figma:snapshot');
  }
  const before = readBaseline();
  const after = current();
  const names = [...new Set([...before.keys(), ...after.keys()])].sort();

  let differences = 0;
  for (const name of names) {
    if (!before.has(name)) {
      console.log(`  + ${name} (nieuw)`);
    } else if (!after.has(name)) {
      console.log(`  - ${name} (verdwenen)`);
    } else if (before.get(name) !== after.get(name)) {
      console.log(
        `  ≠ ${name}: ${firstDifference(before.get(name), after.get(name))}`
      );
    } else {
      continue;
    }
    differences += 1;
  }

  if (differences) {
    console.log(
      `\n✗ ${differences} van de ${names.length} bestanden wijken af van de baseline`
    );
    process.exitCode = 1;
  } else {
    console.log(`✓ alle ${names.length} bestanden gelijk aan de baseline`);
  }
}

const mode = process.argv[2];
try {
  if (mode === 'save') save();
  else if (mode === 'compare') compare();
  else throw new Error('Gebruik: figma-snapshot.mjs save | compare');
} catch (error) {
  console.error(`✗ ${error.message}`);
  process.exitCode = 1;
}
