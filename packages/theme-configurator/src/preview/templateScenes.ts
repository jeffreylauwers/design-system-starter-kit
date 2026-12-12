import { createElement, lazy } from 'react';
import type { ComponentType, ReactNode } from 'react';

// The scenes are the templates from Storybook itself, so the preview shows
// exactly the pages the design system documents. Every template story
// renders a whole page (Body included) and takes no args. A template is
// loaded when it is chosen: together they would double the bundle.

type StoryModule = Record<string, unknown>;

export interface Scene {
  /** The story's id in Storybook, such as `templates-homepage--default`. */
  id: string;
  label: string;
  /** Loads the template and renders the story; needs a Suspense boundary. */
  Component: ComponentType;
}

export interface SceneGroup {
  /** Shown as an optgroup; without a label the scenes stand on their own. */
  label?: string;
  scenes: Scene[];
}

/** Storybook's id of a story: `toId(title, storyNameFromExport(name))`. */
export function storyId(title: string, exportName: string): string {
  const sanitize = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const name = exportName
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .replace(/([a-z])([0-9])/gi, '$1 $2')
    .replace(/([0-9])([a-z])/gi, '$1 $2');
  return `${sanitize(title)}--${sanitize(name)}`;
}

/**
 * The scenes of one stories file. `title` is the title of its meta, so the
 * id is the one Storybook gives the story.
 */
function template(title: string, load: () => Promise<StoryModule>) {
  return (exportName: string, label: string): Scene => ({
    id: storyId(title, exportName),
    label,
    Component: lazy(async () => {
      const story = (await load())[exportName] as { render?: unknown };
      if (typeof story?.render !== 'function') {
        throw new Error(`Template story not found: ${title} ${exportName}`);
      }
      const render = story.render as () => ReactNode;
      return { default: () => render() };
    }),
  });
}

const kitchenSink = template(
  'Templates/KitchenSinkPage',
  () => import('../../../storybook/src/templates/KitchenSinkPage.stories')
);
const home = template(
  'Templates/HomePage',
  () => import('../../../storybook/src/templates/HomePage.stories')
);
const detail = template(
  'Templates/Detailpage',
  () => import('../../../storybook/src/templates/WithSidebarPage.stories')
);
const introduction = template(
  'Templates/Form flow/Introduction page',
  () => import('../../../storybook/src/templates/FormIntroductionPage.stories')
);
const step = template(
  'Templates/Form flow/Form step: Example',
  () => import('../../../storybook/src/templates/FormStepPage.stories')
);
const stepSimple = template(
  'Templates/Form flow/Form step: Simple details',
  () => import('../../../storybook/src/templates/FormStepSimplePage.stories')
);
const stepExtended = template(
  'Templates/Form flow/Form step: Extended details',
  () => import('../../../storybook/src/templates/FormStepExtendedPage.stories')
);
const stepUpload = template(
  'Templates/Form flow/Form step: Upload',
  () => import('../../../storybook/src/templates/FormStepUploadPage.stories')
);
const stepAllTypes = template(
  'Templates/Form flow/Form step: All form types',
  () => import('../../../storybook/src/templates/FormStepAllTypesPage.stories')
);
const stepEdit = template(
  'Templates/Form flow/Form step: Edit from review',
  () =>
    import('../../../storybook/src/templates/FormStepEditFromReviewPage.stories')
);
const review = template(
  'Templates/Form flow/Review page',
  () => import('../../../storybook/src/templates/FormReviewPage.stories')
);
const confirmation = template(
  'Templates/Form flow/Confirmation page',
  () => import('../../../storybook/src/templates/FormConfirmationPage.stories')
);

/**
 * The scenes in the order of the "Scène" select: the Kitchen Sink, then the
 * homepages, the detail pages and the form flow.
 */
export const SCENE_GROUPS: SceneGroup[] = [
  {
    scenes: [kitchenSink('Default', 'Kitchen Sink')],
  },
  {
    label: 'Homepage',
    scenes: [
      home('Default', 'Homepage'),
      home('FullWidth', 'Homepage: volle breedte'),
      home('Inverse', 'Homepage: inverse'),
      home(
        'CompactInverseFullWidth',
        'Homepage: compact, inverse, volle breedte'
      ),
    ],
  },
  {
    label: 'Detailpagina',
    scenes: [
      detail('Default', 'Met zijbalk'),
      detail('WithToc', 'Met zijbalk en inhoudsopgave'),
      detail('FullWidth', 'Volle breedte met zijbalk'),
      detail('FullWidthWithToc', 'Volle breedte met zijbalk en inhoudsopgave'),
      detail('FullWidthCenteredContent', 'Volle breedte, inhoud gecentreerd'),
      detail('Level2a', 'Niveau 2'),
      detail('Level3a', 'Niveau 3'),
      detail('Level4a', 'Niveau 4'),
    ],
  },
  {
    label: 'Formulier',
    scenes: [
      introduction('Example', 'Introductiepagina'),
      step('Example', 'Stap: voorbeeld'),
      step('WithProgress', 'Stap: met voortgang'),
      step('WithProgressBar', 'Stap: met voortgangsbalk'),
      step('WithSaveForLaterModal', 'Stap: met modal "Later verder"'),
      step('WithStopFormModal', 'Stap: met modal "Stoppen"'),
      stepSimple('Example', 'Stap: eenvoudige gegevens'),
      stepSimple('WithUpload', 'Stap: eenvoudige gegevens met upload'),
      stepExtended('Example', 'Stap: uitgebreide gegevens'),
      stepExtended('WithSingleError', 'Stap: met één fout'),
      stepExtended('WithMultipleErrors', 'Stap: met meerdere fouten'),
      stepUpload('Example', 'Stap: upload'),
      stepAllTypes('Example', 'Stap: alle soorten velden'),
      stepEdit('Example', 'Stap: wijzigen vanuit controle'),
      review('Example', 'Controlepagina'),
      confirmation('Example', 'Bevestigingspagina'),
    ],
  },
];

export const SCENES: Scene[] = SCENE_GROUPS.flatMap((group) => group.scenes);

export const DEFAULT_SCENE = SCENES[0].id;

/** The scene with this id; an unknown id gives the first scene. */
export function findScene(id: string): Scene {
  return SCENES.find((item) => item.id === id) ?? SCENES[0];
}

/** Renders the template story of a scene. */
export function renderScene({ Component }: Scene): ReactNode {
  return createElement(Component);
}
