import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { Menu } from '../Menu';
import { usePopover, type PopoverPlacement } from '../utils/popover';
import './PopoverMenu.css';

/*
 * Clicking these elements activates an item and closes the menu. The
 * expand button of a MenuLink with sub-items is deliberately not included:
 * it shows more items and is therefore not a choice.
 */
const ITEM_SELECTOR = '.dsn-menu-button__button, .dsn-menu-link__link';

export interface PopoverMenuProps extends Omit<
  React.HTMLAttributes<HTMLDivElement>,
  'children'
> {
  /**
   * Bepaalt of het menu getoond wordt.
   */
  isOpen: boolean;

  /**
   * Callback bij sluiten: Escape, klik buiten het menu, of het activeren van
   * een `MenuButton` of `MenuLink`.
   */
  onClose?: () => void;

  /**
   * Referentie naar het triggerelement voor positionering, `aria-expanded`
   * en focusherstel.
   */
  triggerRef: React.RefObject<HTMLElement | null>;

  /**
   * Gewenste plaatsing relatief aan het triggerelement.
   * @default 'bottom'
   */
  placement?: PopoverPlacement;

  /**
   * Doorgegeven aan `Menu`: geeft aan dat de items een `iconStart` hebben.
   * @default false
   */
  iconStart?: boolean;

  /**
   * `MenuButton`- en/of `MenuLink`-items
   */
  children?: React.ReactNode;
}

/**
 * PopoverMenu component
 * List of actions or links in a floating panel, opened from a
 * trigger button.
 *
 * Unlike `Popover` this is not a dialog: the panel has no role,
 * the content is a plain list (`<ul role="list">`). Also deliberately no
 * `role="menu"`: that role promises arrow-key navigation and puts screen readers in
 * an application mode. The context comes from the trigger's label.
 *
 * The menu closes itself as soon as an item is activated, and then moves focus
 * back to the trigger.
 *
 * @example
 * ```tsx
 * const triggerRef = useRef<HTMLButtonElement>(null);
 * const [isOpen, setIsOpen] = useState(false);
 *
 * <Button ref={triggerRef} onClick={() => setIsOpen((v) => !v)}>Acties</Button>
 * <PopoverMenu isOpen={isOpen} onClose={() => setIsOpen(false)} triggerRef={triggerRef}>
 *   <MenuButton onClick={edit}>Bewerken</MenuButton>
 *   <MenuButton onClick={duplicate}>Dupliceren</MenuButton>
 * </PopoverMenu>
 * ```
 */
export const PopoverMenu = React.forwardRef<HTMLDivElement, PopoverMenuProps>(
  (
    {
      className,
      isOpen,
      onClose,
      triggerRef,
      placement = 'bottom',
      iconStart = false,
      onClick,
      children,
      ...props
    },
    ref
  ) => {
    const internalRef = React.useRef<HTMLDivElement>(null);
    const popoverRef = (ref as React.RefObject<HTMLDivElement>) ?? internalRef;

    usePopover({ popoverRef, triggerRef, isOpen, onClose, placement });

    // Close after an item is activated. The item's own onClick has
    // already run by then, because this event bubbles up from the item.
    const handleClick = (event: React.MouseEvent<HTMLDivElement>) => {
      onClick?.(event);
      const target = event.target as Element;
      if (target.closest(ITEM_SELECTOR)) {
        onClose?.();
      }
    };

    const classes = classNames(
      'dsn-popover-menu',
      `dsn-popover-menu--placement-${placement}`,
      className
    );

    return (
      <div
        ref={popoverRef}
        popover="auto"
        className={classes}
        onClick={handleClick}
        {...props}
      >
        <Menu role="list" iconStart={iconStart}>
          {children}
        </Menu>
      </div>
    );
  }
);

PopoverMenu.displayName = 'PopoverMenu';
