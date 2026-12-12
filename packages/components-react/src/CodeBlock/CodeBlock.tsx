import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './CodeBlock.css';

export interface CodeBlockProps extends React.HTMLAttributes<HTMLPreElement> {
  /**
   * Extra CSS-klassen op het blok.
   */
  className?: string;

  /**
   * De code. Witruimte en regeleinden blijven zoals ze zijn.
   */
  children?: React.ReactNode;
}

/**
 * A block of preformatted code in a monospace font. Long lines do not wrap:
 * the block scrolls horizontally.
 *
 * Code always runs left to right, so `dir` defaults to `ltr`, also on a page
 * in a right-to-left language.
 *
 * Give the block a name (`aria-labelledby` or `aria-label`) when the code can
 * be wider than its container. The block then becomes a focusable region
 * (`tabIndex={0}`, `role="region"`), so keyboard users can scroll it
 * (WCAG 2.1.1). Without a name it stays a plain `<pre>`, without an extra tab
 * stop.
 *
 * @example
 * ```tsx
 * // Basic usage
 * <CodeBlock>{`pnpm add @fontsource/fira-sans`}</CodeBlock>
 *
 * // Scrollable block with a name
 * <CodeBlock aria-labelledby="code-fonts-label">{code}</CodeBlock>
 * ```
 */
export const CodeBlock = React.forwardRef<HTMLPreElement, CodeBlockProps>(
  ({ dir = 'ltr', className, children, ...props }, ref) => {
    const named = Boolean(props['aria-labelledby'] || props['aria-label']);

    return (
      <pre
        ref={ref}
        dir={dir}
        className={classNames('dsn-code-block', className)}
        {...(named ? { tabIndex: 0, role: 'region' } : {})}
        {...props}
      >
        <code>{children}</code>
      </pre>
    );
  }
);

CodeBlock.displayName = 'CodeBlock';
