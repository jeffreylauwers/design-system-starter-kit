# Design System Starter Kit

Een white-label design system starter kit, klaar voor productie, gebouwd met design tokens, HTML/CSS-componenten, React-componenten en uitgebreide documentatie.

**Nieuw hier?** Begin met [Aan de slag](./docs/00-getting-started.md): daarmee ga je in minder dan vijf minuten van installatie naar je eerste component. De rest van dit bestand is naslag voor wie bijdraagt aan of het project onderhoudt.

## Packages

Deze monorepo bevat de volgende packages:

- **[@dsn-starter-kit/design-tokens](./packages/design-tokens)**: design tokens (kleuren, typografie, ruimte, enz.)
- **[@dsn-starter-kit/core](./packages/core)**: basisutilities en globale stijlen (CSS-reset, utility-classes)
- **[@dsn-starter-kit/components-html](./packages/components-html)**: pure HTML/CSS-componenten
- **[@dsn-starter-kit/components-react](./packages/components-react)**: React-componenten met TypeScript
- **[@dsn-starter-kit/components-web](./packages/components-web)**: Web Components (uitgefaseerd, verdwijnt in 8.0.0; zie [DR-2026-23](./docs/decisions/DR-2026-23-geen-webcomponenten-laag.md))
- **[@dsn-starter-kit/storybook](./packages/storybook)**: documentatie en showcase van de componenten

Interne packages (niet gepubliceerd op npm):

- **[@dsn-starter-kit/figma-sync](./packages/figma-sync)**: genereert Figma node specs uit de HTML/CSS-laag
- **[@dsn-starter-kit/figma-plugin](./packages/figma-plugin)**: Figma-plugin die de gegenereerde variables en componentspecs in Figma zet
- **[@dsn-starter-kit/theme-engine](./packages/theme-engine)**: de berekeningen achter de thema's: kleurgroepen in OKLCH met de contrastregels van WCAG, en het genereren van de kleur-tokens van een thema uit zijn `theme.config.json`
- **[@dsn-starter-kit/codemods](./packages/codemods)**: codemods die een breaking change in klassen, tokens en importpaden doorvoeren in de code van een afnemer (`pnpm codemod`)
- **[@dsn-starter-kit/theme-configurator](./packages/theme-configurator)**: interactieve themaconfigurator voor white-label thema's, live op [/theme-configurator/](https://jeffreylauwers.github.io/design-system-starter-kit/theme-configurator/)

## Snel aan de slag

### Optie A: installeren vanuit npm (aanbevolen voor gebruikers)

Alle packages staan op npm onder de scope `@dsn-starter-kit`:

```bash
pnpm add @dsn-starter-kit/components-react @dsn-starter-kit/core
```

```tsx
import '@dsn-starter-kit/core/css'; // design tokens + reset
import '@dsn-starter-kit/components-react/css'; // all component styles
import { Button, Stack, Heading } from '@dsn-starter-kit/components-react';
```

### Optie B: de repository clonen (voor bijdragers en forks)

### Vereisten

- Node.js 20+ (LTS aanbevolen)
- PNPM 8+

Installeer PNPM als je dat nog niet hebt:

```bash
npm install -g pnpm
```

### Installatie

```bash
# Clone the repository
git clone https://github.com/jeffreylauwers/design-system-starter-kit.git
cd design-system-starter-kit

# Install dependencies
pnpm install

# Build design tokens
pnpm build:tokens

# Start Storybook
pnpm dev
```

