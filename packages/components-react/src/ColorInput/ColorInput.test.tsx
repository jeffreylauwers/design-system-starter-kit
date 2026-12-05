import { createRef } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ColorInput, type ColorInputProps } from './ColorInput';
import { FormField } from '../FormField';

function renderInput(props: Partial<ColorInputProps> = {}) {
  const onChange = vi.fn();
  render(
    <>
      <label htmlFor="accent">Basiskleur</label>
      <ColorInput
        id="accent"
        value="oklch(0.468 0.164 255.8)"
        pickerValue="#0057b0"
        pickerLabel="Kleurkiezer voor accent-1"
        onChange={onChange}
        {...props}
      />
    </>
  );
  return onChange;
}

const picker = () => screen.getByLabelText('Kleurkiezer voor accent-1');

describe('ColorInput', () => {
  describe('opbouw', () => {
    it('heeft een tekstveld met het label en een kleurkiezer met een eigen naam', () => {
      renderInput();
      const text = screen.getByRole('textbox', { name: 'Basiskleur' });
      expect(text).toHaveValue('oklch(0.468 0.164 255.8)');
      expect(text).toHaveClass('dsn-text-input', 'dsn-color-input__text');
      expect(picker()).toHaveAttribute('type', 'color');
      expect(picker()).toHaveAttribute('id', 'accent-picker');
      expect(picker()).toHaveClass('dsn-color-input__picker');
      expect(picker()).toHaveValue('#0057b0');
    });

    it('zet de kiezer vóór het tekstveld, in de tabvolgorde', async () => {
      renderInput();
      await userEvent.tab();
      expect(picker()).toHaveFocus();
      await userEvent.tab();
      expect(screen.getByRole('textbox')).toHaveFocus();
    });

    it('verbergt het label van de kiezer visueel', () => {
      renderInput();
      expect(screen.getByText('Kleurkiezer voor accent-1')).toHaveClass(
        'dsn-visually-hidden'
      );
    });

    it('zet className op de wrapper', () => {
      const { container } = render(
        <ColorInput
          id="c"
          value=""
          pickerValue="#000000"
          pickerLabel="Kiezer"
          onChange={() => {}}
          className="extra"
        />
      );
      expect(container.firstElementChild).toHaveClass(
        'dsn-color-input',
        'extra'
      );
    });

    it('zet spellcheck en autocomplete uit op het tekstveld', () => {
      renderInput();
      const text = screen.getByRole('textbox');
      expect(text).toHaveAttribute('spellcheck', 'false');
      expect(text).toHaveAttribute('autocomplete', 'off');
    });

    it('wijst de ref naar het tekstveld', () => {
      const ref = createRef<HTMLInputElement>();
      render(
        <ColorInput
          ref={ref}
          id="c"
          value="#fff"
          pickerValue="#ffffff"
          pickerLabel="Kiezer"
          onChange={() => {}}
        />
      );
      expect(ref.current).toBe(screen.getByRole('textbox'));
    });

    it('geeft native attributen door aan het tekstveld', () => {
      renderInput({ placeholder: '#rrggbb', name: 'accent' });
      const text = screen.getByRole('textbox');
      expect(text).toHaveAttribute('placeholder', '#rrggbb');
      expect(text).toHaveAttribute('name', 'accent');
    });
  });

  describe('invoer', () => {
    it('geeft getypte tekst door', async () => {
      const onChange = renderInput({ value: '' });
      await userEvent.type(screen.getByRole('textbox'), '#');
      expect(onChange).toHaveBeenCalledWith('#');
    });

    it('geeft een gekozen kleur door aan onChange zonder onPick', () => {
      const onChange = renderInput();
      fireEvent.input(picker(), { target: { value: '#ff0000' } });
      expect(onChange).toHaveBeenCalledWith('#ff0000');
    });

    it('geeft een gekozen kleur aan onPick als die er is', () => {
      const onPick = vi.fn();
      const onChange = renderInput({ onPick });
      fireEvent.input(picker(), { target: { value: '#00ff00' } });
      expect(onPick).toHaveBeenCalledWith('#00ff00');
      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('toestanden', () => {
    it('meldt een ongeldige waarde met aria-invalid, alleen op het tekstveld', () => {
      renderInput({ invalid: true });
      expect(screen.getByRole('textbox')).toHaveAttribute(
        'aria-invalid',
        'true'
      );
      expect(picker()).not.toHaveAttribute('aria-invalid');
    });

    it('zet geen aria-invalid zonder invalid', () => {
      renderInput();
      expect(screen.getByRole('textbox')).not.toHaveAttribute('aria-invalid');
    });

    it('schakelt beide velden uit', () => {
      renderInput({ disabled: true });
      expect(screen.getByRole('textbox')).toBeDisabled();
      expect(picker()).toBeDisabled();
    });
  });

  describe('in een FormField', () => {
    it('krijgt label en beschrijving op het tekstveld', () => {
      render(
        <FormField
          label="Basiskleur"
          htmlFor="accent"
          description="Elk CSS-formaat, zoals oklch()."
        >
          <ColorInput
            id="accent"
            value="#0057b0"
            pickerValue="#0057b0"
            pickerLabel="Kleurkiezer voor accent-1"
            onChange={() => {}}
          />
        </FormField>
      );
      const text = screen.getByRole('textbox', { name: 'Basiskleur' });
      expect(text).toHaveAccessibleDescription(
        'Elk CSS-formaat, zoals oklch().'
      );
    });
  });
});
