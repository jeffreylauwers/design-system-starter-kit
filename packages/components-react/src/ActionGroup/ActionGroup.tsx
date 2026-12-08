import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './ActionGroup.css';

export interface ActionGroupProps extends React.HTMLAttributes<HTMLUListElement> {
  /**
   * Richting van de groep — horizontale rij met wrapping of verticale kolom
   * @default 'horizontal'
   */
  direction?: 'horizontal' | 'vertical';

  /**
   * `Button`- en/of `Link`-componenten
   */
  children?: React.ReactNode;
}

/**
 * Flattens top-level React.Fragment children (e.g. `<>...</>`) so each
 * action ends up as its own `<li>`, regardless of whether the caller wraps
 * multiple children in a Fragment or passes them as direct JSX children.
 */
function flattenActions(children: React.ReactNode): React.ReactNode[] {
  return React.Children.toArray(children).flatMap((child) =>
    React.isValidElement(child) && child.type === React.Fragment
      ? flattenActions((child.props as { children?: React.ReactNode }).children)
      : [child]
  );
}

/**
 * ActionGroup component
 * Groups related actions and handles the layout of Buttons and Links.
 * The horizontal direction (default) wraps automatically when space runs out.
 * Renders as a `<ul>` with each action in an `<li>`, so screen readers
 * announce the number of actions and the group name (see issue #295).
 *
 * @example
 * ```tsx
 * // Horizontal (default)
 * <ActionGroup>
 *   <Button variant="strong">Opslaan</Button>
 *   <Button variant="subtle">Annuleren</Button>
 * </ActionGroup>
 *
 * // Horizontal with Link
 * <ActionGroup>
 *   <Button variant="strong">Volgende stap</Button>
 *   <Link href="/">Terug naar overzicht</Link>
 * </ActionGroup>
 *
 * // Vertical
 * <ActionGroup direction="vertical">
 *   <Button variant="strong">Primaire actie</Button>
 *   <Button variant="subtle">Secundaire actie</Button>
 * </ActionGroup>
 *
 * // Custom aria-label
 * <ActionGroup aria-label="Formulierknoppen">
 *   <Button variant="strong" type="submit">Verstuur</Button>
 *   <Button variant="subtle">Annuleren</Button>
 * </ActionGroup>
 * ```
 */
export const ActionGroup = React.forwardRef<HTMLUListElement, ActionGroupProps>(
  (
    {
      className,
      direction = 'horizontal',
      'aria-label': ariaLabel = 'Acties',
      children,
      ...props
    },
    ref
  ) => {
    const classes = classNames(
      'dsn-action-group',
      direction === 'vertical' && 'dsn-action-group--vertical',
      className
    );

    return (
      <ul ref={ref} className={classes} aria-label={ariaLabel} {...props}>
        {flattenActions(children).map((child, index) => (
          // Actions are positional and have no state of their own; the index is
          // a stable key here. Children.toArray does not give unique keys
          // across nested fragments.
          // eslint-disable-next-line @eslint-react/no-array-index-key
          <li className="dsn-action-group__item" key={index}>
            {child}
          </li>
        ))}
      </ul>
    );
  }
);

ActionGroup.displayName = 'ActionGroup';
