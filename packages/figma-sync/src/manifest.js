/**
 * The API of a component, read from `components-html/manifest.json`.
 *
 * A matrix names the axes of a component set. Where an axis is a prop
 * (`variant`, `size`), the values and their order are already in the `api` of the
 * component in the manifest. A matrix that reads them from there cannot silently get
 * out of step with the code: the manifest is compared in a test with the
 * props type in React, and with the matrix itself (`manifest.test.ts`).
 *
 * Axes that are not a prop (`state`) and choices that only apply to Figma
 * (which combinations can go) stay in the matrix.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MANIFEST = path.resolve(
  __dirname,
  '..',
  '..',
  'components-html',
  'manifest.json'
);

let components;

/** All components from the manifest; read once per build. */
export function manifestComponents() {
  components ??= JSON.parse(fs.readFileSync(MANIFEST, 'utf8')).components;
  return components;
}

/** The manifest entry of a component, or an error if there is none. */
export function manifestComponent(name) {
  const component = manifestComponents().find((entry) => entry.name === name);
  if (!component) {
    throw new Error(`${name} staat niet in components-html/manifest.json`);
  }
  return component;
}

/**
 * The values of the prop that is the axis `axis` in Figma.
 *
 * Normally those are the `values` of the prop, in the order of the manifest (and
 * so of the union in React). If Figma spells them differently, they are in `values`
 * of the binding: `16-9` for `16:9`, a different order, or part of
 * the enum. If the prop has no default, the value for "not set"
 * (`unset`, like `auto`) comes first. Numbers become text (`level` 1 becomes
 * '1'), because a Figma variant is always text.
 *
 * Throws an error if the manifest does not map that axis to an enum prop. A
 * matrix that silently falls back to its own list is exactly the drift this
 * must prevent.
 */
export function axisValues(componentName, axis) {
  const { api } = manifestComponent(componentName);
  const owns = (binding) =>
    binding.kind === 'variant' &&
    binding.property === axis &&
    binding.value === undefined;
  const prop = api?.props.find((candidate) => candidate.figma?.some(owns));
  if (!prop?.values) {
    throw new Error(
      `${componentName}: geen enum-prop die in Figma de as '${axis}' is (api.props in de manifest)`
    );
  }
  const binding = prop.figma.find(owns);
  const values = binding.values ?? prop.values;
  return [...(binding.unset ? [binding.unset] : []), ...values].map(String);
}
