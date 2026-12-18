import type { Rule } from './apply.ts';

export interface TransformOption {
  name: string;
  values: readonly string[];
  default: string;
  description: string;
}

/**
 * One codemod: the rules for a single breaking change, with the release
 * that made it. A transform is hand-written; see DR-2026-21 for why it is
 * not generated from a manifest diff.
 */
export interface Transform {
  /** `v{major}/{change}`, for example `v7/default-fixed-space`. */
  name: string;
  /** The major that removed the old name. */
  version: string;
  description: string;
  options?: readonly TransformOption[];
  rules(options: Readonly<Record<string, string>>): Rule[];
  /**
   * Patterns for uses the rules cannot rewrite. They are reported after
   * the run, with file and line, for a person to check.
   */
  leftovers?: readonly RegExp[];
  /** Printed after the run: what the codemod cannot decide for you. */
  notes?(options: Readonly<Record<string, string>>): string[];
}

/** The options a transform runs with: its defaults, overridden by `given`. */
export function resolveOptions(
  transform: Transform,
  given: Readonly<Record<string, string | undefined>> = {}
): Record<string, string> {
  const resolved: Record<string, string> = {};
  for (const option of transform.options ?? []) {
    const value = given[option.name] ?? option.default;
    if (!option.values.includes(value)) {
      throw new Error(
        `Invalid value "${value}" for --${option.name}. Use one of: ${option.values.join(', ')}`
      );
    }
    resolved[option.name] = value;
  }
  return resolved;
}
