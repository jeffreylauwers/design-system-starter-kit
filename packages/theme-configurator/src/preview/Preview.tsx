import { useEffect, useRef, useState } from 'react';
import {
  Body,
  FormField,
  PageBody,
  PageLayout,
  Select,
  Stack,
} from '@dsn-starter-kit/components-react';
import type { ColorMode } from '@dsn-starter-kit/theme-engine';
import { RadioChoice } from '../panel/RadioChoice';
import type { ThemeConfig } from '../model/theme';
import { PreviewFrame } from './PreviewFrame';
import type { Density } from './previewStyles';
import { usePreviewDocument } from './usePreviewDocument';
import { ArticleScene } from './scenes/ArticleScene';
import { ComponentsScene } from './scenes/ComponentsScene';
import { FormScene } from './scenes/FormScene';
import { PageScene } from './scenes/PageScene';
import { TypographyScene } from './scenes/TypographyScene';

export type Scene = 'components' | 'page' | 'form' | 'article' | 'typography';
export type Viewport = '360' | '768' | '1280' | 'fit';

export const SCENES: { value: Scene; label: string }[] = [
  { value: 'components', label: 'Componenten' },
  { value: 'page', label: 'Pagina' },
  { value: 'form', label: 'Formulier' },
  { value: 'article', label: 'Artikel' },
  { value: 'typography', label: 'Typografie' },
];

function SceneContent({ scene }: { scene: Scene }) {
  if (scene === 'page') return <PageScene />;
  const content = {
    components: <ComponentsScene />,
    form: <FormScene />,
    article: <ArticleScene />,
    typography: <TypographyScene />,
  }[scene];
  return (
    <PageLayout>
      <PageBody>
        <main
          style={{
            paddingBlock: 'var(--dsn-space-block-4xl)',
          }}
        >
          {content}
        </main>
      </PageBody>
    </PageLayout>
  );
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
  scene: Scene;
  viewport: Viewport;
  density: Density;
  mode: ColorMode;
}

export const DEFAULT_VIEW: PreviewView = {
  scene: 'components',
  viewport: 'fit',
  density: 'default',
  mode: 'light',
};

export interface PreviewProps {
  config: ThemeConfig;
  view: PreviewView;
}

/**
 * The preview: a frame that shows a scene with the configured theme. Only
 * the frame gets the theme; the configurator around it stays Start dark,
 * information-dense.
 */
export function Preview({ config, view }: PreviewProps) {
  const { scene, viewport, density, mode } = view;
  const [stageRef, stage] = useSize<HTMLDivElement>();

  const { styles, links } = usePreviewDocument(config, mode, density);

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
          title={`Voorbeeld van het thema: ${SCENES.find((item) => item.value === scene)?.label}`}
          links={links}
          styles={styles}
          className="tc-preview__frame"
          style={{
            inlineSize: width || '100%',
            blockSize: stage.height ? stage.height / scale : '100%',
            transform: scale === 1 ? undefined : `scale(${scale})`,
          }}
        >
          <Body>
            <SceneContent scene={scene} />
          </Body>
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
          onChange={(event) => set('scene', event.target.value as Scene)}
        >
          {SCENES.map(({ value, label }) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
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
