# Storybook-configuratie

**Laatst bijgewerkt:** 29 december 2026

Documentatie van de Storybook-opzet, het wisselen van thema tijdens het gebruik, de UI-componenten en de opbouw van de documentatie.

---

## Inhoud

1. [Overzicht van de architectuur](#overzicht-van-de-architectuur)
2. [Configuratiebestanden](#configuratiebestanden)
3. [Van thema wisselen tijdens het gebruik](#van-thema-wisselen-tijdens-het-gebruik)
4. [UI-componenten](#ui-componenten)
5. [Opbouw van de documentatie](#opbouw-van-de-documentatie)
6. [Werkwijze](#werkwijze)

---

## Overzicht van de architectuur

Storybook gebruikt een configuratie van vier bestanden voor de documentatie en het wisselen van thema tijdens het gebruik:

```
packages/storybook/.storybook/
├── main.ts              # Storybook config, static dirs, multilevel-sort
├── preview.ts           # Decorator, globalTypes (toolbar), storySort
├── preview-head.html    # Script that loads tokens dynamically
└── preview-body.css     # Preview iframe styles
```

**Documentatie per component (drie bestanden):**

```
packages/storybook/src/
├── Button.stories.tsx    # Stories + argTypes + htmlTemplate
├── Button.docs.mdx       # MDX wrapper (Meta, PreviewFrame, CodeTabs, Controls, Markdown)
└── Button.docs.md        # Dutch documentation content
```

**UI-componenten:**

```
packages/storybook/src/components/
├── PreviewFrame.tsx      # Visual frame around story previews
├── CodeTabs.tsx          # React / HTML/CSS tabs with syntax highlighting
├── DocsMarkdown.tsx      # Renders .docs.md and its token tables
├── TokenTable.tsx        # Token tables on the Design Tokens page
├── tokenSelection.ts     # Which tokens a TokenTable shows
├── TokenControls.tsx     # Theme, mode and density on the Design Tokens page
├── FluidScaleDemo.tsx    # Live demo of the fluid scale
├── TocLink.tsx           # Anchor links within a docs page
└── index.ts              # Barrel export
```

---

## Configuratiebestanden

### main.ts

**Locatie:** `packages/storybook/.storybook/main.ts`

**Doel:** de basisconfiguratie van Storybook

**Belangrijkste kenmerken:**

- De gebouwde design tokens serveren, voor het wisselen van thema
- Configuratie van de addons
- Patronen voor story-bestanden
- Sortering met `storybook-multilevel-sort`, zodat docs vooraan staan
- Vite-aliassen naar de broncode van `components-react` en `core`

```ts
import type { StorybookConfig } from '@storybook/react-vite';
import { configureSort } from 'storybook-multilevel-sort';

configureSort({
  storyOrder: {
    // introduction, foundations, layout components, components
  },
  typeOrder: ['docs', 'story'],
});

const config: StorybookConfig = {
  stories: ['../src/**/*.stories.@(ts|tsx)', '../src/**/*.mdx'],
  addons: [
    '@storybook/addon-links',
    '@storybook/addon-themes',
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
  ],
  framework: { name: '@storybook/react-vite', options: {} },
  staticDirs: [{ from: '../../design-tokens/dist', to: '/design-tokens/dist' }],
  async viteFinal(config) {
    // Aliases to the component source, and the base path for GitHub Pages
  },
};

export default config;
```

### preview.ts

**Locatie:** `packages/storybook/.storybook/preview.ts`

**Doel:** definieert de toolbar-knoppen en de decorator voor het wisselen van thema

**Belangrijkste kenmerken:**

- Toolbar-knoppen voor thema, modus en density
- Decorator die tokens dynamisch laadt: zet ook `dsn-body` op `document.body`, zodat alle story-previews de basisstijlen van het document erven
- Sortering van stories
- `a11y: { test: 'error' }`: elke axe-overtreding laat de story falen in de test-runner, zie [Toegankelijkheid testen](#toegankelijkheid-testen)

De thema's komen uit `@dsn-starter-kit/design-tokens/themes.json`, de lijst die de token-build schrijft: elke map in `design-tokens/src/tokens/themes/`, met Start voorop en de naam uit `theme.config.json`. Een nieuw thema verschijnt zo zonder wijziging in Storybook in de toolbar en in de themakeuze van `TokenControls`.

```ts
import type { Preview } from '@storybook/react-vite';
import themeList from '@dsn-starter-kit/design-tokens/themes.json';

const preview: Preview = {
  globalTypes: {
    theme: {
      name: 'Theme',
      defaultValue: themeList.themes[0].id,
      toolbar: {
        icon: 'paintbrush',
        items: themeList.themes.map(({ id, name }) => ({
          value: id,
          title: name,
        })),
      },
    },
    mode: {
      name: 'Mode',
      defaultValue: 'light',
      toolbar: {
        items: [
          { value: 'light', title: 'Light Mode' },
          { value: 'dark', title: 'Dark Mode' },
        ],
      },
    },
    projectType: {
      name: 'Density',
      defaultValue: 'default',
      toolbar: {
        items: [
          { value: 'default', title: 'Default (Fluid)' },
          { value: 'information-dense', title: 'Information Dense (Fixed)' },
        ],
      },
    },
  },
  decorators: [
    (Story, context) => {
      const theme = context.globals.theme || 'start';
      const mode = context.globals.mode || 'light';
      const projectType = context.globals.projectType || 'default';

      // Load CSS configuration dynamically...
      // (see the section on switching themes at runtime)

      return Story();
    },
  ],
};

export default preview;
```

**Belangrijk:** de token-CSS wordt NIET statisch geïmporteerd. Dat voorkomt conflicten in de CSS-cascade.

### preview-head.html

**Locatie:** `packages/storybook/.storybook/preview-head.html`

**Doel:** laadt de tokens dynamisch in het preview-iframe

Dit script is de **enige bron van waarheid** voor het pad naar de token-CSS en
voor het injecteren van de stylesheet. `preview.ts` (de decorator) en
`TokenControls.tsx` laden zelf geen CSS; zij roepen de loader aan via
`window.__DSN_TOKENS__`, getypeerd in `packages/storybook/src/token-loader.ts`.

**Belangrijkste kenmerken:**

- CSS laden met fetch (geen `<link>`-tags)
- Basispad afgeleid van `document.baseURI`, niet absoluut (zie hieronder)
- Selector `:root:root` voor een hogere specificiteit
- MutationObserver die de stijlen aan het eind van `<head>` houdt
- Leest de stand van de toolbar uit de URL-parameters
- Publieke API op `window.__DSN_TOKENS__` voor de rest van Storybook

**Waarom geen absoluut pad?** Lokaal draait Storybook op base `/`, op GitHub
Pages op `/design-system-starter-kit/` (`STORYBOOK_BASE_PATH` in het
`build:gh-pages` script, doorgegeven als Vite `base` in `main.ts`). Een absoluut
pad als `/design-tokens/dist/css` negeert die base en levert op Pages 404's op,
terwijl het lokaal toevallig klopt. `preview-head.html` is platte HTML/JS en
kent geen Vite-variabelen, dus het pad wordt met `new URL(..., document.baseURI)`
afgeleid van de URL van de iframe.

```html
<script>
  (function () {
    // Local: http://localhost:6006/design-tokens/dist/css/
    // GitHub Pages: https://<user>.github.io/design-system-starter-kit/design-tokens/dist/css/
    const CONFIG_BASE_URL = new URL('design-tokens/dist/css/', document.baseURI)
      .href;

    function loadTokenConfig(configName) {
      return fetch(`${CONFIG_BASE_URL}${configName}.css`)
        .then((r) => r.text())
        .then((cssText) => {
          // Remove existing dynamic styles
          const existing = document.head.querySelector('[data-dsn-tokens]');
          if (existing) existing.remove();

          // Use :root:root for higher specificity
          const style = document.createElement('style');
          style.setAttribute('data-dsn-tokens', configName);
          style.textContent = cssText.replace(':root', ':root:root');
          document.head.appendChild(style);
        });
    }

    // MutationObserver ensures our styles stay at end of <head>
    const observer = new MutationObserver(() => {
      const tokenStyle = document.head.querySelector('[data-dsn-tokens]');
      if (tokenStyle && tokenStyle !== document.head.lastElementChild) {
        document.head.appendChild(tokenStyle);
      }
    });

    observer.observe(document.head, { childList: true });

    // URL polling detects Storybook toolbar changes
    let lastUrl = window.location.href;
    setInterval(() => {
      if (window.location.href !== lastUrl) {
        lastUrl = window.location.href;
        // Parse globals from URL and load config...
      }
    }, 100);

    // Public API: preview.ts and TokenControls.tsx use this,
    // so the path and the injection live in one place.
    window.__DSN_TOKENS__ = {
      configUrl,
      load: loadTokenConfig,
      applyBodyClasses,
      getCurrentConfigName: () => currentConfigName,
    };
  })();
</script>
```

### token-loader.ts

**Locatie:** `packages/storybook/src/token-loader.ts`

**Doel:** getypeerde toegang tot `window.__DSN_TOKENS__` vanuit TypeScript.

Omdat `preview-head.html` als klassiek inline-script in de head van de iframe
draait, staat de loader er al voordat de Storybook-bundel begint. `preview.ts`
en `TokenControls.tsx` importeren `getTokenLoader()` en hoeven zo zelf niets te
weten over het pad, de fetch of de `:root:root`-wrapper.

```ts
const loader = getTokenLoader();
if (loader) {
  void loader.load(toConfigName(theme, mode, projectType));
  loader.applyBodyClasses(theme, mode, projectType);
}
```

### preview-body.css

**Locatie:** `packages/storybook/.storybook/preview-body.css`

**Doel:** basisstijlen voor het preview-iframe

```css
body {
  background-color: var(--dsn-color-neutral-bg-document);
  color: var(--dsn-color-neutral-color-document);
}
```

---

## Van thema wisselen tijdens het gebruik

### Waarom deze architectuur?

1. **Statische imports geven problemen in de cascade**: Vite/webpack bundelt CSS-imports, en die kunnen laden na de dynamisch ingevoegde stijlen
2. **Selector `:root:root`**: door de hogere specificiteit winnen de dynamische tokens van de gebundelde
3. **MutationObserver**: nieuwe stijlen van HMR of componenten breken het thema niet
4. **URL-parameters uitlezen**: Storybook zet de globals in de URL (`?globals=mode:dark`)
5. **Werkt voor stories ÉN docs**: anders dan een decorator draait het script voor alle inhoud van het iframe

### Hoe het werkt

1. De gebruiker verandert een toolbar-knop (thema, modus of density)
2. Storybook zet de nieuwe globals in de URL
3. Het script in `preview-head.html` ziet dat de URL verandert
4. Het script leest de globals uit de URL-parameters
5. Het script haalt de nieuwe CSS-configuratie op
6. Het script verwijdert het oude `<style>`-element
7. Het script maakt een nieuw `<style>` met de selector `:root:root`
8. Het script zet dat aan het eind van `<head>`
9. MutationObserver zorgt dat het als laatste blijft staan
10. Alle componenten krijgen de nieuwe tokenwaarden

### Voorbeeld: naar de donkere modus

1. De gebruiker klikt op "Dark Mode" in de toolbar
2. De URL verandert in `?globals=mode:dark`
3. Het script ziet de wijziging
4. Het script haalt `<base>/design-tokens/dist/css/start-dark-default.css` op
5. Het script voegt het in met de selector `:root:root`
6. Alle `--dsn-*`-variabelen krijgen de nieuwe waarde
7. De componenten tonen de nieuwe kleuren

---

## UI-componenten

Eigen React-componenten voor de Storybook-documentatie, in `packages/storybook/src/components/`.

### PreviewFrame

**Locatie:** `packages/storybook/src/components/PreviewFrame.tsx`

**Doel:** visueel kader rondom story previews op docs pagina's. Verbindt visueel met CodeTabs eronder.

**Kenmerken:**

- `dsn-body` class op de wrapper div: zorgt voor correcte typography tokens (`font-size`, `font-family`, `line-height`, `font-weight`) en achtergrondkleur (`--dsn-color-neutral-bg-document`); gedrag identiek aan de afzonderlijke story-canvassen
- `sb-unstyled` class op de wrapper div: sluit de PreviewFrame en al zijn kind-elementen uit van Storybook's docs-pagina CSS-reset (`.css-qa4clq :where(div:not(.sb-unstyled, ...))`), die anders `font-size: 16px` zou opleggen en de token-waarde overschrijven
- Subtiele border (`--dsn-color-neutral-border-subtle`) en border-radius bovenaan
- Geen onderkant border: verbindt visueel met de CodeTabs eronder als één geheel

**Gebruik in docs.mdx:**

```mdx
import { PreviewFrame, CodeTabs } from './components';

<PreviewFrame>
  <Story of={ButtonStories.Default} />
</PreviewFrame>
```

### CodeTabs

**Locatie:** `packages/storybook/src/components/CodeTabs.tsx`

**Doel:** twee tabs (React en HTML/CSS) met syntax highlighting, direct onder de PreviewFrame. Beide tabs updaten live als de gebruiker props aanpast via het Controls panel.

**Props:**

| Prop   | Type     | Verplicht | Beschrijving                                                    |
| ------ | -------- | --------- | --------------------------------------------------------------- |
| `of`   | `Story`  | Ja        | Verwijzing naar de Storybook story (voor live updates)          |
| `html` | `string` | Nee       | Statische HTML/CSS code als fallback (voor wrapper componenten) |

**Hoe de tabs werken:**

- **React tab**: `Source of={story}` subscribet automatisch op `STORY_ARGS_UPDATED`. Storybook genereert de React code live op basis van de huidige args.
- **HTML/CSS tab**: `Source of={story} transform={...}` intercepteert de code-output. Als `parameters.dsn.htmlTemplate` aanwezig is in de story, roept de transform die functie aan met de live args. Anders valt het terug op de statische `html` prop.

**Gebruik in docs.mdx:**

```mdx
<CodeTabs
  of={ButtonStories.Default}
  html={`<button class="dsn-button dsn-button--strong">Tekst</button>`}
/>
```

**Visuele samenhang:**

- Geen top border: sluit naadloos aan op de PreviewFrame erboven
- Border-radius alleen onderaan
- Tab bar met token-based achtergrond en active tab kleur via `--dsn-link-color`

### Het patroon `htmlTemplate`

Elke story file definieert een `htmlTemplate` functie in `parameters.dsn`. Deze functie genereert de HTML string op basis van de huidige args en wordt door de CodeTabs HTML tab aangeroepen via `transform`.

De template **spiegelt de daadwerkelijke component-render** (elementen, klassen, attributen) en volgt de story-args zodat het codeblok live meebeweegt met de Controls. Zie [DR-2026-04](./decisions/DR-2026-04-htmltemplate-spiegelt-echte-render.md) voor de conventie en de toegestane bewuste afwijkingen (statische id's in plaats van `useId`-waarden, svg-inhoud als comment, didactische `onclick`/`popovertarget`-attributen, story-scaffolding buiten het codeblok).

**Patroon:**

```tsx
const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  parameters: {
    dsn: {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      htmlTemplate: (args: any) => {
        const cls = [
          'dsn-button',
          `dsn-button--${args.variant ?? 'strong'}`,
          `dsn-button--size-${args.size ?? 'default'}`,
          args.loading && 'dsn-button--loading',
        ]
          .filter(Boolean)
          .join(' ');
        const disabled = args.disabled || args.loading ? ' disabled' : '';
        return `<button type="button" class="${cls}"${disabled}>${args.children ?? 'Tekst'}</button>`;
      },
    },
  },
};
```

**Geen uitzonderingen meer:** sinds PR #310 hebben alle componenten een `htmlTemplate`, ook wrapper componenten zoals CheckboxGroup, RadioGroup en DateInputGroup. De statische `html` prop van CodeTabs is de fallback voor een story zonder `htmlTemplate`.

### TokenControls

**Locatie:** `packages/storybook/src/components/TokenControls.tsx`

**Doel:** keuzelijsten voor thema, modus en density op de pagina Foundations/Design Tokens

**Kenmerken:**

- De thema's komen uit `themes.json`, net als in de toolbar
- Laadt de gekozen configuratie via de loader (`getTokenLoader()`) en zet de theme-klassen op `<body>`
- De loader stuurt daarna het event `storybook-globals-updated`, waarop de tabellen hun waarden bijwerken

```mdx
<TokenControls />
```

De waarden zelf toont `TokenTable`.

### TokenTable

**Locatie:** `packages/storybook/src/components/TokenTable.tsx`

**Doel:** tabel met design tokens voor de pagina Foundations/Design Tokens: preview, naam, beschrijving en de live waarde.

Net als bij `DocsMarkdown` typ je geen tokens over. Namen en beschrijvingen komen uit `token-docs.json`; je kiest alleen welke tokens in de tabel komen:

```mdx
<TokenTable
  prefix="--dsn-color-neutral-"
  exclude="--dsn-color-neutral-inverse-"
  previewType="color"
/>

<TokenTable
  prefix="--dsn-text-font-family-"
  tokens="--dsn-heading-font-family"
/>
```

**Props:**

| Prop          | Type          | Standaard | Beschrijving                                                                        |
| ------------- | ------------- | --------- | ----------------------------------------------------------------------------------- |
| `prefix`      | `string`      | -         | Eén of meer prefixen (spatie ertussen); toont de tokens in JSON-volgorde            |
| `exclude`     | `string`      | -         | Prefixen of namen die binnen `prefix` niet meedoen, zoals de `min`/`max`-bouwstenen |
| `tokens`      | `string`      | -         | Losse tokens op naam, na de `prefix`-tokens                                         |
| `previewType` | `PreviewType` | `'none'`  | Soort visuele preview                                                               |

De live waarde leest de custom property uit de pagina en volgt dus thema, mode en density. De selectielogica staat los in `tokenSelection.ts`, zodat `tests/design-tokens-page.test.ts` dezelfde regels toepast. Die test faalt als een semantisch token (een token zonder component) in geen of in meer dan één tabel staat, als een tabel leeg is of als een losse naam niet bestaat. Een nieuw semantisch token vraagt dus hooguit een nieuwe `prefix` of tabel; meestal valt het al onder een bestaande.

**Waarden van `previewType`:**

| Waarde                  | Preview                                                       |
| ----------------------- | ------------------------------------------------------------- |
| `'color'`               | Gekleurd vlak 32×32px                                         |
| `'spacing'`             | Horizontale balk (breedte = tokenwaarde)                      |
| `'typography-size'`     | "Aa" in de tokengrootte                                       |
| `'border-radius'`       | Gevuld vlak 40×40px met border-radius toegepast               |
| `'shadow'`              | Kaartje met `box-shadow` toegepast                            |
| `'transition-duration'` | Animerende sweep-balk (animationDuration = token)             |
| `'transition-easing'`   | Stip op track (animationTimingFunction = token, vaste 1200ms) |
| `'auto'`                | Kleurvlak voor kleurtokens, geen preview voor de rest         |
| `'none'`                | Geen preview kolom                                            |

Alle kleur-previews gebruiken `--dsn-color-accent-1-inverse-bg-default` als accentkleur.

### DocsMarkdown

**Locatie:** `packages/storybook/src/components/DocsMarkdown.tsx`

**Doel:** rendert het tweede deel van een `.docs.md` (na `<!-- VOORBEELD -->`) en vervangt token-markers door een tabel uit de design tokens.

Token-tabellen schrijf je **niet** met de hand. In de Markdown staat een marker:

```markdown
## Design tokens

<!-- tokens: checkbox-group -->

<!-- tokens: grid --dsn-breakpoint-sm --dsn-breakpoint-md -->
```

- Een woord zonder `--` is een component: alle tokens uit `design-tokens/src/tokens/components/{naam}.json`.
- Een woord met `--` is één losse token, voor basistokens die een component gebruikt (zoals `--dsn-focus-*` bij Button).

Namen en descriptions komen uit `design-tokens/dist/json/token-docs.json` (export `@dsn-starter-kit/design-tokens/token-docs.json`). De token-build schrijft dat bestand met het format `json/token-docs` in `src/config/config.js`, met dezelfde naamomzetting als de CSS. Een nieuwe, hernoemde of verwijderde token en een aangepaste `$description` verschijnen zo vanzelf in Storybook.

`tests/token-docs.test.ts` bewaakt in CI dat elke marker naar een bestaand component of token wijst, dat elk component-tokenbestand ergens een marker heeft, dat er geen handgeschreven token-tabellen terugkomen, en dat token-namen in de lopende tekst bestaan. Custom properties die een component zelf zet (zoals `--dsn-stack-space`) staan niet in de JSON; noem die in de tekst onder de marker.

**Links naar een andere docs-pagina** schrijf je als `[Link](?path=/docs/components-link--docs)`. Een link die met `/docs/` begint werkt niet: de docs staan in het preview-iframe, en op GitHub Pages draait Storybook onder `/design-system-starter-kit/`. `DocsMarkdown` geeft links door aan Storybooks `AnchorMdx`, die een `?path=`-link in de Storybook-interface opent. Dat moet expliciet, want de eigen `overrides` van `DocsMarkdown` vervangen die van het Markdown-blok. `tests/docs-links.test.ts` bewaakt de vorm en controleert dat de pagina bestaat.

### TocLink

**Locatie:** `packages/storybook/src/components/TocLink.tsx`

**Doel:** anchor-navigatie binnen een Storybook docs-pagina zonder de Storybook URL te breken.

Storybook gebruikt `?path=`-gebaseerde URL-routing. Een gewone `<a href="#section">` vervangt de hele URL en laat de sidebar verdwijnen. `TocLink` onderschept de klik via `e.preventDefault()` en roept `document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' })` aan.

```tsx
<TocLink targetId="colors">Colors</TocLink>
// renders as: <a class="dsn-link" href="#colors">Colors</a>
// click: scrolls to the element with id="colors", no URL change
```

---

## Opbouw van de documentatie

### Documentatiebestanden per component

Elk component heeft **drie bestanden**:

1. **Stories-bestand** (`.stories.tsx`): interactieve voorbeelden + argTypes + `htmlTemplate`
2. **MDX-bestand** (`.docs.mdx`): de documentatie-wrapper met PreviewFrame, CodeTabs en Controls
3. **Markdown-bestand** (`.docs.md`): de Nederlandse inhoud, inclusief de koppen (Doel, Wel gebruiken als..., Goed gebruik, enz.)

### Patroon voor het stories-bestand

```tsx
// Button.stories.tsx
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Button } from '@dsn-starter-kit/components-react';
import { TEKST, rtlDecorator } from './story-helpers';

const meta: Meta<typeof Button> = {
  title: 'Components/Button',
  component: Button,
  parameters: {
    dsn: {
      htmlTemplate: (args: any) => {
        const cls = ['dsn-button', `dsn-button--${args.variant ?? 'strong'}`]
          .filter(Boolean)
          .join(' ');
        return `<button type="button" class="${cls}">${args.children ?? 'Tekst'}</button>`;
      },
    },
  },
  argTypes: {
    variant: {
      control: 'select',
      options: ['strong', 'default', 'subtle', 'link'],
    },
  },
  args: { children: TEKST },
};

export default meta;
type Story = StoryObj<typeof Button>;

export const Default: Story = {};

export const Disabled: Story = {
  args: { disabled: true },
};
```

**Hoe de docs-pagina aan het component hangt:** via `<Meta of={ButtonStories} />` in `Button.docs.mdx`. Storybook maakt daar een _attached_ docs-pagina van (tag `attached-mdx` in `index.json`) en zet die als `Docs` boven de stories in de sidebar. Het stories-bestand hoeft de MDX dus niet te importeren, en heeft geen `parameters.docs.page` nodig. Die parameter geldt alleen voor autodocs-pagina's, en autodocs staat in dit project niet aan.

Oudere stories-bestanden importeren nog `DocsPage` uit hun `.docs.mdx` en zetten `parameters.docs.page`. Dat is overbodig maar onschuldig: de import is circulair (de MDX importeert de stories terug), maar Storybook bouwt en toont die pagina's precies zo als de rest. Neem het patroon niet over in nieuwe bestanden.

**Story volgorde (standaard):**

1. `Default`
2. Individuele state stories (`Disabled`, `Invalid`, `ReadOnly`, etc.)
3. `AllStates` overzichtsstory
4. `ShortText` / `LongText` (indien van toepassing)
5. `RTL` / `RTLLongText` (bij componenten met zichtbare tekst)

**Niet toevoegen:**

- ❌ `HighContrast` stories: CSS-simulatie geeft onrealistisch beeld
- ❌ `LargeText` stories: form inputs gebruiken `clamp()` met rem-waarden; een wrapper div heeft geen effect

### Namen van stories

Storybook leidt de naam in de sidebar af uit de **export-naam**: `WithImagePreview` wordt "With Image Preview". De Engelse eis geldt dus op de export-naam:

| Patroon             | ✅ Correct                      | ❌ Niet doen                         |
| ------------------- | ------------------------------- | ------------------------------------ |
| Overzicht           | `export const AllStates`        | `export const AlleStates`            |
| Lange tekst         | `export const LongText`         | `export const LangeTekst`            |
| Korte tekst         | `export const ShortText`        | `export const KorteTekst`            |
| Met iets            | `export const WithImagePreview` | `export const MetAfbeeldingspreview` |
| Interactief variant | `export const Interactive`      | `export const Interactief`           |
| RTL                 | `export const RTL`              | `export const Rtl`                   |
| Bestandslijst       | `export const FileList`         | `export const Bestandslijst`         |

Voeg een expliciete `name` **alleen** toe wanneer die afwijkt van de afgeleide naam, bijvoorbeeld bij sentence case of leestekens die niet uit een export-naam te halen zijn. Een `name` die gelijk is aan de afgeleide naam is redundant, en de eslint-regel `storybook/no-redundant-story-name` klaagt erover.

```tsx
// ✅ Geen name nodig: Storybook maakt hier zelf 'RTL' van
export const RTL: Story = {
  decorators: [rtlDecorator],
};

// ✅ name wijkt af van de afgeleide naam ('With List Validation')
export const WithListValidation: Story = {
  name: 'With list (validation)',
};

// ❌ Redundant: dit is precies wat Storybook zelf al afleidt
export const LongText: Story = {
  name: 'Long Text',
};
```

### Patroon voor het MDX-bestand

```mdx
{/* Button.docs.mdx */}
import { Meta, Story, Controls, Markdown } from '@storybook/addon-docs/blocks';
import \* as ButtonStories from './Button.stories';
import docs from './Button.docs.md?raw';
import { PreviewFrame, CodeTabs, DocsMarkdown } from './components';

export const [intro, rest] = docs.split('<!-- VOORBEELD -->');

<Meta of={ButtonStories} />

<Markdown>{intro}</Markdown>

## Voorbeeld

<PreviewFrame>
  <Story of={ButtonStories.Default} />
</PreviewFrame>

<CodeTabs
  of={ButtonStories.Default}
  html={`<button class="dsn-button dsn-button--strong">Tekst</button>`}
/>

<Controls of={ButtonStories.Default} />

<DocsMarkdown>{rest}</DocsMarkdown>
```

### Secties van het Markdown-bestand

Elk component heeft een `.docs.md` met vaste secties in deze volgorde:

1. **Titel + korte beschrijving** (één zin)
2. **Doel**: wat doet het component en wanneer gebruik je het?
3. **Wel gebruiken als...**: bulletlijst. Formuleer elk item zo dat het de zin na het kopje afmaakt ("Je een ... wilt tonen", "De gebruiker ... moet ...")
4. **Niet gebruiken als...**: bulletlijst, zelfde zinsopbouw, met het alternatief na een dubbele punt
5. **Goed gebruik**: subsecties per onderwerp
6. **Toegankelijkheid**: toegankelijkheidsaandachtspunten
7. **Design tokens**: een marker `<!-- tokens: {component-name} -->`, geen handgeschreven tabel. `DocsMarkdown` maakt er een tabel van met namen en descriptions uit de token-JSON (zie [DocsMarkdown](#docsmarkdown))

Alle kopjes en teksten in een `.docs.md` zijn Nederlands. Bekijk `packages/storybook/src/Button.docs.md` als referentie voor toon en opmaak.

In code ziet dat er zo uit:

```markdown
<!-- Button.docs.md -->

# Button

Korte beschrijving van het component.

## Doel

Uitleg wat het component doet.

<!-- VOORBEELD -->

## Wel gebruiken als...

- De gebruiker een actie moet uitvoeren
- Je een primaire call-to-action nodig hebt

## Niet gebruiken als...

- Je naar een andere pagina wilt navigeren: gebruik dan Link

## Goed gebruik

- Gebruik duidelijke, actie-gerichte tekst

## Toegankelijkheid

- ...

## Design tokens

<!-- tokens: button -->
```

### story-helpers.tsx

**Locatie:** `packages/storybook/src/story-helpers.tsx`

Vaste tekstconstanten, decorators en `a11y`-parameters, voor consistente inhoud van stories:

```tsx
import {
  rtlDecorator,
  TEKST,
  WEINIG_TEKST,
  VEEL_TEKST,
  TEKST_AR,
  VEEL_TEKST_AR,
} from './story-helpers';
```

| Export                   | Type        | Gebruik                                                                                                        |
| ------------------------ | ----------- | -------------------------------------------------------------------------------------------------------------- |
| `TEKST`                  | `string`    | Default tekst voor de meeste stories                                                                           |
| `WEINIG_TEKST`           | `string`    | Korte tekst voor ShortText stories                                                                             |
| `VEEL_TEKST`             | `string`    | Lange tekst voor LongText stories                                                                              |
| `TEKST_AR`               | `string`    | Arabische tekst voor RTL stories                                                                               |
| `WEINIG_TEKST_AR`        | `string`    | Korte Arabische tekst                                                                                          |
| `VEEL_TEKST_AR`          | `string`    | Lange Arabische tekst                                                                                          |
| `rtlDecorator`           | `Decorator` | Voegt RTL richting toe aan de story iframe                                                                     |
| `BARE_FORM_CONTROL_A11Y` | `object`    | `a11y`-parameter voor stories van een los formulierveld, zie [Een uitzondering maken](#een-uitzondering-maken) |
| `REPEATED_LANDMARK_A11Y` | `object`    | `a11y`-parameter voor een overzichtsstory met hetzelfde landmark meer dan eens                                 |

Voor lange tekst in stories, gebruik altijd de gedeelde constanten uit `packages/storybook/src/story-helpers.tsx`. Importeer ze nooit opnieuw als losse string.

```tsx
import {
  VEEL_TEKST,
  WEINIG_TEKST,
  TEKST,
  VEEL_TEKST_AR,
} from './story-helpers';

// ✅ Lange bestandsnaam
args: {
  fileName: `${VEEL_TEKST}.pdf`;
}

// ✅ Lange labeltekst
args: {
  label: VEEL_TEKST;
}

// ❌ Nooit een eigen lange string verzinnen
args: {
  fileName: 'dit-is-een-heel-lange-naam-die-afgekapt-moet-worden.pdf';
}
```

### Docs vooraan

`storybook-multilevel-sort` zorgt dat de docs-pagina's vooraan staan:

```ts
configureSort({
  typeOrder: ['docs', 'story'],
});
```

**Opbouw van de zijbalk:**

```
Components
  ├── Button
  │   ├── Docs (appears first)
  │   ├── Default
  │   ├── Strong
  │   └── Loading
  └── Icon
      ├── Docs (appears first)
      ├── Default
      └── Sizes
```

---

## Werkwijze

### Storybook draaien

```bash
# Start Storybook
pnpm dev

# Build static Storybook
pnpm --filter @dsn-starter-kit/storybook build
```

### Documentatie voor een nieuw component toevoegen

1. **Maak het stories-bestand**: `ComponentName.stories.tsx`
   - Voeg `parameters.dsn.htmlTemplate` toe, met een functie die HTML genereert
   - Importeer de tekstconstanten uit `story-helpers.tsx`
2. **Maak het MDX-bestand**: `ComponentName.docs.mdx`
   - Koppel de pagina aan de stories met `<Meta of={ComponentNameStories} />`
   - Zet de story in `<PreviewFrame>`
   - Voeg `<CodeTabs of={} html="..." />` toe
3. **Maak het markdown-bestand**: `ComponentName.docs.md`
   - Volg de vaste opbouw van de secties
   - Onder `## Design tokens` een marker `<!-- tokens: component-name -->`, geen tabel (zie DocsMarkdown)
4. **Test het wisselen van thema**: controleer of alle thema's en modi werken
5. **Controleer beide tabs**: kijk of de tabs React en HTML/CSS de juiste, dynamische code tonen

### Imports controleren met TypeScript

Na het toevoegen of wijzigen van imports altijd controleren op ontbrekende of ongebruikte imports:

```bash
pnpm --filter storybook exec tsc --noEmit 2>&1 | grep "TS2304\|TS6133"
```

---

## Functies van Storybook

### Toolbar-knoppen

- **Theme**: wisselen tussen de thema's in `themes.json` (Start, Wireframe en elke themamap die je toevoegt)
- **Mode**: wisselen tussen lichte en donkere modus
- **Density**: wisselen tussen fluid tekst en ruimte (`default`) en vaste maten (`information-dense`)

### Addons

- `@storybook/addon-docs`: de docs-pagina's
- `@storybook/addon-a11y`: toegankelijkheid testen
- `@storybook/addon-links`: navigeren tussen stories
- `@storybook/addon-themes`: hulpmiddelen voor thema's

De volgorde in de zijbalk komt van `storybook-multilevel-sort`. Dat is geen addon, maar een functie die `main.ts` aanroept.

### Toegankelijkheid testen

Elke story krijgt automatisch toegankelijkheidscontroles van axe via `@storybook/addon-a11y`: ontbrekende namen en labels, kleurcontrast, ARIA-attributen, landmarks en meer. In Storybook zie je de uitkomst in het paneel Accessibility.

#### In CI: elke overtreding is een fout

`preview.ts` zet globaal `parameters: { a11y: { test: 'error' } }`. De CI-job "Storybook tests" draait `@storybook/test-runner` over alle stories, en een story met een axe-overtreding faalt dan, net als een story die een fout gooit. Zonder deze instelling geldt de standaard van de addon, `'todo'`: dan staat er alleen een waarschuwing in de output en blijft de job groen.

| Waarde    | Gevolg in de test-runner               |
| --------- | -------------------------------------- |
| `'error'` | De story faalt (de globale instelling) |
| `'todo'`  | Alleen een waarschuwing in de output   |
| `'off'`   | axe draait niet in de test-runner      |

Lokaal draai je hetzelfde zo, met een gebouwde Storybook:

```bash
pnpm build
npx http-server packages/storybook/dist --port 6006 --silent &
pnpm --filter @dsn-starter-kit/storybook test-storybook --url http://localhost:6006
```

De test-runner meet alleen de standaardinstellingen van de toolbar: thema Start, lichte modus, density `default`. Contrast in de donkere modus of een ander thema valt er dus buiten.

#### Een uitzondering maken

Los een overtreding bij voorkeur op in het component of de story. Is de overtreding inherent aan wat de story laat zien, zet dan alleen de regel uit die niet van toepassing is, op het kleinste niveau (story vóór meta), met een comment waarom. De andere regels blijven dan gewoon meetellen.

```tsx
// Shows both footers side by side; on a page there is only one.
export const AllVariants: Story = {
  parameters: {
    a11y: {
      options: { rules: { 'landmark-unique': { enabled: false } } },
    },
  },
};
```

Voor twee terugkerende gevallen staan kant-en-klare parameters in `story-helpers.tsx`:

| Constante                | Wanneer                                                                                                                                       | Regels uit                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `BARE_FORM_CONTROL_A11Y` | Stories van een los formulierveld (TextInput, Select, …) zonder label. Het label komt van FormField, dat eigen stories heeft. Op meta-niveau. | `label`, `select-name`                                 |
| `REPEATED_LANDMARK_A11Y` | Een overzichtsstory die hetzelfde landmark meer dan eens toont, zoals AllVariants van PageFooter of TableOfContents.                          | `landmark-unique`, `landmark-no-duplicate-contentinfo` |

Kun je een overtreding niet meteen oplossen en is er geen regel die terecht uit kan, zet de story dan tijdelijk op `a11y: { test: 'todo' }`, met een comment dat naar een issue verwijst. Zet nooit `test: 'off'` of `disable: true` om een rode build groen te krijgen.

---

## Gerelateerde documentatie

- **[Architectuur](./01-architecture.md)**: architectuur van de thema's
- **[Componenten](./03-components.md)**: overzicht van alle componenten en hun bronbestanden
- **[Ontwikkelworkflow](./04-development-workflow.md)**: richtlijnen voor ontwikkeling
