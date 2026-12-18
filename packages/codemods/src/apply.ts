/**
 * The text engine behind every codemod: rename rules applied to the source
 * of a single file, whatever its language.
 *
 * Classes, custom properties and import paths of the design system are
 * plain strings in every layer a consumer writes: an HTML class attribute,
 * a JSX className, a CSS selector, a `var()` call, a querySelector or an
 * import specifier. A rename therefore does not need a parser per language,
 * only a match on the whole name. A prop rename does need one; see
 * DR-2026-21.
 */

/** What a rule renames. Only used for reporting. */
export type RuleKind = 'class' | 'token' | 'path';

export interface Rule {
  kind: RuleKind;
  /**
   * A string is matched as a whole name: not preceded or followed by a
   * letter, digit, `_` or `-`. So `dsn-note` matches in `.dsn-note:hover`
   * and `"dsn-note dsn-note--info"`, but not in `dsn-note__body` or
   * `dsn-note--info`. A RegExp is used as is; it must have the `g` flag.
   */
  from: string | RegExp;
  to: string;
}

export interface Change {
  rule: Rule;
  /** 1-based line number in the source before the change. */
  line: number;
  match: string;
}

export interface Finding {
  /** 1-based line number in the source after the rules. */
  line: number;
  text: string;
}

const NAME_CHAR = '[A-Za-z0-9_-]';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** The regular expression a rule matches with. */
export function ruleRegExp(rule: Rule): RegExp {
  if (rule.from instanceof RegExp) {
    if (!rule.from.global) {
      throw new Error(`Rule pattern ${rule.from} needs the g flag`);
    }
    return new RegExp(rule.from.source, rule.from.flags);
  }
  return new RegExp(
    `(?<!${NAME_CHAR})${escapeRegExp(rule.from)}(?!${NAME_CHAR})`,
    'g'
  );
}

function lineAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (source.charCodeAt(i) === 10) line++;
  }
  return line;
}

/**
 * Applies the rules in order, each on the output of the previous one.
 * Line numbers in the changes refer to the original source: the rules only
 * replace within a line, so line numbers do not shift.
 */
export function applyRules(
  source: string,
  rules: readonly Rule[]
): { output: string; changes: Change[] } {
  let output = source;
  const changes: Change[] = [];

  for (const rule of rules) {
    const pattern = ruleRegExp(rule);
    output = output.replace(pattern, (match: string, ...rest: unknown[]) => {
      const offset = rest.find((value) => typeof value === 'number') as number;
      changes.push({ rule, line: lineAt(output, offset), match });
      return rule.to;
    });
  }

  changes.sort((a, b) => a.line - b.line);
  return { output, changes };
}

/**
 * Lines that still match one of the patterns after the rules ran: uses the
 * codemod could not rewrite, such as a class name built from a variable.
 */
export function findLeftovers(
  source: string,
  patterns: readonly RegExp[]
): Finding[] {
  const findings: Finding[] = [];
  source.split('\n').forEach((text, index) => {
    if (patterns.some((pattern) => new RegExp(pattern.source).test(text))) {
      findings.push({ line: index + 1, text: text.trim() });
    }
  });
  return findings;
}
