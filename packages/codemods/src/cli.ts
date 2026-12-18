#!/usr/bin/env node
import path from 'node:path';
import { parseArgs } from 'node:util';
import { runTransforms } from './run.ts';
import type { RunReport } from './run.ts';
import type { Transform } from './transform.ts';
import {
  findTransform,
  transforms,
  transformsForMajor,
} from './transforms/index.ts';

const USAGE = `Usage: dsn-codemods <transform | major> <path...> [--dry] [--<option> <value>]

  dsn-codemods list                                  List the codemods
  dsn-codemods v7/default-fixed-space src            Run one codemod on src/
  dsn-codemods v7 src --dry                          Preview every codemod for 7.0.0

Options:
  --dry      Report the changes without writing them
  --help     Show this message`;

function listTransforms(): string {
  return transforms
    .map((transform) => {
      const options = (transform.options ?? []).map(
        (option) =>
          `      --${option.name} ${option.values.join(' | ')} (default: ${option.default})\n        ${option.description}`
      );
      return [
        `  ${transform.name}  (${transform.version})`,
        `      ${transform.description}`,
        ...options,
      ].join('\n');
    })
    .join('\n\n');
}

function selectTransforms(name: string): Transform[] {
  const single = findTransform(name);
  if (single) return [single];
  return transformsForMajor(name);
}

/** The report as text, with paths relative to `cwd`. */
export function formatReport(
  report: RunReport,
  { dry, cwd }: { dry: boolean; cwd: string }
): string {
  const lines: string[] = [];
  let changeCount = 0;
  let leftoverCount = 0;

  for (const file of report.files) {
    const relative = path.relative(cwd, file.file);
    const shown = relative.startsWith('..') ? file.file : relative;
    for (const change of file.changes) {
      changeCount++;
      lines.push(
        `${shown}:${change.line}  ${change.match} -> ${change.rule.to}  (${change.transform})`
      );
    }
    for (const leftover of file.leftovers) {
      leftoverCount++;
      lines.push(
        `${shown}:${leftover.line}  check by hand: ${leftover.text}  (${leftover.transform})`
      );
    }
  }

  const changedFiles = report.files.filter((f) => f.changes.length > 0).length;
  lines.push(
    '',
    `${changeCount} ${changeCount === 1 ? 'change' : 'changes'} in ${changedFiles} of ${report.scanned} files${dry ? ' (dry run, nothing written)' : ''}.`
  );
  if (leftoverCount > 0) {
    lines.push(
      `${leftoverCount} ${leftoverCount === 1 ? 'line needs' : 'lines need'} a manual check.`
    );
  }
  if (changeCount > 0 || leftoverCount > 0) {
    for (const note of report.notes) lines.push(`Note: ${note}`);
  }
  return lines.join('\n');
}

/** Runs the CLI and returns the exit code. */
export function main(
  argv: readonly string[],
  {
    cwd = process.cwd(),
    out = (text: string) => console.log(text),
    err = (text: string) => console.error(text),
  }: {
    cwd?: string;
    out?: (text: string) => void;
    err?: (text: string) => void;
  } = {}
): number {
  const optionNames = new Set(
    transforms.flatMap((transform) =>
      (transform.options ?? []).map((option) => option.name)
    )
  );

  let parsed;
  try {
    parsed = parseArgs({
      args: [...argv],
      allowPositionals: true,
      options: {
        dry: { type: 'boolean', default: false },
        help: { type: 'boolean', short: 'h', default: false },
        ...Object.fromEntries(
          [...optionNames].map((name) => [name, { type: 'string' as const }])
        ),
      },
    });
  } catch (error) {
    err(`${(error as Error).message}\n\n${USAGE}`);
    return 1;
  }

  const { values, positionals } = parsed;
  const [command, ...paths] = positionals;

  if (values.help || !command) {
    out(USAGE);
    return values.help ? 0 : 1;
  }
  if (command === 'list') {
    out(listTransforms());
    return 0;
  }

  const selected = selectTransforms(command);
  if (selected.length === 0) {
    err(`Unknown codemod "${command}".\n\n${listTransforms()}`);
    return 1;
  }
  if (paths.length === 0) {
    err(`Give at least one file or directory.\n\n${USAGE}`);
    return 1;
  }

  const options: Record<string, string | undefined> = {};
  for (const name of optionNames) {
    const value = (values as Record<string, unknown>)[name];
    if (typeof value === 'string') options[name] = value;
  }

  const dry = values.dry === true;
  try {
    const report = runTransforms(
      selected,
      paths.map((entry) => path.resolve(cwd, entry)),
      { dry, options }
    );
    out(formatReport(report, { dry, cwd }));
  } catch (error) {
    err((error as Error).message);
    return 1;
  }
  return 0;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  process.exitCode = main(process.argv.slice(2));
}
