import { Suspense, useEffect, useRef, useState } from 'react';
import type { MouseEvent } from 'react';
import { FormField, Select, Stack } from '@dsn-starter-kit/components-react';
import type { ColorMode } from '@dsn-starter-kit/theme-engine';
import { RadioChoice } from '../panel/RadioChoice';
import type { ThemeConfig } from '../model/theme';
import { PreviewFrame } from './PreviewFrame';
import type { Density } from './previewStyles';
import { usePreviewDocument } from './usePreviewDocument';
import {
  DEFAULT_SCENE,
  SCENE_GROUPS,
  findScene,
  renderScene,
} from './templateScenes';

export type Viewport = '360' | '768' | '1280' | 'fit';

/**
 * The templates link to pages that do not exist in the frame. Following one
 * would replace the preview, so links to another page and form submits stay
 * put. Links within the page, such as the skip link, still work.
 */
function preventNavigation(event: MouseEvent) {
  const target = event.target as Element | null;
  const href = target?.closest?.('a[href]')?.getAttribute('href');
  if (href && !href.startsWith('#')) event.preventDefault();
}

/** Width and height of an element, kept up to date. */
function useSize<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const element = ref.current;
    if (!element || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return [ref, size] as const;
}

/** How the preview is shown: chosen in the "Weergave" drawer. */
export interface PreviewView {
  /** The id of a template story in Storybook. */
  scene: string;
  viewport: Viewport;
  density: Density;
  mode: ColorMode;
}

export const DEFAULT_VIEW: PreviewView = {
  scene: DEFAULT_SCENE,
  viewport: 'fit',
  density: 'default',
  mode: 'light',
};

export interface PreviewProps {
  config: ThemeConfig;
  view: PreviewView;
}

/**
 * The preview: a frame that shows a template from Storybook with the
 * configured theme. Only
 * the frame gets the theme; the configurator around it stays Start dark,
 * information-dense.
 */
export function Preview({ config, view }: PreviewProps) {
  const { scene, viewport, density, mode } = view;
  const [stageRef, stage] = useSize<HTMLDivElement>();

  const { styles, links } = usePreviewDocument(config, mode, density);
  const current = findScene(scene);

  // A viewport wider than the stage is shown scaled down, so the layout is
  // the one of that viewport, just smaller.
  const width = viewport === 'fit' ? stage.width : Number(viewport);
  const scale = width > stage.width && width > 0 ? stage.width / width : 1;

  return (
    <div ref={stageRef} className="tc-preview__stage">
      <div
        className="tc-preview__viewport"
        style={{
          inlineSize: width * scale || '100%',
          blockSize: stage.height || '100%',
        }}
      >
        <PreviewFrame
          title={`Voorbeeld van het thema: ${current.label}`}
          links={links}
          styles={styles}
          className="tc-preview__frame"
          style={{
            inlineSize: width || '100%',
            blockSize: stage.height ? stage.height / scale : '100%',
            transform: scale === 1 ? undefined : `scale(${scale})`,
          }}
        >
          <div
            key={current.id}
            style={{ display: 'contents' }}
            onClickCapture={preventNavigation}
            onSubmitCapture={(event) => event.preventDefault()}
          >
            <Suspense fallback={null}>{renderScene(current)}</Suspense>
          </div>
        </PreviewFrame>
      </div>
    </div>
  );
}

export interface PreviewSettingsProps {
  view: PreviewView;
  onViewChange: (view: PreviewView) => void;
}

/** The settings of the preview: scene, mode, viewport and density. */
export function PreviewSettings({ view, onViewChange }: PreviewSettingsProps) {
  function set<K extends keyof PreviewView>(key: K, value: PreviewView[K]) {
    onViewChange({ ...view, [key]: value });
  }

  return (
    <Stack space="xl">
      <FormField label="Scène" htmlFor="preview-scene">
        <Select
          id="preview-scene"
          value={view.scene}
          onChange={(event) => set('scene', event.target.value)}
        >
          {SCENE_GROUPS.map(({ label, scenes }) => {
            const options = scenes.map(({ id, label }) => (
              <option key={id} value={id}>
                {label}
              </option>
            ));
            return label ? (
              <optgroup key={label} label={label}>
                {options}
              </optgroup>
            ) : (
              options
            );
          })}
        </Select>
      </FormField>
      <RadioChoice<ColorMode>
        legend="Modus"
        options={[
          { value: 'light', label: 'Light' },
          { value: 'dark', label: 'Dark' },
        ]}
        value={view.mode}
        onChange={(mode) => set('mode', mode)}
      />
      <RadioChoice<Viewport>
        legend="Viewport"
        options={[
          { value: '360', label: '360' },
          { value: '768', label: '768' },
          { value: '1280', label: '1280' },
          { value: 'fit', label: 'Passend' },
        ]}
        value={view.viewport}
        onChange={(viewport) => set('viewport', viewport)}
      />
      <RadioChoice<Density>
        legend="Dichtheid"
        options={[
          { value: 'default', label: 'Standaard' },
          { value: 'information-dense', label: 'Compact' },
        ]}
        value={view.density}
        onChange={(density) => set('density', density)}
      />
    </Stack>
  );
}
