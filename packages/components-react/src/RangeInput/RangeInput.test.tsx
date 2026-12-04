import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RangeInput, type RangeInputProps } from './RangeInput';
import { FormField } from '../FormField';
import { decimalsOf, parseNumber, snapToStep } from './rangeValue';

function renderRange(props: Partial<RangeInputProps> = {}) {
  const onChange = vi.fn();
  render(
    <>
      <label htmlFor="intensity">Intensiteit</label>
      <RangeInput
        id="intensity"
        value={1.2}
        min={0.3}
        max={2}
        step={0.1}
        onChange={onChange}
        {...props}
      />
    </>
  );
  return onChange;
}

/** A controlled editable RangeInput in a FormField, as in a real form. */
function EditableRange({
  initial = 1.2,
  onChange,
  ...props
}: Partial<RangeInputProps> & { initial?: number }) {
  const [value, setValue] = React.useState(initial);
  return (
    <FormField
      label="Intensiteit"
      htmlFor="intensity-number"
      description="Tussen 0,3 en 2"
    >
      <RangeInput
        id="intensity"
        editable
        value={value}
        min={0.3}
        max={2}
        step={0.1}
        onChange={(next) => {
          setValue(next);
          onChange?.(next);
        }}
        {...props}
      />
    </FormField>
  );
}

