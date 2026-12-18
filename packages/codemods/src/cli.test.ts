import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { main } from './cli.ts';
import { collectFiles } from './run.ts';

let dir: string;

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), 'dsn-codemods-'));
  mkdirSync(path.join(dir, 'src'));
  mkdirSync(path.join(dir, 'node_modules', 'pkg'), { recursive: true });
  writeFileSync(
    path.join(dir, 'src', 'page.html'),
    '<body class="dsn-density-fixed-space">\n'
  );
  writeFileSync(
    path.join(dir, 'src', 'theme.ts'),
    "const cls = 'dsn-density-' + 'fixed-space';\n"
  );
  writeFileSync(path.join(dir, 'src', 'logo.png'), 'dsn-density-fixed-space');
  writeFileSync(
    path.join(dir, 'node_modules', 'pkg', 'index.css'),
    '.dsn-density-fixed-space {}'
  );
});

afterEach(() => {
  rmSync(dir, { recursive: true, force: true });
});

function cli(...argv: string[]) {
  const out: string[] = [];
  const err: string[] = [];
  const code = main(argv, {
    cwd: dir,
    out: (text) => out.push(text),
    err: (text) => err.push(text),
  });
  return { code, out: out.join('\n'), err: err.join('\n') };
}

const read = (file: string) => readFileSync(path.join(dir, file), 'utf8');

describe('collectFiles', () => {
  it('skips node_modules and files without a known extension', () => {
    expect(collectFiles([dir]).map((file) => path.relative(dir, file))).toEqual(
      [path.join('src', 'page.html'), path.join('src', 'theme.ts')]
    );
  });

  it('takes a file that is named explicitly, whatever its extension', () => {
    const file = path.join(dir, 'src', 'logo.png');
    expect(collectFiles([file])).toEqual([file]);
  });
});

describe('dsn-codemods', () => {
  it('rewrites the files and reports each change and leftover', () => {
    const { code, out } = cli('v7/default-fixed-space', '.');

    expect(code).toBe(0);
    expect(read('src/page.html')).toBe('<body class="dsn-density-default">\n');
    expect(read('node_modules/pkg/index.css')).toBe(
      '.dsn-density-fixed-space {}'
    );
    expect(out).toContain(
      `${path.join('src', 'page.html')}:1  dsn-density-fixed-space -> dsn-density-default  (v7/default-fixed-space)`
    );
    expect(out).toContain(
      `${path.join('src', 'theme.ts')}:1  check by hand: const cls = 'dsn-density-' + 'fixed-space';`
    );
    expect(out).toContain('1 change in 1 of 2 files.');
    expect(out).toContain('1 line needs a manual check.');
    expect(out).toContain('Note: Space is now fluid');
  });

  it('writes nothing with --dry', () => {
    const { code, out } = cli('v7/default-fixed-space', 'src', '--dry');

    expect(code).toBe(0);
    expect(read('src/page.html')).toBe(
      '<body class="dsn-density-fixed-space">\n'
    );
    expect(out).toContain('(dry run, nothing written)');
  });

  it('runs every codemod of a major and passes options on', () => {
    const { code } = cli('v7', 'src', '--density', 'information-dense');

    expect(code).toBe(0);
    expect(read('src/page.html')).toBe('<body class="dsn-density-dense">\n');
  });

  it('prints no note when nothing matched', () => {
    writeFileSync(path.join(dir, 'src', 'theme.ts'), 'export {};\n');
    const { out } = cli('v7', path.join('src', 'theme.ts'), '--dry');
    expect(out).toContain('0 changes in 0 of 1 files');
    expect(out).not.toContain('Note:');
  });

  it('fails on an unknown codemod, a missing path or a bad option', () => {
    expect(cli('v99', 'src')).toMatchObject({
      code: 1,
      err: expect.stringContaining('Unknown codemod "v99"'),
    });
    expect(cli('v7')).toMatchObject({
      code: 1,
      err: expect.stringContaining('Give at least one file or directory'),
    });
    expect(cli('v7', 'src', '--density', 'huge')).toMatchObject({
      code: 1,
      err: expect.stringContaining('Invalid value "huge" for --density'),
    });
    expect(cli('v7', 'src', '--nope')).toMatchObject({ code: 1 });
  });

  it('lists the codemods with their options', () => {
    const { code, out } = cli('list');
    expect(code).toBe(0);
    expect(out).toContain('v7/default-fixed-space  (7.0.0)');
    expect(out).toContain('--density default | information-dense');
  });
});
