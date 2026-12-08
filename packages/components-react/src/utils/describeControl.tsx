import React from 'react';

interface DescribableProps {
  'aria-describedby'?: string;
}

/**
 * Links extra texts (description, error, status) to a form control by
 * setting `aria-describedby` on the child element.
 *
 * An existing `aria-describedby` on the control is preserved: the
 * generated IDs come first, followed by what the consumer passed in.
 * Duplicate IDs are removed.
 *
 * When there are no IDs, or the child is not a React element (for example
 * a string or a fragment), the control stays unchanged.
 */
export function describeControl(
  control: React.ReactNode,
  ids: ReadonlyArray<string | undefined>
): React.ReactNode {
  const generated = ids.filter((id): id is string => Boolean(id));

  if (generated.length === 0 || !React.isValidElement(control)) {
    return control;
  }

  const element = control as React.ReactElement<DescribableProps>;
  const existing = element.props['aria-describedby'];
  const merged = [
    ...generated,
    ...(existing ? existing.split(/\s+/).filter(Boolean) : []),
  ]
    .filter((id, index, all) => all.indexOf(id) === index)
    .join(' ');

  return React.cloneElement(element, { 'aria-describedby': merged });
}
