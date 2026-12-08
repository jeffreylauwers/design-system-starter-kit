import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'fs';
import path from 'path';

import manifest from '../packages/components-html/manifest';
import type {
  ApiProp,
  ApiSlot,
  ApiState,
  ComponentEntry,
  FigmaBinding,
} from '../packages/components-html/manifest';

/**
 * The `api` in the manifest matches the component's Figma matrix.
 *
 * Every axis, every value on a shared axis, every component property and
 * every Figma slot in the matrix belongs to exactly one prop, slot or state
 * in the manifest, and the other way round. What is deliberately not in
 * Figma has a binding `none` there with a reason. That way "loading is not
 * in Figma (#323)" is data, not a comment that can silently go stale.
 *
 * Only components with a matrix are checked; the others have `none`
 * everywhere in the manifest, with the reason why they have no set.
 */

const MATRICES = path.resolve(__dirname, '../packages/figma-sync/src/matrices');

/** A matrix from figma-sync; only the fields that matter here. */
interface Matrix {
  axes?: Record<string, string[]>;
  componentProperties?: { name: string; type: string; slot?: string }[];
  /** The axis that picks viewports: a choice of figma-sync, not API. */
  viewportAxis?: string;
  /** Builds nested components as instances (see figma-sync/src/instances.js). */
  instances?: boolean;
  render: (combination: Record<string, string>) => string;
}

/** The flag axis from figma-sync/src/flags.js. */
const FLAG = ['false', 'true'];

const PROPERTY_KINDS: Record<string, FigmaBinding['kind']> = {
  TEXT: 'text',
  BOOLEAN: 'boolean',
  INSTANCE_SWAP: 'instance-swap',
};

const kebabCase = (name: string) =>
  name.replace(/(?<!^)(?=[A-Z])/g, '-').toLowerCase();

const matrixPath = (name: string) =>
  path.join(MATRICES, `${kebabCase(name)}.js`);

const loadMatrix = async (name: string) =>
  (await import(matrixPath(name))).default as Matrix;

// A describe callback must be synchronous, so the matrices are loaded
// beforehand.
const covered = await Promise.all(
  manifest.components
    .filter((component) => existsSync(matrixPath(component.name)))
    .map(async (component) => ({
      component,
      matrix: await loadMatrix(component.name),
    }))
);

/** The matrices of nested instances that a binding points to. */
const nestedMatrices = new Map<string, Matrix>();
for (const { component } of covered) {
  for (const binding of bindingsOf(component)) {
    const name = binding.instance;
    if (name && !nestedMatrices.has(name) && existsSync(matrixPath(name))) {
      nestedMatrices.set(name, await loadMatrix(name));
    }
  }
}

type Part = ApiProp | ApiSlot | ApiState;

interface Claim {
  part: Part;
  owner: 'prop' | 'slot' | 'state';
  binding: FigmaBinding;
}

function claimsOf(component: ComponentEntry): Claim[] {
  const api = component.api;
  return [
    ...api.props.map((part) => ({ part, owner: 'prop' as const })),
    ...api.slots.map((part) => ({ part, owner: 'slot' as const })),
    ...api.states.map((part) => ({ part, owner: 'state' as const })),
  ].flatMap(({ part, owner }) =>
    (part.figma ?? []).map((binding) => ({ part, owner, binding }))
  );
}

function bindingsOf(component: ComponentEntry) {
  return claimsOf(component).map((claim) => claim.binding);
}

/** The first value of every axis: enough to see the structure of the markup. */
function firstCombination(matrix: Matrix) {
  return Object.fromEntries(
    Object.entries(matrix.axes ?? {}).map(([axis, values]) => [axis, values[0]])
  );
}

/**
 * The markup with every value of every axis at least once, the other axes on
 * their first value. A part that only exists with `invalid=true` (the error
 * message of FormField) is then in it too.
 */
