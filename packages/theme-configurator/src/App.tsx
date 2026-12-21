import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerHeading,
  Heading,
} from '@dsn-starter-kit/components-react';
import { focusSurfaces } from '@dsn-starter-kit/theme-engine';
import type {
  ColorGroupConfig,
  SpaceConcept,
  FluidViewport,
  FocusConfig,
  MotionConfig,
  ShadowConfig,
  ShapeConfig,
  SpaceConfig,
  TypographyConfig,
} from '@dsn-starter-kit/theme-engine';
import { ConfigureDrawer } from './ConfigureDrawer';
import type { PageSpec } from './ConfigureDrawer';
import { PageMenu } from './navigation';
import type { PageId } from './navigation';
import { configFromHash, hashFor, parseThemeConfig } from './model/config';
import { fontInstructions } from './model/fonts';
import {
  aliasTargets,
  followedSource,
  dependents,
  themeSettings,
  defaultConfig,
  groupNameProblem,
  groupViews,
  isStartConfig,
  sanitizeLocks,
  sanitizeSettings,
  without,
  withoutStartSettings,
} from './model/theme';
import type { ThemeConfig } from './model/theme';
import { clearSession, loadSession, saveSession } from './model/storage';
import { AboutSection } from './panel/AboutSection';
import { ColorPanel, groupPage } from './panel/ColorPanel';
import { GroupEditor } from './panel/GroupEditor';
import type { DisplayFormat } from './panel/GroupEditor';
import { ExportSection } from './panel/ExportSection';
import { ImportSection } from './panel/ImportSection';
import { INTERACTION_PARTS, InteractionPanel } from './panel/InteractionPanel';
import type { InteractionPart } from './panel/InteractionPanel';
import { ShadowPanel } from './panel/ShadowPanel';
import { ShapePanel } from './panel/ShapePanel';
import { ShareSection } from './panel/ShareSection';
import { CONCEPTS, SpacePanel } from './panel/SpacePanel';
import { TYPOGRAPHY_PARTS, TypographyPanel } from './panel/TypographyPanel';
import type { TypographyPart } from './panel/TypographyPanel';
import { copyText } from './panel/copy';
import { DEFAULT_VIEW, Preview, PreviewSettings } from './preview/Preview';
import type { PreviewView } from './preview/Preview';
import './App.css';

type Groups = ThemeConfig['colors']['groups'];

/** From lg (64em), the breakpoint of the starter kit, both drawers fit. */
const LARGE_VIEWPORT = '(min-width: 64em)';

function isLargeViewport(): boolean {
  return window.matchMedia?.(LARGE_VIEWPORT).matches ?? true;
}

function withGroups(config: ThemeConfig, groups: Groups): ThemeConfig {
  return { ...config, colors: { ...config.colors, groups } };
}

/** A name for a new group that is not taken yet: color-1, color-2, … */
function newGroupName(config: ThemeConfig): string {
  for (let index = 1; ; index++) {
    const name = `color-${index}`;
    if (!(name in config.colors.groups)) return name;
  }
}

