import type { Transform } from '../transform.ts';
import { v7DefaultFixedSpace } from './v7-default-fixed-space.ts';
import { v8HeadingElements } from './v8-heading-elements.ts';

/** Every codemod, oldest major first. */
export const transforms: readonly Transform[] = [
  v7DefaultFixedSpace,
  v8HeadingElements,
];

export function findTransform(name: string): Transform | undefined {
  return transforms.find((transform) => transform.name === name);
}

/** The transforms for a major, for example `v7`. */
export function transformsForMajor(major: string): Transform[] {
  return transforms.filter((transform) =>
    transform.name.startsWith(`${major}/`)
  );
}
