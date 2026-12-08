import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './Menu.css';

export type MenuOrientation = 'vertical' | 'horizontal';

export interface MenuProps extends React.HTMLAttributes<HTMLUListElement> {
  /**
   * Bepaalt de lay-out van de items.
   * - `vertical` (standaard): items onder elkaar, volledige breedte
   * - `horizontal`: items naast elkaar, breedte op inhoud
   * @default 'vertical'
   */
  orientation?: MenuOrientation;

  /**
   * Geeft aan dat level-1 items een `iconStart` hebben.
   * Level 2+ items worden dan ingesprongen zodat hun tekst uitlijnt met het label van level 1.
   * @default false
   */
  iconStart?: boolean;

  /**
   * `MenuLink`- en/of `MenuButton`-items (verplicht)
   */
  children: React.ReactNode;

  /**
   * Aanvullende CSS-klassen voor het `<ul>`-element
   */
  className?: string;
}

/**
 * Menu component
 * Container component for MenuLink and MenuButton items.
 * Renders a `<ul>` with vertical (default) or horizontal orientation.
 *
 * Always use `Menu` inside a semantic element such as `<nav>`;
 * that is the parent's responsibility.
 *
 * @example
 * ```tsx
 * // Vertical (default)
 * <nav aria-label="Hoofdnavigatie">
 *   <Menu>
 *     <MenuLink href="/home">Home</MenuLink>
 *     <MenuLink href="/over">Over ons</MenuLink>
 *     <MenuButton onClick={handleLogout}>Uitloggen</MenuButton>
 *   </Menu>
 * </nav>
 *
 * // Horizontal
 * <nav aria-label="Paginanavigatie">
 *   <Menu orientation="horizontal">
 *     <MenuLink href="/home" current>Home</MenuLink>
 *     <MenuLink href="/over">Over ons</MenuLink>
 *   </Menu>
 * </nav>
 * ```
 */
export const Menu = React.forwardRef<HTMLUListElement, MenuProps>(
  (
    {
      orientation = 'vertical',
      iconStart = false,
      className,
      children,
      ...props
    },
    ref
  ) => {
    const classes = classNames(
      'dsn-menu',
      orientation === 'horizontal' && 'dsn-menu--horizontal',
      iconStart && 'dsn-menu--icon-start',
      className
    );

    return (
      <ul ref={ref} className={classes} {...props}>
        {children}
      </ul>
    );
  }
);

Menu.displayName = 'Menu';
