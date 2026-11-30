import { describe, it, expect, beforeEach } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { App } from './App';
import { STORAGE_KEY } from './model/storage';
import { defaultConfig } from './model/theme';

function frameDocument(): Document {
  const iframe = screen.getByTitle(/^Voorbeeld van het thema/);
  const doc = (iframe as HTMLIFrameElement).contentDocument;
  if (!doc) throw new Error('De iframe heeft geen document');
  return doc;
}

function previewStyle(id: string): string {
  return (
    frameDocument().querySelector(`style[data-preview-style="${id}"]`)
      ?.textContent ?? ''
  );
}

/** Every custom property the app sets in the configurator's own document. */
function tokensInMainDocument(): string[] {
  const inStyles = [...document.querySelectorAll('style')].flatMap(
    (style) => style.textContent?.match(/--dsn-[\w-]+/g) ?? []
  );
  const inline = [...document.querySelectorAll<HTMLElement>('[style]')]
    .filter((element) => !element.closest('iframe'))
    .flatMap((element) =>
      [...element.style].filter(
        // --dsn-color-swatch-color is a swatch's own data, not a theme token.
        (name) =>
          name.startsWith('--dsn-color') &&
          !name.startsWith('--dsn-color-swatch-')
      )
    );
  return [...inStyles, ...inline];
}

/** Opens the details of a color group and waits for its content. */
async function openGroup(name: string) {
  const summary = screen
    .getAllByText(name, { selector: '.dsn-details__summary-label' })
    .find((element) => element.textContent === name);
  const details = summary?.closest('details');
  if (!details) throw new Error(`Geen groep ${name}`);
  details.open = true;
  fireEvent(details, new Event('toggle'));
  await waitFor(() =>
    expect(document.getElementById(`group-${name}`)).not.toBeNull()
  );
}

