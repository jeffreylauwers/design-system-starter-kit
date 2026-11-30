import { deflateSync, inflateSync, strFromU8, strToU8 } from 'fflate';
import { validateThemeConfig } from '@dsn-starter-kit/theme-engine';
import type { ThemeConfig } from '@dsn-starter-kit/theme-engine';
import { START_GROUP_NAMES } from './start';
import { withoutStartSettings } from './theme';

/**
 * A theme config that comes from outside: a saved session, a link or an
 * imported theme.config.json. All three have the format of Start's own
 * theme.config.json, so one check covers them.
 */

/** Why the configurator cannot use this config; empty when it can. */
export function configProblems(value: unknown): string[] {
  const errors = validateThemeConfig(value);
  if (errors.length) return errors;
  // Start's groups cannot be removed in the configurator, and the token
  // structure needs them.
  const missing = START_GROUP_NAMES.filter(
    (name) => !(name in (value as ThemeConfig).colors.groups)
  );
  return missing.length
    ? [`De kleurgroepen van Start ontbreken: ${missing.join(', ')}`]
    : [];
}

export function isUsableConfig(value: unknown): value is ThemeConfig {
  return configProblems(value).length === 0;
}

/**
 * Reads the text of a theme.config.json. Settings that equal Start's leave
 * the config, like everywhere else in the configurator.
 */
export function parseThemeConfig(
  text: string
): { config: ThemeConfig } | { errors: string[] } {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { errors: ['Dit is geen geldige JSON.'] };
  }
  const errors = configProblems(value);
  return errors.length
    ? { errors }
    : { config: withoutStartSettings(value as ThemeConfig) };
}

// =============================================================================
// THE LINK
// =============================================================================

/** The key in the hash: `#thema=…`. */
export const HASH_KEY = 'thema';

/** Base64url of bytes, without padding: safe in a URL. */
function toBase64Url(bytes: Uint8Array): string {
  return btoa(strFromU8(bytes, true))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function fromBase64Url(text: string): Uint8Array {
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  return strToU8(atob(base64), true);
}

/**
 * The config as a short string for the URL: the JSON, deflated and in
 * base64url. Start's config with a few changes fits in a few hundred
 * characters.
 */
export function encodeConfig(config: ThemeConfig): string {
  return toBase64Url(
    deflateSync(strToU8(JSON.stringify(config)), { level: 9 })
  );
}

/** The config from a string of encodeConfig, or null when it is not usable. */
export function decodeConfig(text: string): ThemeConfig | null {
  try {
    const value: unknown = JSON.parse(
      strFromU8(inflateSync(fromBase64Url(text)))
    );
    return isUsableConfig(value) ? withoutStartSettings(value) : null;
  } catch {
    return null;
  }
}

/**
 * The config in a location hash (`#thema=…`): null when there is none,
 * 'invalid' when there is one that cannot be used.
 */
export function configFromHash(hash: string): ThemeConfig | null | 'invalid' {
  const value = new URLSearchParams(hash.replace(/^#/, '')).get(HASH_KEY);
  if (!value) return null;
  return decodeConfig(value) ?? 'invalid';
}

/** The hash for a config, without `#`. */
export function hashFor(config: ThemeConfig): string {
  return `${HASH_KEY}=${encodeConfig(config)}`;
}