Storybook opent op [http://localhost:6006](http://localhost:6006)

## Ontwikkeling

### Beschikbare scripts

```bash
# Build all packages (in correct dependency order)
pnpm build

# Build specific layers
pnpm build:tokens      # Design tokens only
pnpm build:core        # Core utilities
pnpm build:components  # All component packages
pnpm build:storybook   # Storybook static site

# Build the Figma chain (tokens, variables, component specs, plugin)
pnpm build:figma

# Watch design tokens for changes
pnpm --filter @dsn-starter-kit/design-tokens watch

# Start Storybook in development mode
pnpm dev

# Run tests (2233 tests across 88 test suites)
pnpm test

# Run tests in watch mode
pnpm test:watch

# TypeScript type checking (all packages)
pnpm type-check

# Lint code
pnpm lint

# Fix linting issues
pnpm lint:fix

# Format code
pnpm format

# Check if code is formatted
pnpm format:check

# Clean all build artifacts and node_modules
pnpm clean
```

### Build-pipeline

Het buildsysteem bouwt de packages in de juiste volgorde van afhankelijkheden:

1. **Design tokens** (`@dsn-starter-kit/design-tokens`): genereert CSS-, SCSS-, JS- en JSON-bestanden
2. **Core** (`@dsn-starter-kit/core`): bouwt de utilities en basisstijlen
3. **Componenten** (`@dsn-starter-kit/components-html`, `@dsn-starter-kit/components-react`, `@dsn-starter-kit/components-web`): bouwt alle componentpackages
4. **Storybook** (`@dsn-starter-kit/storybook`): genereert de statische documentatiesite

Het genereren van de iconen zit automatisch in de build-stap van de React-componenten.

De publiceerbare JavaScript-packages (`core`, `components-react`, `components-web`, `design-tokens`) worden gebundeld met [tsdown](https://tsdown.dev/). Elk levert zowel ESM (`dist/index.mjs`) als CommonJS (`dist/index.cjs`), met typedeclaraties per formaat, zodat `import` en `require` allebei werken. Het JavaScript bevat geen CSS-imports; daardoor kan Node de packages zelf laden voor server-side rendering.

### Werken met packages

```bash
# Build a specific package
pnpm --filter @dsn-starter-kit/design-tokens build

# Add dependency to a package
pnpm --filter @dsn-starter-kit/components-react add react

# Add dev dependency to root
pnpm add -Dw eslint

# Run script in all packages
pnpm -r build
```

## Design tokens

Design tokens zijn de basis van het systeem. Ze zijn geordend in drie niveaus:

1. **Core-tokens**: universele waarden (randen, ruimte, typografie, maten)
2. **Thema-tokens**: kleurwaarden per thema (licht, donker)
3. **Semantische tokens**: verwijzingen op componentniveau (bijv. form-control)

Soorten tokens:

- **Typografie**: fonts, groottes, gewichten, regelhoogtes (fluid-schaal: min bij 360px, max bij 1440px)
- **Ruimte**: vijf soorten (block, inline, text, column, row), fluid bij density `default`
- **Kleuren**: 10 semantische kleurgroepen in lichte en donkere modus
- **Maten**: icoongroottes gekoppeld aan de typografie (fluid, schalen mee met de viewport)
- **Randen**: afronding en dikte
- **Schaduwen**: 3 niveaus
- **Focus**: toegankelijke focusindicatoren
- **Formuliercontrols**: tokens voor rand, ruimte, typografie en kleur van formulierelementen (7 toestanden)
- **Formuliercomponenten**: 28 formuliercomponenten, gedekt door 24 token-bestanden (EmailInput, NumberInput, TelephoneInput, FormFieldset en FormFieldLegend hebben er geen eigen en gebruiken de gedeelde tokens van `form-control`)

Alle tokens (~1540 per configuratie) worden gebouwd met [Style Dictionary](https://amzn.github.io/style-dictionary/) en geëxporteerd als:

- CSS custom properties
- SCSS-variabelen
- JavaScript/TypeScript-modules (met getypeerde exports)
- JSON

## Componenten

### Componenten importeren

Het package met React-componenten heeft een barrel export, zodat je makkelijk importeert:

```tsx
// Import multiple components at once
import {
  Button,
  TextInput,
  Heading,
  Icon,
} from '@dsn-starter-kit/components-react';

// Or import individually (if preferred)
import { Button } from '@dsn-starter-kit/components-react/Button';
```

Alle componenten zijn volledig getypeerd met TypeScript en hebben uitgebreide JSDoc-documentatie.

### Huidige componenten

**Layoutcomponenten (10)**

| Component           | HTML/CSS | React | Web Component |
| ------------------- | -------- | ----- | ------------- |
| **ActionGroup**     | Ja       | Ja    | Nee           |
| **Body**            | Ja       | Ja    | Nee           |
| **BreakoutSection** | Ja       | Ja    | Nee           |
| **Container**       | Ja       | Ja    | Nee           |
| **Grid**            | Ja       | Ja    | Nee           |
| **GridItem**        | Ja       | Ja    | Nee           |
| **Hero**            | Ja       | Ja    | Nee           |
| **PageBody**        | Ja       | Ja    | Nee           |
| **PageLayout**      | Ja       | Ja    | Nee           |
| **Stack**           | Ja       | Ja    | Nee           |

**Contentcomponenten (14)**

| Component         | HTML/CSS | React | Web Component |
| ----------------- | -------- | ----- | ------------- |
| **Button**        | Ja       | Ja    | Ja            |
| **ButtonLink**    | Ja       | Ja    | Nee           |
| **CodeBlock**     | Ja       | Ja    | Nee           |
| **Heading**       | Ja       | Ja    | Ja            |
| **HeadingGroup**  | Ja       | Ja    | Nee           |
| **Icon**          | Ja       | Ja    | Ja            |
| **IconList**      | Ja       | Ja    | Nee           |
| **Image**         | Ja       | Ja    | Nee           |
| **Link**          | Ja       | Ja    | Ja            |
| **LinkButton**    | Ja       | Ja    | Nee           |
| **OrderedList**   | Ja       | Ja    | Ja            |
| **Paragraph**     | Ja       | Ja    | Ja            |
| **PreHeading**    | Ja       | Ja    | Nee           |
| **UnorderedList** | Ja       | Ja    | Ja            |

**Weergave- en feedbackcomponenten (18)**

| Component       | HTML/CSS | React | Web Component |
| --------------- | -------- | ----- | ------------- |
| **Alert**       | Ja       | Ja    | Nee           |
| **Backdrop**    | Ja       | Ja    | Nee           |
| **Card**        | Ja       | Ja    | Nee           |
| **ColorSwatch** | Ja       | Ja    | Nee           |
| **DataList**    | Ja       | Ja    | Nee           |
| **Details**     | Ja       | Ja    | Nee           |
| **DotBadge**    | Ja       | Ja    | Nee           |
| **Drawer**      | Ja       | Ja    | Nee           |
| **File**        | Ja       | Ja    | Nee           |
| **FileList**    | Ja       | Ja    | Nee           |
| **ModalDialog** | Ja       | Ja    | Nee           |
| **Note**        | Ja       | Ja    | Nee           |
| **NumberBadge** | Ja       | Ja    | Nee           |
| **Popover**     | Ja       | Ja    | Nee           |
| **ProgressBar** | Ja       | Ja    | Nee           |
| **Spinner**     | Ja       | Ja    | Nee           |
| **StatusBadge** | Ja       | Ja    | Nee           |
| **Table**       | Ja       | Ja    | Nee           |

**Navigatiecomponenten (7)**

| Component                | HTML/CSS | React | Web Component |
| ------------------------ | -------- | ----- | ------------- |
| **BreadcrumbNavigation** | Ja       | Ja    | Nee           |
| **Menu**                 | Ja       | Ja    | Nee           |
| **MenuButton**           | Ja       | Ja    | Nee           |
| **MenuLink**             | Ja       | Ja    | Nee           |
| **PageFooter**           | Ja       | Ja    | Nee           |
| **PageHeader**           | Ja       | Ja    | Nee           |
| **TableOfContents**      | Ja       | Ja    | Nee           |

**Brandingcomponenten (1)**

| Component | HTML/CSS | React | Web Component |
| --------- | -------- | ----- | ------------- |
| **Logo**  | Ja       | Ja    | Nee           |

**Toegankelijkheidscomponenten (1)**

| Component    | HTML/CSS | React | Web Component |
| ------------ | -------- | ----- | ------------- |
| **SkipLink** | Ja       | Ja    | Nee           |

**Formuliercomponenten (28)**

| Component                 | HTML/CSS | React | Web Component |
| ------------------------- | -------- | ----- | ------------- |
| **Checkbox**              | Ja       | Ja    | Nee           |
| **CheckboxGroup**         | Ja       | Ja    | Nee           |
| **CheckboxOption**        | Ja       | Ja    | Nee           |
| **ColorInput**            | Ja       | Ja    | Nee           |
| **DateInput**             | Ja       | Ja    | Nee           |
| **DateInputGroup**        | Ja       | Ja    | Nee           |
| **EmailInput**            | Ja       | Ja    | Nee           |
| **FileInput**             | Ja       | Ja    | Nee           |
| **FormField**             | Ja       | Ja    | Nee           |
| **FormFieldDescription**  | Ja       | Ja    | Nee           |
| **FormFieldErrorMessage** | Ja       | Ja    | Nee           |
| **FormFieldLabel**        | Ja       | Ja    | Nee           |
| **FormFieldLegend**       | Ja       | Ja    | Nee           |
| **FormFieldset**          | Ja       | Ja    | Nee           |
| **FormFieldStatus**       | Ja       | Ja    | Nee           |
| **NumberInput**           | Ja       | Ja    | Nee           |
| **OptionLabel**           | Ja       | Ja    | Nee           |
| **PasswordInput**         | Ja       | Ja    | Nee           |
| **Radio**                 | Ja       | Ja    | Nee           |
| **RadioGroup**            | Ja       | Ja    | Nee           |
| **RadioOption**           | Ja       | Ja    | Nee           |
| **RangeInput**            | Ja       | Ja    | Nee           |
| **SearchInput**           | Ja       | Ja    | Nee           |
| **Select**                | Ja       | Ja    | Nee           |
| **TelephoneInput**        | Ja       | Ja    | Nee           |
| **TextArea**              | Ja       | Ja    | Nee           |
| **TextInput**             | Ja       | Ja    | Nee           |
| **TimeInput**             | Ja       | Ja    | Nee           |

Zie de [documentatie](./docs/) voor alle details en specificaties van de componenten.

### Componenten combineren

Componenten zijn ontworpen om samen te werken:

**Layoutcomponenten**

```jsx
// React: Container as a visual frame for related content
<Container>
  <Heading level={2}>Sectie</Heading>
  <Paragraph>Inhoud van de container.</Paragraph>
</Container>

// React: Elevated container with a shadow (e.g. a card)
<Container elevated as="article">
  <Paragraph>Dit is een elevated container.</Paragraph>
</Container>

// React: Grid with Containers as items
<Grid contained>
  <GridItem colSpan={8}><Container>Hoofdinhoud</Container></GridItem>
  <GridItem colSpan={4}><Container>Sidebar</Container></GridItem>
</Grid>
```

**Contentcomponenten**

```jsx
// React: Button with icon
<Button variant="strong" size="default">
  <Icon name="check" size="sm" />
  Wijzigingen opslaan
</Button>

// React: Button loading state (animated loader replaces iconStart)
<Button loading>Opslaan...</Button>

// React: External link (visible hint, no icon)
<Link href="https://example.com" external>Naar example.com</Link>
```

```html
<!-- Web Component: Button with icon -->
<dsn-button variant="strong" size="default">
  <dsn-icon name="check" size="sm"></dsn-icon>
  Wijzigingen opslaan
</dsn-button>

<!-- Web Component: External link -->
<dsn-link href="https://example.com" external>Naar example.com</dsn-link>
```

**Formuliercomponenten**

```jsx
// React: Complete form field with text input
<FormField
  label="E-mailadres"
  htmlFor="email"
  description="We delen je e-mailadres nooit"
  error={errors.email}
>
  <EmailInput
    id="email"
    invalid={!!errors.email}
    value={email}
    onChange={(e) => setEmail(e.target.value)}
  />
</FormField>

// React: Checkbox group with fieldset/legend
<FormFieldset
  legend="Meldingen"
  description="Kies hoe je meldingen wilt ontvangen"
>
  <CheckboxGroup>
    <CheckboxOption label="Per e-mail" value="email" />
    <CheckboxOption label="Per sms" value="sms" />
    <CheckboxOption label="Pushmeldingen" value="push" />
  </CheckboxGroup>
</FormFieldset>

// React: Radio group
<FormFieldset legend="Bezorging">
  <RadioGroup>
    <RadioOption label="Standaard" name="delivery" value="standard" />
    <RadioOption label="Express" name="delivery" value="express" />
  </RadioGroup>
</FormFieldset>
```

## Toegankelijkheid

Toegankelijkheid zit er vanaf het begin in:

- Voldoet aan WCAG 2.2 niveau AA
- Juiste semantische HTML
- Ondersteuning voor toetsenbordnavigatie
- Focusbeheer
- ARIA-attributen waar nodig
- Voldoende kleurcontrast
- Aanraakdoelen van minstens 48px
- Utility-class `.sr-only` voor inhoud die visueel verborgen is maar wel bereikbaar voor schermlezers
- Externe links hebben een zichtbare hint "(opent in nieuw tabblad)"

## Thema's

Donkere modus werkt zonder extra werk:

```css
/* Light theme (default) */
@import '@dsn-starter-kit/design-tokens/css';

/* Dark theme */
@import '@dsn-starter-kit/design-tokens/css/dark';
```

```ts
// JavaScript (typed exports)
import { DsnColorNeutralBgDocument } from '@dsn-starter-kit/design-tokens';
import { DsnColorNeutralBgDocument as Dark } from '@dsn-starter-kit/design-tokens/dark';
```

Wissel van thema door CSS-bestanden te verwisselen of met CSS custom properties.

## Documentatie

Uitgebreide documentatie staat in de map `/docs`:

- **[Documentatie-index](./docs/)**: overzicht van alle documentatie
- **[Architectuur](./docs/01-architecture.md)**: het tokensysteem en de configuratie met drie assen
- **[Design tokens-referentie](./docs/02-design-tokens-reference.md)**: alle tokenwaarden en schalen
- **[Componenten](./docs/03-components.md)**: overzicht van alle componenten en hun bronbestanden
- **[Ontwikkelworkflow](./docs/04-development-workflow.md)**: richtlijnen voor ontwikkeling
- **[Storybook-configuratie](./docs/05-storybook-configuration.md)**: opzet van de documentatie
- **[Changelog](./docs/changelog.md)**: versiegeschiedenis

## Codekwaliteit

- **Pre-commit hooks** via Husky + lint-staged (ESLint + Prettier)
- **Type-check** in alle packages (`pnpm type-check`)
- **2233 tests** voor React-componenten, Web Components en utilities
- **CI/CD** via GitHub Actions (lint, type-check, test, build)

## Techniek

- **Bundler voor de libraries:** tsdown (rolldown + oxc), uitvoer in ESM + CommonJS voor de gepubliceerde packages
- **Buildtool voor de apps:** Vite (Storybook, themaconfigurator)
- **Tokenverwerking:** Style Dictionary 4.4.0 (DTCG-formaat)
- **Web Components:** vanilla TypeScript (Shadow DOM)
- **React:** 18+
- **TypeScript:** 5.3+
- **Testen:** Vitest + React Testing Library
- **Documentatie:** Storybook 10.3.6
- **CI/CD:** GitHub Actions
- **Package manager:** PNPM 8+
- **Codekwaliteit:** Husky, lint-staged, ESLint, Prettier
- **CSS:** custom properties (geen preprocessor nodig)

## Licentie

MIT - Jeffrey Lauwers

## Links

- [Repository](https://github.com/jeffreylauwers/design-system-starter-kit)
- [Storybook](https://jeffreylauwers.github.io/design-system-starter-kit/)
- [Documentatie](./docs/)

---

**Gemaakt door Jeffrey Lauwers**
