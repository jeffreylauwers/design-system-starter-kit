import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import {
  ActionGroup,
  Button,
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerHeading,
  Heading,
  Icon,
  Menu,
  MenuButton,
  Stack,
} from '@dsn-starter-kit/components-react';

/** A detail page of the drawer; 'menu' is the first level. */
export type ConfigurePage =
  | 'color'
  | 'typography'
  | 'space'
  | 'shape'
  | 'shadow'
  | 'interaction'
  | 'export'
  | 'import'
  | 'share'
  | 'about';

export const PAGE_TITLES: Record<ConfigurePage, string> = {
  color: 'Kleur',
  typography: 'Typografie',
  space: 'Ruimte',
  shape: 'Vorm',
  shadow: 'Schaduw',
  interaction: 'Interactie',
  export: 'Exporteren',
  import: 'Importeren',
  share: 'Delen',
  about: 'Over de Thema Configurator',
};

const THEME_PAGES: ConfigurePage[] = [
  'color',
  'typography',
  'space',
  'shape',
  'shadow',
  'interaction',
];

type Page = ConfigurePage | 'menu';
type Direction = 'forward' | 'back';

export interface ConfigureDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  /** The content of a detail page, under its title. */
  renderPage: (page: ConfigurePage) => ReactNode;
  onReset: () => void;
}

/**
 * The "Configureren" drawer: a menu with the parts of the theme and the
 * actions, and a detail page per item in the same drawer. Going to a detail
 * page slides in from the inline end, going back from the inline start.
 *
 * Focus follows the navigation: to the title of a detail page, and back to
 * the button that opened it.
 */
export function ConfigureDrawer({
  isOpen,
  onClose,
  triggerRef,
  renderPage,
  onReset,
}: ConfigureDrawerProps) {
  const [page, setPage] = useState<Page>('menu');
  const [direction, setDirection] = useState<Direction | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // What gets focus once the new page is rendered.
  const focusTargetRef = useRef<'title' | ConfigurePage | null>(null);
  const wasOpenRef = useRef(false);

  function goTo(next: ConfigurePage) {
    focusTargetRef.current = 'title';
    setDirection('forward');
    setPage(next);
  }

  function goBack() {
    if (page === 'menu') return;
    focusTargetRef.current = page;
    setDirection('back');
    setPage('menu');
  }

  useLayoutEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    const target = focusTargetRef.current;
    focusTargetRef.current = null;
    if (target === 'title') titleRef.current?.focus();
    else if (target)
      bodyRef.current
        ?.querySelector<HTMLButtonElement>(`[data-page="${target}"]`)
        ?.focus();
  }, [page]);

  // The drawer puts focus on its heading when it opens. On a detail page
  // that heading is hidden, so focus goes on to the visible page title.
  // This effect runs after the drawer's own; only when the drawer opens, not
  // on every page change.
  useEffect(() => {
    if (isOpen && !wasOpenRef.current && page !== 'menu') {
      titleRef.current?.focus();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, page]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      modal={false}
      side="left"
      triggerRef={triggerRef}
      className="tc-drawer tc-configure"
    >
      <DrawerHeader>
        {page !== 'menu' && (
          <Button
            variant="subtle"
            size="small"
            className="tc-configure__back"
            iconStart={<Icon name="chevron-left" aria-hidden />}
            onClick={goBack}
          >
            Terug
          </Button>
        )}
        <DrawerHeading
          className={page === 'menu' ? undefined : 'dsn-visually-hidden'}
        >
          Configureren
        </DrawerHeading>
      </DrawerHeader>
      <DrawerBody ref={bodyRef}>
        <div
          key={page}
          className="tc-nav-page"
          data-direction={direction ?? undefined}
        >
          {page === 'menu' ? (
            <Stack space="3xl">
              <Menu aria-label="Onderdelen van het thema">
                {THEME_PAGES.map((name) => (
                  <MenuButton
                    key={name}
                    data-page={name}
                    iconEnd={<Icon name="chevron-right" aria-hidden />}
                    onClick={() => goTo(name)}
                  >
                    {PAGE_TITLES[name]}
                  </MenuButton>
                ))}
              </Menu>
              <ActionGroup direction="vertical">
                <Button
                  data-page="export"
                  variant="strong"
                  onClick={() => goTo('export')}
                >
                  Exporteren
                </Button>
                <Button
                  data-page="import"
                  variant="subtle"
                  onClick={() => goTo('import')}
                >
                  Importeren
                </Button>
                <Button
                  data-page="share"
                  variant="subtle"
                  onClick={() => goTo('share')}
                >
                  Delen
                </Button>
              </ActionGroup>
              <div>
                <Button variant="subtle" onClick={onReset}>
                  Zet terug naar Start-thema
                </Button>
              </div>
              <div>
                <Button
                  data-page="about"
                  variant="subtle"
                  onClick={() => goTo('about')}
                >
                  Over de Thema Configurator
                </Button>
              </div>
            </Stack>
          ) : (
            <Stack space="xl">
              <Heading
                level={3}
                appearance="heading-2"
                ref={titleRef}
                tabIndex={-1}
                className="tc-nav-page__title"
              >
                {PAGE_TITLES[page]}
              </Heading>
              {renderPage(page)}
            </Stack>
          )}
        </div>
      </DrawerBody>
    </Drawer>
  );
}
