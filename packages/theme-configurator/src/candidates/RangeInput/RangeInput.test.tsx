import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RangeInput } from './RangeInput';

function renderRange(props: Partial<Parameters<typeof RangeInput>[0]> = {}) {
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

describe('RangeInput', () => {
  it('is een native schuifregelaar met het label als naam', () => {
    renderRange();
    const slider = screen.getByRole('slider', { name: 'Intensiteit' });
    expect(slider).toHaveAttribute('type', 'range');
    expect(slider).toHaveAttribute('min', '0.3');
    expect(slider).toHaveAttribute('max', '2');
    expect(slider).toHaveAttribute('step', '0.1');
    expect(slider).toHaveValue('1.2');
  });

  it('toont de waarde ernaast en geeft hem als aria-valuetext', () => {
    renderRange({
      formatValue: (value) => `${String(value).replace('.', ',')}×`,
    });
    const slider = screen.getByRole('slider');
    expect(slider).toHaveAttribute('aria-valuetext', '1,2×');
    const value = slider.parentElement?.querySelector(
      '.dsn-range-input__value'
    );
    expect(value).toHaveTextContent('1,2×');
    expect(value).toHaveAttribute('aria-hidden', 'true');
  });

  it('gebruikt standaard de Nederlandse notatie', () => {
    renderRange({ value: 0.35, step: 0.05 });
    expect(screen.getByRole('slider')).toHaveAttribute(
      'aria-valuetext',
      '0,35'
    );
  });

  it('geeft een getal door bij een wijziging', () => {
    const onChange = renderRange();
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1.5' } });
    expect(onChange).toHaveBeenCalledWith(1.5);
  });

  it('is met het toetsenbord te bedienen', async () => {
    const onChange = renderRange();
    await userEvent.tab();
    expect(screen.getByRole('slider')).toHaveFocus();
    // jsdom has no slider behavior for arrow keys; the browser provides it.
    fireEvent.change(screen.getByRole('slider'), { target: { value: '1.3' } });
    expect(onChange).toHaveBeenLastCalledWith(1.3);
  });

  it('schakelt uit', () => {
    renderRange({ disabled: true });
    expect(screen.getByRole('slider')).toBeDisabled();
  });
});
