import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Container } from './Container';

describe('Container', () => {
  it('renders children', () => {
    render(<Container>Inhoud</Container>);
    expect(screen.getByText('Inhoud')).toBeInTheDocument();
  });

  it('renders as a <div> with the base class by default', () => {
    render(<Container>Inhoud</Container>);
    const el = screen.getByText('Inhoud');
    expect(el.tagName).toBe('DIV');
    expect(el).toHaveClass('dsn-container');
    expect(el).not.toHaveClass('dsn-container--elevated');
  });

  it.each(['section', 'article', 'aside'] as const)(
    'renders as <%s> when as="%s"',
    (as) => {
      render(<Container as={as}>Inhoud</Container>);
      const el = screen.getByText('Inhoud');
      expect(el.tagName).toBe(as.toUpperCase());
      expect(el).toHaveClass('dsn-container');
    }
  );

  it('applies the elevated modifier', () => {
    render(<Container elevated>Inhoud</Container>);
    const el = screen.getByText('Inhoud');
    expect(el).toHaveClass('dsn-container');
    expect(el).toHaveClass('dsn-container--elevated');
  });

  it('merges className with the base class', () => {
    render(<Container className="custom">Inhoud</Container>);
    const el = screen.getByText('Inhoud');
    expect(el).toHaveClass('dsn-container');
    expect(el).toHaveClass('custom');
  });

  it('passes through other attributes', () => {
    render(
      <Container as="section" id="intro" aria-labelledby="intro-title">
        <h2 id="intro-title">Sectietitel</h2>
      </Container>
    );
    const el = screen.getByRole('region', { name: 'Sectietitel' });
    expect(el).toHaveAttribute('id', 'intro');
  });

  it('forwards ref', () => {
    const ref = { current: null as HTMLElement | null };
    render(<Container ref={ref}>Inhoud</Container>);
    expect(ref.current).toBeInstanceOf(HTMLDivElement);
  });

  it('forwards ref for a semantic element', () => {
    const ref = { current: null as HTMLElement | null };
    render(
      <Container as="aside" ref={ref}>
        Inhoud
      </Container>
    );
    expect(ref.current?.tagName).toBe('ASIDE');
  });
});
