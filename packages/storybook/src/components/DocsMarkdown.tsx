import { isValidElement, type ComponentProps, type ReactNode } from 'react';
import { AnchorMdx, Markdown, Source } from '@storybook/addon-docs/blocks';
import './DocsMarkdown.css';
import tokenDocs from '@dsn-starter-kit/design-tokens/token-docs.json';

/**
 * Markdown from a `.docs.md`, with the token tables generated from the
 * design tokens.
 *
 * You do not write a token table by hand, but as a marker:
 *
 *   <!-- tokens: checkbox-group -->
 *   <!-- tokens: --dsn-icon-size-sm --dsn-icon-size-md -->
 *
 * A word without `--` is a component: all tokens from
 * `design-tokens/src/tokens/components/{name}.json`. A word with `--` is a
 * single token, for base tokens a component uses. Names and descriptions come
 * from `token-docs.json`, which the token build writes. That way every name
 * and description exists in only one place: in the JSON.
 *
 * `scripts/check-token-docs.mjs` checks in CI that every marker points to
 * existing tokens.
 */

interface TokenDoc {
  name: string;
  description: string;
  component: string | null;
}

const tokens: TokenDoc[] = tokenDocs.tokens;
const byName = new Map(tokens.map((token) => [token.name, token]));

const MARKER = /^<!--\s*tokens:\s*(.*?)\s*-->$/gm;

function cell(text: string): string {
  return text.replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function tokensFor(item: string): TokenDoc[] {
  if (item.startsWith('--')) {
    const token = byName.get(item);
    return [
      token ?? {
        name: item,
        description: '⚠️ Onbekend token',
        component: null,
      },
    ];
  }
  const own = tokens.filter((token) => token.component === item);
  return own.length
    ? own
    : [
        {
          name: item,
          description: '⚠️ Onbekend component',
          component: null,
        },
      ];
}

export function tokenTable(spec: string): string {
  const rows = spec.split(/\s+/).filter(Boolean).flatMap(tokensFor);
  return [
    '| Token | Beschrijving |',
    '| ----- | ------------ |',
    ...rows.map(
      (token) => `| \`${token.name}\` | ${cell(token.description)} |`
    ),
  ].join('\n');
}

/**
 * Wide tables (long token names) scroll horizontally inside their own
 * wrapper, like the tables of `TokenTable`: inline code (token names) does
 * not wrap, and the table scrolls instead of squeezing. The wrapper is
 * focusable, so keyboard users can scroll too.
 */
function ScrollableTable(props: ComponentProps<'table'>) {
  return (
    <div
      role="region"
      aria-label="Tabel"
      tabIndex={0}
      className="docs-markdown-table"
    >
      <table {...props} />
    </div>
  );
}

const SOURCE_LANGUAGES = ['html', 'tsx', 'css', 'json', 'bash'] as const;
type SourceLanguage = (typeof SOURCE_LANGUAGES)[number] | 'text';

function sourceLanguage(className: unknown): SourceLanguage {
  const lang =
    typeof className === 'string'
      ? className.match(/(?:^|\s)lang(?:uage)?-(\S+)/)?.[1]
      : undefined;
  if (lang === 'jsx' || lang === 'ts' || lang === 'typescript') return 'tsx';
  return (SOURCE_LANGUAGES as readonly string[]).includes(lang ?? '')
    ? (lang as SourceLanguage)
    : 'text';
}

/**
 * A code block in the same dark style as `CodeTabs` below the component
 * preview: Storybook's `Source` block with syntax highlighting, scrolling and
 * a copy button. Can also be used on its own in MDX.
 */
export function DocsCode({
  code,
  language = 'text',
}: {
  code: string;
  language?: SourceLanguage;
}) {
  return (
    <div className="docs-markdown-code">
      <Source code={code.replace(/^\n|\n$/g, '')} language={language} dark />
    </div>
  );
}

/** Codeblokken in markdown (```html, ```tsx) renderen als `DocsCode`. */
function CodeBlock({ children }: { children?: ReactNode }) {
  if (!isValidElement<{ className?: string; children?: ReactNode }>(children)) {
    return <pre>{children}</pre>;
  }
  const { className, children: code } = children.props;
  return (
    <DocsCode code={String(code ?? '')} language={sourceLanguage(className)} />
  );
}

/**
 * Our `options` replace the `overrides` of Storybook's Markdown block, its
 * own link handling included. So `a` is passed again: without `AnchorMdx` a
 * link such as `?path=/docs/components-link--docs` stays a plain `<a>` inside
 * the preview iframe and does not open the page in Storybook.
 */
const markdownOptions = {
  overrides: {
    a: { component: AnchorMdx },
    table: { component: ScrollableTable },
    pre: { component: CodeBlock },
  },
};

export function DocsMarkdown({ children }: { children: string }) {
  return (
    <Markdown options={markdownOptions}>
      {children.replace(MARKER, (_match, spec: string) => tokenTable(spec))}
    </Markdown>
  );
}
