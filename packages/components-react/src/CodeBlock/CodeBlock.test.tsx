import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CodeBlock } from './CodeBlock';

describe('CodeBlock', () => {
  it('renders the code inside <pre><code>', () => {
    const { container } = render(<CodeBlock>pnpm install</CodeBlock>);
    const pre = container.querySelector('pre');
    expect(pre).toHaveClass('dsn-code-block');
    expect(pre?.firstElementChild?.tagName).toBe('CODE');
    expect(pre).toHaveTextContent('pnpm install');
  });

  it('keeps whitespace and line breaks', () => {
    const code = 'a:\n  b: 1\n  c: 2';
    const { container } = render(<CodeBlock>{code}</CodeBlock>);
    expect(container.querySelector('code')?.textContent).toBe(code);
  });

  it('runs left to right by default', () => {
    const { container } = render(<CodeBlock>x</CodeBlock>);
    expect(container.querySelector('pre')).toHaveAttribute('dir', 'ltr');
  });

  it('accepts another dir', () => {
    const { container } = render(<CodeBlock dir="auto">x</CodeBlock>);
    expect(container.querySelector('pre')).toHaveAttribute('dir', 'auto');
  });

  it('is not focusable and has no role without a name', () => {
    const { container } = render(<CodeBlock>x</CodeBlock>);
    const pre = container.querySelector('pre');
    expect(pre).not.toHaveAttribute('tabindex');
    expect(pre).not.toHaveAttribute('role');
  });

  it('becomes a focusable region when named with aria-labelledby', () => {
    render(
      <>
        <span id="label">Installatie</span>
        <CodeBlock aria-labelledby="label">x</CodeBlock>
      </>
    );
    const region = screen.getByRole('region', { name: 'Installatie' });
    expect(region).toHaveAttribute('tabindex', '0');
    expect(region.tagName).toBe('PRE');
  });

  it('becomes a focusable region when named with aria-label', () => {
    render(<CodeBlock aria-label="Configuratie">x</CodeBlock>);
    expect(
      screen.getByRole('region', { name: 'Configuratie' })
    ).toHaveAttribute('tabindex', '0');
  });

  it('lets explicit attributes win over the defaults', () => {
    render(
      <CodeBlock aria-label="Code" tabIndex={-1}>
        x
      </CodeBlock>
    );
    expect(screen.getByRole('region')).toHaveAttribute('tabindex', '-1');
  });

  it('applies custom className', () => {
    const { container } = render(<CodeBlock className="custom">x</CodeBlock>);
    const pre = container.querySelector('pre');
    expect(pre).toHaveClass('dsn-code-block');
    expect(pre).toHaveClass('custom');
  });

  it('forwards ref', () => {
    const ref = { current: null as HTMLPreElement | null };
    render(<CodeBlock ref={ref}>x</CodeBlock>);
    expect(ref.current).toBeInstanceOf(HTMLPreElement);
  });

  it('spreads additional HTML attributes', () => {
    render(<CodeBlock data-testid="code">x</CodeBlock>);
    expect(screen.getByTestId('code')).toHaveAttribute('data-testid', 'code');
  });
});
