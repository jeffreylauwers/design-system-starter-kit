import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColorSwatch } from './ColorSwatch';

describe('ColorSwatch', () => {
  it('is a button named by name, value and action', () => {
    render(<ColorSwatch color="#0057b0" name="bg-default" value="#0057b0" />);
    const button = screen.getByRole('button', {
      name: 'bg-default: #0057b0, kopieer',
    });
    expect(button).toHaveClass('dsn-color-swatch');
    expect(button).toHaveAttribute('type', 'button');
  });

  it('passes the color on as a custom property', () => {
    render(<ColorSwatch color="oklch(0.5 0.1 250)" name="a" value="b" />);
    expect(
      screen
        .getByRole('button')
        .style.getPropertyValue('--dsn-color-swatch-color')
    ).toBe('oklch(0.5 0.1 250)');
  });

  it('shows enough contrast with an icon and a number, not only color', () => {
    render(
      <ColorSwatch
        color="#000"
        name="color-default"
        value="#000000"
        contrast={{ ratio: 4.623, required: 4.5 }}
      />
    );
    const button = screen.getByRole('button');
    const contrast = button.querySelector('.dsn-color-swatch__contrast');
    expect(contrast).not.toHaveClass('dsn-color-swatch__contrast--fail');
    expect(contrast?.querySelector('.dsn-icon')).toBeInTheDocument();
    expect(contrast).toHaveTextContent('4,62:1');
    expect(button).toHaveAccessibleName(
      'color-default: #000000, contrast 4,62:1, haalt 4,5:1, kopieer'
    );
  });

  it('marks too little contrast', () => {
    render(
      <ColorSwatch
        color="#777"
        name="border-default"
        value="#777777"
        contrast={{ ratio: 2.9, required: 3 }}
      />
    );
    const button = screen.getByRole('button');
    expect(button.querySelector('.dsn-color-swatch__contrast')).toHaveClass(
      'dsn-color-swatch__contrast--fail'
    );
    expect(button).toHaveAccessibleName(/haalt 3:1 niet/);
  });

  it('shows the APCA value next to the WCAG ratio', () => {
    render(
      <ColorSwatch
        color="#000"
        name="color-default"
        value="#000000"
        contrast={{ ratio: 4.623, required: 4.5, apca: -68.4 }}
      />
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAccessibleName(
      'color-default: #000000, contrast 4,62:1, haalt 4,5:1, APCA Lc 68, kopieer'
    );
    expect(button.querySelector('.dsn-color-swatch__apca')).toHaveTextContent(
      'Lc 68'
    );
  });

  it('shows a note and reads it out', () => {
    render(
      <ColorSwatch
        color="#000"
        name="color-subtle"
        value="#000000"
        note="gelijk aan color-default"
      />
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAccessibleName(
      'color-subtle: #000000, gelijk aan color-default, kopieer'
    );
    expect(button.querySelector('.dsn-color-swatch__note')).toHaveTextContent(
      'gelijk aan color-default'
    );
  });

  it('uses actionLabel at the end of the name', () => {
    render(
      <ColorSwatch color="#000" name="a" value="#000000" actionLabel="kies" />
    );
    expect(screen.getByRole('button')).toHaveAccessibleName('a: #000000, kies');
  });

  it('calls onClick, also with the keyboard', async () => {
    const onClick = vi.fn();
    render(
      <ColorSwatch color="#fff" name="a" value="#ffffff" onClick={onClick} />
    );
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('applies custom className', () => {
    render(<ColorSwatch color="#000" name="a" value="b" className="custom" />);
    const button = screen.getByRole('button');
    expect(button).toHaveClass('dsn-color-swatch');
    expect(button).toHaveClass('custom');
  });

  it('ignores size without compact', () => {
    render(<ColorSwatch color="#000" name="a" value="b" size="small" />);
    expect(screen.getByRole('button')).not.toHaveClass(
      'dsn-color-swatch--size-small'
    );
  });

  it('forwards ref to the button', () => {
    const ref = { current: null as HTMLElement | null };
    render(<ColorSwatch ref={ref} color="#000" name="a" value="b" />);
    expect(ref.current).toBeInstanceOf(HTMLButtonElement);
  });

  describe('compact', () => {
    it('is a decorative span with only the color area', () => {
      const { container } = render(<ColorSwatch color="#2f3a8c" compact />);
      const swatch = container.firstElementChild as HTMLElement;
      expect(swatch.tagName).toBe('SPAN');
      expect(swatch).toHaveClass(
        'dsn-color-swatch',
        'dsn-color-swatch--compact'
      );
      expect(swatch).toHaveAttribute('aria-hidden', 'true');
      expect(swatch).toBeEmptyDOMElement();
      expect(swatch.style.getPropertyValue('--dsn-color-swatch-color')).toBe(
        '#2f3a8c'
      );
    });

    it('is not a button and not focusable', () => {
      const { container } = render(<ColorSwatch color="#2f3a8c" compact />);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(container.firstElementChild).not.toHaveAttribute('type');
      expect(container.firstElementChild).not.toHaveAttribute('tabindex');
    });

    it('ignores name, value and contrast', () => {
      const { container } = render(
        <ColorSwatch
          color="#2f3a8c"
          compact
          name="color-default"
          value="#2f3a8c"
          contrast={{ ratio: 7.8, required: 4.5 }}
        />
      );
      expect(container).toHaveTextContent('');
    });

    it('is the default size unless size is small', () => {
      const { container, rerender } = render(
        <ColorSwatch color="#000" compact />
      );
      expect(container.firstElementChild).not.toHaveClass(
        'dsn-color-swatch--size-small'
      );
      rerender(<ColorSwatch color="#000" compact size="small" />);
      expect(container.firstElementChild).toHaveClass(
        'dsn-color-swatch--size-small'
      );
    });

    it('forwards ref to the span', () => {
      const ref = { current: null as HTMLElement | null };
      render(<ColorSwatch ref={ref} color="#000" compact />);
      expect(ref.current).toBeInstanceOf(HTMLSpanElement);
    });
  });
});