function everyValueMarkup(matrix: Matrix) {
  const base = firstCombination(matrix);
  const combinations = [
    base,
    ...Object.entries(matrix.axes ?? {}).flatMap(([axis, values]) =>
      values.slice(1).map((value) => ({ ...base, [axis]: value }))
    ),
  ];
  return combinations.map((combination) => matrix.render(combination)).join('');
}

describe('manifest-api versus Figma-matrix', () => {
  it('controleert minstens één component', () => {
    expect(covered.length).toBeGreaterThan(0);
  });

  describe.each(covered.map((entry) => [entry.component.name, entry] as const))(
    '%s',
    (_name, { component, matrix }) => {
      const claims = claimsOf(component);
      const axes = Object.fromEntries(
        Object.entries(matrix.axes ?? {}).filter(
          ([axis]) => axis !== matrix.viewportAxis
        )
      );
      const variantClaims = claims.filter(
        (claim) => claim.binding.kind === 'variant'
      );

      it('elke as in de matrix hoort bij een prop, slot of state', () => {
        const claimed = new Set(
          variantClaims.map((claim) => claim.binding.property)
        );
        const unclaimed = Object.keys(axes).filter(
          (axis) => !claimed.has(axis)
        );
        expect(unclaimed, 'assen zonder prop, slot of state').toEqual([]);
      });

      it('een enum-as leest zijn waarden met axisValues', () => {
        // One way of working: the values only live in the manifest. A matrix
        // that retypes them can silently fall behind once the manifest changes.
        const source = readFileSync(matrixPath(component.name), 'utf-8');
        const typed = component.api.props
          .filter((prop) => prop.values)
          .flatMap((prop) => prop.figma ?? [])
          .filter(
            (binding) =>
              binding.kind === 'variant' && binding.value === undefined
          )
          .map((binding) => binding.property!)
          .filter(
            (axis) =>
              !source.includes(`axisValues('${component.name}', '${axis}')`)
          );
        expect(typed, 'assen zonder axisValues in de matrix').toEqual([]);
      });

      it('elke variant-binding wijst naar een bestaande as', () => {
        const missing = variantClaims
          .map((claim) => claim.binding.property!)
          .filter((axis) => !axes[axis]);
        expect(missing, 'assen die de matrix niet heeft').toEqual([]);
      });

      it('een as is van één onderdeel, of verdeeld over waarden', () => {
        const byAxis = new Map<string, Claim[]>();
        for (const claim of variantClaims) {
          const axis = claim.binding.property!;
          byAxis.set(axis, [...(byAxis.get(axis) ?? []), claim]);
        }
        for (const [axis, axisClaims] of byAxis) {
          const values = axes[axis];
          if (!values) continue; // hierboven al gemeld
          const whole = axisClaims.filter((c) => c.binding.value === undefined);

          if (whole.length > 0) {
            expect(axisClaims, `as '${axis}': één eigenaar`).toHaveLength(1);
            const [{ part, owner }] = whole;
            const { unset, values: spelled } = whole[0].binding;
            const before = unset ? [unset] : [];
            if (spelled) {
              // The binding names the values as Figma spells them.
              expect(values, `waarden van as '${axis}'`).toEqual([
                ...before,
                ...spelled,
              ]);
              continue;
            }
            const prop = owner === 'prop' ? (part as ApiProp) : undefined;
            if (prop?.values) {
              // An enum is its values, with the value for "not set" in front
              // if the prop has no default.
              expect(values, `waarden van as '${axis}'`).toEqual([
                ...before,
                ...prop.values.map(String),
              ]);
            } else if (prop?.type === 'boolean') {
              expect(values, `waarden van as '${axis}'`).toEqual(FLAG);
            } else {
              // A slot, or a text that is there or not: two values.
              expect(values, `as '${axis}' van ${part.name}`).toHaveLength(2);
            }
            continue;
          }

          // Split: every part has its own value, and at most one value is
          // left over as the base (unchecked, default). No base is possible
          // too: SkipLink only exists in Figma with focus.
          const taken = axisClaims.map((claim) => claim.binding.value!);
          const unknown = taken.filter((value) => !values.includes(value));
          expect(unknown, `waarden die as '${axis}' niet heeft`).toEqual([]);
          const base = values.filter((value) => !taken.includes(value));
          expect(
            base.length,
            `as '${axis}': hooguit één basiswaarde`
          ).toBeLessThanOrEqual(1);
        }
      });

      it('component properties en manifest-bindingen zijn dezelfde set', () => {
        const fromManifest = claims
          .map((claim) => claim.binding)
          .filter(
            (binding) =>
              !binding.instance &&
              Object.values(PROPERTY_KINDS).includes(binding.kind)
          )
          .map((binding) => `${binding.kind} ${binding.property}`)
          .sort();
        const fromMatrix = (matrix.componentProperties ?? [])
          .map((property) => {
            const kind = PROPERTY_KINDS[property.type] ?? property.type;
            return `${kind} ${property.name}`;
          })
          .sort();
        expect(fromMatrix).toEqual(fromManifest);
      });

      it('hangt een property aan een manifest-slot, dan heet dat slot zo', () => {
        // A property can also hang on a prop (value and placeholder of a
        // text field): that is an attribute, not content.
        for (const property of matrix.componentProperties ?? []) {
          if (!property.slot) continue;
          const owner = component.api.slots.find((slot) =>
            slot.figma.some(
              (binding) =>
                !binding.instance && binding.property === property.name
            )
          );
          if (owner) {
            expect(owner.name, `slot van '${property.name}'`).toBe(
              property.slot
            );
          }
        }
      });

      it('Figma-slots en manifest-bindingen zijn dezelfde set', () => {
        const html = matrix.render(firstCombination(matrix));
        const fromMatrix = [
          ...html.matchAll(/data-figma-children="([^"]+)"/g),
        ].map((match) => match[1]);
        const fromManifest = claims
          .filter((claim) => claim.binding.kind === 'slot')
          .map((claim) => claim.binding.property);
        expect([...new Set(fromMatrix)].sort()).toEqual(fromManifest.sort());
      });

      it('een property van een geneste instance bestaat op dat component', () => {
        const html = everyValueMarkup(matrix);
        for (const { binding, part } of claims) {
          if (!binding.instance) continue;
          // Only a matrix with `instances: true` turns a nested component
          // into an instance; otherwise it becomes measured layers, without
          // a property.
          expect(
            matrix.instances,
            `${part.name}: ${binding.instance} is alleen een instance met instances: true`
          ).toBe(true);
          const block = manifest.components.find(
            (entry) => entry.name === binding.instance
          )?.cssBlock;
          expect(
            html,
            `${part.name}: ${block} staat in de markup van de matrix`
          ).toMatch(
            // A class, or `data-figma-instance` if the classes do not show
            // the block (the Heading in HeadingGroup).
            new RegExp(
              `class="([^"]* )?${block}( |")|data-figma-instance="${block}"`
            )
          );
          // With several instances of the same component, `layer` points to
          // the layer; it must be in the markup as data-figma-slot.
          if (binding.layer) {
            expect(
              html,
              `${part.name}: laag ${binding.layer} staat in de markup van de matrix`
            ).toContain(`data-figma-slot="${binding.layer}"`);
          }
          const nested = nestedMatrices.get(binding.instance);
          expect(nested, `matrix van ${binding.instance}`).toBeDefined();
          const property = nested?.componentProperties?.find(
            (candidate) => candidate.name === binding.property
          );
          expect(
            property && PROPERTY_KINDS[property.type],
            `${part.name}: ${binding.kind} '${binding.property}' op ${binding.instance}`
          ).toBe(binding.kind);
        }
      });
    }
  );
});
