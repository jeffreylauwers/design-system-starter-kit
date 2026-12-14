import { describe, it, expect, beforeEach, vi } from 'vitest';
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

/*
 * jsdom has no Popover API, and hides every [popover]. Like the browser:
 * showPopover makes the drawer visible, hidePopover hides it again.
 */
const POPOVER_OPEN = 'data-test-popover-open';
function mockPopoverApi() {
  if (!document.getElementById(POPOVER_OPEN)) {
    const style = document.createElement('style');
    style.id = POPOVER_OPEN;
    style.textContent = `[popover][${POPOVER_OPEN}] { display: block !important; }`;
    document.head.appendChild(style);
  }
  HTMLElement.prototype.showPopover = vi.fn(function (this: HTMLElement) {
    this.setAttribute(POPOVER_OPEN, '');
  });
  HTMLElement.prototype.hidePopover = vi.fn(function (this: HTMLElement) {
    this.removeAttribute(POPOVER_OPEN);
  });
}
mockPopoverApi();

/** Pretends the viewport is below lg (64em) until the returned cleanup. */
function smallViewport() {
  const original = window.matchMedia;
  window.matchMedia = ((query: string) => ({
    matches: false,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
  return () => {
    window.matchMedia = original;
  };
}

/**
 * Opens a page of the "Configureren" drawer along its path, such as
 * ('Kleur', 'accent-1'): opens the drawer when it is closed, and goes back
 * to the menu first.
 */
function showPage(...path: string[]) {
  const drawer = document.querySelector('.tc-configure');
  if (!drawer?.hasAttribute(POPOVER_OPEN)) {
    fireEvent.click(screen.getByRole('button', { name: 'Configureren' }));
  }
  for (;;) {
    const back = screen.queryByRole('button', { name: 'Terug' });
    if (!back) break;
    fireEvent.click(back);
  }
  for (const name of path) {
    fireEvent.click(screen.getByRole('button', { name }));
  }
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
    // The Kitchen Sink template from Storybook, loaded when shown.
    await waitFor(() =>
      expect(frameDocument().querySelector('h1')?.textContent).toBe(
        'Kitchen sink'
      )
    );
  });

  it('een wijziging raakt alleen de preview; het paneel blijft Start dark', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    showPage('Kleur', 'accent-1');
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

  it('het paneel laadt Start dark, information-dense, en alleen dat', () => {
    const main = fs.readFileSync(path.join(__dirname, 'main.tsx'), 'utf-8');
    const tokenImports = main.match(/@dsn-starter-kit\/design-tokens[^'"]*/g);
    expect(tokenImports).toEqual([
      '@dsn-starter-kit/design-tokens/css/dark',
      '@dsn-starter-kit/design-tokens/css/scoped/density-information-dense',
    ]);
    const { container } = render(<App />);
    expect(container.querySelector('.tc-app')).toHaveClass('dsn-density-dense');
  });

  it('opent met het voorbeeld; Configureren en Weergave openen elk een zijpaneel', () => {
    render(<App />);
    const configure = screen.getByRole('button', { name: 'Configureren' });
    const view = screen.getByRole('button', { name: 'Weergave' });
    expect(configure).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('dialog')).toBeNull();

    fireEvent.click(configure);
    expect(configure).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('dialog', { name: 'Configureren' })).toHaveClass(
      'dsn-drawer--side-left'
    );

    // From lg both fit next to each other.
    fireEvent.click(view);
    expect(screen.getByRole('dialog', { name: 'Weergave' })).toHaveClass(
      'dsn-drawer--side-right'
    );
    expect(configure).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByLabelText('Scène')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Dark' })).toBeInTheDocument();
  });

  it('op een klein scherm staat één zijpaneel tegelijk open', () => {
    const restore = smallViewport();
    try {
      render(<App />);
      const configure = screen.getByRole('button', { name: 'Configureren' });
      const view = screen.getByRole('button', { name: 'Weergave' });
      fireEvent.click(configure);
      fireEvent.click(view);
      expect(view).toHaveAttribute('aria-expanded', 'true');
      expect(configure).toHaveAttribute('aria-expanded', 'false');
      fireEvent.click(configure);
      expect(view).toHaveAttribute('aria-expanded', 'false');
    } finally {
      restore();
    }
  });

  it('Weergave: een andere scène komt in het voorbeeld', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Weergave' }));
    fireEvent.change(screen.getByLabelText('Scène'), {
      target: { value: 'templates-form-flow-review-page--example' },
    });
    expect(
      screen.getByTitle('Voorbeeld van het thema: Controlepagina')
    ).toBeInTheDocument();
  });

  it('navigeert in Configureren naar een detailpagina en terug, met de focus mee', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Configureren' }));
    expect(
      screen.getByRole('list', { name: 'Onderdelen van het thema' })
    ).toBeInTheDocument();
    const color = screen.getByRole('button', { name: 'Kleur' });
    fireEvent.click(color);

    const title = screen.getByRole('heading', { level: 3, name: 'Kleur' });
    expect(title).toHaveFocus();
    expect(
      screen.queryByRole('list', { name: 'Onderdelen van het thema' })
    ).toBeNull();
    // The drawer keeps its name on a detail page.
    expect(
      screen.getByRole('dialog', { name: 'Configureren' })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Terug' }));
    expect(screen.queryByRole('button', { name: 'Terug' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Kleur' })).toHaveFocus();
  });

  it('kleur: elke kleurgroep is een pagina, drie niveaus diep, en terug naar de knop', () => {
    render(<App />);
    showPage('Kleur');
    const groups = screen.getByRole('list', { name: 'Kleurgroepen' });
    expect(groups).toHaveTextContent('accent-2 (volgt accent-1)');
    // Adding a group stays under the menu.
    expect(
      screen.getByRole('button', { name: 'Kleurgroep toevoegen' })
    ).toBeInTheDocument();
    // The explanation is folded into one Details on the color page.
    const info = screen.getByText(
      'Uitleg over vastzetten, bijsturen en kleurafleiding'
    );
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Huisstijlkleur vastzetten',
      })
    ).not.toBeVisible();
    fireEvent.click(info);
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Huisstijlkleur vastzetten',
      })
    ).toBeVisible();
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Hoe werkt de kleurafleiding?',
      })
    ).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: 'accent-1' }));
    expect(
      screen.getByRole('heading', { level: 3, name: 'accent-1' })
    ).toHaveFocus();
    expect(screen.getByLabelText('Basiskleur')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Terug' }));
    expect(screen.getByRole('button', { name: 'accent-1' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Terug' }));
    expect(screen.getByRole('button', { name: 'Kleur' })).toHaveFocus();
  });

  it('kleur: een eigen groep hernoemen houdt de pagina, verwijderen gaat terug', () => {
    render(<App />);
    showPage('Kleur');
    fireEvent.click(
      screen.getByRole('button', { name: 'Kleurgroep toevoegen' })
    );
    fireEvent.click(screen.getByRole('button', { name: 'color-1' }));
    const name = screen.getByLabelText('Naam');
    fireEvent.change(name, { target: { value: 'brand' } });
    fireEvent.click(screen.getByRole('button', { name: 'Naam wijzigen' }));
    expect(
      screen.getByRole('heading', { level: 3, name: 'brand' })
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Naam')).toHaveValue('brand');

    fireEvent.click(screen.getByRole('button', { name: 'Groep verwijderen' }));
    expect(
      screen.getByRole('heading', { level: 3, name: 'Kleur' })
    ).toHaveFocus();
    expect(screen.queryByRole('button', { name: 'brand' })).toBeNull();
  });

  it('ruimte en interactie: onderdelen zijn pagina’s in een menu', () => {
    render(<App />);
    showPage('Ruimte');
    expect(screen.getByLabelText('Groeifactor')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Inline' }));
    expect(
      screen.getByLabelText('Vermenigvuldiger van inline md')
    ).toBeInTheDocument();

    showPage('Interactie');
    expect(
      screen.getByRole('list', { name: 'Onderdelen van interactie' })
    ).toHaveTextContent('FocusBewegingKlikdoel');
  });

  it('de titel staat op twee regels te stapelen, met één naam', () => {
    render(<App />);
    const title = screen.getByRole('heading', {
      level: 1,
      name: 'Thema Configurator',
    });
    expect(title.querySelectorAll('.tc-title__line')).toHaveLength(2);
  });

  it('heeft onder het menu Exporteren, Importeren, Delen, Start en Over', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Configureren' }));
    expect(screen.getByRole('button', { name: 'Exporteren' })).toHaveClass(
      'dsn-button--strong'
    );
    expect(screen.getByRole('button', { name: 'Importeren' })).toHaveClass(
      'dsn-button--subtle'
    );
    // In the action group, away from the link below it.
    const reset = screen.getByRole('button', {
      name: 'Zet terug naar Start-thema',
    });
    expect(reset).toHaveClass('dsn-button--subtle');
    expect(reset.closest('.dsn-action-group')).toBe(
      screen.getByRole('button', { name: 'Delen' }).closest('.dsn-action-group')
    );
    expect(
      screen.getByRole('button', { name: 'Over de Thema Configurator' })
    ).toHaveClass('dsn-link-button');

    showPage('Delen');
    expect(screen.getByRole('button', { name: 'Kopieer de link' })).toHaveClass(
      'dsn-button--strong'
    );

    showPage('Over de Thema Configurator');
    expect(
      screen.getByRole('heading', {
        level: 3,
        name: 'Over de Thema Configurator',
      })
    ).toBeInTheDocument();
    // Written out, not in details.
    expect(
      screen.getByRole('heading', {
        level: 4,
        name: 'Waarvoor dient de Thema Configurator?',
      })
    ).toBeVisible();
    expect(document.querySelector('.tc-configure details')).toBeNull();
  });

  it('heeft logische koppen en landmarks', () => {
    render(<App />);
    expect(screen.getByRole('banner')).toBeInTheDocument();
    expect(screen.getByRole('main')).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 1, name: 'Thema Configurator' })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { level: 2, name: 'Voorbeeld' })
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toBeInTheDocument();
  });

  it('een ander lettertype komt in het voorbeeld via Fontsource en in de export', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    const before = tokensInMainDocument();
    showPage('Exporteren');
    const fontsNote = () =>
      screen.queryByText(
        (_, element) =>
          element?.tagName === 'P' &&
          /laadt @dsn-starter-kit\/core al/.test(element.textContent ?? '')
      );
    expect(fontsNote()).toBeInTheDocument();

    showPage('Typografie', 'Lettertypen');
    fireEvent.change(document.getElementById('font-body') as HTMLElement, {
      target: { value: 'atkinson-hyperlegible' },
    });

    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-text-font-family-default: Atkinson Hyperlegible, sans-serif;'
      )
    );
    // Atkinson Hyperlegible only has 400 and 700: the weights stay there.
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
    showPage('Exporteren');
    expect(document.querySelector('.dsn-code-block')?.textContent).toContain(
      'pnpm add @fontsource/atkinson-hyperlegible'
    );
    expect(fontsNote()).toBeNull();
    // The panel itself keeps Fira Sans.
    expect(tokensInMainDocument()).toEqual(before);
    expect(document.documentElement.getAttribute('style')).toBeNull();
  });

  it('meldt een viewport waarvan min niet kleiner is dan max, en houdt de oude waarde', async () => {
    render(<App />);
    showPage('Typografie', 'Viewport');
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
    showPage('Typografie', 'Regelhoogte');
    expect(screen.queryByText('Krappe regelhoogte')).toBeNull();
    fireEvent.change(screen.getByLabelText('Regelhoogte van md'), {
      target: { value: '1,4' },
    });
    expect(screen.getByText('Krappe regelhoogte')).toBeInTheDocument();
  });

  it('een modulaire schaal rekent de maten uit de basis en de ratio', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    showPage('Typografie', 'Lettergroottes');
    fireEvent.click(screen.getByRole('radio', { name: 'Modulair' }));
    fireEvent.change(
      document.getElementById('scale-max-preset') as HTMLElement,
      {
        target: { value: '1.5' },
      }
    );
    // lg at the largest viewport: 20 × 1.5 = 30px = 1.875rem.
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-text-font-size-max-lg: 1.875rem;'
      )
    );
    // A custom ratio, outside the presets.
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
    showPage('Ruimte');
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

  it('vorm: een preset zet sm, md en lg', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    showPage('Vorm');
    fireEvent.click(screen.getByRole('radio', { name: 'Rond' }));
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        '--dsn-border-radius-lg: 32px;'
      )
    );
  });

  it('vorm: lijndiktes moeten oplopen', () => {
    render(<App />);
    showPage('Vorm');
    const thin = screen.getByLabelText('Dun (thin) (px)');
    fireEvent.change(thin, { target: { value: '3' } });
    expect(thin).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Houd dun ≤ middel ≤ dik.')).toBeInTheDocument();
  });

  it('schaduw: intensiteit 0 maakt de schaduwkleuren transparant', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    showPage('Schaduw');
    fireEvent.change(
      screen.getByLabelText('Intensiteit', { selector: '#shadow-intensity' }),
      {
        target: { value: '0' },
      }
    );
    await waitFor(() =>
      expect(previewStyle('overrides')).toContain(
        // Like the build: transparent becomes rgba(0, 0, 0, 0).
        '--dsn-color-shadow-direct: rgba(0, 0, 0, 0);'
      )
    );
  });

  it('focus: past kleuren pas toe als elk paar zijn contrast haalt', async () => {
    render(<App />);
    await waitFor(() => expect(previewStyle('tokens')).not.toBe(''));
    showPage('Interactie', 'Focus');
    const background = screen.getByLabelText('Achtergrond', {
      selector: '#focus-background',
    });
    // Dark background with Start's dark text: too little contrast.
    fireEvent.change(background, { target: { value: '#003366' } });
    expect(screen.getByText('Nog niet toegepast')).toBeInTheDocument();
    expect(previewStyle('overrides')).not.toContain('--dsn-focus-');
    // With light text the pair does pass.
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
    showPage('Interactie', 'Beweging');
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
    showPage('Interactie', 'Klikdoel');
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
    showPage('Exporteren');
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
    showPage('Exporteren');
    fireEvent.change(nameField(), { target: { value: 'Gemeente' } });
    await waitFor(() => expect(window.location.hash).toMatch(/^#thema=/));
    const link = window.location.hash;

    cleanup();
    localStorage.removeItem(STORAGE_KEY);
    window.history.replaceState(null, '', `/${link}`);
    render(<App />);
    showPage('Exporteren');
    expect(nameField()).toHaveValue('Gemeente');

    showPage();
    fireEvent.click(
      screen.getByRole('button', { name: 'Zet terug naar Start-thema' })
    );
    await waitFor(() => expect(window.location.hash).toBe(''));
  });

  it('leest een theme.config.json in, en meldt een bestand dat niet bruikbaar is', async () => {
    render(<App />);
    showPage('Importeren');
    const input = () => screen.getByLabelText('theme.config.json inlezen');
    const config = { ...defaultConfig(), name: 'Ingelezen' };
    fireEvent.change(input(), {
      target: {
        files: [new File([JSON.stringify(config)], 'theme.config.json')],
      },
    });
    await waitFor(() =>
      expect(screen.getByRole('status')).toHaveTextContent(
        'theme.config.json ingelezen: Ingelezen'
      )
    );

    fireEvent.change(input(), {
      target: { files: [new File(['{'], 'kapot.json')] },
    });
    await waitFor(() =>
      expect(
        screen.getByText(/Dit bestand kan de configurator niet gebruiken/)
      ).toBeInTheDocument()
    );
    expect(input()).toHaveAttribute('aria-invalid', 'true');
    showPage('Exporteren');
    expect(nameField()).toHaveValue('Ingelezen');
  });
});
