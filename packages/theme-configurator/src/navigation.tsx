import { createContext, useContext } from 'react';
import { Icon, Menu, MenuButton } from '@dsn-starter-kit/components-react';

/**
 * A page in the "Configureren" drawer, as a path: 'color',
 * 'color/group/accent-1', 'typography/fonts'. The menu of the drawer itself
 * has no id.
 */
export type PageId = string;

export interface Navigation {
  /** Goes one level deeper, to this page. */
  goTo: (page: PageId) => void;
  /** Goes one level up. */
  back: () => void;
  /** Puts another page in the place of this one, without moving: after a rename. */
  replace: (page: PageId) => void;
}

export const NavigationContext = createContext<Navigation>({
  goTo: () => {},
  back: () => {},
  replace: () => {},
});

export function useNavigation(): Navigation {
  return useContext(NavigationContext);
}

export interface PageMenuItem {
  page: PageId;
  label: string;
}

export interface PageMenuProps {
  /** Name of the list for screen readers. */
  label: string;
  items: PageMenuItem[];
}

/**
 * A menu with a button per page, each with a chevron: activating one goes
 * a level deeper. `data-page` lets the drawer put focus back on the button
 * after going back.
 */
export function PageMenu({ label, items }: PageMenuProps) {
  const { goTo } = useNavigation();
  return (
    <Menu aria-label={label}>
      {items.map(({ page, label: itemLabel }) => (
        <MenuButton
          key={page}
          data-page={page}
          iconEnd={<Icon name="chevron-right" aria-hidden />}
          onClick={() => goTo(page)}
        >
          {itemLabel}
        </MenuButton>
      ))}
    </Menu>
  );
}
