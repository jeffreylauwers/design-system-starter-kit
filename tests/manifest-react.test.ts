import { describe, it, expect } from 'vitest';

import manifest from '../packages/components-html/manifest';
import type { ApiProp } from '../packages/components-html/manifest';
import { readReactApi } from './helpers/react-api';
import type { Described } from './helpers/react-api';

/**
 * The `api` in the manifest matches the props type in React.
 *
 * The manifest describes the API once, for every platform. The interface
 * `{Name}Props` in `{Name}.tsx` describes it once more, for React. This test
 * turns a difference between the two into a red test instead of silent
 * drift.
 *
 * `helpers/react-api.ts` reads the source with the TypeScript parser.
 */

/** Every component has className; listing it in every manifest says nothing. */
const UNIVERSAL_PROPS = new Set(['className']);

/** What the manifest says about the type, in the shape of readReactApi. */
function manifestType(prop: ApiProp): Described {
  return prop.values ? { values: prop.values } : { type: String(prop.type) };
}

const covered = manifest.components.filter((component) =>
  component.platforms.includes('react')
);

describe('manifest-api versus React', () => {
  it('controleert minstens één component', () => {
    expect(covered.length).toBeGreaterThan(0);
  });

  describe.each(covered.map((component) => [component.name, component]))(
    '%s',
    (name, component) => {
      const api = component.api;
      const react = readReactApi(name);

      it('noemt elke prop van het React-props-interface', () => {
        const listed = new Set(api.props.map((prop) => prop.name));
        const missing = [...react.props.keys()].filter(
          (prop) => !UNIVERSAL_PROPS.has(prop) && !listed.has(prop)
        );
        expect(missing, 'wel in React, niet in de manifest').toEqual([]);
      });

      it('noemt geen prop die React niet declareert', () => {
        const unknown = api.props
          .filter((prop) => !prop.native && !react.props.has(prop.name))
          .map((prop) => prop.name);
        expect(unknown, 'wel in de manifest, niet in React').toEqual([]);
      });

      it('markeert alleen attributen van het element als native', () => {
        const declared = api.props
          .filter((prop) => prop.native && react.props.has(prop.name))
          .map((prop) => prop.name);
        expect(declared, 'native, maar staat in het props-type').toEqual([]);
      });

      const own = api.props.filter((prop) => !prop.native);
      it.each(own.map((prop) => [prop.name, prop] as const))(
        'prop %s: type, values en optioneel komen overeen',
        (propName, prop) => {
          const declared = react.props.get(propName);
          if (!declared) return; // hierboven al gemeld
          expect(manifestType(prop)).toEqual(declared.described);
          expect(Boolean(prop.required)).toBe(!declared.optional);
        }
      );

      it.each(api.props.map((prop) => [prop.name, prop] as const))(
        'prop %s: default komt overeen met de destructuring',
        (propName, prop) => {
          const expected = react.defaults.get(propName);
          // An optional boolean without a default in the destructuring
          // (disabled, invalid) is undefined, and that works as false. The
          // manifest may call it that.
          if (
            expected === undefined &&
            prop.type === 'boolean' &&
            !prop.required &&
            prop.default === false
          ) {
            return;
          }
          expect(prop.default ?? undefined).toEqual(expected);
        }
      );
    }
  );
});
