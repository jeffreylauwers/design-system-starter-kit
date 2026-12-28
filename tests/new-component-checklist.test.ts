// @vitest-environment node
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

/**
 * The steps for a new component are written down in four places, each in its
 * own form: a Definition of Done, a component spec, a contributor guide and
 * the instructions for Claude. The wording may differ, but a step that is
 * missing from one of them gets forgotten without anyone noticing (#330).
 *
 * To add a step: add it to STEPS and to all four documents.
 */

const ROOT = path.resolve(__dirname, '..');
const read = (file: string) => readFileSync(path.join(ROOT, file), 'utf-8');

const TEMPLATE = '.github/ISSUE_TEMPLATE/backlog-item.md';

/** What each document has to mention, as literal text. */
const STEPS = [
  'packages/components-html/package.json',
  'packages/components-react/src/index.ts',
  '.manifest.json',
  'pnpm --filter @dsn-starter-kit/components-html build:manifest',
  'packages/figma-sync/src/matrices/',
  'packages/figma-sync/README.md',
  '.stories.tsx',
  '.docs.mdx',
  '.docs.md',
  'packages/storybook/src/Introduction.mdx',
  'docs/03-components.md',
];

/** The checklist in each document: from one heading up to the next. */
const CHECKLISTS = [
  {
    file: TEMPLATE,
    from: '### Bij nieuw component',
    to: '### Kwaliteitscontrole',
  },
  {
    file: '.claude/commands/new-component-issue.md',
    from: '## Acceptatiecriteria',
    to: '## Notities / Open vragen',
  },
  {
    file: 'CONTRIBUTING.md',
    from: '## Checklist voor een nieuw component',
    to: '## Checklist voor je PR',
  },
  {
    file: 'CLAUDE.md',
    from: '## Nieuw component bouwen: checklist',
    to: '### Kwaliteitscontrole voor PR',
  },
];

/** The text between two headings; both have to be a line of their own. */
function section(file: string, from: string, to: string): string {
  const lines = read(file).split('\n');
  const start = lines.indexOf(from);
  const end = lines.indexOf(to, start + 1);
  if (start === -1) throw new Error(`Heading "${from}" not found in ${file}`);
  if (end === -1) throw new Error(`Heading "${to}" not found in ${file}`);
  return lines.slice(start, end).join('\n');
}

describe('new component checklist', () => {
  describe.each(CHECKLISTS)('$file', ({ file, from, to }) => {
    it.each(STEPS)('mentions %s', (step) => {
      expect(section(file, from, to)).toContain(step);
    });
  });

  it('new-issue reads the GitHub template and keeps no copy', () => {
    const skill = read('.claude/commands/new-issue.md');
    expect(skill).toContain(TEMPLATE);
    expect(skill).not.toContain('- [ ]');
  });

  it('points to files that exist', () => {
    const files = STEPS.filter((step) => /^(packages|docs)\//.test(step));
    expect(files.filter((file) => !existsSync(path.join(ROOT, file)))).toEqual(
      []
    );
  });
});
