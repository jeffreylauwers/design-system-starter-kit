import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { applyRules, findLeftovers } from './apply.ts';
import type { Change, Finding } from './apply.ts';
import { resolveOptions } from './transform.ts';
import type { Transform } from './transform.ts';

/** Files a consumer writes classes, tokens or import paths in. */
const EXTENSIONS = new Set([
  '.html',
  '.htm',
  '.css',
  '.scss',
  '.sass',
  '.less',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.ts',
  '.tsx',
  '.mts',
  '.cts',
  '.vue',
  '.svelte',
  '.astro',
  '.md',
  '.mdx',
  '.njk',
  '.hbs',
  '.twig',
  '.php',
  '.erb',
]);

/** Directories that hold generated or third-party code. */
const SKIP_DIRECTORIES = new Set([
  'node_modules',
  '.git',
  'dist',
  'build',
  'coverage',
  'storybook-static',
  '.next',
  '.nuxt',
  '.svelte-kit',
  '.turbo',
]);

/** Every file with a known extension under the given files and directories. */
export function collectFiles(paths: readonly string[]): string[] {
  const files: string[] = [];

  const visit = (entry: string, explicit: boolean): void => {
    const stats = statSync(entry);
    if (stats.isDirectory()) {
      if (!explicit && SKIP_DIRECTORIES.has(path.basename(entry))) return;
      for (const child of readdirSync(entry).sort()) {
        visit(path.join(entry, child), false);
      }
    } else if (explicit || EXTENSIONS.has(path.extname(entry))) {
      files.push(entry);
    }
  };

  for (const entry of paths) visit(entry, true);
  return [...new Set(files)];
}

export interface FileReport {
  file: string;
  changes: (Change & { transform: string })[];
  leftovers: (Finding & { transform: string })[];
}

export interface RunReport {
  files: FileReport[];
  /** Number of files the run scanned. */
  scanned: number;
  notes: string[];
}

/**
 * Runs the transforms in order over every file under `paths`. With `dry`,
 * nothing is written; the report is the same.
 */
export function runTransforms(
  selected: readonly Transform[],
  paths: readonly string[],
  {
    dry = false,
    options = {},
  }: {
    dry?: boolean;
    options?: Readonly<Record<string, string | undefined>>;
  } = {}
): RunReport {
  const resolved = selected.map((transform) => ({
    transform,
    options: resolveOptions(transform, options),
  }));
  const files = collectFiles(paths);
  const reports: FileReport[] = [];

  for (const file of files) {
    const source = readFileSync(file, 'utf8');
    let output = source;
    const report: FileReport = { file, changes: [], leftovers: [] };

    for (const { transform, options: transformOptions } of resolved) {
      const result = applyRules(output, transform.rules(transformOptions));
      output = result.output;
      report.changes.push(
        ...result.changes.map((change) => ({
          ...change,
          transform: transform.name,
        }))
      );
      report.leftovers.push(
        ...findLeftovers(output, transform.leftovers ?? []).map((finding) => ({
          ...finding,
          transform: transform.name,
        }))
      );
    }

    if (output !== source && !dry) writeFileSync(file, output);
    if (report.changes.length > 0 || report.leftovers.length > 0) {
      reports.push(report);
    }
  }

  return {
    files: reports,
    scanned: files.length,
    notes: resolved.flatMap(
      ({ transform, options: transformOptions }) =>
        transform.notes?.(transformOptions) ?? []
    ),
  };
}
