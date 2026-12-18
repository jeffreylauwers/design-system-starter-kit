import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'fs';
import path from 'path';

/**
 * Component tokens refer to base tokens wherever a shared size exists, so a
 * theme can change that size in one place. A fixed size (px, rem, em or %)
 * is only allowed when it belongs to the component alone, and then the
 * $description says so with the marker below. Keywords such as `none` or
 * `auto` are not sizes and are not checked.
 */

const COMPONENTS_DIR = path.resolve(
  __dirname,
  '../packages/design-tokens/src/tokens/components'
);

const MARKER = 'Vaste componentmaat';

// A number with a unit, outside a {reference}.
const RAW_DIMENSION = /\d(px|rem|em|%)(?![a-z])/i;

type TokenNode = { $value?: unknown; $description?: string } & {
  [key: string]: unknown;
};

type RawToken = { token: string; value: string; description?: string };

function collectRawDimensions(file: string): RawToken[] {
  const json = JSON.parse(
    readFileSync(path.join(COMPONENTS_DIR, file), 'utf-8')
  ) as TokenNode;
  const result: RawToken[] = [];
  const walk = (node: TokenNode, trail: string[]) => {
    if ('$value' in node) {
      const value = node.$value;
      if (
        typeof value === 'string' &&
        RAW_DIMENSION.test(value.replace(/\{[^}]*\}/g, ''))
      ) {
        result.push({
          token: trail.join('.'),
          value,
          description: node.$description,
        });
      }
      return;
    }
    for (const [key, child] of Object.entries(node)) {
      if (child && typeof child === 'object' && !key.startsWith('$')) {
        walk(child as TokenNode, [...trail, key]);
      }
    }
  };
  walk(json, []);
  return result;
}

const FILES = readdirSync(COMPONENTS_DIR)
  .filter((file) => file.endsWith('.json'))
  .sort();

describe('component tokens with a fixed size', () => {
  it.each(FILES)(
    '%s marks every fixed size as a deliberate component size',
    (file) => {
      for (const { token, value, description } of collectRawDimensions(file)) {
        expect(
          description ?? '',
          `${token} in ${file} has the fixed size ${value}: refer to a base token, or add "${MARKER}" and the reason to its $description`
        ).toContain(MARKER);
      }
    }
  );

  it('shares the underline offset through a base token', () => {
    const offsets = FILES.flatMap((file) =>
      collectRawDimensions(file)
        .filter(({ token }) => token.endsWith('text-underline-offset'))
        .map(({ token }) => `${token} in ${file}`)
    );
    expect(offsets).toEqual([]);
  });
});
