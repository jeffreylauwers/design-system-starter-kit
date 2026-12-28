import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormFieldLegend } from './FormFieldLegend';

describe('FormFieldLegend', () => {
  it('renders a <legend> element with children', () => {
    render(
      <fieldset>
        <FormFieldLegend>Interesses</FormFieldLegend>
      </fieldset>
    );
    const legend = screen.getByText('Interesses');
    expect(legend.tagName).toBe('LEGEND');
  });

  it('has the dsn-form-field-label class', () => {
    render(
      <fieldset>
        <FormFieldLegend>Interesses</FormFieldLegend>
      </fieldset>
    );
    expect(screen.getByText('Interesses')).toHaveClass('dsn-form-field-label');
  });

  it('names the fieldset', () => {
    render(
      <fieldset>
        <FormFieldLegend>Interesses</FormFieldLegend>
      </fieldset>
    );
    expect(
      screen.getByRole('group', { name: 'Interesses' })
    ).toBeInTheDocument();
  });

  it('renders the suffix inside the legend', () => {
    const { container } = render(
      <fieldset>
        <FormFieldLegend suffix="(niet verplicht)">Hobby's</FormFieldLegend>
      </fieldset>
    );
    const legend = container.querySelector('legend');
    const suffix = screen.getByText('(niet verplicht)');
    expect(suffix.tagName).toBe('SPAN');
    expect(suffix).toHaveClass('dsn-form-field-label-suffix');
    expect(legend).toContainElement(suffix);
  });

  it('separates the suffix with a space in the accessible name', () => {
    render(
      <fieldset>
        <FormFieldLegend suffix="(niet verplicht)">Interesses</FormFieldLegend>
      </fieldset>
    );
    expect(screen.getByRole('group')).toHaveAccessibleName(
      'Interesses (niet verplicht)'
    );
  });

  it('does not render a suffix element without suffix', () => {
    const { container } = render(
      <fieldset>
        <FormFieldLegend>Interesses</FormFieldLegend>
      </fieldset>
    );
    expect(
      container.querySelector('.dsn-form-field-label-suffix')
    ).not.toBeInTheDocument();
  });

  it('merges className with the base class', () => {
    render(
      <fieldset>
        <FormFieldLegend className="custom">Interesses</FormFieldLegend>
      </fieldset>
    );
    const legend = screen.getByText('Interesses');
    expect(legend).toHaveClass('dsn-form-field-label');
    expect(legend).toHaveClass('custom');
  });

  it('passes through other attributes', () => {
    render(
      <fieldset>
        <FormFieldLegend id="legend-id" data-testid="legend">
          Interesses
        </FormFieldLegend>
      </fieldset>
    );
    expect(screen.getByTestId('legend')).toHaveAttribute('id', 'legend-id');
  });

  it('forwards ref', () => {
    const ref = { current: null as HTMLLegendElement | null };
    render(
      <fieldset>
        <FormFieldLegend ref={ref}>Interesses</FormFieldLegend>
      </fieldset>
    );
    expect(ref.current).toBeInstanceOf(HTMLLegendElement);
  });
});