/** The address of the configurator with this theme in the hash. */
function shareLink(config: ThemeConfig): string {
  const { origin, pathname, search } = window.location;
  return `${origin}${pathname}${search}${
    isStartConfig(config) ? '' : `#${hashFor(config)}`
  }`;
}

/**
 * The theme configurator: the preview fills the page; the settings are in
 * the "Configureren" drawer on the left, how the preview is shown in the
 * "Weergave" drawer on the right. Both are non-modal, so the preview stays
 * visible and usable; on a small screen only one of them is open at a time.
 * The configurator itself is always Start dark, information-dense (see
 * main.tsx); only the preview shows the theme being configured.
 */
export function App() {
  // The theme in the link, else the last session, else Start. Read once,
  // on the first render.
  const [fromLink] = useState(() => configFromHash(window.location.hash));
  const [initial] = useState(loadSession);
  const [config, setConfig] = useState<ThemeConfig>(
    () =>
      (fromLink && fromLink !== 'invalid' ? fromLink : initial?.config) ??
      defaultConfig()
  );
  const [view, setView] = useState<PreviewView>(() => ({
    ...DEFAULT_VIEW,
    mode: initial?.mode ?? DEFAULT_VIEW.mode,
  }));
  const { mode } = view;
  const [format, setFormat] = useState<DisplayFormat>(initial?.format ?? 'hex');
  const [showInverse, setShowInverse] = useState(initial?.showInverse ?? false);
  const [configureOpen, setConfigureOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const configureButtonRef = useRef<HTMLButtonElement>(null);
  const viewButtonRef = useRef<HTMLButtonElement>(null);
  const [announcement, setAnnouncement] = useState(
    fromLink === 'invalid'
      ? 'De link bevat geen bruikbaar thema. Je ziet het thema van je vorige sessie.'
      : ''
  );
  const [importErrors, setImportErrors] = useState<string[]>([]);

  useEffect(() => {
    saveSession({ version: 1, config, mode, format, showInverse });
  }, [config, mode, format, showInverse]);

  // The heavy work (every group's shades, the preview) follows a deferred
  // copy of the config, so a slider stays smooth while it catches up.
  const deferredConfig = useDeferredValue(config);
  const groups = useMemo(
    () => groupViews(deferredConfig, mode),
    [deferredConfig, mode]
  );

  // The theme is in the address, so the link can be shared. Replaced, not
  // pushed: the back button leaves the configurator instead of undoing one
  // slider step at a time. Start's own config has no hash.
  const currentHashRef = useRef('');
  useEffect(() => {
    const hash = isStartConfig(deferredConfig)
      ? ''
      : `#${hashFor(deferredConfig)}`;
    currentHashRef.current = hash;
    if (window.location.hash === hash) return;
    const { pathname, search } = window.location;
    window.history.replaceState(null, '', `${pathname}${search}${hash}`);
  }, [deferredConfig]);

  // A link opened in the same tab only changes the hash.
  useEffect(() => {
    let timer: number | undefined;
    function say(message: string) {
      setAnnouncement('');
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setAnnouncement(message), 50);
    }
    function handleHashChange() {
      const next = configFromHash(window.location.hash);
      if (!next) return;
      if (next === 'invalid') {
        // The theme stays, and so does its own link.
        const { pathname, search } = window.location;
        window.history.replaceState(
          null,
          '',
          `${pathname}${search}${currentHashRef.current}`
        );
        say(
          'De link bevat geen bruikbaar thema. Het thema blijft zoals het was.'
        );
        return;
      }
      setConfig(next);
      say('Het thema uit de link staat klaar.');
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => {
      window.removeEventListener('hashchange', handleHashChange);
      window.clearTimeout(timer);
    };
  }, []);

  // On a small screen the drawers take (almost) the whole width: one at a
  // time. Opening one closes the other, and so does the screen getting
  // smaller while both are open.
  function toggleConfigure() {
    if (!configureOpen && !isLargeViewport()) setViewOpen(false);
    setConfigureOpen(!configureOpen);
  }

  function toggleView() {
    if (!viewOpen && !isLargeViewport()) setConfigureOpen(false);
    setViewOpen(!viewOpen);
  }

  useEffect(() => {
    const query = window.matchMedia?.(LARGE_VIEWPORT);
    if (!query) return;
    function handleChange(event: MediaQueryListEvent) {
      if (!event.matches) setViewOpen(false);
    }
    query.addEventListener('change', handleChange);
    return () => query.removeEventListener('change', handleChange);
  }, []);

  /** Says something through the live region, also when it is the same. */
  function announce(message: string) {
    setAnnouncement('');
    window.setTimeout(() => setAnnouncement(message), 50);
  }

  /**
   * Every change goes through here. A new base color, intensity or curve can
   * make a locked role fail its requirement; that lock is removed, so the
   * config stays valid, and the change is announced. Typography, viewport
   * or space that is back at Start's values leaves the config.
   */
  function update(change: (config: ThemeConfig) => ThemeConfig) {
    const { config: sanitized, dropped } = sanitizeLocks(change(config));
    const { config: settled, dropped: settings } = sanitizeSettings(sanitized);
    const next = withoutStartSettings(settled);
    setConfig(next);
    const messages = [
      ...(dropped.length
        ? [
            `Niet meer vastgezet: ${dropped
              .map(({ group, role }) => `${group} op ${role}`)
              .join(', ')}. De kleur haalt de eis daar niet meer.`,
          ]
        : []),
      ...(settings.length ? [`Terug naar Start: ${settings.join(', ')}.`] : []),
    ];
    if (messages.length) announce(messages.join(' '));
  }

  function handleIntensityChange(intensity: number) {
    update((prev) => ({ ...prev, colors: { ...prev.colors, intensity } }));
  }

  // Typography, viewport and space never touch the colors, so they need no
  // lock check. Their handlers are stable: the panels are memoized and skip
  // a render while only the colors change, such as with the intensity
  // slider.
  const handleTypographyChange = useCallback(
    (typography: TypographyConfig) =>
      setConfig((prev) => withoutStartSettings({ ...prev, typography })),
    []
  );
  const handleViewportChange = useCallback(
    (viewport: FluidViewport) =>
      setConfig((prev) => withoutStartSettings({ ...prev, viewport })),
    []
  );
  const handleSpaceChange = useCallback(
    (space: SpaceConfig) =>
      setConfig((prev) => withoutStartSettings({ ...prev, space })),
    []
  );
  const handleShapeChange = useCallback(
    (shape: ShapeConfig) =>
      setConfig((prev) => withoutStartSettings({ ...prev, shape })),
    []
  );
  const handleShadowChange = useCallback(
    (shadow: ShadowConfig) =>
      setConfig((prev) => withoutStartSettings({ ...prev, shadow })),
    []
  );
  // The focus panel only passes colors that reach their contrast.
  const handleFocusChange = useCallback(
    (focus: FocusConfig) =>
      setConfig((prev) => withoutStartSettings({ ...prev, focus })),
    []
  );
  const handleMotionChange = useCallback(
    (motion: MotionConfig) =>
      setConfig((prev) => withoutStartSettings({ ...prev, motion })),
    []
  );
  const handlePointerTargetChange = useCallback(
    (pointerTarget: number) =>
      setConfig((prev) => withoutStartSettings({ ...prev, pointerTarget })),
    []
  );

  // Only when the groups change: the shadow can be tinted by any of them.
  const groupNames = useMemo(
    () => Object.keys(deferredConfig.colors.groups),
    [deferredConfig.colors.groups]
  );
  // The focus colors are checked against the theme's neutral surfaces,
  // which only depend on the colors.
  const deferredColors = deferredConfig.colors;
  const surfaces = useMemo(
    () => focusSurfaces({ colors: deferredColors }),
    [deferredColors]
  );

  function handleGroupChange(name: string, group: ColorGroupConfig) {
    update((prev) =>
      withGroups(prev, { ...prev.colors.groups, [name]: group })
    );
  }

  /** Renames a group of your own; returns why not, or null when it worked. */
  function handleRename(name: string, newName: string): string | null {
    if (newName === name) return null;
    const problem = groupNameProblem(config, newName);
    if (problem) return problem;
    // Groups that follow it follow it under its new name, and so does a
    // shadow tinted by it.
    update((prev) =>
      withGroups(
        prev.shadow?.tint === name
          ? { ...prev, shadow: { ...prev.shadow, tint: newName } }
          : prev,
        Object.fromEntries(
          Object.entries(prev.colors.groups).map(([key, group]) => [
            key === name ? newName : key,
            'alias' in group && group.alias === name
              ? { alias: newName }
              : group,
          ])
        )
      )
    );
    announce(`Groep ${name} heet nu ${newName}`);
    return null;
  }

  function handleDelete(name: string) {
    update((prev) => {
      const removed = prev.colors.groups[name];
      // Groups that followed it keep their colors: they follow what it
      // followed, or take over its base color, locks and curves.
      const replacement: ColorGroupConfig =
        removed && 'alias' in removed
          ? { alias: removed.alias }
          : (followedSource(prev, name) ?? { base: '#6366f1' });
      const groups = Object.fromEntries(
        Object.entries(prev.colors.groups)
          .filter(([key]) => key !== name)
          .map(([key, group]) => [
            key,
            'alias' in group && group.alias === name
              ? structuredClone(replacement)
              : group,
          ])
      );
      return withGroups(prev, groups);
    });
    announce(`Groep ${name} verwijderd`);
  }

  function handleAddGroup() {
    const name = newGroupName(config);
    update((prev) =>
      withGroups(prev, { ...prev.colors.groups, [name]: { base: '#6366f1' } })
    );
    announce(`Groep ${name} toegevoegd onderaan de kleurgroepen`);
  }

  function handleCopy(value: string) {
    copyText(value)
      .then(() => announce(`Gekopieerd: ${value}`))
      .catch(() => announce('Kopiëren is niet gelukt'));
  }

  function handleReset() {
    clearSession();
    setConfig(defaultConfig());
    setImportErrors([]);
    announce('Alle instellingen staan weer op Start');
  }

  function handleNameChange(name: string) {
    setConfig((prev) =>
      name.trim() ? { ...prev, name } : without(prev, 'name')
    );
  }

  function handleCopyLink() {
    copyText(shareLink(config))
      .then(() => announce('De link naar dit thema is gekopieerd'))
      .catch(() => announce('Kopiëren is niet gelukt'));
  }

  function handleImport(file: File) {
    file
      .text()
      .then((text) => {
        const result = parseThemeConfig(text);
        if ('errors' in result) {
          setImportErrors(result.errors);
          return;
        }
        setImportErrors([]);
        update(() => result.config);
        announce(
          `${file.name} ingelezen${result.config.name ? `: ${result.config.name}` : ''}`
        );
      })
      .catch(() => setImportErrors(['Het bestand kon niet gelezen worden.']));
  }
  const settings = themeSettings(config);

  /** Every page of the "Configureren" drawer, by its id. */
  function resolvePage(page: PageId): PageSpec | null {
    const [section, ...rest] = page.split('/');
    const sub = rest.join('/');

    switch (section) {
      case 'color': {
        if (!sub) {
          return {
            title: 'Kleur',
            content: (
              <ColorPanel
                intensity={config.colors.intensity}
                // The groups follow the deferred config; one that was just
                // deleted is left out at once, so focus never lands on it.
                groups={groups.filter(
                  (group) => group.name in config.colors.groups
                )}
                format={format}
                showInverse={showInverse}
                onIntensityChange={handleIntensityChange}
                onFormatChange={setFormat}
                onShowInverseChange={setShowInverse}
                onAddGroup={handleAddGroup}
              />
            ),
          };
        }
        // Gone from the config: deleted, so the page is left.
        const name = page.slice(groupPage('').length);
        if (!(name in config.colors.groups)) return null;
        // The content follows the deferred config, like the rest of the
        // colors; right after a rename or an addition it may not have the
        // group yet.
        const group = groups.find((item) => item.name === name);
        const source = group && deferredConfig.colors.groups[group.name];
        if (!group || !source) return { title: name, content: null };
        return {
          title: group.name,
          content: (
            <GroupEditor
              group={group}
              source={source}
              intensity={config.colors.intensity}
              targets={aliasTargets(deferredConfig, group.name)}
              followed={followedSource(deferredConfig, group.name)}
              dependents={dependents(deferredConfig, group.name)}
              mode={mode}
              format={format}
              showInverse={showInverse}
              onGroupChange={handleGroupChange}
              onRename={handleRename}
              onDelete={handleDelete}
              onCopy={handleCopy}
            />
          ),
        };
      }
      case 'typography': {
        if (!sub) {
          return {
            title: 'Typografie',
            content: (
              <PageMenu
                label="Onderdelen van de typografie"
                items={TYPOGRAPHY_PARTS.map(({ part, label }) => ({
                  page: `typography/${part}`,
                  label,
                }))}
              />
            ),
          };
        }
        const part = TYPOGRAPHY_PARTS.find((item) => item.part === sub);
        if (!part) return null;
        return {
          title: part.label,
          content: (
            <TypographyPanel
              part={sub as TypographyPart}
              typography={settings.typography}
              viewport={settings.viewport}
              onTypographyChange={handleTypographyChange}
              onViewportChange={handleViewportChange}
            />
          ),
        };
      }
      case 'space': {
        if (sub && !(sub in CONCEPTS)) return null;
        const concept = sub ? (sub as SpaceConcept) : undefined;
        return {
          title: concept ? CONCEPTS[concept].label : 'Ruimte',
          content: (
            <SpacePanel
              concept={concept}
              space={settings.space}
              viewport={settings.viewport}
              onSpaceChange={handleSpaceChange}
            />
          ),
        };
      }
      case 'shape':
        return {
          title: 'Vorm',
          content: (
            <ShapePanel
              shape={settings.shape}
              onShapeChange={handleShapeChange}
            />
          ),
        };
      case 'shadow':
        return {
          title: 'Schaduw',
          content: (
            <ShadowPanel
              shadow={settings.shadow}
              groups={groupNames}
              onShadowChange={handleShadowChange}
            />
          ),
        };
      case 'interaction': {
        if (!sub) {
          return {
            title: 'Interactie',
            content: (
              <PageMenu
                label="Onderdelen van interactie"
                items={INTERACTION_PARTS.map(({ part, label }) => ({
                  page: `interaction/${part}`,
                  label,
                }))}
              />
            ),
          };
        }
        const part = INTERACTION_PARTS.find((item) => item.part === sub);
        if (!part) return null;
        return {
          title: part.label,
          content: (
            <InteractionPanel
              part={sub as InteractionPart}
              focus={settings.focus}
              surfaces={surfaces}
              motion={settings.motion}
              pointerTarget={settings.pointerTarget}
              onFocusChange={handleFocusChange}
              onMotionChange={handleMotionChange}
              onPointerTargetChange={handlePointerTargetChange}
            />
          ),
        };
      }
      case 'export':
        return {
          title: 'Exporteren',
          content: (
            <ExportSection
              config={config}
              fonts={fontInstructions(settings.typography)}
              link={() => shareLink(config)}
              onNameChange={handleNameChange}
            />
          ),
        };
      case 'import':
        return {
          title: 'Importeren',
          content: (
            <ImportSection
              onImport={handleImport}
              importErrors={importErrors}
            />
          ),
        };
      case 'share':
        return {
          title: 'Delen',
          content: <ShareSection onCopyLink={handleCopyLink} />,
        };
      case 'about':
        return {
          title: 'Over de Thema Configurator',
          content: <AboutSection />,
        };
      default:
        return null;
    }
  }

  return (
    <div
      className="tc-app dsn-density-dense"
      data-configure-open={configureOpen || undefined}
      data-view-open={viewOpen || undefined}
    >
      <header className="dsn-page-header tc-header">
        <div className="dsn-page-header__inner">
          <div className="dsn-page-header__start">
            <Button
              ref={configureButtonRef}
              variant="subtle"
              onClick={toggleConfigure}
            >
              Configureren
            </Button>
          </div>
          <div className="dsn-page-header__logo">
            <Heading level={1} appearance="heading-4" className="tc-title">
              <span className="tc-title__line">Thema</span>{' '}
              <span className="tc-title__line tc-title__line--second">
                Configurator
              </span>
            </Heading>
          </div>
          <div className="dsn-page-header__end">
            <Button ref={viewButtonRef} variant="subtle" onClick={toggleView}>
              Weergave
            </Button>
          </div>
        </div>
      </header>

      <main className="tc-main">
        <Heading level={2} className="dsn-visually-hidden">
          Voorbeeld
        </Heading>
        <Preview config={deferredConfig} view={view} />
      </main>

      <ConfigureDrawer
        isOpen={configureOpen}
        onClose={() => setConfigureOpen(false)}
        triggerRef={configureButtonRef}
        resolvePage={resolvePage}
        onReset={handleReset}
      />

      <Drawer
        isOpen={viewOpen}
        onClose={() => setViewOpen(false)}
        modal={false}
        side="right"
        triggerRef={viewButtonRef}
        className="tc-drawer"
      >
        <DrawerHeader>
          <DrawerHeading>Weergave</DrawerHeading>
        </DrawerHeader>
        <DrawerBody>
          <PreviewSettings view={view} onViewChange={setView} />
        </DrawerBody>
      </Drawer>

      <div role="status" className="dsn-visually-hidden">
        {announcement}
      </div>
    </div>
  );
}