describe('theme configurator', () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
  });

  it('toont de preview in een iframe met een titel, met Start als basis', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    expect(previewStyle('tokens')).toContain('--dsn-color-accent-1-bg-default');
    expect(
      frameDocument().querySelector('link[data-preview-style="components"]')
    ).toHaveAttribute('rel', 'stylesheet');
    // Start's own config: nothing to override.
    expect(previewStyle('overrides')).toBe('');
    expect(frameDocument().querySelector('h1')?.textContent).toBe(
      'Componenten'
    );
  });

  it('een wijziging raakt alleen de preview; het paneel blijft Start dark', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    // A group renders its content only once it is open.
    await openGroup('accent-1');
    const before = tokensInMainDocument();

    fireEvent.change(
      screen.getByLabelText('Basiskleur', { selector: '#group-accent-1' }),
      { target: { value: '#7c3aed' } }
    );

    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-color-accent-1-bg-default'
      )
    );
    // accent-2 refers to accent-1 with var(), so it is not overridden itself.
    expect(previewStyle('overrides')).not.toContain('--dsn-color-accent-2-');
    // Nothing in the configurator's own document changed.
    expect(tokensInMainDocument()).toEqual(before);
    expect(document.documentElement.getAttribute('style')).toBeNull();
  });

  it('het paneel laadt Start dark, en alleen dat', () => {
    const main = fs.readFileSync(path.join(__dirname, 'main.tsx'), 'utf-8');
    const tokenImports = main.match(/@dsn-starter-kit\/design-tokens[^'"]*/g);
    expect(tokenImports).toEqual(['@dsn-starter-kit/design-tokens/css/dark']);
  });

  it('wisselt op een klein scherm tussen Instellen en Voorbeeld', () => {
    const { container } = render(<App />);
    const app = container.querySelector('.tc-app');
    expect(app).toHaveAttribute('data-view', 'settings');
    fireEvent.click(screen.getByRole('radio', { name: 'Voorbeeld' }));
    expect(app).toHaveAttribute('data-view', 'preview');
  });

  it('heeft logische koppen en landmarks', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Theme configurator' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Instellen' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Voorbeeld' })
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(
      screen.getByRole('tablist', { name: 'Onderdelen van het thema' })
    ).toBeInTheDocument();
  });

  it('een ander lettertype komt in het voorbeeld via Fontsource en in de export', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    const before = tokensInMainDocument();
    const fontsNote = () =>
      screen.queryByText(
        (_, element) =>
          element?.tagName === 'P' &&
          /laadt @dsn-starter-kit\/core al/.test(element.textContent ?? '')
      );
    expect(fontsNote()).toBeInTheDocument();

    fireEvent.change(document.getElementById('font-body') as HTMLElement, {
      target: { value: 'atkinson-hyperlegible' },
    });

    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-text-font-family-default: Atkinson Hyperlegible, sans-serif;'
      )
    );
    // Atkinson Hyperlegible heeft alleen 400 en 700: daar blijven de gewichten.
    const links = [
      ...frameDocument().querySelectorAll('link[data-preview-style]'),
    ].map((link) => link.getAttribute('href'));
    expect(links).toContain(
      'https://cdn.jsdelivr.net/npm/@fontsource/atkinson-hyperlegible@5.3.0/400.css'
    );
    expect(
      [
        ...(document.getElementById('font-body-weight') as HTMLSelectElement)
          .options,
      ].map((option) => option.value)
    ).toEqual(['400', '700']);
    expect(document.querySelector('.tc-code')?.textContent).toContain(
      'pnpm add @fontsource/atkinson-hyperlegible'
    );
    expect(fontsNote()).toBeNull();
    // Het paneel zelf houdt Fira Sans.
    expect(tokensInMainDocument()).toEqual(before);
    expect(document.documentElement.getAttribute('style')).toBeNull();
  });

  it('meldt een viewport waarvan min niet kleiner is dan max, en houdt de oude waarde', async () => {
    render(<App />);
    const min = screen.getByLabelText('Kleinste viewport (px)');
    fireEvent.change(min, { target: { value: '1600' } });
    expect(min).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getByText('Moet kleiner zijn dan de grootste viewport (1440px).')
    ).toBeInTheDocument();
    expect(
      JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}').config
    ).not.toHaveProperty('viewport');

    fireEvent.change(min, { target: { value: '320' } });
    expect(min).not.toHaveAttribute('aria-invalid');
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-viewport-min-inline-size: 320px;'
      )
    );
  });

  it('geeft een hint als broodtekst een regelhoogte onder 1,5 krijgt', () => {
    render(<App />);
    expect(screen.queryByText('Krappe regelhoogte')).toBeNull();
    fireEvent.change(screen.getByLabelText('Regelhoogte van md'), {
      target: { value: '1,4' },
    });
    expect(screen.getByText('Krappe regelhoogte')).toBeInTheDocument();
  });

  it('een modulaire schaal rekent de maten uit de basis en de ratio', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    fireEvent.click(screen.getByRole('tab', { name: 'Typografie' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Modulair' }));
    fireEvent.change(
      document.getElementById('scale-max-preset') as HTMLElement,
      {
        target: { value: '1.5' },
      }
    );
    // lg op de grootste viewport: 20 × 1,5 = 30px = 1.875rem.
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-text-font-size-max-lg: 1.875rem;'
      )
    );
    // Een eigen ratio, buiten de presets.
    fireEvent.change(
      document.getElementById('scale-max-preset') as HTMLElement,
      {
        target: { value: 'custom' },
      }
    );
    fireEvent.change(screen.getByLabelText('Eigen ratio'), {
      target: { value: '1,4' },
    });
    // 20 × 1,4 = 28px = 1.75rem.
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-text-font-size-max-lg: 1.75rem;'
      )
    );
  });

  it('een andere groeifactor verandert de ruimte in het voorbeeld', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    fireEvent.change(screen.getByLabelText('Groeifactor'), {
      target: { value: '1.5' },
    });
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-space-block-max-md: calc(0.5rem * 1 * 1.5);'
      )
    );
    expect(previewStyle('overrides')).toMatch(/--dsn-space-block-md: clamp\(/);
  });

  it('vorm: een preset zet sm, md en lg, en de strook toont het thema op componenten', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    fireEvent.click(screen.getByRole('tab', { name: 'Vorm' }));
    expect(screen.getByTitle(/^Componenten met het thema/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Rond' }));
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-border-radius-lg: 32px;'
      )
    );
    // De strook staat alleen op de tab Vorm en Schaduw.
    fireEvent.click(screen.getByRole('tab', { name: 'Interactie' }));
    expect(screen.queryByTitle(/^Componenten met het thema/)).toBeNull();
  });

  it('vorm: lijndiktes moeten oplopen', () => {
    render(<App />);
    const thin = screen.getByLabelText('Dun (thin) (px)');
    fireEvent.change(thin, { target: { value: '3' } });
    expect(thin).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Houd dun ≤ middel ≤ dik.')).toBeInTheDocument();
  });

  it('schaduw: intensiteit 0 maakt de schaduwkleuren transparant', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    fireEvent.change(
      screen.getByLabelText('Intensiteit', { selector: '#shadow-intensity' }),
      {
        target: { value: '0' },
      }
    );
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        // Zoals de build: transparent wordt rgba(0, 0, 0, 0).
        '--dsn-color-shadow-direct: rgba(0, 0, 0, 0);'
      )
    );
  });

  it('focus: past kleuren pas toe als elk paar zijn contrast haalt', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    const background = screen.getByLabelText('Achtergrond', {
      selector: '#focus-background',
    });
    // Donkere achtergrond met de donkere tekst van Start: te weinig contrast.
    fireEvent.change(background, { target: { value: '#003366' } });
    expect(screen.getByText('Nog niet toegepast')).toBeInTheDocument();
    expect(previewStyle('overrides')).not.toContain('--dsn-focus-');
    // Met lichte tekst haalt het paar het wel.
    fireEvent.change(
      screen.getByLabelText('Tekst', { selector: '#focus-text' }),
      {
        target: { value: '#ffffff' },
      }
    );
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-focus-background-color: #003366;'
      )
    );
    expect(screen.queryByText('Nog niet toegepast')).toBeNull();
  });

  it('beweging: een andere duur houdt verminderde beweging in het voorbeeld', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    fireEvent.change(screen.getByLabelText('Normaal (normal)'), {
      target: { value: '400' },
    });
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-transition-duration-normal: 400ms;'
      )
    );
    const overrides = previewStyle('overrides');
    expect(
      overrides.indexOf('@media (prefers-reduced-motion: reduce)')
    ).toBeGreaterThan(overrides.indexOf('400ms'));
  });

  it('klikdoel: kan niet kleiner dan 48px', () => {
    render(<App />);
    expect(screen.getByLabelText('Minimale grootte')).toHaveAttribute(
      'min',
      '48'
    );
  });
});

