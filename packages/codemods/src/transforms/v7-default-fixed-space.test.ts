import { describe, expect, it } from 'vitest';
import { applyRules, findLeftovers } from '../apply.ts';
import { resolveOptions } from '../transform.ts';
import { v7DefaultFixedSpace } from './v7-default-fixed-space.ts';

function run(source: string, density?: string): string {
  const options = resolveOptions(v7DefaultFixedSpace, { density });
  return applyRules(source, v7DefaultFixedSpace.rules(options)).output;
}

/** Before/after pairs. Each case is the code a consumer of 6.x could have. */
const cases: {
  name: string;
  before: string;
  default: string;
  dense: string;
}[] = [
  {
    name: 'HTML: the class on a container',
    before: `<main class="dsn-theme-start dsn-density-fixed-space">
  <div class="dsn-stack dsn-stack--space-md">…</div>
</main>`,
    default: `<main class="dsn-theme-start dsn-density-default">
  <div class="dsn-stack dsn-stack--space-md">…</div>
</main>`,
    dense: `<main class="dsn-theme-start dsn-density-dense">
  <div class="dsn-stack dsn-stack--space-md">…</div>
</main>`,
  },
  {
    name: 'React: className and the scoped import',
    before: `import '@dsn-starter-kit/design-tokens/css/scoped/start-light';
import '@dsn-starter-kit/design-tokens/css/scoped/density-default-fixed-space';

export function Layout({ children }) {
  return <div className="dsn-theme-start dsn-density-fixed-space">{children}</div>;
}`,
    default: `import '@dsn-starter-kit/design-tokens/css/scoped/start-light';
import '@dsn-starter-kit/design-tokens/css/scoped/density-default';

export function Layout({ children }) {
  return <div className="dsn-theme-start dsn-density-default">{children}</div>;
}`,
    dense: `import '@dsn-starter-kit/design-tokens/css/scoped/start-light';
import '@dsn-starter-kit/design-tokens/css/scoped/density-information-dense';

export function Layout({ children }) {
  return <div className="dsn-theme-start dsn-density-dense">{children}</div>;
}`,
  },
  {
    name: 'CSS: a selector and an @import of a full configuration',
    before: `@import '@dsn-starter-kit/design-tokens/dist/css/start-light-default-fixed-space.css';
@import '@dsn-starter-kit/design-tokens/dist/css/scoped/density-default-fixed-space.css';

.app.dsn-density-fixed-space .sidebar { inline-size: 20rem; }`,
    default: `@import '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css';
@import '@dsn-starter-kit/design-tokens/dist/css/scoped/density-default.css';

.app.dsn-density-default .sidebar { inline-size: 20rem; }`,
    dense: `@import '@dsn-starter-kit/design-tokens/dist/css/start-light-information-dense.css';
@import '@dsn-starter-kit/design-tokens/dist/css/scoped/density-information-dense.css';

.app.dsn-density-dense .sidebar { inline-size: 20rem; }`,
  },
  {
    name: 'JavaScript: a configuration name and a class toggle',
    before: `const configs = ['start-light-default', 'start-dark-default-fixed-space', 'my-theme-dark-default-fixed-space'];
root.classList.toggle('dsn-density-fixed-space', compact);`,
    default: `const configs = ['start-light-default', 'start-dark-default', 'my-theme-dark-default'];
root.classList.toggle('dsn-density-default', compact);`,
    dense: `const configs = ['start-light-default', 'start-dark-information-dense', 'my-theme-dark-information-dense'];
root.classList.toggle('dsn-density-dense', compact);`,
  },
];

describe('v7/default-fixed-space', () => {
  for (const testCase of cases) {
    it(`${testCase.name} (--density default)`, () => {
      expect(run(testCase.before)).toBe(testCase.default);
    });

    it(`${testCase.name} (--density information-dense)`, () => {
      expect(run(testCase.before, 'information-dense')).toBe(testCase.dense);
    });

    it(`${testCase.name}: running twice changes nothing`, () => {
      expect(run(testCase.default)).toBe(testCase.default);
      expect(run(testCase.dense, 'information-dense')).toBe(testCase.dense);
    });
  }

  it('leaves names that only look alike alone', () => {
    const source = `.dsn-density-fixed-space-legacy {}
.my-dsn-density-fixed-space {}
const type = 'default-fixed-spacer';`;
    expect(run(source)).toBe(source);
  });

  it('reports a class it cannot rewrite as a leftover', () => {
    const output = run(
      "const cls = `dsn-density-${dense ? 'dense' : 'fixed-space'}`;"
    );
    expect(findLeftovers(output, v7DefaultFixedSpace.leftovers ?? [])).toEqual([
      { line: 1, text: output },
    ]);
  });

  it('refuses an unknown density', () => {
    expect(() => run('', 'fixed-space')).toThrow(/Invalid value "fixed-space"/);
  });

  it('explains what changes for each density', () => {
    expect(v7DefaultFixedSpace.notes?.({ density: 'default' })).toEqual([
      expect.stringContaining('Space is now fluid'),
    ]);
    expect(
      v7DefaultFixedSpace.notes?.({ density: 'information-dense' })
    ).toEqual([expect.stringContaining('Font sizes are now fixed')]);
  });
});
