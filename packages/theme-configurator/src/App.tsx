import {
  useCallback,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Heading, Stack } from '@dsn-starter-kit/components-react';
import { focusSurfaces } from '@dsn-starter-kit/theme-engine';
import type {
  ColorGroupConfig,
  FluidViewport,
  FocusConfig,
  MotionConfig,
  ShadowConfig,
  ShapeConfig,
  SpaceConfig,
  TypographyConfig,
} from '@dsn-starter-kit/theme-engine';
import { SegmentedControl } from './candidates/SegmentedControl/SegmentedControl';
import { Tabs } from './candidates/Tabs/Tabs';
import { exportGeneric, downloadJson } from './engine/export';
import { fontInstructions } from './model/fonts';
import {
  themeSettings,
  defaultConfig,
  exportTheme,
  groupNameProblem,
  groupViews,
  sanitizeLocks,
  sanitizeSettings,
  withoutStartSettings,
} from './model/theme';
import type { ThemeConfig } from './model/theme';
import { clearSession, loadSession, saveSession } from './model/storage';
import { AboutSection } from './panel/AboutSection';
import { ColorPanel } from './panel/ColorPanel';
import type { DisplayFormat } from './panel/GroupEditor';
import { ExportSection } from './panel/ExportSection';
import { InteractionPanel } from './panel/InteractionPanel';
import { ShadowPanel } from './panel/ShadowPanel';
import { ShapePanel } from './panel/ShapePanel';
import { SpacePanel } from './panel/SpacePanel';
import { TypographyPanel } from './panel/TypographyPanel';
import { copyText } from './panel/copy';
import { ComponentStrip } from './preview/ComponentStrip';
import { Preview } from './preview/Preview';
import type { ColorMode } from './types';
import './App.css';

type Groups = ThemeConfig['colors']['groups'];
type View = 'settings' | 'preview';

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

/**
 * The theme configurator: settings on the left, the preview on the right;
 * on a small screen one of the two, with a switch at the top. The
 * configurator itself is always Start dark (see main.tsx); only the preview
 * shows the theme being configured.
 */
export function App() {
  // The last session, or Start. Read once, on the first render.
  const [initial] = useState(loadSession);
  const [config, setConfig] = useState<ThemeConfig>(
    () => initial?.config ?? defaultConfig()
  );
  const [mode, setMode] = useState<ColorMode>(initial?.mode ?? 'light');
  const [format, setFormat] = useState<DisplayFormat>(initial?.format ?? 'hex');
  const [showInverse, setShowInverse] = useState(initial?.showInverse ?? false);
  const [view, setView] = useState<View>('settings');
  const [tab, setTab] = useState('color');
  const [announcement, setAnnouncement] = useState('');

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
    const removed = config.colors.groups[name];
    // Groups that followed it keep its colors, as a base color of their own.
    const base = removed && 'base' in removed ? removed.base : '#6366f1';
    update((prev) => {
      const groups = Object.fromEntries(
        Object.entries(prev.colors.groups)
          .filter(([key]) => key !== name)
          .map(([key, group]) => [
            key,
            'alias' in group && group.alias === name ? { base } : group,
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
    announce('Alle instellingen staan weer op Start');
  }

  const files = () => exportTheme(config);
  const settings = themeSettings(config);
  // A few components with the theme, above the shape and shadow settings;
  // only rendered on the tab that shows it.
  const strip = (
    <ComponentStrip
      config={deferredConfig}
      mode={mode}
      title={`Componenten met het thema, ${mode} mode`}
    />
  );

  return (
    <div className="tc-app" data-view={view}>
      <header className="tc-header">
        <Heading level={1} appearance="heading-4">
          Theme configurator
        </Heading>
        <SegmentedControl<View>
          className="tc-view-switch"
          legend="Weergave"
          hideLegend
          options={[
            { value: 'settings', label: 'Instellen' },
            { value: 'preview', label: 'Voorbeeld' },
          ]}
          value={view}
          onChange={setView}
        />
      </header>

      <main className="tc-main">
        <section className="tc-panel" aria-labelledby="panel-heading">
          <Heading level={2} id="panel-heading" className="dsn-visually-hidden">
            Instellen
          </Heading>
          <div className="tc-panel__content">
            <Tabs
              label="Onderdelen van het thema"
              selectedId={tab}
              onSelect={setTab}
              tabs={[
                {
                  id: 'color',
                  label: 'Kleur',
                  content: (
                    <ColorPanel
                      config={deferredConfig}
                      intensity={config.colors.intensity}
                      groups={groups}
                      mode={mode}
                      format={format}
                      showInverse={showInverse}
                      onIntensityChange={handleIntensityChange}
                      onFormatChange={setFormat}
                      onShowInverseChange={setShowInverse}
                      onGroupChange={handleGroupChange}
                      onRename={handleRename}
                      onDelete={handleDelete}
                      onAddGroup={handleAddGroup}
                      onCopy={handleCopy}
                    />
                  ),
                },
                {
                  id: 'typography',
                  label: 'Typografie',
                  content: (
                    <TypographyPanel
                      typography={settings.typography}
                      viewport={settings.viewport}
                      onTypographyChange={handleTypographyChange}
                      onViewportChange={handleViewportChange}
                    />
                  ),
                },
                {
                  id: 'space',
                  label: 'Ruimte',
                  content: (
                    <SpacePanel
                      space={settings.space}
                      viewport={settings.viewport}
                      onSpaceChange={handleSpaceChange}
                    />
                  ),
                },
                {
                  id: 'shape',
                  label: 'Vorm',
                  content: (
                    <Stack space="3xl">
                      {tab === 'shape' && strip}
                      <ShapePanel
                        shape={settings.shape}
                        onShapeChange={handleShapeChange}
                      />
                    </Stack>
                  ),
                },
                {
                  id: 'shadow',
                  label: 'Schaduw',
                  content: (
                    <Stack space="3xl">
                      {tab === 'shadow' && strip}
                      <ShadowPanel
                        shadow={settings.shadow}
                        groups={groupNames}
                        onShadowChange={handleShadowChange}
                      />
                    </Stack>
                  ),
                },
                {
                  id: 'interaction',
                  label: 'Interactie',
                  content: (
                    <InteractionPanel
                      focus={settings.focus}
                      surfaces={surfaces}
                      motion={settings.motion}
                      pointerTarget={settings.pointerTarget}
                      onFocusChange={handleFocusChange}
                      onMotionChange={handleMotionChange}
                      onPointerTargetChange={handlePointerTargetChange}
                    />
                  ),
                },
              ]}
            />
            <ExportSection
              fonts={fontInstructions(settings.typography)}
              onExportBase={() =>
                downloadJson(files()['base.json'], 'base.json')
              }
              onExportConfig={() =>
                downloadJson(files()['theme.config.json'], 'theme.config.json')
              }
              onExportColors={(exportMode) => {
                const file = `colors-${exportMode}.json` as const;
                downloadJson(files()[file], file);
              }}
              onExportGeneric={() =>
                downloadJson(exportGeneric(groups), 'colors.json')
              }
              onReset={handleReset}
            />
            <AboutSection />
          </div>
        </section>

        <section className="tc-preview" aria-labelledby="preview-heading">
          <Heading
            level={2}
            id="preview-heading"
            className="dsn-visually-hidden"
          >
            Voorbeeld
          </Heading>
          <Preview config={deferredConfig} mode={mode} onModeChange={setMode} />
        </section>
      </main>

      <div role="status" className="dsn-visually-hidden">
        {announcement}
      </div>
    </div>
  );
}
