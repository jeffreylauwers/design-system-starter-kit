import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
  LinkButton,
  Stack,
} from '@dsn-starter-kit/components-react';
import { NavigationContext, PageMenu } from './navigation';
import type { Navigation, PageId } from './navigation';

/** A page: its title, and the content under it. */
export interface PageSpec {
  title: string;
  content: ReactNode;
}

const THEME_PAGES: { page: PageId; label: string }[] = [
  { page: 'color', label: 'Kleur' },
  { page: 'typography', label: 'Typografie' },
  { page: 'space', label: 'Ruimte' },
  { page: 'shape', label: 'Vorm' },
  { page: 'shadow', label: 'Schaduw' },
  { page: 'interaction', label: 'Interactie' },
];

type Direction = 'forward' | 'back';

export interface ConfigureDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  triggerRef: RefObject<HTMLButtonElement | null>;
  /** The page with this id, or null when it no longer exists. */
  resolvePage: (page: PageId) => PageSpec | null;
  onReset: () => void;
}

/**
 * The "Configureren" drawer: a menu with the parts of the theme and the
 * actions, and detail pages in the same drawer, as deep as they go (Kleur,
 * then a color group). Going deeper slides in from the inline end, going
 * back from the inline start.
 *
 * Focus follows the navigation: to the title of the new page, and back to
 * the button that opened the page that was left.
 */
export function ConfigureDrawer({
  isOpen,
  onClose,
  triggerRef,
  resolvePage,
  onReset,
}: ConfigureDrawerProps) {
  // The pages from the menu down to the one shown; empty is the menu.
  const [stack, setStack] = useState<PageId[]>([]);
  const [direction, setDirection] = useState<Direction | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  // What gets focus once the new page is rendered: the title, or the button
  // that opened the page that was left.
  const focusTargetRef = useRef<'title' | PageId | null>(null);
  const wasOpenRef = useRef(false);

  const current = stack.length ? stack[stack.length - 1] : null;
  const spec = current ? resolvePage(current) : null;

  const navigation = useMemo<Navigation>(
    () => ({
      goTo: (page) => {
        focusTargetRef.current = 'title';
        setDirection('forward');
        setStack((prev) => [...prev, page]);
      },
      back: () => {
        setStack((prev) => {
          if (!prev.length) return prev;
          focusTargetRef.current = prev[prev.length - 1];
          return prev.slice(0, -1);
        });
        setDirection('back');
      },
      replace: (page) =>
        setStack((prev) => (prev.length ? [...prev.slice(0, -1), page] : prev)),
    }),
    []
  );

  // A page that no longer exists (a color group that was deleted) is left.
  useEffect(() => {
    if (current && !spec) navigation.back();
  }, [current, spec, navigation]);

  useLayoutEffect(() => {
    const target = focusTargetRef.current;
    if (!target) return;
    focusTargetRef.current = null;
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
    const opener =
      target === 'title'
        ? null
        : bodyRef.current?.querySelector<HTMLElement>(
            `[data-page="${target}"]`
          );
    // The button that opened the page scrolls into view as it gets focus.
    // Without one (a deleted group), the title of the page.
    (opener ?? titleRef.current)?.focus();
  }, [stack]);

  // The drawer puts focus on its heading when it opens. On a detail page
  // that heading is hidden, so focus goes on to the visible page title.
  // This effect runs after the drawer's own; only when the drawer opens, not
  // on every page change.
  useEffect(() => {
    if (isOpen && !wasOpenRef.current && current) {
      titleRef.current?.focus();
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, current]);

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
        {current && (
          <Button
            variant="subtle"
            size="small"
            className="tc-configure__back"
            iconStart={<Icon name="chevron-left" aria-hidden />}
            onClick={navigation.back}
          >
            Terug
          </Button>
        )}
        <DrawerHeading className={current ? 'dsn-visually-hidden' : undefined}>
          Configureren
        </DrawerHeading>
      </DrawerHeader>
      <DrawerBody ref={bodyRef}>
        <NavigationContext.Provider value={navigation}>
          <div
            // Per level, not per page: a rename replaces the page without
            // losing the field that has focus.
            key={stack.length}
            className="tc-nav-page"
            data-direction={direction ?? undefined}
          >
            {spec ? (
              <Stack space="xl">
                <Heading
                  level={3}
                  appearance="heading-2"
                  ref={titleRef}
                  tabIndex={-1}
                  className="tc-nav-page__title"
                >
                  {spec.title}
                </Heading>
                {spec.content}
              </Stack>
            ) : (
              // The same spacing between sections as the drawer of PageHeader.
              <Stack space="5xl">
                <PageMenu
                  label="Onderdelen van het thema"
                  items={THEME_PAGES}
                />
                <ActionGroup direction="vertical">
                  <Button
                    data-page="export"
                    variant="strong"
                    onClick={() => navigation.goTo('export')}
                  >
                    Exporteren
                  </Button>
                  <Button
                    data-page="import"
                    variant="subtle"
                    onClick={() => navigation.goTo('import')}
                  >
                    Importeren
                  </Button>
                  <Button
                    data-page="share"
                    variant="subtle"
                    onClick={() => navigation.goTo('share')}
                  >
                    Delen
                  </Button>
                  <Button variant="subtle" onClick={onReset}>
                    Zet terug naar Start-thema
                  </Button>
                </ActionGroup>
                <div>
                  <LinkButton
                    data-page="about"
                    onClick={() => navigation.goTo('about')}
                  >
                    Over de Thema Configurator
                  </LinkButton>
                </div>
              </Stack>
            )}
          </div>
        </NavigationContext.Provider>
      </DrawerBody>
    </Drawer>
  );
}