describe('exporteren, delen en inlezen', () => {
  beforeEach(() => {
    localStorage.removeItem(STORAGE_KEY);
    window.history.replaceState(null, '', '/');
  });

  const nameField = () => screen.getByLabelText('Naam van het thema');

  it('controleert de naam als mapnaam bij een nieuw thema, en vraagt een eigen naam voor de CSS', () => {
    render(<App />);
    expect(nameField()).toHaveValue('Start');
    expect(
      screen.getByRole('button', { name: 'start.zip' })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Een CSS-export heeft een eigen naam nodig/)
    ).toBeInTheDocument();

    fireEvent.click(screen.getByLabelText('Komt naast Start'));
    expect(nameField()).toHaveAttribute('aria-invalid', 'true');
    expect(
      screen.getAllByText(/start is al een thema van de starter kit/).length
    ).toBeGreaterThan(0);
    expect(screen.queryByRole('button', { name: /\.zip$/ })).toBeNull();
    expect(screen.getByText(/In Figma passen 3 thema's/)).toBeInTheDocument();

    fireEvent.change(nameField(), { target: { value: 'Gemeente Utrecht' } });
    expect(nameField()).not.toHaveAttribute('aria-invalid');
    expect(
      screen.getByText(/Map en klasse: gemeente-utrecht/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'gemeente-utrecht.zip' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'gemeente-utrecht.css' })
    ).toBeInTheDocument();
  });

  it('zet het thema in de link en laadt het daar weer uit', async () => {
    render(<App />);
    expect(window.location.hash).toBe('');
    fireEvent.change(nameField(), { target: { value: 'Gemeente' } });
    await waitFor(() => expect(window.location.hash).toMatch(/^#thema=/));
    const link = window.location.hash;

    cleanup();
    localStorage.removeItem(STORAGE_KEY);
    window.history.replaceState(null, '', `/${link}`);
    render(<App />);
    expect(nameField()).toHaveValue('Gemeente');

    fireEvent.click(screen.getByRole('button', { name: 'Terug naar Start' }));
    await waitFor(() => expect(window.location.hash).toBe(''));
  });

  it('leest een theme.config.json in, en meldt een bestand dat niet bruikbaar is', async () => {
    render(<App />);
    const input = screen.getByLabelText('theme.config.json inlezen');
    const config = { ...defaultConfig(), name: 'Ingelezen' };
    fireEvent.change(input, {
      target: {
        files: [new File([JSON.stringify(config)], 'theme.config.json')],
      },
    });
    await waitFor(() => expect(nameField()).toHaveValue('Ingelezen'));

    fireEvent.change(input, {
      target: { files: [new File(['{'], 'kapot.json')] },
    });
    await waitFor(() =>
      expect(
        screen.getByText(/Dit bestand kan de configurator niet gebruiken/)
      ).toBeInTheDocument()
    );
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(nameField()).toHaveValue('Ingelezen');
  });
});
