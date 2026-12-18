import { describe, expect, it } from 'vitest';
import { applyRules, findLeftovers, ruleRegExp } from './apply.ts';
import type { Rule } from './apply.ts';

const rename: Rule = { kind: 'class', from: 'dsn-old', to: 'dsn-new' };

describe('applyRules', () => {
  it('renames a whole class name in every layer', () => {
    const source = [
      '<div class="dsn-stack dsn-old">',
      '<div className="dsn-old">',
      '.dsn-old:hover { color: red; }',
      "el.classList.add('dsn-old');",
      "document.querySelector('.dsn-old > p');",
    ].join('\n');

    expect(applyRules(source, [rename]).output).toBe(
      [
        '<div class="dsn-stack dsn-new">',
        '<div className="dsn-new">',
        '.dsn-new:hover { color: red; }',
        "el.classList.add('dsn-new');",
        "document.querySelector('.dsn-new > p');",
      ].join('\n')
    );
  });

  it('leaves longer names that start or end with the name alone', () => {
    const source =
      'dsn-old__body dsn-old--info my-dsn-old dsn-older xdsn-old dsn-old_x';
    expect(applyRules(source, [rename]).output).toBe(source);
  });

  it('renames a custom property, also inside var()', () => {
    const token: Rule = {
      kind: 'token',
      from: '--dsn-old-color',
      to: '--dsn-new-color',
    };
    const { output } = applyRules(
      '.x { --dsn-old-color: red; color: var(--dsn-old-color); --dsn-old-color-hover: blue; }',
      [token]
    );
    expect(output).toBe(
      '.x { --dsn-new-color: red; color: var(--dsn-new-color); --dsn-old-color-hover: blue; }'
    );
  });

  it('reports each change with the line of the original source', () => {
    const { changes } = applyRules('a\ndsn-old\nb dsn-old', [rename]);
    expect(changes.map(({ line, match }) => ({ line, match }))).toEqual([
      { line: 2, match: 'dsn-old' },
      { line: 3, match: 'dsn-old' },
    ]);
  });

  it('applies rules in order, each on the previous output', () => {
    const { output } = applyRules('dsn-a', [
      { kind: 'class', from: 'dsn-a', to: 'dsn-b' },
      { kind: 'class', from: 'dsn-b', to: 'dsn-c' },
    ]);
    expect(output).toBe('dsn-c');
  });

  it('uses a RegExp rule as is', () => {
    const { output } = applyRules('start-light-x.css', [
      { kind: 'path', from: /(?<=-light-)x/g, to: 'y' },
    ]);
    expect(output).toBe('start-light-y.css');
  });

  it('refuses a RegExp rule without the g flag', () => {
    expect(() => ruleRegExp({ kind: 'path', from: /x/, to: 'y' })).toThrow(
      /g flag/
    );
  });

  it('returns the source unchanged when nothing matches', () => {
    expect(applyRules('nothing here', [rename])).toEqual({
      output: 'nothing here',
      changes: [],
    });
  });
});

describe('findLeftovers', () => {
  it('lists the lines that still match, trimmed', () => {
    expect(
      findLeftovers('ok\n  const c = `dsn-${x}-old`;\nok', [/-old/])
    ).toEqual([{ line: 2, text: 'const c = `dsn-${x}-old`;' }]);
  });
});
