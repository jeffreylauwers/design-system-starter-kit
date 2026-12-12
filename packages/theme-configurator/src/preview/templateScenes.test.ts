import { describe, expect, it } from 'vitest';
import { DEFAULT_SCENE, SCENE_GROUPS, SCENES, storyId } from './templateScenes';

const modules = import.meta.glob<{
  default: { title: string };
  [name: string]: unknown;
}>('../../../storybook/src/templates/*.stories.tsx');

/** Every story id in Storybook's templates. */
async function templateStoryIds() {
  const ids = new Set<string>();
  for (const load of Object.values(modules)) {
    const module = await load();
    for (const name of Object.keys(module)) {
      if (name !== 'default') ids.add(storyId(module.default.title, name));
    }
  }
  return ids;
}

describe('template scenes', () => {
  it('follow the order Kitchen Sink, homepage, detail page, form', () => {
    expect(DEFAULT_SCENE).toBe('templates-kitchensinkpage--default');
    expect(SCENE_GROUPS.map((group) => group.label)).toEqual([
      undefined,
      'Homepage',
      'Detailpagina',
      'Formulier',
    ]);
  });

  it('each scene is a story in Storybook, once', async () => {
    const ids = await templateStoryIds();
    const sceneIds = SCENES.map((scene) => scene.id);
    expect(new Set(sceneIds).size).toBe(sceneIds.length);
    for (const id of sceneIds) expect(ids).toContain(id);
  });

  it('gives the ids Storybook gives', () => {
    expect(storyId('Templates/HomePage', 'CompactInverseFullWidth')).toBe(
      'templates-homepage--compact-inverse-full-width'
    );
    expect(storyId('Templates/Form flow/Review page', 'Example')).toBe(
      'templates-form-flow-review-page--example'
    );
    expect(storyId('Templates/Detailpage', 'Level2a')).toBe(
      'templates-detailpage--level-2-a'
    );
  });
});
