import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './MenuButton.css';

export interface MenuButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /**
   * Icoon links van het label
   */
  iconStart?: React.ReactNode;

  /**
   * Icoon rechts van het label
   */
  iconEnd?: React.ReactNode;

  /**
   * DotBadge element voor statusindicatie (bijv. nieuw/ongelezen zonder getal).
   * Verwacht een `<DotBadge>` component.
   */
  dotBadge?: React.ReactNode;

  /**
   * Zichtbare knoptekst
   */
  children?: React.ReactNode;

  /**
   * Aanvullende CSS-klassen voor het `<li>`-element
   */
  className?: string;
}

/**
 * MenuButton component
 * Navigation button for JavaScript actions: semantically a `<button>`, visually consistent with MenuLink.
 *
 * Use inside a `<ul>` element when the action is not URL navigation but triggers a JS action
 * (e.g. logging out, opening a modal or expanding/collapsing a section).
 *
 * @example
 * ```tsx
 * // Basic usage
 * <MenuButton onClick={handleLogout}>Uitloggen</MenuButton>
 *
 * // With start icon
 * <MenuButton iconStart={<Icon name="settings" aria-hidden />}>
 *   Instellingen
 * </MenuButton>
 *
 * // With DotBadge (status indicator)
 * <MenuButton
 *   iconStart={<Icon name="bell" aria-hidden />}
 *   dotBadge={<DotBadge variant="negative" />}
 * >
 *   Meldingen
 *   <span className="dsn-visually-hidden">, nieuwe meldingen beschikbaar</span>
 * </MenuButton>
 * ```
 */
export const MenuButton = React.forwardRef<HTMLButtonElement, MenuButtonProps>(
  (
    {
      iconStart,
      iconEnd,
      dotBadge,
      className,
      children,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const liClasses = classNames('dsn-menu-button', className);

    return (
      <li className={liClasses}>
        <button
          ref={ref}
          type={type}
          className="dsn-menu-button__button"
          {...props}
        >
          {iconStart}
          <span className="dsn-menu-button__label">
            {children}
            {dotBadge}
          </span>
          {iconEnd}
        </button>
      </li>
    );
  }
);

MenuButton.displayName = 'MenuButton';
