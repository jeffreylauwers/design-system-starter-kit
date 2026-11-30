import { isFluidValue, resolveFluid } from './fluid.ts';
import type { FluidViewport } from './fluid.ts';

/** A token as it is written in the token JSON. */
export interface TokenLeaf {
  $value: unknown;
  $type?: string;
  $description?: string;
}

/** A group of tokens. Keys starting with `$` (such as `$description`) are metadata. */
export interface TokenTree {
  [key: string]: TokenTree | TokenLeaf | string;
}

/** One CSS custom property, as the token build writes it. */
export interface ResolvedToken {
  /** Token path, e.g. `dsn.color.accent-1.bg-default`. */
  path: string;
  /** CSS custom property, e.g. `--dsn-color-accent-1-bg-default`. */
  name: string;
  /** The value in CSS: a reference becomes `var()`, fluid() a clamp(). */
  value: string;
  /** The `$type` of the token, when it has one. */
  type?: string;
}

const REFERENCE = /\{([^}]+)\}/g;
const HAS_REFERENCE = /\{[^}]+\}/;

function isLeaf(node: unknown): node is TokenLeaf {
  return typeof node === 'object' && node !== null && '$value' in node;
}

function isTree(node: unknown): node is TokenTree {
  return typeof node === 'object' && node !== null && !isLeaf(node);
}

/**
 * Merges token trees into one. A later tree wins per token, like a later
 * source file in Style Dictionary: a project type overrides a theme token.
 */
export function mergeTokenTrees(...trees: TokenTree[]): TokenTree {
  const result: TokenTree = {};
  for (const tree of trees) {
    for (const [key, node] of Object.entries(tree)) {
      const current = result[key];
      if (typeof node !== 'object') result[key] = node;
      else if (isTree(node)) {
        result[key] = isTree(current)
          ? mergeTokenTrees(current, node)
          : mergeTokenTrees(node);
      } else result[key] = { ...node };
    }
  }
  return result;
}

/** Every token in the tree, keyed by its dotted path, in document order. */
function collectTokens(tree: TokenTree): Map<string, TokenLeaf> {
  const tokens = new Map<string, TokenLeaf>();
  const walk = (node: TokenTree, path: string[]) => {
    for (const [key, child] of Object.entries(node)) {
      if (key.startsWith('$') || typeof child !== 'object') continue;
      if (isLeaf(child)) tokens.set([...path, key].join('.'), child);
      else walk(child, [...path, key]);
    }
  };
  walk(tree, []);
  return tokens;
}

/**
 * A duration in seconds, the way Style Dictionary's `time/seconds` transform
 * writes it: `1500ms` becomes `1.5s`, with no more decimals than needed.
 */
function durationInSeconds(value: string): string | null {
  const match = /^(-?\d*\.?\d+)(ms|s)?$/.exec(value.trim());
  if (!match) return null;
  const parsed = Number(match[1]);
  const seconds = Number(
    (match[2] === 's' ? parsed : parsed / 1000).toPrecision(15)
  );
  const [coefficient, exponent] = `${seconds}`.split('e-');
  const decimals =
    (coefficient.split('.')[1] ?? '').length + Number(exponent ?? 0);
  return `${seconds.toFixed(decimals)}s`;
}

/**
 * A literal value as the CSS transforms of the build write it: a duration in
 * seconds, a hex color in lowercase with six digits, `transparent` as
 * rgba(). Everything else, such as oklch() and color-mix(), stays as it is.
 */
function cssLiteral(raw: string, type: string | undefined): string {
  if (type === 'duration' || type === 'time') {
    return durationInSeconds(raw) ?? raw;
  }
  if (type === 'color') {
    // Style Dictionary's color/css transform writes this as rgba().
    if (raw === 'transparent') return 'rgba(0, 0, 0, 0)';
    const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(raw);
    if (hex) {
      const digits =
        hex[1].length === 3
          ? [...hex[1]].map((digit) => digit + digit).join('')
          : hex[1];
      return `#${digits.toLowerCase()}`;
    }
  }
  return raw;
}

export function cssName(path: string): string {
  return `--${path.replace(/\./g, '-')}`;
}

/**
 * Flattens a token tree into CSS custom properties, the way the token build
 * writes them with `outputReferences`: a reference stays a `var()`, so the
 * custom property follows when the token it points at changes. A fluid token
 * is the exception: its references are resolved to values and turned into a
 * clamp(), with the same calculation as the build.
 */
export function flattenTokens(
  tree: TokenTree,
  viewport: FluidViewport
): ResolvedToken[] {
  const tokens = collectTokens(tree);

  const resolveValue = (path: string, seen: string[] = []): string => {
    if (seen.includes(path)) {
      throw new Error(`Kringverwijzing: ${[...seen, path].join(' -> ')}`);
    }
    const token = tokens.get(path);
    if (!token) throw new Error(`Onbekende verwijzing: {${path}}`);
    return String(token.$value).replace(REFERENCE, (_, ref: string) =>
      resolveValue(ref, [...seen, path])
    );
  };

  const result: ResolvedToken[] = [];
  for (const [path, token] of tokens) {
    const raw = String(token.$value);
    let value: string;
    if (isFluidValue(raw)) {
      value = resolveFluid(resolveValue(path), viewport);
    } else if (HAS_REFERENCE.test(raw)) {
      value = raw.replace(REFERENCE, (_, ref: string) => {
        if (!tokens.has(ref))
          throw new Error(`${path}: onbekende verwijzing {${ref}}`);
        return `var(${cssName(ref)})`;
      });
    } else {
      value = cssLiteral(raw, token.$type);
    }
    result.push({
      path,
      name: cssName(path),
      value,
      ...(token.$type ? { type: token.$type } : {}),
    });
  }
  return result;
}