describe('RangeInput', () => {
  it('is a native slider named by its label', () => {
    renderRange();
    const slider = screen.getByRole('slider', { name: 'Intensiteit' });
    expect(slider).toHaveAttribute('type', 'range');
    expect(slider).toHaveAttribute('min', '0.3');
    expect(slider).toHaveAttribute('max', '2');
    expect(slider).toHaveAttribute('step', '0.1');
    expect(slider).toHaveValue('1.2');
  });

  it('shows the value next to it and gives it as aria-valuetext', () => {
    renderRange({ formatValue: (value) => `${value}×`.replace('.', ',') });
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-valuetext', '1,2×');
    const value = slider.parentElement?.querySelector(
      '.dsn-range-input__value'
    );
    expect(value).toHaveTextContent('1,2×');
    expect(value).toHaveAttribute('aria-hidden', 'true');
  });

  it('uses Dutch notation by default', () => {
    renderRange({ value: 0.35, step: 0.05 });
    expect(screen.getByRole('slider')).toHaveAttribute(
      'aria-valuetext',
      '0,35'
    );
  });

  it('passes a number on change', () => {
    const onChange = renderRange();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1.5' } });
    expect(onChange).toHaveBeenCalledWith(1.5);
  });

  it('can be reached with the keyboard', async () => {
    renderRange();
    await userEvent.tab();
    expect(screen.getByRole('slider')).toHaveFocus();
  });

  it('can be disabled', () => {
    renderRange({ disabled: true });
    expect(screen.getByRole('slider')).toBeDisabled();
  });

  it('forwards the ref to the slider', () => {
    const ref = React.createRef<HTMLInputElement>();
    render(
      <RangeInput
        ref={ref}
        id="r"
        value={1}
        min={0}
        max={2}
        step={1}
        onChange={() => {}}
      />
    );
    expect(ref.current).toBe(screen.getByRole('slider'));
  });

  it('gets the description from FormField', () => {
    render(
      <FormField label="Intensiteit" htmlFor="intensity" description="Uitleg">
        <RangeInput
          id="intensity"
          value={1}
          min={0}
          max={2}
          step={1}
          onChange={() => {}}
        />
      </FormField>
    );
    expect(screen.getByRole('slider')).toHaveAccessibleDescription('Uitleg');
  });

  describe('editable', () => {
    it('shows a number field instead of the visible value', () => {
      const { container } = render(<EditableRange />);
      expect(
        container.querySelector('.dsn-range-input--editable')
      ).not.toBeNull();
      expect(container.querySelector('.dsn-range-input__value')).toBeNull();
      const field = screen.getByRole('textbox');
      expect(field).toHaveAttribute('id', 'intensity-number');
      expect(field).toHaveClass(
        'dsn-text-input',
        'dsn-text-input--inline-size-sm',
        'dsn-range-input__number'
      );
      expect(field).toHaveValue('1,2');
      expect(field).toHaveAttribute('inputmode', 'decimal');
    });

    it('names both inputs with the one label, without aria-label', () => {
      render(<EditableRange />);
      const slider = screen.getByRole('slider', { name: 'Intensiteit' });
      const field = screen.getByRole('textbox', { name: 'Intensiteit' });
      expect(slider).not.toHaveAttribute('aria-label');
      expect(field).not.toHaveAttribute('aria-label');
      expect(slider).toHaveAttribute('aria-labelledby', 'intensity-label');
    });

    it('also works when the label points at the slider', () => {
      render(
        <FormField label="Intensiteit" htmlFor="intensity">
          <RangeInput
            id="intensity"
            editable
            value={1}
            min={0}
            max={2}
            step={1}
            onChange={() => {}}
          />
        </FormField>
      );
      expect(
        screen.getByRole('textbox', { name: 'Intensiteit' })
      ).toBeInTheDocument();
    });

    it('describes both inputs with the FormField description', () => {
      render(<EditableRange />);
      expect(screen.getByRole('slider')).toHaveAccessibleDescription(
        'Tussen 0,3 en 2'
      );
      expect(screen.getByRole('textbox')).toHaveAccessibleDescription(
        'Tussen 0,3 en 2'
      );
    });

    it('keeps the slider in the tab order, before the field', async () => {
      render(<EditableRange />);
      await userEvent.tab();
      expect(screen.getByRole('slider')).toHaveFocus();
      await userEvent.tab();
      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('updates the field when the slider moves', () => {
      render(<EditableRange />);
      fireEvent.change(screen.getByRole('slider'), {
        target: { value: '1.5' },
      });
      expect(screen.getByRole('textbox')).toHaveValue('1,5');
    });

    it('moves the slider along while typing a complete number', async () => {
      const onChange = vi.fn();
      render(<EditableRange onChange={onChange} />);
      const field = screen.getByRole('textbox');
      await userEvent.clear(field);
      await userEvent.type(field, '1,7');
      expect(onChange).toHaveBeenLastCalledWith(1.7);
      expect(screen.getByRole('slider')).toHaveValue('1.7');
    });

    it('does not change the value for a half-typed number', () => {
      const onChange = vi.fn();
      render(<EditableRange onChange={onChange} />);
      const field = screen.getByRole('textbox');
      fireEvent.change(field, { target: { value: '1,' } });
      expect(onChange).not.toHaveBeenCalled();
      expect(field).toHaveValue('1,');
    });

    it('clamps to the maximum on blur', async () => {
      const onChange = vi.fn();
      render(<EditableRange onChange={onChange} />);
      const field = screen.getByRole('textbox');
      fireEvent.change(field, { target: { value: '5' } });
      expect(onChange).not.toHaveBeenCalled();
      fireEvent.blur(field);
      expect(onChange).toHaveBeenLastCalledWith(2);
      expect(field).toHaveValue('2');
    });

    it('clamps to the minimum and rounds to the step on Enter', () => {
      const onChange = vi.fn();
      render(<EditableRange onChange={onChange} />);
      const field = screen.getByRole('textbox');
      fireEvent.change(field, { target: { value: '0,1' } });
      fireEvent.keyDown(field, { key: 'Enter' });
      expect(onChange).toHaveBeenLastCalledWith(0.3);
      expect(field).toHaveValue('0,3');

      fireEvent.change(field, { target: { value: '1,26' } });
      fireEvent.keyDown(field, { key: 'Enter' });
      expect(field).toHaveValue('1,3');
    });

    it('puts the value back when the field is left with no number', () => {
      const onChange = vi.fn();
      render(<EditableRange onChange={onChange} />);
      const field = screen.getByRole('textbox');
      fireEvent.change(field, { target: { value: '' } });
      fireEvent.blur(field);
      expect(onChange).not.toHaveBeenCalled();
      expect(field).toHaveValue('1,2');
    });

    it('accepts negative numbers and offers a keyboard with a minus sign', () => {
      const onChange = vi.fn();
      render(
        <EditableRange
          initial={0}
          min={-30}
          max={30}
          step={1}
          onChange={onChange}
        />
      );
      const field = screen.getByRole('textbox');
      expect(field).toHaveAttribute('inputmode', 'text');
      expect(field).not.toHaveAttribute('pattern');
      fireEvent.change(field, { target: { value: '-20' } });
      expect(onChange).toHaveBeenLastCalledWith(-20);
    });

    it('uses only formatValue for aria-valuetext, the field shows the number', () => {
      render(<EditableRange formatValue={(value) => `${value}×`} />);
      expect(screen.getByRole('slider')).toHaveAttribute(
        'aria-valuetext',
        '1.2×'
      );
      expect(screen.getByRole('textbox')).toHaveValue('1,2');
    });

    it('disables both inputs', () => {
      render(<EditableRange disabled />);
      expect(screen.getByRole('slider')).toBeDisabled();
      expect(screen.getByRole('textbox')).toBeDisabled();
    });
  });
});

describe('rangeValue', () => {
  it('counts decimals', () => {
    expect(decimalsOf(1)).toBe(0);
    expect(decimalsOf(0.05)).toBe(2);
    expect(decimalsOf(1e-7)).toBe(7);
  });

  it('parses Dutch and English decimals, and nothing half-typed', () => {
    expect(parseNumber('1,5')).toBe(1.5);
    expect(parseNumber('1.5')).toBe(1.5);
    expect(parseNumber(' -20 ')).toBe(-20);
    expect(parseNumber('−20')).toBe(-20);
    for (const text of ['', '-', '1,', ',5', '1,2,3', 'abc', '1e3']) {
      expect(parseNumber(text)).toBeNull();
    }
  });

  it('snaps to the step within the range, like the browser', () => {
    expect(snapToStep(0.36, 0.3, 2, 0.1)).toBe(0.4);
    expect(snapToStep(0.1 + 0.2, 0, 1, 0.1)).toBe(0.3);
    expect(snapToStep(-5, 0, 10, 1)).toBe(0);
    // 10 is not on a step of 3 from 0: the highest step below it is.
    expect(snapToStep(11, 0, 10, 3)).toBe(9);
  });
});
