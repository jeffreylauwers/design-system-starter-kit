/**
 * Which tokens a `TokenTable` shows, picked from `token-docs.json`.
 *
 * Separate from the React component, so `tests/design-tokens-page.test.ts`
 * can check with exactly the same rules that every semantic token is on the page.
 */

export interface TokenDoc {
  name: string;
  description: string;
  component: string | null;
}

export interface TokenSelection {
  /** One or more prefixes, separated by spaces: `--dsn-color-neutral-`. */
  prefix?: string;
  /** Prefixes or full names that are left out within `prefix`. */
  exclude?: string;
  /** Individual tokens by name, separated by spaces, in this order. */
  tokens?: string;
}

function words(value?: string): string[] {
  return value?.split(/\s+/).filter(Boolean) ?? [];
}

/**
 * Tokens from `all` according to the selection: first the `prefix` tokens in
 * the order of the JSON, then the individual `tokens` in the given order.
 * An individual name that does not exist comes back with
 * `description: undefined`, so the table can show it as unknown.
 */
export function selectTokens(
  all: TokenDoc[],
  { prefix, exclude, tokens }: TokenSelection
): (TokenDoc | { name: string; description?: undefined })[] {
  const byName = new Map(all.map((token) => [token.name, token]));
  const named = words(tokens).map((name) => byName.get(name) ?? { name });

  const prefixes = words(prefix);
  const excluded = words(exclude);
  const matched = prefixes.length
    ? all.filter(
        (token) =>
          prefixes.some((p) => token.name.startsWith(p)) &&
          !excluded.some((e) => token.name.startsWith(e))
      )
    : [];

  return [...matched, ...named];
}
