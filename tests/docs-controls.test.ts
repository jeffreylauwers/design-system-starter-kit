import { readdirSync, readFileSync } from 'fs';
import path from 'path';
import { describe, expect, it } from 'vitest';

const storiesDir = path.resolve(__dirname, '../packages/storybook/src');

const docsPages = readdirSync(storiesDir)
  .filter((file) => file.endsWith('.docs.mdx'))
  .map((file) => ({
    file,
    source: readFileSync(path.join(storiesDir, file), 'utf8'),
  }))
  .filter(({ source }) => source.includes('<Controls'));

// <Controls of={X}> only changes the args of story X. If the preview above it
// renders another story, the controls do nothing visible on the docs page.
describe('Controls on docs pages', () => {
  it.each(docsPages.map(({ file, source }) => [file, source]))(
    '%s: Controls steer the story shown directly above them',
    (_file, source) => {
      const tags = [
        ...source.matchAll(/<(Story|Controls) of=\{\w+\.(\w+)\}/g),
      ].map((match) => ({ tag: match[1], story: match[2] }));

      tags.forEach((tag, index) => {
        if (tag.tag !== 'Controls') return;
        const previous = tags
          .slice(0, index)
          .reverse()
          .find((candidate) => candidate.tag === 'Story');
        expect(previous?.story).toBe(tag.story);
      });
    }
  );
});
