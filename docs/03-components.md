# Componenten

**Laatst bijgewerkt:** 23 december 2026

Volledige specificaties en richtlijnen voor de componenten van de Design System Starter Kit.

---

## Inhoud

1. [Richtlijnen voor componenten](#richtlijnen-voor-componenten)
2. [Layoutcomponenten](#layoutcomponenten)
3. [Contentcomponenten](#contentcomponenten)
4. [Weergave- en feedbackcomponenten](#weergave--en-feedbackcomponenten)
5. [Navigatiecomponenten](#navigatiecomponenten)
6. [Brandingcomponenten](#brandingcomponenten)
7. [Toegankelijkheidscomponenten](#toegankelijkheidscomponenten)
8. [Formuliercomponenten](#formuliercomponenten)
9. [Web Components registreren](#web-components-registreren)

---

## Richtlijnen voor componenten

### Componenten importeren

**React-componenten**: gebruik voor het gemak de barrel export:

```tsx
// ✅ Recommended: Import multiple components at once
import {
  Button,
  TextInput,
  Heading,
  FormField,
  Icon,
} from '@dsn-starter-kit/components-react';

// Also supported: Import individually
import { Button } from '@dsn-starter-kit/components-react/Button';
```

**Alle React-componenten zijn volledig getypeerd** en hebben JSDoc-documentatie met voorbeelden.

### Token-architectuur van componenten

**BELANGRIJK:** alle componenten MOETEN component-tokens gebruiken, niet rechtstreeks semantische tokens.

#### Token-hiërarchie

```
Component CSS → Component Tokens → Semantic Tokens → Values
```

**Waarom component-tokens:**

- De stijl van een component staat op één plek
- Eenvoudig te themen (pas tokens aan, niet de CSS)
- Ondersteuning voor meerdere merken
- In lijn met de standaarden voor design tokens
- Een schaalbare architectuur

### BEM-naamgeving

**Block Element Modifier**

```css
.dsn-button {
} /* Block */
.dsn-button__icon {
} /* Element */
.dsn-button--strong {
} /* Modifier */
.dsn-button--size-small {
} /* Modifier */
```

### Componenten combineren

Componenten zijn ontworpen om samen te werken:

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

// React: Date input group
<FormFieldset legend="Geboortedatum" description="Bijvoorbeeld: 15 3 1990">
  <DateInputGroup
    id="dob"
    value={value}
    onChange={setValue}
  />
</FormFieldset>
```

---

## Layoutcomponenten

Layout components bieden structuur voor paginalayouts. ActionGroup groepeert gerelateerde acties; Body stelt document-level cascade stijlen in; BreakoutSection laat een sectie uitslaan tot de volledige viewportbreedte; Container heeft een visuele stijl; Grid en Stack zijn pure CSS-utilities.

### ActionGroup

Groepeert gerelateerde acties en verzorgt de lay-out van Buttons en Links. Horizontale richting (default) wraps automatisch bij smalle viewports; verticale richting via modifier.

**HTML/CSS:**

```html
<!-- Horizontaal (default) -->
<ul class="dsn-action-group" aria-label="Acties">
  <li class="dsn-action-group__item">
    <button class="dsn-button dsn-button--strong dsn-button--size-default">
      <span class="dsn-button__label">Opslaan</span>
    </button>
  </li>
  <li class="dsn-action-group__item">
    <button class="dsn-button dsn-button--subtle dsn-button--size-default">
      <span class="dsn-button__label">Annuleren</span>
    </button>
  </li>
</ul>

<!-- Verticaal -->
<ul class="dsn-action-group dsn-action-group--vertical" aria-label="Acties">
  <li class="dsn-action-group__item">
    <button class="dsn-button dsn-button--strong dsn-button--size-default">
      <span class="dsn-button__label">Primaire actie</span>
    </button>
  </li>
  <li class="dsn-action-group__item">
    <button class="dsn-button dsn-button--subtle dsn-button--size-default">
      <span class="dsn-button__label">Secundaire actie</span>
    </button>
  </li>
</ul>
```

**React:**

```tsx
// Horizontaal (default)
<ActionGroup>
  <Button variant="strong">Opslaan</Button>
  <Button variant="subtle">Annuleren</Button>
</ActionGroup>

// Verticaal
<ActionGroup direction="vertical">
  <Button variant="strong">Primaire actie</Button>
  <Button variant="subtle">Secundaire actie</Button>
</ActionGroup>
```

**Props:** `direction` (`'horizontal'` | `'vertical'`, default `'horizontal'`), `aria-label` (default `'Acties'`), `children`.

**Locatie:** `packages/components-{html|react}/src/ActionGroup/`

**Design tokens:** `--dsn-action-group-column-gap` (12px: horizontale ruimte tussen acties), `--dsn-action-group-row-gap` (4px: ruimte tussen gewrapte rijen).

**Toegankelijkheid:** ActionGroup rendert als `<ul aria-label="...">` met elke actie in een `<li class="dsn-action-group__item">`, zodat screenreaders het aantal acties en de groepsnaam aankondigen (issue #295). Zonder eigen `aria-label` valt de groep terug op `"Acties"`.

---

### Body

Stelt document-level CSS stijlen in zodat alle child-elementen via de CSS cascade automatisch de juiste typografie, kleur en achtergrond erven.

**HTML/CSS:**

```html
<body class="dsn-body">
  <!-- paginainhoud -->
</body>
```

**React:**

```tsx
<Body>{/* paginainhoud */}</Body>
```

**Props:** Geen custom props: `Body` accepteert alle standaard `HTMLDivElement` attributen.

**Gebruik:** Zet `dsn-body` op het `<body>` element in je HTML template, of gebruik de React `<Body>` component als root-wrapper. In Storybook is `dsn-body` via de global decorator automatisch op alle stories van toepassing.

**Design tokens:** Geen component tokens: verwijst rechtstreeks naar globale tokens: `--dsn-color-neutral-bg-document`, `--dsn-color-neutral-color-document`, `--dsn-text-font-family-default`, `--dsn-text-font-size-md`, `--dsn-text-line-height-md`, `--dsn-text-font-weight-default`.

---

### BreakoutSection

Laat een sectie "uitslaan" buiten een beperkte paginabreedte om de volledige viewportbreedte te beslaan via `margin-inline: calc(50% - 50vw)`. Bedoeld voor gebruik binnen `PageBody`, die `overflow-x: clip` heeft zodat er geen horizontale scrolbalk verschijnt.

**HTML/CSS:**

```html
<section
  class="dsn-breakout-section"
  style="background-color: var(--dsn-color-accent-1-bg-default);"
>
  <!-- inhoud die de volledige viewportbreedte beslaat -->
  <div
    style="max-inline-size: var(--dsn-page-max-inline-size); margin-inline: auto; padding-inline: var(--dsn-page-body-padding-inline);"
  >
    <h2>Sectietitel</h2>
    <p>Inhoud herbeperkt via inner wrapper.</p>
  </div>
</section>
```

**React:**

```tsx
<BreakoutSection
  style={{ backgroundColor: 'var(--dsn-color-accent-1-bg-default)' }}
>
  <div
    style={{
      maxInlineSize: 'var(--dsn-page-max-inline-size)',
      marginInline: 'auto',
      paddingInline: 'var(--dsn-page-body-padding-inline)',
    }}
  >
    <Heading level={2}>Sectietitel</Heading>
    <Paragraph>Inhoud herbeperkt via inner wrapper.</Paragraph>
  </div>
</BreakoutSection>
```

**Props:** `as` (`div` | `section` | `article` | `aside`, default `section`), `children`.

**Vereiste:** Gebruik alleen binnen `PageBody` of een parent met `overflow-x: clip`.

**Design tokens:**

| Token                                       | Waarde                    | Beschrijving                                                                     |
| ------------------------------------------- | ------------------------- | -------------------------------------------------------------------------------- |
| `--dsn-breakout-section-border-block-width` | `{dsn.border.width.thin}` | Transparante border-block — zichtbaar als sectieafbakening in forced-colors mode |

Gebruikt ook `--dsn-page-max-inline-size` en `--dsn-page-body-padding-inline` voor de inner wrapper (verantwoordelijkheid van de consumer).

---

### Hero

Prominente introductiesectie direct onder de `PageHeader`. Beslaat de volledige paginabreedte via het BreakoutSection-patroon (`margin-inline: calc(50% - 50vw)`). Vereist een parent met `overflow-x: clip` (standaard aanwezig in `dsn-page-body`).

**HTML/CSS:**

```html
<section class="dsn-hero" aria-labelledby="hero-heading">
  <div class="dsn-hero__inner">
    <div class="dsn-hero__content">
      <h1 id="hero-heading">Paginatitel</h1>
      <p class="dsn-paragraph dsn-paragraph--lead">Introductietekst.</p>
    </div>
  </div>
</section>

<!-- Inverse variant -->
<section class="dsn-hero dsn-hero--inverse" aria-labelledby="hero-heading">
  ...
</section>

<!-- Achtergrondafbeelding -->
<section
  class="dsn-hero dsn-hero--image"
  style="--dsn-hero-bg-image: url('/hero.jpg')"
  aria-labelledby="hero-heading"
>
  ...
</section>

<!-- Afbeelding met kleuroverlay (blend) -->
<section
  class="dsn-hero dsn-hero--image dsn-hero--image-blend"
  style="--dsn-hero-bg-image: url('/hero.jpg')"
  aria-labelledby="hero-heading"
>
  ...
</section>

<!-- Gecentreerde inhoud -->
<section class="dsn-hero dsn-hero--align-center" aria-labelledby="hero-heading">
  ...
</section>
```

**React:**

```tsx
<Hero aria-labelledby="hero-heading">
  <Stack space="lg">
    <Heading level={1} id="hero-heading">
      Paginatitel
    </Heading>
    <Paragraph variant="lead">Introductietekst.</Paragraph>
    <ActionGroup>
      <ButtonLink href="/start" variant="strong" size="large">
        Aan de slag
      </ButtonLink>
    </ActionGroup>
  </Stack>
</Hero>;

{
  /* Inverse variant */
}
<Hero variant="inverse" aria-labelledby="hero-heading">
  ...
</Hero>;

{
  /* Achtergrondafbeelding met blend */
}
<Hero
  variant="image-blend"
  backgroundImage="/hero.jpg"
  aria-labelledby="hero-heading"
>
  ...
</Hero>;

{
  /* Gecentreerde inhoud */
}
<Hero align="center" aria-labelledby="hero-heading">
  ...
</Hero>;
```

**Props:**

| Prop              | Type                                                 | Default     | Beschrijving                                                      |
| ----------------- | ---------------------------------------------------- | ----------- | ----------------------------------------------------------------- |
| `variant`         | `'default' \| 'inverse' \| 'image' \| 'image-blend'` | `'default'` | Achtergrondstijl                                                  |
| `backgroundImage` | `string`                                             | —           | URL van achtergrondafbeelding (vereist bij `image`/`image-blend`) |
| `align`           | `'start' \| 'center'`                                | `'start'`   | Horizontale uitlijning van de inhoud                              |

**Toegankelijkheid:** Gebruik `aria-labelledby` met het `id` van de `<Heading level={1}>` binnenin de Hero.

**Design tokens:**

| Token                                 | Waarde                                       | Beschrijving                                                                     |
| ------------------------------------- | -------------------------------------------- | -------------------------------------------------------------------------------- |
| `--dsn-hero-block-size`               | `70svh`                                      | Streefhoogte (via `min-block-size: max(...)`)                                    |
| `--dsn-hero-min-block-size`           | `400px`                                      | Vloer: minimale hoogte                                                           |
| `--dsn-hero-padding-block`            | `{dsn.space.block.4xl}`                      | Verticale padding van de inhoud                                                  |
| `--dsn-hero-padding-inline`           | `{dsn.space.inline.xl}`                      | Horizontale padding (afgestemd op PageBody)                                      |
| `--dsn-hero-background-color-default` | `{dsn.color.accent-1.bg-default}`            | Achtergrond default                                                              |
| `--dsn-hero-background-color-inverse` | `{dsn.color.accent-1-inverse.bg-default}`    | Achtergrond inverse                                                              |
| `--dsn-hero-color-default`            | `{dsn.color.accent-1.color-default}`         | Tekstkleur default                                                               |
| `--dsn-hero-color-inverse`            | `{dsn.color.accent-1-inverse.color-default}` | Tekstkleur inverse                                                               |
| `--dsn-hero-image-blend-color`        | `{dsn.color.accent-1-inverse.bg-default}`    | Blendkleur bij `image-blend`                                                     |
| `--dsn-hero-border-block-width`       | `{dsn.border.width.thin}`                    | Transparante border-block — zichtbaar als sectieafbakening in forced-colors mode |

**Locatie:** `packages/components-{html|react}/src/Hero/`

---

### Container

Visueel kader voor het groeperen van gerelateerde content. Voegt achtergrond, border, border-radius en padding toe. De `elevated` variant voegt een lichte `box-shadow.sm` schaduw toe voor kaarten en panelen.

**HTML/CSS:**

```html
<!-- Standaard container -->
<div class="dsn-container">
  <p class="dsn-paragraph">Inhoud van de container.</p>
</div>

<!-- Elevated container (kaart, paneel) -->
<div class="dsn-container dsn-container--elevated">
  <p class="dsn-paragraph">Elevated container.</p>
</div>

<!-- Als semantisch article -->
<article class="dsn-container">
  <p class="dsn-paragraph">Artikel-inhoud.</p>
</article>
```

**React:**

```tsx
// Standaard
<Container>
  <Paragraph>Inhoud van de container.</Paragraph>
</Container>

// Elevated
<Container elevated>
  <Paragraph>Elevated container.</Paragraph>
</Container>

// Met semantisch element
<Container as="article">
  <Paragraph>Artikel-inhoud.</Paragraph>
</Container>

// Als kader rondom Grid-items
<Grid contained>
  <GridItem colSpan={8}><Container>Hoofdinhoud</Container></GridItem>
  <GridItem colSpan={4}><Container>Sidebar</Container></GridItem>
</Grid>
```

**Props:** `as` (`div` | `section` | `article` | `aside`, default `div`), `elevated` (boolean, default `false`).

**Design tokens:** `--dsn-container-background-color`, `--dsn-container-border-color`, `--dsn-container-border-radius`, `--dsn-container-border-width`, `--dsn-container-box-shadow`, `--dsn-container-color`, `--dsn-container-padding-block`, `--dsn-container-padding-inline`, `--dsn-container-elevated-box-shadow`.

---

### Grid

12-koloms CSS Grid layout systeem met gutter, outer margin en optionele max-width.

**HTML/CSS:**

```html
<!-- Standaard grid -->
<div class="dsn-grid">
  <div class="dsn-col-8">Hoofdinhoud</div>
  <div class="dsn-col-4">Sidebar</div>
</div>

<!-- Contained grid met max-width -->
<div class="dsn-grid dsn-grid--contained">
  <div class="dsn-col-12">Full-width sectie</div>
</div>

<!-- Responsive kolommen -->
<div class="dsn-grid dsn-grid--contained">
  <div class="dsn-col-12 dsn-col-md-6 dsn-col-lg-4">Item A</div>
  <div class="dsn-col-12 dsn-col-md-6 dsn-col-lg-4">Item B</div>
  <div class="dsn-col-12 dsn-col-md-12 dsn-col-lg-4">Item C</div>
</div>

<!-- Positionering via colStart/colEnd (kolommen 3–10 op lg) -->
<div class="dsn-grid">
  <div class="dsn-col-12 dsn-col-start-lg-3 dsn-col-end-lg-11">
    Gecentreerde content
  </div>
</div>

<!-- Full-bleed: breekt uit tot container-randen -->
<div class="dsn-grid dsn-grid--contained">
  <div class="dsn-col-8">Normale content</div>
  <div class="dsn-full-bleed">
    <div style="background: var(--dsn-color-neutral-bg-subtle);">
      Edge-to-edge
    </div>
  </div>
</div>
```

**React:**

```tsx
<Grid contained>
  <GridItem colSpan={8}>Hoofdinhoud</GridItem>
  <GridItem colSpan={4}>Sidebar</GridItem>
</Grid>

// Responsive
<Grid contained>
  <GridItem colSpan={12} colSpanMd={6} colSpanLg={4}>Item A</GridItem>
  <GridItem colSpan={12} colSpanMd={6} colSpanLg={4}>Item B</GridItem>
  <GridItem colSpan={12} colSpanMd={12} colSpanLg={4}>Item C</GridItem>
</Grid>

// Positionering: 12 kolommen op small, kolommen 3–10 op large
<Grid>
  <GridItem colSpan={12} colStartLg={3} colEndLg={11}>Gecentreerde content</GridItem>
</Grid>

// Full-bleed
<Grid contained>
  <GridItem colSpan={8}>Normale content</GridItem>
  <GridItem fullBleed>
    <div style={{ background: 'var(--dsn-color-neutral-bg-subtle)' }}>Edge-to-edge</div>
  </GridItem>
</Grid>
```

**Props van `Grid`:** `contained` (boolean): voegt max-width toe en centreert horizontaal.

**Props van `GridItem`:**

- `colSpan` (1–12), `colSpanSm`, `colSpanMd`, `colSpanLg`: responsieve kolomspanning
- `colStart` (1–13), `colStartSm`, `colStartMd`, `colStartLg`: startkolom via `grid-column-start`
- `colEnd` (1–13), `colEndSm`, `colEndMd`, `colEndLg`: eindkolom via `grid-column-end`
- `fullBleed`: breekt uit tot container-rand

**Breakpoints:** sm (36em), md (44em), lg (64em), xl (74em: grens `contained` max-width).

**Design tokens:** `--dsn-grid-gutter` (16px; 8px in information-dense), `--dsn-grid-margin` (24px), `--dsn-grid-max-width` (74rem).

---

### Stack

Brengt consistente verticale ruimte aan tussen directe child-elementen via `flexbox + gap`.

**HTML/CSS:**

```html
<!-- Default (md = 8px) -->
<div class="dsn-stack">
  <div>Item 1</div>
  <div>Item 2</div>
</div>

<!-- Grote ruimte -->
<div class="dsn-stack dsn-stack--space-3xl">
  <section>...</section>
  <section>...</section>
</div>
```

**React:**

```tsx
<Stack space="3xl">
  <section>...</section>
  <section>...</section>
</Stack>
```

**Props:** `space` (`sm` | `md` | `lg` | `xl` | `2xl` | `3xl` | `4xl` | `5xl` | `6xl`, default `md`).

---

## Contentcomponenten

### Icon

**Status:** Klaar (HTML/CSS, React, Web Component)

**Locatie:** `packages/components-{html|react|web}/src/icon/`

**Tokens:** gebruikt fluid maat-tokens (`calc(font-size × line-height)`)

**Iconen:** 45 Tabler Icons (uit te breiden via de icoon-pipeline)

**Maten:** 7 varianten (sm, md, lg, xl, 2xl, 3xl, 4xl)

**Icoon-pipeline:**

1. Zet SVG-bestanden in `packages/components-html/assets/icons/`
2. Draai `node packages/components-react/scripts/generate-icons.js` (genereert `icon-registry.generated.ts`)
3. Draai `node packages/components-web/scripts/build-css.js` (genereert `icon-paths.generated.ts`)
4. De Icon-stories in Storybook werken zichzelf bij via de geëxporteerde `iconMap`

### Button

**Status:** Klaar (HTML, React, Web Component)

**Locatie:** `packages/components-{html|react|web}/src/button/`

**Component-tokens:** 90+ tokens in `tokens/components/button.json`

**Varianten (9 in totaal):**

- Base: `strong`, `default`, `subtle`
- Negative: `strong-negative`, `default-negative`, `subtle-negative`
- Positive: `strong-positive`, `default-positive`, `subtle-positive`

**Maten (3 in totaal):**

- `small`, `default`, `large`

**Laadtoestand:**

- De prop `loading` schakelt interactie uit (`pointer-events: none`)
- Vervangt `iconStart` door een geanimeerd `<Icon name="loader">` dat draait (0.8s linear infinite)
- De tekst blijft zichtbaar tijdens het laden
- Gebruikt `em`-eenheden, zodat de spinner meeschaalt met de grootte van de button

**Tests:** React (25 tests), Web Component (53 tests)

### Paragraph

**Status:** Klaar (HTML/CSS, React, Web Component)

**Locatie:** `packages/components-{html|react|web}/src/paragraph/`

**Varianten (3 in totaal):**

- `default`: standaard lopende tekst
- `lead`: inleidende alinea's
- `small-print`: disclaimers, voetnoten

**Tests:** React (9 tests), Web Component (17 tests)

### CodeBlock

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-html/src/code-block/` / `packages/components-react/src/CodeBlock/`

**Tokens:** `tokens/components/code-block.json`

**Kenmerken:**

- `<pre class="dsn-code-block">` met daarin een `<code>` zonder eigen klasse
- Lettertype met vaste tekenbreedte; witruimte en regeleinden blijven zoals ze zijn
- Een te lange regel breekt niet af: het blok scrollt horizontaal
- Code loopt altijd van links naar rechts: React zet standaard `dir="ltr"`
- Met een naam (`aria-labelledby` of `aria-label`) wordt het blok in React een focusbare regio (`tabIndex={0}`, `role="region"`), zodat je het met het toetsenbord kunt scrollen. Zonder naam blijft het een gewoon `<pre>`, zonder extra tabstop

**HTML-klassen:**

```html
<pre
  class="dsn-code-block"
  dir="ltr"
><code>pnpm add @fontsource/fira-sans</code></pre>

<!-- Scrollbaar blok met een naam -->
<pre
  class="dsn-code-block"
  dir="ltr"
  tabindex="0"
  role="region"
  aria-labelledby="code-fonts-label"
><code>...</code></pre>
```

**React:**

```tsx
<CodeBlock>{`pnpm add @fontsource/fira-sans`}</CodeBlock>

<CodeBlock aria-labelledby="code-fonts-label">{code}</CodeBlock>
```

**Tests:** React (11 tests)

### Link

**Status:** Klaar (HTML/CSS, React, Web Component)

**Locatie:** `packages/components-{html|react|web}/src/link/`

**Component-tokens:** `tokens/components/link.json`

**Kenmerken:**

- `disabled`: schakelt de link uit (haalt href weg, zet aria-disabled)
- `current`: markeert de link als huidige pagina (aria-current="page")
- `iconStart` / `iconEnd`: plekken voor een icoon vóór of na de tekst
- `size`: optioneel: `small`, `default`, `large` (zonder deze prop erft de link het font van de ouder)
- `external`: opent in een nieuw tabblad met `target="_blank"`, `rel="noopener noreferrer"` en een zichtbare hint "(opent in nieuw tabblad)" (geen icoon, volgens het patroon van GOV.UK)

**Maten (3 in totaal):**

- `small`: font-size: sm, icon-size: sm
- `default`: font-size: md, icon-size: md
- `large`: font-size: lg, icon-size: lg

**Gedrag binnen tekst:** zonder expliciete `size`-prop of -attribuut gebruikt de Link `font: inherit` en loopt hij gewoon mee in de alinea, met de lettergrootte van de ouder. Daardoor is hij geschikt voor gebruik binnen Paragraph-componenten.

**Icoongroottes (gedeeld met Button):**

| Maatvariant | Icon-token         |
| ----------- | ------------------ |
| `small`     | `dsn.icon.size.sm` |
| `default`   | `dsn.icon.size.md` |
| `large`     | `dsn.icon.size.lg` |

**Tests:** React (32 tests), Web Component (38 tests)

### Heading

**Status:** Klaar (HTML/CSS, React, Web Component)

**Locatie:** `packages/components-{html|react|web}/src/heading/`

**Appearances (6 total):**

- `heading-1` tot en met `heading-6`

**Kenmerken:**

- Losse props `level` (semantisch h1–h6) en `appearance` (visuele stijl)
- Component-tokens van Heading met een volledige set per niveau (font-family, font-weight, color, font-size, line-height, margin-block-end)
- Token-namespace `dsn.heading.level-{1-6}.*`: voorkomt een botsing met de core-tokens `dsn.heading.*`
- De font-size-schaal is één niveau omlaag geschoven: heading-1 = 3xl, heading-2 = 2xl, ... heading-6 = sm
- `text-wrap: balance` op de heading-basis-klasse: verdeelt regeleinden evenwichtig voor meerdere korte regels

**Tests:** React (13 tests), Web Component (24 tests)

### PreHeading

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/pre-heading/` / `packages/components-react/src/PreHeading/`

**Tokens:** `tokens/components/pre-heading.json`

**Kenmerken:**

- `<span class="dsn-pre-heading">` met `display: block` als eerste kind binnen een `<hx class="dsn-heading">`
- Geen eigen ARIA-rol: inhoud wordt onderdeel van de accessible name van de bovenliggende heading
- Screenreaders lezen pre-heading en heading als één heading

**HTML-klassen:**

```html
<h2 class="dsn-heading dsn-heading--heading-2 dsn-heading-group">
  <span class="dsn-pre-heading">Stap 2 van 4</span>
  Uw gegevens
</h2>
```

**React:**

```tsx
<Heading level={2}>
  <PreHeading>Stap 2 van 4</PreHeading>
  Uw gegevens
</Heading>
```

**Tests:** React (6 tests)

### HeadingGroup

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/heading-group/` / `packages/components-react/src/HeadingGroup/`

**Props:** `level`, `appearance`, `preHeading`

**Kenmerken:**

- Combineert [Heading](#heading) en [PreHeading](#preheading) in één component
- `preHeading` prop wraps inhoud automatisch in `<span class="dsn-pre-heading">`
- Voegt `dsn-heading-group` toe zodat pre-heading en heading-tekst als flex-kolom gestapeld worden weergegeven
- Zelfde `level` en `appearance` props als Heading

**HTML-klassen:**

```html
<h2 class="dsn-heading dsn-heading--heading-2 dsn-heading-group">
  <span class="dsn-pre-heading">Stap 2 van 4</span>
  Uw gegevens
</h2>
```

**React:**

```tsx
<HeadingGroup level={2} preHeading="Stap 2 van 4">
  Uw gegevens
</HeadingGroup>
```

**Tests:** React (8 tests)

### UnorderedList

**Status:** Klaar (HTML/CSS, React, Web Component)

**Locatie:** `packages/components-{html|react|web}/src/unordered-list/`

**Component-tokens:** `tokens/components/unordered-list.json`

**Kenmerken:**

- Bullets in de accentkleur via `--dsn-unordered-list-marker-color`
- Consistente typografie en ruimte via design tokens
- Nesting mogelijk (geneste `<ul>`-elementen)

**Tokens:**

- `font-family`, `font-weight`, `color`, `font-size`, `line-height`
- `padding-inline-start`, `margin-block-end`, `gap`
- `marker-color`: accentkleur voor de bullets

**Tests:** React (7 tests), Web Component (7 tests)

### OrderedList

**Status:** Klaar (HTML/CSS, React, Web Component)

**Locatie:** `packages/components-{html|react|web}/src/ordered-list/`

**Component-tokens:** `tokens/components/ordered-list.json`

**Kenmerken:**

- Prop `start`: laat de nummering bij een ander getal beginnen
- Nummers in de accentkleur via `--dsn-ordered-list-marker-color`
- Consistente typografie en ruimte via design tokens
- Nesting mogelijk (geneste `<ol>`-elementen)

**Tokens:**

- `font-family`, `font-weight`, `color`, `font-size`, `line-height`
- `padding-inline-start`, `margin-block-end`, `gap`
- `marker-color`: accentkleur voor de nummers

**Tests:** React (8 tests), Web Component (11 tests)

### IconList

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/{icon-list|IconList}/`

**Component-tokens:** `tokens/components/icon-list.json`

**Kenmerken:**

- Een icoon per item vervangt de bullet of het nummer; `IconList` + `IconListItem`
- Prop `as`: rendert als `<ul>` (standaard) of als `<ol>` als de volgorde betekenis heeft
- Prop `iconColor` zet `--dsn-icon-list-icon-color` inline, zodat een hele lijst een semantische kleur kan krijgen (positive, negative, warning)
- `role="list"` staat er altijd: door `list-style-type: none` kondigt Safari/VoiceOver de lijst anders niet aan
- Iconen zijn decoratief (`aria-hidden`); de tekst van het item draagt de volledige betekenis
- Het icoon is één regelhoogte groot, dus het schaalt mee met de fluid typeschaal en blijft uitgelijnd met de eerste tekstregel

**Tokens:**

- `font-family`, `font-weight`, `color`, `font-size`, `line-height`
- `max-inline-size`, `margin-block-end`, `gap`
- `icon-color`: accentkleur voor de iconen, per lijst te overschrijven
- `icon-size`: verwijst naar `{dsn.icon.size.md}` (font-size x line-height)
- `icon-gap`: ruimte tussen icoon en tekst

**Tests:** React (20 tests)

### LinkButton

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/LinkButton/`

**Component-tokens:** Erft van `tokens/components/link.json`: geen eigen token namespace

**Kenmerken:**

- Semantisch `<button>`, visueel als een `Link`: voor JS-acties met lage attentiewaarde
- CSS: `dsn-link dsn-link-button`: erft alle Link-stijlen
- `disabled`: native `<button disabled>` + CSS selector `.dsn-link.dsn-link-button:disabled`
- `font: inherit` bewust weggelaten uit `dsn-link-button`: `dsn-link` regelt dit al; herhalen overschrijft `font-size` van size-klassen
- Zie ook: [De drie-weg keuze (Architecture)](./01-architecture.md)

**Drie-weg keuze:**

| Situatie                                | Component                                 |
| --------------------------------------- | ----------------------------------------- |
| Navigeert naar URL, hoge attentiewaarde | `ButtonLink`: `<a>` visueel als Button    |
| Navigeert naar URL, lage attentiewaarde | `Link`: `<a>` visueel als Link            |
| JS-actie, lage attentiewaarde           | `LinkButton`: `<button>` visueel als Link |
| JS-actie, hoge attentiewaarde           | `Button`: `<button>` visueel als Button   |

**HTML/CSS:**

```html
<button type="button" class="dsn-link dsn-link-button">Label</button>
<button type="button" class="dsn-link dsn-link-button" disabled>
  Uitgeschakeld
</button>
```

**React:**

```tsx
<LinkButton onClick={handleAction}>Actie uitvoeren</LinkButton>
<LinkButton disabled>Uitgeschakeld</LinkButton>
```

**Tests:** React (11 tests)

### ButtonLink

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/ButtonLink/`

**Component-tokens:** Erft van `tokens/components/button.json`: geen eigen token namespace

**Kenmerken:**

- Semantisch `<a>`, visueel als een `Button`: voor navigatieacties met hoge attentiewaarde
- CSS: `dsn-button dsn-button--{variant} dsn-button--size-{size} dsn-button-link`
- `disabled`: `aria-disabled="true"` + `tabIndex={-1}` + `pointer-events: none` (`:disabled` pseudo-class werkt niet op `<a>`)
- `external`: auto `target="_blank"` + `rel="noopener noreferrer"` + zichtbare "(opent nieuw tabblad)" tekst
- `children` altijd gewrapt in `<span class="dsn-button__label">`: zelfde patroon als Button

**HTML/CSS:**

```html
<a href="/pagina" class="dsn-button dsn-button--strong dsn-button-link">
  <span class="dsn-button__label">Navigeer naar pagina</span>
</a>

<!-- Disabled -->
<a
  class="dsn-button dsn-button--strong dsn-button-link"
  aria-disabled="true"
  tabindex="-1"
>
  <span class="dsn-button__label">Niet beschikbaar</span>
</a>
```

**React:**

```tsx
<ButtonLink href="/pagina" variant="strong">Navigeer naar pagina</ButtonLink>
<ButtonLink href="https://example.com" external>Externe link</ButtonLink>
<ButtonLink href="/pagina" disabled>Niet beschikbaar</ButtonLink>
```

**Tests:** React (20 tests)

### Image

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/image/` / `packages/components-react/src/Image/`

**Component-tokens:** `tokens/components/image.json`

**Kenmerken:**

- Semantische `<figure>` + `<img>` structuur: altijd correct HTML
- Verplichte `width` en `height` props: browser reserveert ruimte vooraf, voorkomt CLS
- `loading="lazy"` + `decoding="async"` standaard: laadt afbeeldingen buiten de viewport pas wanneer nodig
- `priority` prop: `loading="eager"` + `fetchpriority="high"` voor de primaire LCP-afbeelding (max. één per pagina)
- `ratio` prop: CSS `aspect-ratio` met drie opties: `16:9`, `4:3`, `1:1`
- `objectFit` prop: `cover` (default, bijsnijden) of `contain` (volledig zichtbaar)
- `caption` prop: optioneel `<figcaption>` bijschrift
- `srcSet` / `sizes` pass-through: voor responsive afbeeldingen
- `alt=""` activeert automatisch `aria-hidden="true"` op de `<figure>` voor decoratieve afbeeldingen

**CSS-klassen:**

| Klasse                          | Beschrijving                         |
| ------------------------------- | ------------------------------------ |
| `dsn-image`                     | Root `<figure>` container            |
| `dsn-image__img`                | Native `<img>` element               |
| `dsn-image__caption`            | `<figcaption>` bijschrift            |
| `dsn-image--ratio-16-9`         | Beeldverhouding 16:9                 |
| `dsn-image--ratio-4-3`          | Beeldverhouding 4:3                  |
| `dsn-image--ratio-1-1`          | Beeldverhouding 1:1 (vierkant)       |
| `dsn-image--object-fit-contain` | Volledig zichtbaar zonder bijsnijden |

**HTML/CSS:**

```html
<!-- Basis -->
<figure class="dsn-image">
  <img
    class="dsn-image__img"
    src="foto.jpg"
    alt="Beschrijving"
    width="800"
    height="600"
    loading="lazy"
    decoding="async"
  />
</figure>

<!-- Met vaste beeldverhouding -->
<figure class="dsn-image dsn-image--ratio-16-9">
  <img
    class="dsn-image__img"
    src="hero.jpg"
    alt="Hero"
    width="1600"
    height="900"
    loading="lazy"
    decoding="async"
  />
</figure>

<!-- LCP-afbeelding -->
<figure class="dsn-image dsn-image--ratio-16-9">
  <img
    class="dsn-image__img"
    src="hero.jpg"
    alt="Pagina hero"
    width="1600"
    height="900"
    loading="eager"
    fetchpriority="high"
    decoding="async"
  />
</figure>

<!-- Met bijschrift -->
<figure class="dsn-image">
  <img
    class="dsn-image__img"
    src="foto.jpg"
    alt="Beschrijving"
    width="800"
    height="600"
    loading="lazy"
    decoding="async"
  />
  <figcaption class="dsn-image__caption">
    Bijschrift bij de afbeelding
  </figcaption>
</figure>

<!-- Decoratief -->
<figure class="dsn-image" aria-hidden="true">
  <img
    class="dsn-image__img"
    src="decoratief.jpg"
    alt=""
    width="800"
    height="600"
    loading="lazy"
    decoding="async"
  />
</figure>
```

**React:**

```tsx
<Image src="foto.jpg" alt="Beschrijving" width={800} height={600} />
<Image src="hero.jpg" alt="Hero" width={1600} height={900} ratio="16:9" />
<Image src="hero.jpg" alt="Pagina hero" width={1600} height={900} ratio="16:9" priority />
<Image src="foto.jpg" alt="Beschrijving" width={800} height={600} caption="Bijschrift" />
<Image src="decoratief.jpg" alt="" width={800} height={600} />
```

**Tests:** React (27 tests)

---

## Weergave- en feedbackcomponenten

**Status:** Klaar (HTML/CSS, React): 18 components total

### Backdrop

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/backdrop/` / `packages/components-react/src/Backdrop/`

**Tokens:** `tokens/components/backdrop.json` + `tokens/themes/start/colors-light.json` / `colors-dark.json`

**Kenmerken:**

- `position: fixed; inset: 0`: bedekt het volledige viewport
- Semi-transparante overlay via `color-mix(in srgb, var(--dsn-backdrop-background-color) var(--dsn-backdrop-opacity), transparent)`: kleur en transparantie via losse tokens
- `backdrop-filter: blur()`: valt gracefully weg bij browsers zonder support (~6%); fallback via `dsn-backdrop--no-blur` modifier of `blur={false}` prop
- Altijd `aria-hidden="true"`: puur decoratief, geen ARIA-rol
- `background-color` per thema apart gedefinieerd zodat overlay altijd donker is, ongeacht light/dark mode (patroon identiek aan box-shadow kleurtokens)
- `blur` prop (boolean, default `true`): togglet `dsn-backdrop--no-blur` modifier
- Dezelfde tokens gelden voor het native `::backdrop` van ModalDialog en Drawer, met dezelfde opbouw (`color-mix()` en `blur()`)

**CSS-klassen:**

| Klasse                  | Element | Beschrijving                                                           |
| ----------------------- | ------- | ---------------------------------------------------------------------- |
| `dsn-backdrop`          | `<div>` | Vaste overlay over het volledige viewport; semi-transparante blur-laag |
| `dsn-backdrop--no-blur` | `<div>` | Modifier: schakelt backdrop-filter uit (fallback)                      |

**Props (React):**

| Prop   | Type                        | Default | Beschrijving                                                     |
| ------ | --------------------------- | ------- | ---------------------------------------------------------------- |
| `blur` | `boolean`                   | `true`  | Schakelt blur-filter in/uit via `dsn-backdrop--no-blur` modifier |
| `ref`  | `React.Ref<HTMLDivElement>` | -       | Doorgegeven via `React.forwardRef`                               |

**Gebruik:**

```html
<!-- HTML/CSS: basis -->
<div class="dsn-backdrop" aria-hidden="true"></div>

<!-- HTML/CSS: zonder blur (fallback) -->
<div class="dsn-backdrop dsn-backdrop--no-blur" aria-hidden="true"></div>
```

```tsx
// React: conditioneel renderen vanuit parent
{
  isOpen && <Backdrop />;
}
{
  isOpen && <Backdrop blur={false} />;
}
```

### Card

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-html/src/card/` / `packages/components-react/src/Card/`

**Tokens:** `tokens/components/card.json`

**Beslisdocument:** DR-2026-11 (Card-secties en DOM-volgorde)

**Subcomponenten:** `Card`, `CardPreHeader`, `CardHeader`, `CardBody`, `CardFooter`, `CardHeading`, `CardLabel`, `CardDescription`, `CardMeta`, `CardAffordance`, `CardGroup`

**Kenmerken:**

- Root is `<article>`: semantisch zelfstandig inhoudsblok, navigeerbaar via screenreader-sneltoets
- Vier optionele secties: pre-header, header, body en footer, elk met eigen padding- en gap-tokens
- DOM-volgorde: de header staat vóór de pre-header; de pre-header komt visueel bovenaan via `order: -1` (WCAG 1.3.2, issue #300)
- Pre-header-tokens delegeren naar de header-tokens; een `dsn-image` of placeholder als direct kind bleedt eruit via negatieve marges, overige inhoud houdt zijn padding
- `CardPreHeader` toont automatisch een afbeeldingsplaceholder (`dsn-card__image-placeholder`) wanneer geen children aanwezig zijn
- Footer staat onderaan via `margin-block-start: auto`, ook zonder body
- Stretched link: `::before` van `dsn-card__link` dekt de volledige card. `CardHeading` en `CardLabel` krijgen `href` via React context van `Card`; de link mag ook in de footer staan
- Andere links en knoppen in de card staan boven de stretched link via `position: relative; z-index: 2`
- `CardAffordance`: `<span aria-hidden="true">` in link-stijl, geen dubbele tabstop
- `CardGroup` rendert als `<ul role="list">` (standaard) of `<div>` via `as` prop
- Hover: achtergrond naar `bg-elevated` + box-shadow `md`; focus-ring rondom de gehele card via `:has(.dsn-card__link:focus-visible)`

**CSS-klassen:**

| Klasse                        | Element          | Beschrijving                                                                         |
| ----------------------------- | ---------------- | ------------------------------------------------------------------------------------ |
| `dsn-card`                    | `<article>`      | Root container; `position: relative`, `display: flex; flex-direction: column`        |
| `dsn-card__pre-header`        | `<div>`          | Slot voor afbeelding, badge, logo of icoon; `order: -1`, in de DOM ná de header      |
| `dsn-card__header`            | `<div>`          | Heading of label, eventueel met badge                                                |
| `dsn-card__body`              | `<div>`          | Inhoudssectie                                                                        |
| `dsn-card__footer`            | `<div>`          | Footer-sectie; `margin-block-start: auto`                                            |
| `dsn-card__image-placeholder` | `<div>`          | Decoratieve placeholder met `aspect-ratio: 16 / 9`; altijd `aria-hidden="true"`      |
| `dsn-card__heading`           | `<h2>`–`<h4>`    | Heading; typografie via eigen tokens                                                 |
| `dsn-card__label`             | `<p>`            | Label zonder heading-semantiek; typografie via eigen tokens                          |
| `dsn-card__description`       | `<p>`            | Korte omschrijving; typografie via eigen tokens                                      |
| `dsn-card__meta`              | `<p>`            | Aanvullende gegevens, zoals een datum                                                |
| `dsn-card__link`              | `<a>`            | Stretched link; `::before` met `position: absolute; inset: 0; z-index: 1`            |
| `dsn-card__affordance`        | `<span>`         | Visuele "Lees meer" in link-stijl; altijd `aria-hidden="true"`                       |
| `dsn-card-group`              | `<ul>` / `<div>` | Flexbox wrapper; gelijke hoogte via `flex: 1 1 var(--dsn-card-group-item-min-width)` |

**HTML/CSS:**

```html
<!-- Basis: header vóór pre-header in de DOM -->
<article class="dsn-card">
  <div class="dsn-card__header">
    <h2 class="dsn-card__heading">
      <a href="/artikel/slug" class="dsn-card__link">Artikeltitel</a>
    </h2>
  </div>
  <div class="dsn-card__pre-header">
    <figure class="dsn-image dsn-image--ratio-16-9" aria-hidden="true">
      <img
        class="dsn-image__img"
        src="/foto.jpg"
        alt=""
        width="800"
        height="450"
        loading="lazy"
        decoding="async"
      />
    </figure>
  </div>
  <div class="dsn-card__body">
    <p class="dsn-paragraph">Korte beschrijving.</p>
  </div>
  <div class="dsn-card__footer">
    <span class="dsn-card__affordance" aria-hidden="true">Lees meer</span>
  </div>
</article>

<!-- Card zonder afbeelding: placeholder in de pre-header -->
<article class="dsn-card">
  <!-- header -->
  <div class="dsn-card__pre-header">
    <div class="dsn-card__image-placeholder" aria-hidden="true"></div>
  </div>
  <!-- ... -->
</article>

<!-- CardGroup -->
<ul class="dsn-card-group" role="list">
  <li>
    <article class="dsn-card"><!-- ... --></article>
  </li>
  <li>
    <article class="dsn-card"><!-- ... --></article>
  </li>
</ul>
```

**React:**

```tsx
// Basis: CardHeader vóór CardPreHeader
<Card href="/artikel/slug">
  <CardHeader>
    <CardHeading level={2}>Artikeltitel</CardHeading>
  </CardHeader>
  <CardPreHeader>
    <Image src="/foto.jpg" alt="" width={800} height={450} ratio="16:9" />
  </CardPreHeader>
  <CardBody>
    <Paragraph>Korte beschrijving.</Paragraph>
  </CardBody>
  <CardFooter>
    <CardAffordance>Lees meer</CardAffordance>
  </CardFooter>
</Card>

// Zonder afbeelding: lege CardPreHeader toont automatisch placeholder
<CardPreHeader />

// Call-to-action in de footer als de link van de card (geen href op Card)
<Card>
  <CardHeader>
    <CardHeading level={2}>Artikeltitel</CardHeading>
  </CardHeader>
  <CardFooter>
    <ButtonLink href="/artikel/slug" className="dsn-card__link">
      Bekijk artikel
      <span className="dsn-visually-hidden">: Artikeltitel</span>
    </ButtonLink>
  </CardFooter>
</Card>

// CardGroup
<CardGroup>
  <li><Card href="/1">{/* ... */}</Card></li>
  <li><Card href="/2">{/* ... */}</Card></li>
</CardGroup>
```

**Props:**

| Component       | Prop       | Type            | Default | Beschrijving                                                                      |
| --------------- | ---------- | --------------- | ------- | --------------------------------------------------------------------------------- |
| `Card`          | `href`     | `string`        | -       | URL voor de stretched link; via context doorgegeven aan `CardHeading`/`CardLabel` |
| `CardPreHeader` | `children` | `ReactNode`     | -       | Afbeelding, badge, logo of icoon; zonder children → placeholder                   |
| `CardHeading`   | `level`    | `2 \| 3 \| 4`   | `2`     | Semantisch heading-niveau                                                         |
| `CardGroup`     | `as`       | `'ul' \| 'div'` | `'ul'`  | Container-element; `ul` rendert `role="list"`                                     |

**Tests:** React (62 tests)

---

### DotBadge

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/DotBadge/`

**Tokens:** `tokens/components/dot-badge.json`

**Varianten (5 in totaal):** `negative` (default), `positive`, `warning`, `info`, `neutral`

**Props:** `variant`, `pulse`

**Kenmerken:**

- Kleine gekleurde stip die `position: absolute` staat t.o.v. de parent-wrapper
- Altijd `aria-hidden="true"`: toegankelijke context via `dsn-visually-hidden` in de parent
- `pulse` modifier voegt een ring-effect toe via `::before` pseudo-element
- Pulse loopt 3 × 1500ms = 4500ms en stopt dan vanzelf (WCAG 2.2.2: beweging korter dan 5 seconden heeft geen stopmechanisme nodig)
- Logische properties (`inset-block-start`, `inset-inline-end`) voor RTL-correctheid
- Pulse-animatie respecteert `prefers-reduced-motion: reduce`

**HTML-klassen:**

```html
<span class="dsn-dot-badge dsn-dot-badge--negative" aria-hidden="true"></span>
<span
  class="dsn-dot-badge dsn-dot-badge--negative dsn-dot-badge--pulse"
  aria-hidden="true"
></span>
```

**Tests:** React (14 tests)

### NumberBadge

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/number-badge/` / `packages/components-react/src/NumberBadge/`

**Tokens:** `tokens/components/number-badge.json`

**Varianten (5 in totaal):** `negative` (default), `positive`, `warning`, `info`, `neutral`

**Props:** `variant`, `maxCount`, `children`

**Kenmerken:**

- Compact inline pill-badge voor gebruik binnen een Button of Menu-item (via `iconEnd`)
- Altijd `aria-hidden="true"`: toegankelijke context via `dsn-visually-hidden` in de parent
- `maxCount` prop kapt het getal af: toont `{maxCount}+` als `children` groter is (werkt op zowel `number` als numerieke strings)
- `min-inline-size: calc(1lh + 2 * padding-block)`: badge blijft cirkelrond bij 1–2 cijfers, schaalt mee met de fluid type scale
- Inverse kleuren: witte tekst op volle signaalachtergrond (`*-inverse-bg-default` + `*-inverse-color-default`)
- Transparante border voor Windows High Contrast mode ondersteuning

**HTML-klassen:**

```html
<!-- Standalone -->
<span class="dsn-number-badge dsn-number-badge--negative" aria-hidden="true"
  >5</span
>

<!-- In een Button (buiten het label, als iconEnd) -->
<button type="button" class="dsn-button dsn-button--subtle">
  <svg class="dsn-icon" aria-hidden="true"><!-- inbox --></svg>
  <span class="dsn-button__label">Inbox</span>
  <span class="dsn-number-badge dsn-number-badge--negative" aria-hidden="true"
    >5</span
  >
</button>
```

**Tests:** React (12 tests)

### StatusBadge

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/StatusBadge/`

**Tokens:** `tokens/components/status-badge.json`

**Varianten (5 in totaal):** `neutral`, `info`, `positive`, `negative`, `warning`

**Props:** `variant`, `iconStart`, `children`

**Kenmerken:**

- Compact inline label met signaalkleur
- Optioneel `iconStart` prop voor een icoon vóór het label
- Geen eigen afmeting: schaalt mee met de omgevende typografie

**Tests:** React (10 tests)

### ColorSwatch

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-html/src/color-swatch/` / `packages/components-react/src/ColorSwatch/`

**Tokens:** `tokens/components/color-swatch.json`

**Props:** `color`, `compact`, `size`, `name`, `value`, `contrast`, `note`, `actionLabel`, plus de native attributen van `<button>`

**Kenmerken:**

- Een `<button>` met kleurvlak, naam en waarde; de aanroeper bepaalt wat activeren doet, meestal de waarde kopiëren
- De kleur komt binnen via `--dsn-color-swatch-color` (data, geen token); in React via `color`
- `contrast` (`{ ratio, required, apca? }`): gehaald of niet met een icoon en een getal, niet gehaald ook vet (`dsn-color-swatch__contrast--fail`)
- De toegankelijke naam is één zin in een visueel verborgen span: naam, waarde, contrast, opmerking en `actionLabel` (standaard "kopieer")
- `compact`: alleen het kleurvlak, als `<span aria-hidden="true">`, niet interactief (`dsn-color-swatch--compact`). Vierkant en even hoog als een Button van dezelfde `size` (`default` of `small`, `dsn-color-swatch--size-small`); de tokens verwijzen naar de hoogte van Button
- Het kleurvlak houdt zijn kleur in forced colors (`forced-color-adjust: none`) en heeft een rand van 3:1

**HTML-klassen:**

```html
<button
  type="button"
  class="dsn-color-swatch"
  style="--dsn-color-swatch-color: #2f3a8c"
>
  <span class="dsn-visually-hidden">color-default: #2f3a8c, kopieer</span>
  <span class="dsn-color-swatch__chip" aria-hidden="true"></span>
  <span class="dsn-color-swatch__name" aria-hidden="true">color-default</span>
  <span class="dsn-color-swatch__value" aria-hidden="true">#2f3a8c</span>
</button>

<!-- Compact: alleen het kleurvlak -->
<span
  class="dsn-color-swatch dsn-color-swatch--compact"
  style="--dsn-color-swatch-color: #2f3a8c"
  aria-hidden="true"
></span>
```

**React:**

```tsx
<ColorSwatch
  color="#2f3a8c"
  name="color-default"
  value="#2f3a8c"
  contrast={{ ratio: 7.82, required: 4.5 }}
  onClick={() => copy('#2f3a8c')}
/>

<ColorSwatch color="#2f3a8c" compact size="small" />
```

**Figma:** assen `compact`, `contrast` (`none`, `pass`, `fail`; compact alleen met `none`) en `size` (alleen compact), component properties `name`, `value`, `note` en `showNote`. De kleur is een vaste voorbeeldkleur; hoe een designer die aanpast, staat open in het manifest.

**Tests:** React (16 tests)

### Spinner

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/spinner/` / `packages/components-react/src/Spinner/`

**Tokens:** `tokens/components/spinner.json`

**Props:** `label`, `hideLabel`, `size`

**Kenmerken:**

- SVG-gebaseerde cirkelvormige laadindicator voor onbepaalde wachttijden
- `role="status"` op de container kondigt de laadtoestand aan bij screenreaders
- `hideLabel` verbergt het label visueel via `dsn-visually-hidden` maar behoudt toegankelijkheid
- Twee groottes: `default` (gelijk aan `icon.size.md`, 24–30px fluid, label rechts) en `large` (twee keer zo groot, 48–60px, label gecentreerd onder)
- `prefers-reduced-motion: reduce`: rotatie vervangen door subtiel pulseren

**HTML-klassen:**

```html
<!-- Standaard -->
<div class="dsn-spinner" role="status">
  <svg class="dsn-spinner__circle" viewBox="0 0 24 24" aria-hidden="true">
    <circle class="dsn-spinner__track" cx="12" cy="12" r="10" />
    <circle class="dsn-spinner__arc" cx="12" cy="12" r="10" />
  </svg>
  <span class="dsn-spinner__label">Laden...</span>
</div>

<!-- Groot -->
<div class="dsn-spinner dsn-spinner--large" role="status">...</div>

<!-- Visueel verborgen label -->
<span class="dsn-spinner__label dsn-visually-hidden">Laden...</span>
```

**Tests:** React (14 tests)

### ProgressBar

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/progress-bar/` / `packages/components-react/src/ProgressBar/`

**Tokens:** `tokens/components/progress-bar.json`

**Props:** `label`, `value`, `max`, `description`, `id`, `hideValue`

**Kenmerken:**

- Natief `<progress>`-element met impliciete `role="progressbar"`, `aria-valuenow`, `aria-valuemin` en `aria-valuemax`
- `<label>` gekoppeld via `for`/`id`: robuuster dan `aria-label`
- Percentage automatisch berekend: `Math.round((value / max) * 100)`, boven de balk getoond met `aria-hidden="true"`
- Optionele `description` onder de balk, gekoppeld aan het `<progress>`-element via `aria-describedby`
- Cross-browser CSS: `::-webkit-progress-bar/value` (Chrome/Safari) + `::-moz-progress-bar` (Firefox)
- Pill-vorm via `border-radius: round`, fill-animatie met `prefers-reduced-motion` support
- `useId()` voor automatisch gegenereerd ID als geen `id` prop meegegeven
- `hideValue` prop verbergt het zichtbare percentage-getal (voor decoratief gebruik)

**HTML-klassen:**

```html
<div class="dsn-progress-bar">
  <label class="dsn-visually-hidden" for="pb-1">Bestand uploaden</label>
  <div class="dsn-progress-bar__header">
    <p class="dsn-paragraph dsn-progress-bar__percentage" aria-hidden="true">
      35%
    </p>
  </div>
  <progress id="pb-1" class="dsn-progress-bar__bar" value="35" max="100">
    35%
  </progress>
  <!-- Optioneel: -->
  <p class="dsn-paragraph dsn-progress-bar__description">
    Bestand wordt geüpload...
  </p>
</div>
```

**Tests:** React (19 tests)

### File

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/file/` / `packages/components-react/src/File/`

**Tokens:** `tokens/components/file.json`

**Props:** `fileName`, `fileType`, `fileSize`, `status`, `errorMessage`, `href`, `onDelete`, `deleteLabel`, `ctaVariant`, `ctaLabel`, `mediaType`, `previewSrc`, `loadingLabel`, `uploadedLabel`, `errorLabel`

**Kenmerken:**

- CSS grid met 3 kolommen: `auto 1fr auto` (media-vlak | content | actions)
- Vier upload-states: `default`, `loading`, `uploaded`, `error`
- `uploaded` keert automatisch na 2 seconden terug naar `default` via `setTimeout`; aankondiging via `aria-live="polite"`
- `error` vult dezelfde `aria-live="polite"` regio met `{fileName}: {errorMessage}` (of `{fileName} uploaden mislukt` zonder `errorMessage`), te overschrijven met `errorLabel`; de tekst blijft staan zolang de error-state actief is. `default` en `loading` laten de regio leeg
- Interactieve variant (stretched-link techniek) wanneer `href` aanwezig is en `onDelete` ontbreekt — zelfde patroon als Card
- Hover/active/focus op de gehele component via `:hover` / `:has(.dsn-file__name--stretched:active)` / `:has(.dsn-file__name--stretched:focus-visible)`
- Bestandsnaam als `<a class="dsn-link">` (gestyled als link, bold) wanneer `href` aanwezig; anders `<span>`
- Media-vlak: vierkant van twee keer `icon.size.md` (48–60px, schaalt mee met de fluid schaal) met bestandsicoon (`file-description.svg` of `photo.svg`) of afbeeldingspreview (`object-fit: cover`)
- Verwijder-knop in LinkButton-stijl: `dsn-link dsn-link-button dsn-link--size-default`
- Fade-in animatie op Spinner, check-icoon en verwijder-knop bij verschijnen; respecteert `prefers-reduced-motion`

**HTML-klassen:**

```html
<!-- Default (met href + verwijder) -->
<div class="dsn-file">
  <div class="dsn-file__media" aria-hidden="true">
    <svg class="dsn-icon" aria-hidden="true"><!-- file-description.svg --></svg>
  </div>
  <div class="dsn-file__content">
    <a class="dsn-file__name dsn-link" href="/bestanden/document.pdf"
      >document</a
    >
    <span class="dsn-file__meta">PDF · 1,2 MB</span>
  </div>
  <div class="dsn-file__actions">
    <button
      type="button"
      class="dsn-link dsn-link-button dsn-link--size-default"
    >
      <svg class="dsn-icon" aria-hidden="true"><!-- trash.svg --></svg>
      Verwijder<span class="dsn-visually-hidden"> document.pdf</span>
    </button>
  </div>
  <span
    class="dsn-visually-hidden"
    aria-live="polite"
    aria-atomic="true"
  ></span>
</div>

<!-- State modifiers -->
<div class="dsn-file dsn-file--loading">...</div>
<div class="dsn-file dsn-file--uploaded">...</div>
<div class="dsn-file dsn-file--error">...</div>
<div class="dsn-file dsn-file--interactive">...</div>

<!-- Stretched link in interactieve variant -->
<a class="dsn-file__name dsn-link dsn-file__name--stretched" href="..."
  >document</a
>
```

**Tests:** React (55 tests)

### FileList

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-react/src/File/`

**Props:** `children`, `className`

**Kenmerken:**

- `<ul role="list">` wrapper met `<li>` per `File` — behoudt lijstsemantiek bij CSS-resets
- Verticale stapeling via `flex-direction: column` met `gap: var(--dsn-file-gap)`

**HTML-klassen:**

```html
<ul class="dsn-file-list" role="list">
  <li><!-- File --></li>
  <li><!-- File --></li>
</ul>
```

**Tests:** React (6 tests)

### DataList

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-react/src/DataList/`

**Props:**

- `DataList`: `noBorder`, `children`
- `DataListRow`: `noActions`, `children`
- `DataListKey`: `children`
- `DataListValue`: `children`
- `DataListActions`: `children`

**Kenmerken:**

- `<dl>` beschrijvingslijst met `<div>` row-wrappers voor elke rij
- Responsive: gestapeld (mobiel) → CSS Grid + subgrid (tablet+)
- `noBorder` prop verwijdert rij-scheidingslijnen
- `noActions` prop op een rij zonder actiecel voor consistente kolomuitlijning in gemengde lijsten
- `DataListActions` wikkelt meerdere acties automatisch in een `<ul>` voor lijstsemantiek

**HTML-klassen:**

```html
<dl class="dsn-data-list">
  <div class="dsn-data-list__row">
    <dt class="dsn-data-list__key">Naam</dt>
    <dd class="dsn-data-list__value">Sarah Hendricks</dd>
    <dd class="dsn-data-list__actions">
      <a class="dsn-link" href="#">
        Wijzig
        <span class="dsn-visually-hidden"> naam</span>
      </a>
    </dd>
  </div>
</dl>

<!-- Zonder borders -->
<dl class="dsn-data-list dsn-data-list--no-border">...</dl>
```

**React:**

```tsx
<DataList>
  <DataListRow>
    <DataListKey>Naam</DataListKey>
    <DataListValue>Sarah Hendricks</DataListValue>
    <DataListActions>
      <Link href="#">
        Wijzig
        <span className="dsn-visually-hidden"> naam</span>
      </Link>
    </DataListActions>
  </DataListRow>
</DataList>
```

**Design tokens:** `--dsn-data-list-row-border-block-end-color`, `--dsn-data-list-row-border-block-end-width`, `--dsn-data-list-row-gap`, `--dsn-data-list-row-padding-block`, `--dsn-data-list-key-color`, `--dsn-data-list-key-font-weight`, `--dsn-data-list-key-basis`, `--dsn-data-list-value-color`, `--dsn-data-list-actions-gap`

**Tests:** React (31 tests)

---

### Alert

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/Alert/`

**Tokens:** `tokens/components/alert.json`

**Varianten (4 in totaal):** `info` (default), `positive`, `negative`, `warning`

**Props:** `variant`, `heading`, `headingLevel`, `iconStart`, `variantLabel`, `children`

**Kenmerken:**

- `role="alert"` live region: schermlezer kondigt wijzigingen automatisch aan
- CSS grid layout: icoon + heading naast elkaar (rij 1), body content eronder (rij 2)
- `grid-template-columns: var(--dsn-icon-size-xl) 1fr`
- Voorkeurspicoon per variant; overschrijfbaar via `iconStart` (`null` = geen icoon)
- `heading` verplicht; `headingLevel` default `2`. Het niveau bepaalt alleen het element: de kop is `dsn-alert__heading` met eigen tokens (`--dsn-alert-heading-*`), geen `dsn-heading` ([DR-2026-22](decisions/DR-2026-22-headings-in-componenten-als-eigen-element.md))
- Visueel verborgen variant-label vóór de heading benoemt de variant voor screenreaders: `Informatie: ` / `Succes: ` / `Foutmelding: ` / `Let op: `. Aanpasbaar via `variantLabel` (eigen tekst voor andere talen; `''` onderdrukt het label als de heading de variant al benoemt). Bewust echte verborgen tekst in plaats van `aria-label` op de svg: wordt meevertaald door vertaaltools, werkt in braille en blijft beschikbaar zonder icoon
- Volledige border rondom (niet alleen inline-start)
- Body content via `children`: gebruik `<Paragraph>` voor tekst, `<UnorderedList>` voor lijsten

**HTML/CSS:**

```html
<div class="dsn-alert" role="alert">
  <span class="dsn-alert__icon" aria-hidden="true">
    <svg class="dsn-icon dsn-icon--xl" aria-hidden="true">
      <!-- info-circle -->
    </svg>
  </span>
  <h2 class="dsn-alert__heading">
    <span class="dsn-visually-hidden">Informatie: </span>Heading
  </h2>
  <div class="dsn-alert__content">
    <p class="dsn-paragraph">Body content.</p>
  </div>
</div>

<!-- Varianten: dsn-alert--positive / dsn-alert--negative / dsn-alert--warning -->
<!-- Variant-label per variant: Informatie: / Succes: / Foutmelding: / Let op: -->
<!-- Geen icoon: dsn-alert--no-icon (klasse op root, span weglaten; variant-label blijft) -->
```

**Tests:** React (39 tests)

### Note

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/Note/`

**Tokens:** `tokens/components/note.json`

**Varianten (5 in totaal):** `neutral` (default), `info`, `positive`, `negative`, `warning`

**Props:** `as`, `variant`, `heading`, `headingLevel`, `iconStart`, `variantLabel`, `children`

**Kenmerken:**

- Passieve tegenhanger van Alert: geen `role="alert"`, geen live region
- Schermlezer leest Note alleen bij navigatie, niet spontaan
- `border-inline-start` als visuele markering (niet rondom zoals Alert)
- CSS grid layout identiek aan Alert
- `dsn-note--no-heading` modifier: icoon overspant beide rijen (`grid-row: 1 / span 2`)
- `as` prop: `div` (default), `aside`, `nav`, `section`: semantiek losgekoppeld van visuele stijl
- Automatische `aria-labelledby` via `useId()` voor landmark-elementen met heading
- `heading` optioneel (Alert: verplicht); `headingLevel` default `3`. Net als bij Alert is de kop `dsn-note__heading` met eigen tokens (`--dsn-note-heading-*`), geen `dsn-heading`
- Visueel verborgen variant-label benoemt de niet-neutrale varianten voor screenreaders (zelfde teksten en `variantLabel` prop als Alert); `neutral` heeft bewust geen label. Met heading komt het label vóór de heading-tekst, zonder heading als losse `<span class="dsn-visually-hidden">` vóór de content

**HTML/CSS:**

```html
<div class="dsn-note dsn-note--info">
  <span class="dsn-note__icon" aria-hidden="true">
    <svg class="dsn-icon dsn-icon--xl" aria-hidden="true">
      <!-- info-circle -->
    </svg>
  </span>
  <h3 class="dsn-note__heading">
    <span class="dsn-visually-hidden">Informatie: </span>Heading
  </h3>
  <div class="dsn-note__content">
    <p class="dsn-paragraph">Body content.</p>
  </div>
</div>

<!-- Varianten: dsn-note--info / dsn-note--positive / dsn-note--negative / dsn-note--warning -->
<!-- Neutral (default, geen modifier) heeft geen variant-label -->
<!-- Zonder heading: dsn-note--no-heading; variant-label als losse span vóór de content -->
<!-- Landmark: <aside>, <nav>, <section> i.p.v. <div> -->
```

**React:**

```tsx
// Standaard note met heading
<Note heading="Let op" variant="warning">
  <Paragraph>Dit heeft gevolgen voor uw aanvraag.</Paragraph>
</Note>

// Zonder heading: icoon overspant beide rijen
<Note variant="info">
  <Paragraph>Extra context zonder titel.</Paragraph>
</Note>

// Als inhoudsopgave (nav landmark)
<Note as="nav" variant="neutral" heading="Op deze pagina" headingLevel={2}>
  <UnorderedList>
    <li><Link href="#sectie-1">Sectie 1</Link></li>
  </UnorderedList>
</Note>
```

**Tests:** React (51 tests)

### Table

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/Table/`

**Tokens:** `tokens/components/table.json`

**Props:** `caption`, `captionId`, `scrollable`, `children`

**Kenmerken:**

- `<caption>` verplicht: zichtbaar bijschrift en toegankelijke naam voor schermlezers
- `scrollable` prop: wikkelt de tabel in een `<div role="region" aria-labelledby="..." tabindex="0">` voor horizontale scrollbaarheid en toetsenbordtoegang
- `<tfoot>` via children: automatisch gestijld met vetgedrukte tekst en sterkere bovenborder
- Sorteerfunctionaliteit via `aria-sort` op `<th>` + CSS-gestuurde iconen (`dsn-table__sort-icon--{none,ascending,descending}`)
- Numerieke kolommen via `dsn-table__cell--numeric`: rechts uitgelijnde tekst + tabular nums
- Selecteerbare rijen via `aria-selected="true"` op `<tr>`: achtergrondkleur via `dsn.color.neutral.bg-active`
- Checkbox- en actiepatronen voor rijselectie en rijacties via standaard Button klassen

**HTML/CSS:**

```html
<!-- Basisstructuur -->
<table class="dsn-table">
  <caption id="caption-id" class="dsn-table__caption">
    Tabelonderschrift
  </caption>
  <thead>
    <tr>
      <th scope="col">Kolom A</th>
      <th scope="col" class="dsn-table__cell--numeric">Bedrag</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Rij 1</th>
      <td class="dsn-table__cell--numeric">€99</td>
    </tr>
  </tbody>
  <tfoot>
    <tr>
      <th scope="row">Totaal</th>
      <td class="dsn-table__cell--numeric">€99</td>
    </tr>
  </tfoot>
</table>

<!-- Scrollable wrapper -->
<div
  class="dsn-table-wrapper"
  role="region"
  aria-labelledby="caption-id"
  tabindex="0"
>
  <table class="dsn-table">
    ...
  </table>
</div>

<!-- Selecteerbare rij -->
<tr aria-selected="true">
  <td>
    <input type="checkbox" class="dsn-checkbox" id="select-1" checked />
    <label for="select-1" class="dsn-visually-hidden"
      >Selecteer Product A</label
    >
  </td>
  <th scope="row">Product A</th>
  <td>...</td>
</tr>

<!-- Sorteerbare kolomkop -->
<th scope="col" aria-sort="ascending">
  <span class="dsn-table__header-content">
    Naam
    <button
      class="dsn-button dsn-button--size-small dsn-button--subtle dsn-button--icon-only dsn-table__sort-button"
      type="button"
    >
      <svg class="dsn-icon dsn-table__sort-icon--none" aria-hidden="true">
        <!-- arrows-sort -->
      </svg>
      <svg class="dsn-icon dsn-table__sort-icon--ascending" aria-hidden="true">
        <!-- sort-ascending -->
      </svg>
      <svg class="dsn-icon dsn-table__sort-icon--descending" aria-hidden="true">
        <!-- sort-descending -->
      </svg>
      <span class="dsn-button__label">Sorteer op Naam</span>
    </button>
  </span>
</th>
```

**React:**

```tsx
// Basisgebruik
<Table caption="Productoverzicht">
  <thead>
    <tr>
      <th scope="col">Product</th>
      <th scope="col" className="dsn-table__cell--numeric">Prijs</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">Laptop Pro</th>
      <td className="dsn-table__cell--numeric">€999</td>
    </tr>
  </tbody>
</Table>

// Scrollable
<Table caption="Brede tabel" scrollable>
  ...
</Table>
```

**Tests:** React (22 tests)

### Details

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/Details/`

**Tokens:** `tokens/components/details.json`

**Props:** `summary`, `defaultOpen`, `onToggle`, `children`

**Kenmerken:**

- Gebaseerd op native `<details>`/`<summary>` HTML-elementen: geen JavaScript nodig voor toggle
- `summary` prop: tekst van het klikbare summarylabel
- `defaultOpen` prop: startwaarde voor open/dicht (default: `false`)
- `onToggle` callback: ontvangt `(open: boolean)` bij elke toggle
- Chevron-icoon roteert 180° via CSS bij open staat (`details[open] .dsn-details__icon`)
- Summarylabel volgt Link-stijlen (`action-2` kleurenserie): hover underline, focus met geel/zwart ring
- Contentborder (`border-inline-start`) gecentreerd op het icoon via `calc(icon-size / 2 - border-width / 2)`
- `width: fit-content` op summary: klikgebied beperkt tot tekst + icoon
- Impliciete ARIA-rol `group`: geen extra `role` attribuut nodig

**HTML/CSS:**

```html
<!-- Standaard (dicht) -->
<details class="dsn-details">
  <summary class="dsn-details__summary">
    <svg class="dsn-icon dsn-details__icon" aria-hidden="true">
      <!-- chevron-down -->
    </svg>
    <span class="dsn-details__summary-label">Label</span>
  </summary>
  <div class="dsn-details__content">
    <p class="dsn-paragraph">Aanvullende informatie.</p>
  </div>
</details>

<!-- Standaard open -->
<details class="dsn-details" open>
  <summary class="dsn-details__summary">
    <svg class="dsn-icon dsn-details__icon" aria-hidden="true">
      <!-- chevron-down -->
    </svg>
    <span class="dsn-details__summary-label">Label</span>
  </summary>
  <div class="dsn-details__content">
    <p class="dsn-paragraph">Inhoud is standaard zichtbaar.</p>
  </div>
</details>
```

**React:**

```tsx
// Standaard
<Details summary="Welke documenten heb ik nodig?">
  <UnorderedList>
    <li>Geldig identiteitsbewijs</li>
    <li>Bankafschrift van de afgelopen 3 maanden</li>
  </UnorderedList>
</Details>

// Standaard open met toggle callback
<Details summary="Uitgebreide toelichting" defaultOpen onToggle={(open) => console.log(open)}>
  <Paragraph>Zichtbare inhoud bij laden.</Paragraph>
</Details>
```

**Tests:** React (19 tests)

### ModalDialog

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/modal-dialog/` / `packages/components-react/src/ModalDialog/`

**Tokens:** `tokens/components/modal-dialog.json` + de Backdrop-tokens voor de `::backdrop`

**Subcomponenten:** `ModalDialog`, `ModalDialogHeader`, `ModalDialogHeading`, `ModalDialogBody`, `ModalDialogFooter`

**Kenmerken:**

- Gebaseerd op het native `<dialog>` element met `.showModal()`: ingebakken focus-trap, `aria-modal`, `inert`-attribuut op de achtergrond
- Expliciete focus-trap bovenop de native trap (`utils/focusTrap.ts`): de native trap laat de focus in een `<iframe>` alsnog ontsnappen
- Focus gaat bij openen naar de heading (`tabindex="-1"`), zodat screenreaders de titel voorlezen
- `triggerRef` prop houdt `aria-expanded` op de openknop synchroon met de open-staat
- Compound component patroon met React Context: `headingId` en `onClose` automatisch doorgegeven aan sub-componenten
- `aria-labelledby` automatisch gekoppeld aan `ModalDialogHeading` via `React.useId()`: geen handmatige ID nodig
- `alert` prop: `role="alertdialog"` plus `aria-describedby` naar de `ModalDialogBody`, voor dringende meldingen zoals de bevestiging van een destructieve actie. Focus blijft op de heading (DR-2026-12)
- Sluitknop (`dsn-button--icon-only`) altijd aanwezig in de header: nooit `aria-label`; tekst via `dsn-button__label`
- Escape sluit via native `cancel`-event (`handleCancel` roept `onClose` aan)
- Scroll-affordance schaduw in body (Lea Verou verticale techniek)
- Open/sluitanimatie via `@starting-style`, `opacity`, `transform` en `allow-discrete`
- `::backdrop` met kleur, dekking en vervaging uit de Backdrop-tokens (`--dsn-backdrop-background-color`, `--dsn-backdrop-opacity`, `--dsn-backdrop-blur`), met opacity-transitie
- `display: flex` alleen op `[open]` staat: UA `display: none` blijft van kracht wanneer gesloten
- `flex-direction: column` op de basis-selector: voorkomt layout-glitch tijdens sluitanimatie
- Reduceer-motie-ondersteuning via `prefers-reduced-motion: reduce`
- `level` prop op `ModalDialogHeading` (1–6, default `2`): visueel uiterlijk altijd gelijk
- HTML/CSS-laag zonder eigen JavaScript: `commandfor` + `command="show-modal"` / `command="close"`, `autofocus` op de heading (Chrome 135, Firefox 144, Safari 26.2). De React-laag gebruikt invokers bewust niet: daar is `isOpen` de bron van de open-staat

**CSS-klassen:**

| Klasse                      | Element    | Beschrijving                                                              |
| --------------------------- | ---------- | ------------------------------------------------------------------------- |
| `dsn-modal-dialog`          | `<dialog>` | Root: native dialog; `display: flex` alleen bij `[open]`                  |
| `dsn-modal-dialog__header`  | `<div>`    | Flexbox header met heading + sluitknop; border-block-end                  |
| `dsn-modal-dialog__heading` | `<h2>`     | Heading sub-component; `flex: 1`; typografie via eigen tokens             |
| `dsn-modal-dialog-heading`  | `<h2>`     | **Uitgefaseerd**, verdwijnt in 8.0.0: gebruik `dsn-modal-dialog__heading` |
| `dsn-modal-dialog__body`    | `<div>`    | Scrollbare inhoud; scroll-affordance schaduwen via background             |
| `dsn-modal-dialog__footer`  | `<div>`    | Actiesectie; border-block-start; `flex-shrink: 0`                         |

**Props (React: ModalDialog):**

| Prop         | Type                                 | Default | Beschrijving                                                        |
| ------------ | ------------------------------------ | ------- | ------------------------------------------------------------------- |
| `isOpen`     | `boolean`                            | -       | Bepaalt of het dialoogvenster getoond wordt                         |
| `onClose`    | `() => void`                         | -       | Callback bij sluiten (sluitknop, Escape)                            |
| `triggerRef` | `React.RefObject<HTMLElement\|null>` | -       | Openknop; krijgt `aria-expanded` synchroon met de staat             |
| `alert`      | `boolean`                            | `false` | Alertdialog: `role="alertdialog"` + `aria-describedby` naar de body |
| `children`   | `React.ReactNode`                    | -       | Sub-componenten: Header, Body, Footer                               |
| `ref`        | `React.Ref<HTMLDialogElement>`       | -       | Doorgegeven via `React.forwardRef`                                  |

**HTML/CSS:**

```html
<button
  type="button"
  class="dsn-button dsn-button--default dsn-button--size-medium"
  aria-expanded="false"
  commandfor="dialog"
  command="show-modal"
>
  <span class="dsn-button__label">Dialoogvenster</span>
</button>
<dialog
  id="dialog"
  class="dsn-modal-dialog"
  role="alertdialog"
  tabindex="-1"
  aria-labelledby="dialog-title"
  aria-describedby="dialog-body"
>
  <div class="dsn-modal-dialog__header">
    <h2
      class="dsn-modal-dialog__heading"
      id="dialog-title"
      tabindex="-1"
      autofocus
    >
      Bevestig verwijderen
    </h2>
    <button
      type="button"
      class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only"
      commandfor="dialog"
      command="close"
    >
      <svg class="dsn-icon" aria-hidden="true"><!-- x --></svg>
      <span class="dsn-button__label">Sluiten</span>
    </button>
  </div>
  <div class="dsn-modal-dialog__body" id="dialog-body">
    <p class="dsn-paragraph">Weet u zeker dat u dit item wilt verwijderen?</p>
  </div>
  <div class="dsn-modal-dialog__footer">
    <div class="dsn-action-group">
      <button
        type="button"
        class="dsn-button dsn-button--strong-negative dsn-button--size-medium"
        commandfor="dialog"
        command="close"
      >
        <span class="dsn-button__label">Verwijderen</span>
      </button>
      <button
        type="button"
        class="dsn-button dsn-button--default dsn-button--size-medium"
        commandfor="dialog"
        command="close"
      >
        <span class="dsn-button__label">Annuleren</span>
      </button>
    </div>
  </div>
</dialog>
```

**React:**

```tsx
const [isOpen, setIsOpen] = React.useState(false);

<Button variant="default" onClick={() => setIsOpen(true)}>
  Dialoogvenster openen
</Button>
<ModalDialog alert isOpen={isOpen} onClose={() => setIsOpen(false)}>
  <ModalDialogHeader>
    <ModalDialogHeading>Bevestig verwijderen</ModalDialogHeading>
  </ModalDialogHeader>
  <ModalDialogBody>
    <Paragraph>Weet u zeker dat u dit item wilt verwijderen?</Paragraph>
  </ModalDialogBody>
  <ModalDialogFooter>
    <ActionGroup>
      <Button variant="strong-negative" onClick={() => setIsOpen(false)}>Verwijderen</Button>
      <Button variant="default" onClick={() => setIsOpen(false)}>Annuleren</Button>
    </ActionGroup>
  </ModalDialogFooter>
</ModalDialog>
```

**Tests:** React (35 tests)

### Drawer

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/drawer/` / `packages/components-react/src/Drawer/`

**Tokens:** `tokens/components/drawer.json` + de Backdrop-tokens voor de `::backdrop`

**Subcomponenten:** `Drawer`, `DrawerHeader`, `DrawerHeading`, `DrawerBody`, `DrawerFooter`

**Kenmerken:**

- Gebaseerd op het native `<dialog>` element: `modal` prop bepaalt `.showModal()` (focus-trap, backdrop, `aria-modal`) of `popover="manual"` + `.showPopover()` (niet-modaal, achtergrond blijft interactief)
- Beide varianten staan in de top layer: geen `z-index` nodig, en een sticky header of een voorouder met `transform` valt er niet overheen
- Non-modaal: focus gaat bij sluiten terug naar waar hij vóór het openen stond, alleen als hij nog in het paneel stond (`hidePopover()` doet dat zelf niet)
- Expliciete focus-trap bij `modal={true}` bovenop de native trap (`utils/focusTrap.ts`); niet-modaal krijgt bewust geen trap
- Focus gaat bij openen naar de heading (`tabindex="-1"`), zodat screenreaders de titel voorlezen
- `triggerRef` prop houdt `aria-expanded` op de openknop synchroon met de open-staat
- `side` prop (`'right'` | `'left'`, default `'right'`): positioneert het paneel aan de juiste of linker zijkant van het scherm
- Compound component patroon met React Context: `headingId` en `onClose` automatisch doorgegeven aan sub-componenten
- `aria-labelledby` automatisch gekoppeld aan `DrawerHeading` via `React.useId()`: geen handmatige ID nodig
- Sluitknop (`dsn-button--icon-only`) altijd aanwezig in de header: nooit `aria-label`; tekst via `dsn-button__label`
- Modal variant: Escape sluit via native `cancel`-event; niet-modaal variant: handmatige `keydown`-listener op Escape
- Slide-in animatie via `@starting-style` en `translateX` (rechts: van `100%`; links: van `-100%`)
- `::backdrop` voor de modal variant, met kleur, dekking en vervaging uit de Backdrop-tokens (`--dsn-backdrop-background-color`, `--dsn-backdrop-opacity`, `--dsn-backdrop-blur`) en opacity-transitie
- Scroll-affordance schaduw in body (Lea Verou verticale techniek)
- Border alleen aan de binnenzijde: `border-inline-start` voor rechts, `border-inline-end` voor links; geen border-radius
- `max-width` begrensd via token; `min-gap` garandeert dat de achtergrondpagina zichtbaar blijft
- Reduceer-motie-ondersteuning via `prefers-reduced-motion: reduce`
- `level` prop op `DrawerHeading` (1–6, default `2`): visueel uiterlijk altijd gelijk
- HTML/CSS-laag zonder eigen JavaScript (modaal): `commandfor` + `command="show-modal"` / `command="close"`, `autofocus` op de heading (Chrome 135, Firefox 144, Safari 26.2). De React-laag gebruikt invokers bewust niet: daar is `isOpen` de bron van de open-staat
- Non-modaal in de HTML/CSS-laag: `popovertarget` openen en sluiten; Escape en het terugzetten van de focus vragen een kort script (manual popover)

**CSS-klassen:**

| Klasse                   | Element    | Beschrijving                                                        |
| ------------------------ | ---------- | ------------------------------------------------------------------- |
| `dsn-drawer`             | `<dialog>` | Root: native dialog; `position: fixed; inset-block: 0`              |
| `dsn-drawer--side-right` | `<dialog>` | Positioneert rechts; slide-in van rechts; border links              |
| `dsn-drawer--side-left`  | `<dialog>` | Positioneert links; slide-in van links; border rechts               |
| `dsn-drawer__header`     | `<div>`    | Flexbox header met heading + sluitknop; border-block-end            |
| `dsn-drawer__heading`    | `<h2>`     | Heading sub-component; `flex: 1`; typografie via eigen tokens       |
| `dsn-drawer-heading`     | `<h2>`     | **Uitgefaseerd**, verdwijnt in 8.0.0: gebruik `dsn-drawer__heading` |
| `dsn-drawer__body`       | `<div>`    | Scrollbare inhoud; scroll-affordance schaduwen via background       |
| `dsn-drawer__footer`     | `<div>`    | Actiesectie; border-block-start; `flex-shrink: 0`                   |

**Props (React: Drawer):**

| Prop         | Type                                 | Default   | Beschrijving                                         |
| ------------ | ------------------------------------ | --------- | ---------------------------------------------------- |
| `isOpen`     | `boolean`                            | -         | Bepaalt of het zijpaneel getoond wordt               |
| `onClose`    | `() => void`                         | -         | Callback bij sluiten (sluitknop, Escape)             |
| `modal`      | `boolean`                            | `true`    | Modal (focus-trap, backdrop) of niet-modaal          |
| `triggerRef` | `React.RefObject<HTMLElement\|null>` | -         | Openknop; krijgt `aria-expanded` synchroon met staat |
| `side`       | `'right' \| 'left'`                  | `'right'` | Zijde van het scherm waaraan het paneel verschijnt   |
| `children`   | `React.ReactNode`                    | -         | Sub-componenten: Header, Body, Footer                |
| `ref`        | `React.Ref<HTMLDialogElement>`       | -         | Doorgegeven via `React.forwardRef`                   |

**HTML/CSS:**

```html
<button
  type="button"
  class="dsn-button dsn-button--default dsn-button--size-medium"
  aria-expanded="false"
  commandfor="drawer"
  command="show-modal"
>
  <span class="dsn-button__label">Zijpaneel</span>
</button>
<dialog
  id="drawer"
  class="dsn-drawer dsn-drawer--side-right"
  tabindex="-1"
  aria-labelledby="drawer-title"
>
  <div class="dsn-drawer__header">
    <h2 class="dsn-drawer__heading" id="drawer-title" tabindex="-1" autofocus>
      Zijpaneel titel
    </h2>
    <button
      type="button"
      class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only"
      commandfor="drawer"
      command="close"
    >
      <svg class="dsn-icon" aria-hidden="true"><!-- x --></svg>
      <span class="dsn-button__label">Sluiten</span>
    </button>
  </div>
  <div class="dsn-drawer__body">
    <p class="dsn-paragraph">Inhoud van het zijpaneel.</p>
  </div>
  <div class="dsn-drawer__footer">
    <div class="dsn-action-group">
      <button
        type="button"
        class="dsn-button dsn-button--strong dsn-button--size-medium"
        commandfor="drawer"
        command="close"
      >
        <span class="dsn-button__label">Toepassen</span>
      </button>
      <button
        type="button"
        class="dsn-button dsn-button--default dsn-button--size-medium"
        commandfor="drawer"
        command="close"
      >
        <span class="dsn-button__label">Annuleren</span>
      </button>
    </div>
  </div>
</dialog>
```

**React:**

```tsx
const [isOpen, setIsOpen] = React.useState(false);

<Button variant="default" onClick={() => setIsOpen(true)}>
  Zijpaneel openen
</Button>
<Drawer isOpen={isOpen} onClose={() => setIsOpen(false)} side="right">
  <DrawerHeader>
    <DrawerHeading>Zijpaneel titel</DrawerHeading>
  </DrawerHeader>
  <DrawerBody>
    <Paragraph>Inhoud van het zijpaneel.</Paragraph>
  </DrawerBody>
  <DrawerFooter>
    <ActionGroup>
      <Button variant="strong" onClick={() => setIsOpen(false)}>Toepassen</Button>
      <Button variant="default" onClick={() => setIsOpen(false)}>Annuleren</Button>
    </ActionGroup>
  </DrawerFooter>
</Drawer>
```

**Tests:** React (20 tests)

### Popover

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/popover/` / `packages/components-react/src/Popover/`

**Tokens:** `tokens/components/popover.json`

**Subcomponenten:** `Popover`, `PopoverHeader`, `PopoverHeading`, `PopoverBody`, `PopoverFooter`

**Kenmerken:**

- Gebaseerd op de HTML Popover API (`popover="auto"`): ingebakken light-dismiss en top-layer gedrag zonder extra JavaScript voor stacking context
- Plaatsing bij de trigger met CSS Anchor Positioning: `position-area` met `self-*`-waarden per `placement`-modifier (RTL-bewust, ook in een RTL-blok op een LTR-pagina), `position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline` om om te klappen bij te weinig ruimte, en een marge (`--dsn-space-block-sm`/`--dsn-space-inline-sm`) als afstand tot de trigger. Werkt zonder JavaScript: met `popovertarget` is de trigger het impliciete anker. De popover schuift mee bij scrollen (DR-2026-19)
- React opent met `showPopover({ source: trigger })` als de browser Anchor Positioning en de optie `source` ondersteunt (Chrome 137, Safari 26, Firefox 147); anders zet `positionPopover()` hem bij openen met JavaScript neer (`getBoundingClientRect`, RTL-bewust, binnen het viewport met 8px marge)
- Zonder Anchor Positioning staat een popover uit de HTML/CSS-laag midden in beeld (`margin: auto` binnen `@supports not`)
- Bekend probleem: Firefox (gemeten in 161) zet de popover aan de verkeerde kant als zijn schrijfrichting afwijkt van die van `<html>`, zoals een RTL-blok op een LTR-pagina
- CSS `max-inline-size: min(var(--dsn-popover-max-width), calc(100vw - 1rem))`: nooit breder dan het viewport op smalle schermen
- Compound component patroon met React Context: `headingId` en `onClose` automatisch doorgegeven aan sub-componenten
- `aria-labelledby` automatisch gekoppeld aan `PopoverHeading` via `React.useId()` (popovers met heading); `aria-label` via `label` prop (popovers zonder zichtbare heading)
- Semantisch een niet-modale dialog. Voor een lijst met acties of links: gebruik `PopoverMenu` (geen dialog-rol)
- Openen, plaatsen, sluiten en focusherstel gedeeld met `PopoverMenu` via de interne hook `usePopover` (`packages/components-react/src/utils/popover.ts`)
- `aria-expanded` op het triggerelement: synchroon bijgehouden via `triggerRef` prop
- Sluitknop (`dsn-button--icon-only`) automatisch geïnjecteerd in `PopoverHeader`
- Open/sluitanimatie via `@starting-style`, `opacity`, `transform: scale` en `allow-discrete` voor `display` en `overlay`
- `flex-direction: column` op de basis-selector: voorkomt layout-glitch tijdens sluitanimatie
- Fallback light-dismiss via `pointerdown` op `document` (voor iframe-grenzen en oudere browsers)
- `placement` prop: `'bottom'` (default), `'top'`, `'end'`, `'start'`: `end`/`start` zijn RTL-bewust
- `role="dialog"` + `aria-modal="false"`: niet-modaal, geen focus-trap, achtergrond blijft interactief
- Focus bij openen op de `PopoverHeading` (`tabindex="-1"`), zonder heading op de popover zelf (DR-2026-12); bij sluiten alleen terug naar de trigger als de focus nog in de popover stond
- `level` prop op `PopoverHeading` (1–6, default `2`): visueel uiterlijk altijd gelijk
- Reduceer-motie-ondersteuning via `prefers-reduced-motion: reduce`
- HTML/CSS-laag zonder eigen JavaScript: `popovertarget` op de trigger (geen vaste `aria-expanded`, de browser geeft die status zelf door), `popovertargetaction="hide"` op de sluitknop, `autofocus` op de heading. De React-laag gebruikt `popovertarget` bewust niet: daar is `isOpen` de bron van de open-staat. Met `showPopover({ source })` is de trigger daar toch het anker

**CSS-klassen:**

| Klasse                          | Element | Beschrijving                                                                                |
| ------------------------------- | ------- | ------------------------------------------------------------------------------------------- |
| `dsn-popover`                   | `<div>` | Root: `popover="auto"`; `role="dialog"`; animaties en stijl                                 |
| `dsn-popover--placement-bottom` | `<div>` | Onder de trigger (default), via Anchor Positioning                                          |
| `dsn-popover--placement-top`    | `<div>` | Boven de trigger, via Anchor Positioning                                                    |
| `dsn-popover--placement-end`    | `<div>` | Rechts (LTR) / links (RTL), via Anchor Positioning                                          |
| `dsn-popover--placement-start`  | `<div>` | Links (LTR) / rechts (RTL), via Anchor Positioning                                          |
| `dsn-popover-wrapper`           | `<div>` | **Uitgefaseerd**, verdwijnt in 8.0.0: alleen nog voor een paneel zonder `popover`-attribuut |
| `dsn-popover__header`           | `<div>` | Flexbox header met heading + sluitknop; border-block-end                                    |
| `dsn-popover__heading`          | `<h2>`  | Heading sub-component; `flex: 1`; typografie via eigen tokens                               |
| `dsn-popover-heading`           | `<h2>`  | **Uitgefaseerd**, verdwijnt in 8.0.0: gebruik `dsn-popover__heading`                        |
| `dsn-popover__body`             | `<div>` | Inhoudssectie; padding via tokens                                                           |
| `dsn-popover__footer`           | `<div>` | Actiesectie; border-block-start; `flex-shrink: 0`                                           |

**Props (React: Popover):**

| Prop         | Type                                    | Default    | Beschrijving                                                          |
| ------------ | --------------------------------------- | ---------- | --------------------------------------------------------------------- |
| `isOpen`     | `boolean`                               | -          | Bepaalt of de popover getoond wordt                                   |
| `onClose`    | `() => void`                            | -          | Callback bij sluiten (Escape, klik buiten, sluitknop in header)       |
| `triggerRef` | `React.RefObject<HTMLElement>`          | -          | Referentie naar het triggerelement voor positionering + focus-herstel |
| `placement`  | `'top' \| 'bottom' \| 'start' \| 'end'` | `'bottom'` | Gewenste plaatsing relatief aan het triggerelement                    |
| `label`      | `string`                                | -          | `aria-label` voor popovers zonder `PopoverHeading`                    |
| `children`   | `React.ReactNode`                       | -          | Sub-componenten: `PopoverHeader`, `PopoverBody`, `PopoverFooter`      |

**HTML/CSS:**

```html
<button
  type="button"
  class="dsn-button dsn-button--default dsn-button--size-default"
  popovertarget="popover-filters"
>
  <span class="dsn-button__label">Filters</span>
</button>

<div
  id="popover-filters"
  popover="auto"
  class="dsn-popover dsn-popover--placement-bottom"
  role="dialog"
  aria-modal="false"
  tabindex="-1"
  aria-labelledby="popover-filters-heading"
>
  <div class="dsn-popover__header">
    <h2
      class="dsn-popover__heading"
      id="popover-filters-heading"
      tabindex="-1"
      autofocus
    >
      Filters
    </h2>
    <button
      type="button"
      class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only"
      popovertarget="popover-filters"
      popovertargetaction="hide"
    >
      <svg class="dsn-icon" aria-hidden="true"><!-- x --></svg>
      <span class="dsn-button__label">Sluiten</span>
    </button>
  </div>
  <div class="dsn-popover__body">
    <p class="dsn-paragraph">Pas filters toe op de resultaten.</p>
  </div>
</div>
```

**React:**

```tsx
const triggerRef = React.useRef<HTMLButtonElement>(null);
const [isOpen, setIsOpen] = React.useState(false);

<Button ref={triggerRef} onClick={() => setIsOpen((prev) => !prev)}>
  Filters
</Button>
<Popover isOpen={isOpen} onClose={() => setIsOpen(false)} triggerRef={triggerRef}>
  <PopoverHeader>
    <PopoverHeading>Filters</PopoverHeading>
  </PopoverHeader>
  <PopoverBody>
    <Paragraph>Pas filters toe op de resultaten.</Paragraph>
  </PopoverBody>
</Popover>
```

**Tests:** React (27 tests)

---

## Navigatiecomponenten

**Status:** Klaar (HTML/CSS, React): 7 components total

### Menu

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/Menu/`

**Tokens:** `tokens/components/menu.json`

**Props:** `orientation` (`'vertical'` | `'horizontal'`), `children`, `className` + alle native `<ul>` attributen

**Kenmerken:**

- Containercomponent voor `MenuLink`- en `MenuButton`-items: rendert een `<ul>` met `list-style: none`
- `orientation="vertical"` (standaard): `flex-direction: column`, items op volledige breedte
- `orientation="horizontal"`: `flex-direction: row`, items naast elkaar op inhoudsbreedte
- Horizontale current-staat gebruikt `border-block-end` (i.p.v. `border-inline-start`): context-override via `.dsn-menu--horizontal` in `menu-link.css`
- De `<nav>`-wrapper is de verantwoordelijkheid van de ouder

**CSS-klassen:**

| Klasse                 | Element | Beschrijving                               |
| ---------------------- | ------- | ------------------------------------------ |
| `dsn-menu`             | `<ul>`  | Basiscomponent: altijd aanwezig            |
| `dsn-menu--horizontal` | `<ul>`  | Horizontale oriëntatie: items naast elkaar |

**Design tokens:**

| Token                       | Waarde                        | Beschrijving                                  |
| --------------------------- | ----------------------------- | --------------------------------------------- |
| `--dsn-menu-gap-vertical`   | `{dsn.space.block.md}` (8px)  | Ruimte tussen items in verticale oriëntatie   |
| `--dsn-menu-gap-horizontal` | `{dsn.space.inline.sm}` (4px) | Ruimte tussen items in horizontale oriëntatie |

**Gebruik:**

```html
<!-- HTML/CSS: verticaal (standaard) -->
<nav aria-label="Hoofdnavigatie">
  <ul class="dsn-menu">
    <li class="dsn-menu-link">...</li>
    <li class="dsn-menu-button">...</li>
  </ul>
</nav>

<!-- HTML/CSS: horizontaal -->
<nav aria-label="Paginanavigatie">
  <ul class="dsn-menu dsn-menu--horizontal">
    <li class="dsn-menu-link">...</li>
    <li class="dsn-menu-link">...</li>
  </ul>
</nav>
```

```tsx
// React: verticaal (standaard)
<nav aria-label="Hoofdnavigatie">
  <Menu>
    <MenuLink href="/home">Home</MenuLink>
    <MenuButton onClick={handleLogout}>Uitloggen</MenuButton>
  </Menu>
</nav>

// React: horizontaal
<nav aria-label="Paginanavigatie">
  <Menu orientation="horizontal">
    <MenuLink href="/home" current>Home</MenuLink>
    <MenuLink href="/over">Over ons</MenuLink>
  </Menu>
</nav>
```

**Tests:** React (9 tests)

---

### BreadcrumbNavigation

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/BreadcrumbNavigation/`

**Tokens:** `tokens/components/breadcrumb-navigation.json`

**Varianten (2 in totaal):** `default`, `compact`

**Props van BreadcrumbNavigation:** `aria-label`, `variant`, `children`

**Props van BreadcrumbNavigationItem:** `href` (optioneel; weglaten bij `current`), `current`, `children`

**Kenmerken:**

- `<nav aria-label>` landmark met `<ol>` voor semantisch geordende hiërarchie
- Huidige pagina is bewust géén link (WCAG 3.2.4): platte tekst met `aria-current="page"` op de `<li>`
- `default` variant: items wrappen naar de volgende rij bij weinig ruimte (`flex-wrap`)
- `compact` variant: container query collapst naar enkel het ouder-item met terug-pijl (`← Ouder`) bij smalle container (`max-width: 32rem`)
- Terug-pijl icoon zit binnen de `<a>`: erft linkkleur en hover-stijl automatisch
- Scheidingstekens en terug-icoon zijn decoratief (`aria-hidden="true"`)
- RTL: richtingsgevoelige iconen worden omgedraaid via `transform: scaleX(-1)`
- Font-size, line-height en icoongrootte volgen `sm` tokens: consistent met Link size small

**CSS-klassen:**

| Klasse                                     | Element | Beschrijving                                                                      |
| ------------------------------------------ | ------- | --------------------------------------------------------------------------------- |
| `dsn-breadcrumb-navigation`                | `<nav>` | Basiscomponent                                                                    |
| `dsn-breadcrumb-navigation--compact`       | `<nav>` | Activeert container query responsive collapse                                     |
| `dsn-breadcrumb-navigation__list`          | `<ol>`  | `display: flex; flex-wrap: wrap; align-items: center`                             |
| `dsn-breadcrumb-navigation__item`          | `<li>`  | `display: flex; align-items: center`                                              |
| `dsn-breadcrumb-navigation__item--current` | `<li>`  | Huidige pagina; muted color, geen link, draagt `aria-current="page"`              |
| `dsn-breadcrumb-navigation__link`          | `<a>`   | Link met kleur, underline en hover/active/focus stijlen                           |
| `dsn-breadcrumb-navigation__separator`     | `<svg>` | Decoratief scheidingsteken (chevron-right); verborgen op laatste item             |
| `dsn-breadcrumb-navigation__back-icon`     | `<svg>` | Terug-pijl icoon binnen `<a>`; standaard `display: none`; getoond in compact+smal |

**Gebruik:**

```html
<!-- HTML/CSS: standaard -->
<nav aria-label="Broodkruimelpad" class="dsn-breadcrumb-navigation">
  <ol class="dsn-breadcrumb-navigation__list">
    <li class="dsn-breadcrumb-navigation__item">
      <a href="/home" class="dsn-breadcrumb-navigation__link">Home</a>
      <svg
        class="dsn-icon dsn-breadcrumb-navigation__separator"
        aria-hidden="true"
      >
        <!-- chevron-right -->
      </svg>
    </li>
    <li
      class="dsn-breadcrumb-navigation__item dsn-breadcrumb-navigation__item--current"
      aria-current="page"
    >
      Product
      <svg
        class="dsn-icon dsn-breadcrumb-navigation__separator"
        aria-hidden="true"
      >
        <!-- chevron-right -->
      </svg>
    </li>
  </ol>
</nav>
```

```tsx
// React: standaard
<BreadcrumbNavigation aria-label="Broodkruimelpad">
  <BreadcrumbNavigationItem href="/home">Home</BreadcrumbNavigationItem>
  <BreadcrumbNavigationItem current>Product</BreadcrumbNavigationItem>
</BreadcrumbNavigation>

// React: compact variant
<BreadcrumbNavigation aria-label="Broodkruimelpad" variant="compact">
  <BreadcrumbNavigationItem href="/home">Home</BreadcrumbNavigationItem>
  <BreadcrumbNavigationItem href="/categorie">Categorie</BreadcrumbNavigationItem>
  <BreadcrumbNavigationItem current>Product</BreadcrumbNavigationItem>
</BreadcrumbNavigation>
```

**Plaatsing:** Vóór `<main>`, na de primaire navigatie: zodat een skip-link alle navigatie in één keer kan overslaan.

**Tests:** React (25 tests)

---

### MenuLink

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/MenuLink/`

**Tokens:** `tokens/components/menu-item.json` (gedeeld) + `tokens/components/menu-link.json` (MenuLink-specifiek)

**Props:** `href`, `level` (1–4), `current`, `iconStart`, `iconEnd`, `numberBadge`, `subItems`, `expanded`, `onExpandToggle`, `children`, `className`

**Kenmerken:**

- Semantisch een `<a>`, visueel consistent met MenuButton: gebruik voor URL-navigatie
- Rendeert als `<li class="dsn-menu-link">`: altijd in een `<ul>` plaatsen
- `level` prop (1–4) stelt hiërarchische inspringing in via `margin-inline-start` op de link
- `current` prop voegt `aria-current="page"` toe en toont een `border-inline-start` indicator (3px)
- `subItems` prop toont een uitklapknop naast de link; `expanded` beheert de open/dichte staat
- `numberBadge` slot voor een `<NumberBadge>` rechts van het label
- Gedeelde visuele stijl via `--dsn-menu-item-*` tokens; current-staat via `--dsn-menu-link-current-*`

**CSS-klassen:**

| Klasse                         | Element    | Beschrijving                                              |
| ------------------------------ | ---------- | --------------------------------------------------------- |
| `dsn-menu-link`                | `<li>`     | Basiscomponent: altijd aanwezig                           |
| `dsn-menu-link--level-2`       | `<li>`     | Inspringing: 1× `level-indent`                            |
| `dsn-menu-link--level-3`       | `<li>`     | Inspringing: 2× `level-indent`                            |
| `dsn-menu-link--level-4`       | `<li>`     | Inspringing: 3× `level-indent`                            |
| `dsn-menu-link__link`          | `<a>`      | De navigatielink: bevat icoon, label, badge               |
| `dsn-menu-link__label`         | `<span>`   | Zichtbare linktekst                                       |
| `dsn-menu-link__divider`       | `<span>`   | Decoratieve scheidingslijn tussen link en uitklapknop     |
| `dsn-menu-link__expand-button` | `<button>` | Uitklapknop; `aria-expanded` toggle; chevron roteert 180° |

**Gebruik:**

```html
<!-- HTML/CSS: level 1, standaard -->
<ul style="list-style: none; margin: 0; padding: 0;">
  <li class="dsn-menu-link">
    <a class="dsn-menu-link__link" href="/dashboard">
      <svg class="dsn-icon" aria-hidden="true"><!-- home --></svg>
      <span class="dsn-menu-link__label">Dashboard</span>
    </a>
  </li>
  <!-- level 2, actieve pagina -->
  <li class="dsn-menu-link dsn-menu-link--level-2">
    <a class="dsn-menu-link__link" href="/rapporten" aria-current="page">
      <span class="dsn-menu-link__label">Rapporten</span>
    </a>
  </li>
</ul>
```

```tsx
// React
<MenuLink href="/dashboard" iconStart={<Icon name="home" aria-hidden />}>
  Dashboard
</MenuLink>
<MenuLink href="/rapporten" level={2} current>
  Rapporten
</MenuLink>
<MenuLink href="/inbox" numberBadge={<NumberBadge variant="negative">5</NumberBadge>}>
  Inbox
</MenuLink>
```

**Tests:** React (27 tests)

---

### MenuButton

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/MenuButton/`

**Tokens:** `tokens/components/menu-item.json` (gedeeld met MenuLink)

**Props:** `iconStart`, `iconEnd`, `dotBadge`, `children`, `className` + alle native `<button>` attributen

**Kenmerken:**

- Semantisch een `<button>`, visueel consistent met MenuLink: gebruik voor JS-acties (uitloggen, modal openen, etc.)
- Rendeert als `<li class="dsn-menu-button">`: altijd in een `<ul>` plaatsen
- `dotBadge` slot voor een `<DotBadge>` die rechtsboven de tekst zweeft (gerenderd in de label-span, `position: relative`)
- Geen disabled state: niet van toepassing in navigatiecontext
- Volledig gedeelde visuele stijl via `--dsn-menu-item-*` tokens

**CSS-klassen:**

| Klasse                    | Element    | Beschrijving                                                             |
| ------------------------- | ---------- | ------------------------------------------------------------------------ |
| `dsn-menu-button`         | `<li>`     | Basiscomponent: altijd aanwezig                                          |
| `dsn-menu-button__button` | `<button>` | De knop: button-reset + volledige breedte, flexbox layout                |
| `dsn-menu-button__label`  | `<span>`   | Zichtbare knoptekst; `flex: 1`; `position: relative` voor dotBadge anker |

**Gebruik:**

```html
<!-- HTML/CSS -->
<ul style="list-style: none; margin: 0; padding: 0;">
  <li class="dsn-menu-button">
    <button type="button" class="dsn-menu-button__button">
      <svg class="dsn-icon" aria-hidden="true"><!-- settings --></svg>
      <span class="dsn-menu-button__label">Instellingen</span>
    </button>
  </li>
  <!-- met DotBadge -->
  <li class="dsn-menu-button">
    <button type="button" class="dsn-menu-button__button">
      <svg class="dsn-icon" aria-hidden="true"><!-- bell --></svg>
      <span class="dsn-menu-button__label">
        Meldingen
        <span class="dsn-visually-hidden">, nieuwe meldingen beschikbaar</span>
        <span
          class="dsn-dot-badge dsn-dot-badge--negative"
          aria-hidden="true"
        ></span>
      </span>
    </button>
  </li>
</ul>
```

```tsx
// React
<MenuButton iconStart={<Icon name="settings" aria-hidden />}>
  Instellingen
</MenuButton>
<MenuButton
  iconStart={<Icon name="bell" aria-hidden />}
  dotBadge={<DotBadge variant="negative" />}
>
  Meldingen
  <span className="dsn-visually-hidden">, nieuwe meldingen beschikbaar</span>
</MenuButton>
```

**Tests:** React (13 tests)

---

### PopoverMenu

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-html/src/popover-menu/` / `packages/components-react/src/PopoverMenu/`

**Tokens:** `tokens/components/popover-menu.json` (alle tokens delegeren naar `dsn.popover.*`)

**Kenmerken:**

- Lijst met acties (`MenuButton`) of links (`MenuLink`) in een zwevend paneel, geopend vanuit een triggerknop
- Géén dialog: geen `role`, geen `aria-modal`, geen `aria-label` op het paneel. Ook bewust geen `role="menu"`/`menuitem`
- Rendert zelf `<ul class="dsn-menu" role="list">`; `role="list"` omdat `.dsn-menu` de lijstmarkering verbergt (Safari/VoiceOver)
- Sluit zichzelf na het activeren van een `MenuButton` of `MenuLink` (roept `onClose` aan, na het eigen `onClick` van het item). De uitklapknop van een `MenuLink` met sub-items sluit niet
- Gedeeld gedrag met `Popover` via `usePopover`: Popover API, plaatsing met CSS Anchor Positioning en JS als terugval (zie Popover), `aria-expanded` op de trigger, focus naar het eerste item bij openen, focusherstel alleen als de focus nog in het paneel stond
- Uiterlijk en binnenruimte gelijk aan `Popover`: alle tokens delegeren naar `dsn.popover.*`
- Inverse `PageHeader` zet de menu-kleuren in `.dsn-popover-menu` terug naar standaard, net als bij `.dsn-popover`
- HTML/CSS-laag zonder eigen JavaScript: `popovertarget` op de trigger (geen vaste `aria-expanded`, de browser geeft die status zelf door); na een keuze `hidePopover()` aanroepen. De React-laag gebruikt `popovertarget` bewust niet: daar is `isOpen` de bron van de open-staat. Met `showPopover({ source })` is de trigger daar toch het anker

**CSS-klassen:**

| Klasse                                    | Element         | Beschrijving                                                                                |
| ----------------------------------------- | --------------- | ------------------------------------------------------------------------------------------- |
| `dsn-popover-menu`                        | `<div popover>` | Paneel: stijl, animatie; geen rol                                                           |
| `dsn-popover-menu--placement-{placement}` | `<div popover>` | Plaatsing via Anchor Positioning: `bottom`, `top`, `end`, `start`                           |
| `dsn-popover-menu-wrapper`                | `<div>`         | **Uitgefaseerd**, verdwijnt in 8.0.0: alleen nog voor een paneel zonder `popover`-attribuut |

**Props (React: PopoverMenu):**

| Prop         | Type                                    | Default    | Beschrijving                                                       |
| ------------ | --------------------------------------- | ---------- | ------------------------------------------------------------------ |
| `isOpen`     | `boolean`                               | -          | Bepaalt of het menu getoond wordt                                  |
| `onClose`    | `() => void`                            | -          | Callback bij sluiten (Escape, klik buiten, activeren van een item) |
| `triggerRef` | `React.RefObject<HTMLElement>`          | -          | Trigger voor positionering, `aria-expanded` en focusherstel        |
| `placement`  | `'top' \| 'bottom' \| 'start' \| 'end'` | `'bottom'` | Plaatsing relatief aan de trigger                                  |
| `iconStart`  | `boolean`                               | `false`    | Doorgegeven aan `Menu`: ruimte voor iconen vóór de labels          |
| `children`   | `React.ReactNode`                       | -          | `MenuButton`- en/of `MenuLink`-items                               |

**HTML/CSS:**

```html
<button
  type="button"
  class="dsn-button dsn-button--subtle dsn-button--size-default"
  popovertarget="popover-menu-acties"
>
  <span class="dsn-button__label">Acties</span>
</button>

<div
  id="popover-menu-acties"
  popover="auto"
  class="dsn-popover-menu dsn-popover-menu--placement-bottom"
>
  <ul class="dsn-menu" role="list">
    <li class="dsn-menu-button">
      <button type="button" class="dsn-menu-button__button">
        <span class="dsn-menu-button__label">Bewerken</span>
      </button>
    </li>
  </ul>
</div>
```

**React:**

```tsx
const triggerRef = React.useRef<HTMLButtonElement>(null);
const [isOpen, setIsOpen] = React.useState(false);

<Button ref={triggerRef} variant="subtle" onClick={() => setIsOpen((prev) => !prev)}>
  Acties
</Button>
<PopoverMenu isOpen={isOpen} onClose={() => setIsOpen(false)} triggerRef={triggerRef}>
  <MenuButton onClick={edit}>Bewerken</MenuButton>
  <MenuButton onClick={remove}>Verwijderen</MenuButton>
</PopoverMenu>
```

**Tests:** React (16 tests)

---

### PageHeader

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/PageHeader/`

**Tokens:** `tokens/components/page-header.json`

**Props:** `logoSlot`, `sticky` (`'none'` | `'sticky'` | `'auto-hide'`), `layout` (`'default'` | `'compact'`), `colorScheme` (`'default'` | `'inverse'`), `initialSearchOpen`, `primaryNavigation`, `primaryNavigationLarge`, `secondaryNavigation`, `secondaryNavigationLarge`, `searchSlot`, `hideMenuButton` (boolean, default `false`), `hideSearchButton` (boolean, default `false`), `onMenuOpen`, `onMenuClose`, `onSearchOpen`, `onSearchClose`, `className`

**Kenmerken:**

- Mobile-first: hamburgerknop (inline-start) opent een `Drawer`, gecentreerd logo (CSS-grid `1fr auto 1fr`), zoekknop (inline-end) ontvouwt zoekpaneel direct onder de header; beide knoppen optioneel verbergen via `hideMenuButton` en `hideSearchButton` (gebruik voor formulier- of focuspagina's zonder navigatie)
- Boven `64em` (~1024px): tweebandig large viewport layout via `display: none` switch (`layout="default"`, standaard)
  - **Masthead**: neutrale achtergrond met logo (inline-start), servicemenu en inline zoekveld (inline-end)
  - **Navigatiebalk**: accent-1 achtergrond met primaire navigatie; MenuLink-items krijgen `min-block-size: 4rem` en `padding-inline: var(--dsn-space-inline-xl)` via token-overschrijving op de container
- `layout="compact"`: één rij op large viewport: logo (inline-start) | primaire navigatie (gecentreerd, CSS-grid `1fr auto 1fr`) | servicemenu + icon-only zoekknop (inline-end)
- `colorScheme="inverse"`: accent-1-inverse achtergrond op navbar, compact balk en zoekpaneel; masthead blijft neutraal; logo en menu-items passen kleuren automatisch aan via CSS custom property overrides
- `primaryNavigationLarge` / `secondaryNavigationLarge`: aparte slots voor large viewport; valt terug op de mobile variant wanneer weggelaten
- `sticky='sticky'`: `position: sticky; inset-block-start: 0`
- `sticky='auto-hide'`: sticky + verbergt bij scroll-down via JS `scroll`-eventlistener (`data-hidden` attribuut); komt pas terug na 64px omhoog scrollen. CSS-transitie (`--dsn-transition-duration-slow`) animeert de beweging
- Zoekpaneel klapt open en dicht met een CSS-transitie op `grid-template-rows` (`0fr` ↔ `1fr`), `padding-block` en `opacity`; `display` transitioneert met `allow-discrete` zodat het paneel zichtbaar blijft tijdens het dichtklappen. Uitgeschakeld bij `prefers-reduced-motion: reduce`
- Focus management: openen zoekpaneel → focus naar `<input>`; sluiten → focus terug naar zoekknop
- Unieke IDs via `useId()` voor `aria-controls` (zoekpaneel) en `aria-labelledby` (nav-elementen)
- De `Drawer` is altijd in de DOM (niet `hidden`) zodat focus management correct werkt

**CSS-klassen:**

| Klasse                                 | Element    | Beschrijving                                                    |
| -------------------------------------- | ---------- | --------------------------------------------------------------- |
| `dsn-page-header`                      | `<header>` | Basiscomponent                                                  |
| `dsn-page-header--sticky`              | `<header>` | Sticky gedrag: `position: sticky`                               |
| `dsn-page-header--auto-hide`           | `<header>` | Auto-hide sticky: CSS-transitie op `data-hidden`                |
| `dsn-page-header--compact`             | `<header>` | Compact layout: één rij op large viewport                       |
| `dsn-page-header--inverse`             | `<header>` | Inverse kleurvariant: accent-1-inverse achtergronden            |
| `dsn-page-header__small-layout`        | `<div>`    | Zichtbaar op small viewport (`< 64em`)                          |
| `dsn-page-header__large-layout`        | `<div>`    | Zichtbaar op large viewport (`≥ 64em`, default layout)          |
| `dsn-page-header__compact-layout`      | `<div>`    | Zichtbaar op large viewport (`≥ 64em`, compact layout)          |
| `dsn-page-header__inner`               | `<div>`    | CSS-grid (`1fr auto 1fr`) voor gecentreerd logo                 |
| `dsn-page-header__start`               | `<div>`    | Inline-start slot (hamburgerknop)                               |
| `dsn-page-header__logo`                | `<div>`    | Logo-slot; `max-block-size` op directe child                    |
| `dsn-page-header__end`                 | `<div>`    | Inline-end slot (zoekknop)                                      |
| `dsn-page-header__search-panel`        | `<div>`    | Zoekpaneel (small + compact viewport); verborgen via `[hidden]` |
| `dsn-page-header__search-inner`        | `<div>`    | Flex-container: zoekveld + zoekknop                             |
| `dsn-page-header__masthead`            | `<div>`    | Bovenste band large viewport (neutrale achtergrond)             |
| `dsn-page-header__masthead-inner`      | `<div>`    | Flex-container: logo ↔ secondary-nav                            |
| `dsn-page-header__secondary-nav`       | `<div>`    | Servicemenu + zoekveld naast elkaar (inline-end)                |
| `dsn-page-header__searchbox`           | `<div>`    | Inline zoekveld + zoekknop in masthead                          |
| `dsn-page-header__navbar`              | `<div>`    | Onderste band large viewport (accent-1 achtergrond)             |
| `dsn-page-header__compact-inner`       | `<div>`    | CSS-grid (`1fr auto 1fr`) compact balk                          |
| `dsn-page-header__compact-primary-nav` | `<div>`    | Primaire nav gecentreerd in compact balk                        |
| `dsn-page-header__compact-secondary`   | `<div>`    | Servicemenu + zoekknop (inline-end) in compact balk             |

**Design tokens:**

| Token                                             | Waarde                               | Beschrijving                                |
| ------------------------------------------------- | ------------------------------------ | ------------------------------------------- |
| `--dsn-page-header-background-color`              | `{dsn.color.neutral.bg-document}`    | Achtergrondkleur header                     |
| `--dsn-page-header-border-block-end-width`        | `{dsn.border.width.thick}`           | Breedte onderkantrand (4px, small viewport) |
| `--dsn-page-header-border-block-end-color`        | `{dsn.color.accent-1.color-default}` | Kleur onderkantrand (merkkleur)             |
| `--dsn-page-header-padding-block`                 | `{dsn.space.block.md}`               | Verticale padding mobile binnenbalk         |
| `--dsn-page-header-padding-inline`                | `{dsn.space.inline.xl}`              | Horizontale padding mobile binnenbalk       |
| `--dsn-page-header-z-index`                       | `300`                                | Z-index sticky: onder backdrop (400)        |
| `--dsn-page-header-logo-max-block-size`           | `2rem`                               | Maximale hoogte logo (32px)                 |
| `--dsn-page-header-search-panel-background-color` | `{dsn.color.accent-1.bg-default}`    | Achtergrond zoekpaneel (small viewport)     |
| `--dsn-page-header-search-panel-padding-block`    | `{dsn.space.block.md}`               | Verticale padding zoekpaneel                |
| `--dsn-page-header-search-panel-padding-inline`   | `{dsn.space.inline.xl}`              | Horizontale padding zoekpaneel              |
| `--dsn-page-header-masthead-background-color`     | `{dsn.color.neutral.bg-document}`    | Masthead achtergrond (large viewport)       |
| `--dsn-page-header-masthead-padding-block`        | `{dsn.space.block.xl}`               | Verticale padding masthead                  |
| `--dsn-page-header-masthead-padding-inline`       | `{dsn.space.inline.xl}`              | Horizontale padding masthead                |
| `--dsn-page-header-navbar-background-color`       | `{dsn.color.accent-1.bg-default}`    | Navigatiebalk achtergrond                   |
| `--dsn-page-header-navbar-padding-inline`         | `{dsn.space.inline.xl}`              | Horizontale padding navigatiebalk           |
| `--dsn-page-header-secondary-nav-gap`             | `{dsn.space.column.3xl}`             | Gap servicemenu ↔ zoekveld in masthead      |
| `--dsn-page-header-compact-background-color`      | `{dsn.color.neutral.bg-document}`    | Achtergrond compact balk (large viewport)   |
| `--dsn-page-header-compact-padding-block`         | `{dsn.space.block.xl}`               | Verticale padding compact balk              |
| `--dsn-page-header-compact-padding-inline`        | `{dsn.space.inline.xl}`              | Horizontale padding compact balk            |

**Gebruik:**

```html
<!-- HTML/CSS: small viewport -->
<header class="dsn-page-header">
  <div class="dsn-page-header__small-layout">
    <div class="dsn-page-header__inner">
      <div class="dsn-page-header__start">
        <button
          type="button"
          class="dsn-button dsn-button--subtle"
          aria-expanded="false"
          aria-controls="nav-drawer"
        >
          <svg class="dsn-icon" aria-hidden="true"><!-- menu --></svg>
          <span class="dsn-button__label">Menu</span>
        </button>
      </div>
      <div class="dsn-page-header__logo">
        <a href="/">
          <svg class="dsn-logo" aria-hidden="true"><!-- logo --></svg>
          <span class="dsn-visually-hidden"
            >Naam organisatie: terug naar homepage</span
          >
        </a>
      </div>
      <div class="dsn-page-header__end">
        <button
          type="button"
          class="dsn-button dsn-button--subtle"
          aria-expanded="false"
          aria-controls="search-panel"
        >
          <svg class="dsn-icon" aria-hidden="true"><!-- search --></svg>
          <span class="dsn-button__label">Zoeken</span>
        </button>
      </div>
    </div>
    <div class="dsn-page-header__search-panel" id="search-panel" hidden>
      <div class="dsn-page-header__search-inner">
        <div class="dsn-search-input-wrapper">
          <input
            type="search"
            class="dsn-text-input"
            placeholder="Zoeken…"
            aria-label="Zoekopdracht"
          />
        </div>
        <button type="button" class="dsn-button dsn-button--strong">
          <span class="dsn-button__label">Zoeken</span>
        </button>
      </div>
    </div>
  </div>

  <!-- Large viewport (zichtbaar boven 64em) -->
  <div class="dsn-page-header__large-layout">
    <div class="dsn-page-header__masthead">
      <div class="dsn-page-header__masthead-inner">
        <div class="dsn-page-header__logo">
          <a href="/"
            ><svg class="dsn-logo" aria-hidden="true"><!-- logo --></svg></a
          >
        </div>
        <div class="dsn-page-header__secondary-nav">
          <nav aria-labelledby="service-nav-id">
            <h2 id="service-nav-id" class="dsn-visually-hidden">
              Service-navigatie
            </h2>
            <ul class="dsn-menu dsn-menu--horizontal">
              <!-- MenuLink items -->
            </ul>
          </nav>
          <div class="dsn-page-header__searchbox">
            <div class="dsn-search-input-wrapper">
              <input
                type="search"
                class="dsn-text-input"
                placeholder="Zoeken…"
                aria-label="Zoekopdracht"
              />
            </div>
            <button type="button" class="dsn-button dsn-button--strong">
              <span class="dsn-button__label">Zoeken</span>
            </button>
          </div>
        </div>
      </div>
    </div>
    <div class="dsn-page-header__navbar">
      <nav aria-labelledby="primary-nav-id">
        <h2 id="primary-nav-id" class="dsn-visually-hidden">Hoofd-navigatie</h2>
        <ul class="dsn-menu dsn-menu--horizontal">
          <!-- MenuLink items -->
        </ul>
      </nav>
    </div>
  </div>
</header>
```

```tsx
// React
<PageHeader
  logoSlot={
    <a href="/">
      <Logo aria-hidden={true} />
      <span className="dsn-visually-hidden">
        Naam organisatie: terug naar homepage
      </span>
    </a>
  }
  primaryNavigation={
    <Menu orientation="vertical">
      <MenuLink href="/home" level={1}>
        Home
      </MenuLink>
    </Menu>
  }
  primaryNavigationLarge={
    <Menu orientation="horizontal">
      <MenuLink href="/home" level={1} current>
        Home
      </MenuLink>
    </Menu>
  }
  secondaryNavigation={
    <Menu orientation="vertical">
      <MenuLink href="/contact" level={1}>
        Contact
      </MenuLink>
    </Menu>
  }
  secondaryNavigationLarge={
    <Menu orientation="horizontal">
      <MenuLink href="/contact" level={1}>
        Contact
      </MenuLink>
    </Menu>
  }
  searchSlot={
    <>
      <SearchInput placeholder="Zoeken…" aria-label="Zoekopdracht" />
      <Button variant="strong">Zoeken</Button>
    </>
  }
  sticky="auto-hide"
/>
```

**Tests:** React (38 tests)

---

### PageFooter

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/page-footer/` / `packages/components-react/src/PageFooter/`

**Tokens:** `tokens/components/page-footer.json`

**Props:** `logoSlot`, `secondarySlot`, `contentSlot`, `linksSlot`, `colorScheme` (`'default'` | `'inverse'`), `className`

**Kenmerken:**

- Paginavoettekst met `accent-1` achtergrond en dikke `border-block-start` (4px): visuele tegenhanger van de `PageHeader border-block-end`
- `<footer>` element met impliciet `role="contentinfo"` landmark — geen extra attribuut nodig
- 4-koloms grid via `dsn-grid` + `dsn-col-12 dsn-col-lg-3`: vier gelijke slots naast elkaar op ≥ 64em, verticaal gestapeld op mobiel
- `row-gap` tussen gestapelde slots op mobiel via `--dsn-page-footer-slot-gap`
- `colorScheme="inverse"`: schakelt naar `accent-1-inverse` achtergrond; tekst-, link- en logokleuren worden via CSS custom property overrides automatisch aangepast voor contrast
- Logo-slot: `max-block-size` via `--dsn-page-footer-logo-max-block-size` (2rem); `--dsn-logo-color-primary` en `--dsn-logo-color-label` omgedraaid bij inverse voor correct doorkijkje-effect
- `secondarySlot` (slot 2): optioneel; verdwijnt op mobiel via `:empty { display: none }` als leeg

**CSS-klassen:**

| Klasse                        | Element    | Beschrijving                                             |
| ----------------------------- | ---------- | -------------------------------------------------------- |
| `dsn-page-footer`             | `<footer>` | Rootblok: accent-1 achtergrond, dikke border-block-start |
| `dsn-page-footer--inverse`    | `<footer>` | Modifier: accent-1-inverse kleurenschaal                 |
| `dsn-page-footer__inner`      | `<div>`    | Padding-container voor het grid                          |
| `dsn-page-footer__empty-slot` | `<div>`    | Optioneel slot 2: verborgen via `:empty` wanneer leeg    |

**Design tokens:**

| Token                                        | Waarde                                | Beschrijving                             |
| -------------------------------------------- | ------------------------------------- | ---------------------------------------- |
| `--dsn-page-footer-background-color`         | `{dsn.color.accent-1.bg-default}`     | Achtergrondkleur (default)               |
| `--dsn-page-footer-border-block-start-width` | `{dsn.border.width.thick}`            | Breedte topborder (4px)                  |
| `--dsn-page-footer-border-block-start-color` | `{dsn.color.accent-1.border-default}` | Kleur topborder (default)                |
| `--dsn-page-footer-padding-block`            | `{dsn.space.block.6xl}`               | Verticale padding boven en onder (64px)  |
| `--dsn-page-footer-padding-inline`           | `{dsn.space.inline.xl}`               | Horizontale padding                      |
| `--dsn-page-footer-slot-gap`                 | `{dsn.space.block.xl}`                | Verticale ruimte tussen gestapelde slots |
| `--dsn-page-footer-logo-max-block-size`      | `2rem`                                | Maximale logohoogte (32px)               |

**Gebruik:**

```html
<!-- HTML/CSS -->
<footer class="dsn-page-footer">
  <div class="dsn-page-footer__inner">
    <div class="dsn-grid">
      <div class="dsn-col-12 dsn-col-lg-3">
        <a href="/">
          <svg class="dsn-logo" aria-hidden="true"><!-- logo --></svg>
          <span class="dsn-visually-hidden"
            >Naam organisatie — terug naar homepage</span
          >
        </a>
      </div>
      <div class="dsn-col-12 dsn-col-lg-3 dsn-page-footer__empty-slot">
        <p class="dsn-paragraph">
          Korte beschrijving.
          <a class="dsn-link" href="/about">Meer informatie</a>.
        </p>
      </div>
      <div class="dsn-col-12 dsn-col-lg-3">
        <ul class="dsn-unordered-list">
          <li><a class="dsn-link" href="/nieuws">Nieuws</a></li>
          <li><a class="dsn-link" href="/over-ons">Over ons</a></li>
        </ul>
      </div>
      <div class="dsn-col-12 dsn-col-lg-3">
        <ul class="dsn-unordered-list">
          <li><a class="dsn-link" href="/privacy">Privacyverklaring</a></li>
          <li>
            <a class="dsn-link" href="/accessibility">Toegankelijkheid</a>
          </li>
        </ul>
      </div>
    </div>
  </div>
</footer>
```

```tsx
// React
<PageFooter
  logoSlot={
    <a href="/">
      <Logo aria-hidden={true} />
      <span className="dsn-visually-hidden">
        Naam organisatie — terug naar homepage
      </span>
    </a>
  }
  secondarySlot={
    <Paragraph>
      Korte beschrijving. <Link href="/about">Meer informatie</Link>.
    </Paragraph>
  }
  contentSlot={
    <UnorderedList>
      <li>
        <Link href="/nieuws">Nieuws</Link>
      </li>
      <li>
        <Link href="/over-ons">Over ons</Link>
      </li>
    </UnorderedList>
  }
  linksSlot={
    <UnorderedList>
      <li>
        <Link href="/privacy">Privacyverklaring</Link>
      </li>
      <li>
        <Link href="/accessibility">Toegankelijkheid</Link>
      </li>
    </UnorderedList>
  }
/>
```

**Tests:** React (11 tests)

---

### TableOfContents

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/TableOfContents/`

**Tokens:** `tokens/components/table-of-contents.json`

**Props:** `heading` (default `'Op deze pagina'`), `headingLevel` (default `2`), `appearance` (`'framed'` | `'plain'`, default `'framed'`), `items` (`{ id, label }[]`), `className` + alle native `<nav>` attributen

**Kenmerken:**

- Inhoudsopgave met ankerlinks naar de H2-secties op de huidige pagina: alleen H2's horen in `items`
- `appearance="framed"` (standaard): accent-1 achtergrond + linkerborder, grotere kop, voor gebruik inline in de content-flow (bijv. onder de lead paragraph)
- `appearance="plain"`: geen kader, kleinere kop, ankerlinks zonder onderstreping in rust (onderstreping op hover), voor gebruik in een losstaande kolom naast de hoofdinhoud, uitgelijnd met de Sidebar/Sub-navigatie
- Rendert `<nav aria-labelledby>` gekoppeld aan de heading (auto-gegenereerd id via `useId`)
- Componeert intern `UnorderedList` en `Link`. De kop is geen `Heading` maar `dsn-table-of-contents__heading` met eigen tokens: `headingLevel` bepaalt alleen het element, `appearance` het uiterlijk

**CSS-klassen:**

| Klasse                           | Element   | Beschrijving                          |
| -------------------------------- | --------- | ------------------------------------- |
| `dsn-table-of-contents`          | `<nav>`   | Basiscomponent: altijd aanwezig       |
| `dsn-table-of-contents--plain`   | `<nav>`   | Plain appearance: geen kader          |
| `dsn-table-of-contents__heading` | `<h2-h6>` | Heading boven de lijst met ankerlinks |

**Design tokens:**

| Token                                                                   | Waarde                      | Beschrijving                                                  |
| ----------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------- |
| `--dsn-table-of-contents-border-inline-start-width`                     | `{dsn.border.width.medium}` | Breedte van de linkerborder (framed)                          |
| `--dsn-table-of-contents-border-inline-start-color`                     | accent-1 border             | Kleur van de linkerborder (framed)                            |
| `--dsn-table-of-contents-background-color`                              | accent-1 bg                 | Achtergrondkleur (framed)                                     |
| `--dsn-table-of-contents-padding-block`                                 | `{dsn.space.block.xl}`      | Verticale padding (framed)                                    |
| `--dsn-table-of-contents-padding-inline-start`                          | `{dsn.space.inline.xl}`     | Horizontale padding aan het begin, na de border (framed)      |
| `--dsn-table-of-contents-padding-inline-end`                            | `{dsn.space.inline.xl}`     | Horizontale padding aan het einde (framed)                    |
| `--dsn-table-of-contents-heading-gap`                                   | `{dsn.space.row.xl}`        | Ruimte tussen de heading en de lijst met ankerlinks           |
| `--dsn-table-of-contents-heading-font-size`                             | `{dsn.text.font-size.xl}`   | Lettergrootte van de heading (framed)                         |
| `--dsn-table-of-contents-heading-line-height`                           | `{dsn.text.line-height.xl}` | Regelafstand van de heading (framed)                          |
| `--dsn-table-of-contents-heading-font-family`, `-font-weight`, `-color` | `{dsn.heading.*}`           | Lettertype, gewicht en kleur van de heading                   |
| `--dsn-table-of-contents-plain-padding-block`                           | `{dsn.space.block.md}`      | Plain: verticale padding, lijnt uit met Sidebar/Sub-navigatie |
| `--dsn-table-of-contents-plain-list-gap`                                | `{dsn.space.row.lg}`        | Plain: ruimte tussen de ankerlinks                            |
| `--dsn-table-of-contents-plain-heading-font-size`                       | `{dsn.text.font-size.md}`   | Plain: lettergrootte van de heading                           |
| `--dsn-table-of-contents-plain-heading-line-height`                     | `{dsn.text.line-height.md}` | Plain: regelafstand van de heading                            |
| `--dsn-table-of-contents-plain-link-text-decoration-line`               | `none`                      | Plain: ankerlinks zonder onderstreping in rust                |
| `--dsn-table-of-contents-plain-link-hover-text-decoration-line`         | `underline`                 | Plain: onderstreping op hover                                 |

**Gebruik:**

```html
<!-- HTML/CSS: framed (default) -->
<nav class="dsn-table-of-contents" aria-labelledby="toc-heading">
  <h2 class="dsn-table-of-contents__heading" id="toc-heading">
    Op deze pagina
  </h2>
  <ul class="dsn-unordered-list">
    <li>
      <a class="dsn-link dsn-link--size-default" href="#sectie-1">Sectie 1</a>
    </li>
    <li>
      <a class="dsn-link dsn-link--size-default" href="#sectie-2">Sectie 2</a>
    </li>
  </ul>
</nav>

<!-- HTML/CSS: plain -->
<nav
  class="dsn-table-of-contents dsn-table-of-contents--plain"
  aria-labelledby="toc-heading-plain"
>
  <h2 class="dsn-table-of-contents__heading" id="toc-heading-plain">
    Op deze pagina
  </h2>
  <ul class="dsn-unordered-list">
    <li>
      <a class="dsn-link dsn-link--size-default" href="#sectie-1">Sectie 1</a>
    </li>
  </ul>
</nav>
```

```tsx
// React: framed (default): inline in de content-flow
<TableOfContents
  items={[
    { id: 'sectie-1', label: 'Sectie 1' },
    { id: 'sectie-2', label: 'Sectie 2' },
  ]}
/>

// React: plain: in een losstaande kolom naast de hoofdinhoud
<TableOfContents appearance="plain" items={items} />
```

**Tests:** React (15 tests)

---

## Brandingcomponenten

**Status:** Klaar (HTML/CSS, React): 1 component total

### Logo

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/logo/` / `Logo/`

**Tokens:** `tokens/components/logo.json`

**Props:** `title`, `aria-hidden`, `className` + alle `React.SVGProps<SVGSVGElement>` attributen

**Kenmerken:**

- Rendert het Starter Kit-logo als inline SVG: CSS-klassen op paden werken hierdoor correct
- Twee kleurlagen via design tokens: `dsn-logo__primary` (achtergrond + letterpaden) en `dsn-logo__label` (binnenste rechthoek)
- Tokens refereren naar thema-kleuren → past automatisch mee bij thema- en moduswisseling
- Standalone gebruik: `role="img"` + `<title id>` + `aria-labelledby` koppeling
- Decoratief gebruik: `aria-hidden={true}` → geen `<title>`, geen `role`, geen `aria-labelledby`
- `useId()` (React 18+) garandeert unieke title-ids bij meerdere instanties op één pagina
- `React.forwardRef<SVGSVGElement>`

**CSS-klassen:**

| Klasse              | Element  | Beschrijving                                                                   |
| ------------------- | -------- | ------------------------------------------------------------------------------ |
| `dsn-logo`          | `<svg>`  | Basisklasse voor het logocomponent                                             |
| `dsn-logo__primary` | `<path>` | Achtergrondrechthoek + alle letterpaden: `fill: var(--dsn-logo-color-primary)` |
| `dsn-logo__label`   | `<path>` | Binnenste rechthoek: `fill: var(--dsn-logo-color-label)`                       |

**Design tokens:**

| Token                      | Waarde                                    | Beschrijving                                 |
| -------------------------- | ----------------------------------------- | -------------------------------------------- |
| `--dsn-logo-color-primary` | `{dsn.color.accent-1-inverse.bg-default}` | Merkkleur: blauw (Start) / zwart (Wireframe) |
| `--dsn-logo-color-label`   | `{dsn.color.neutral.bg-document}`         | Documentachtergrond: doorkijkje-effect       |

**Gebruik:**

```html
<!-- HTML/CSS: standalone -->
<svg
  class="dsn-logo"
  xmlns="http://www.w3.org/2000/svg"
  width="186"
  height="48"
  viewBox="0 0 186 48"
  fill="none"
  role="img"
  aria-labelledby="logo-title"
>
  <title id="logo-title">Starter Kit</title>
  <path class="dsn-logo__primary" d="M0 0h185.491v48H0z" />
  <path class="dsn-logo__label" d="M8 8h169.491v32H8z" />
  <!-- letterpaden met dsn-logo__primary -->
</svg>

<!-- HTML/CSS: decoratief (in een link) -->
<a href="/">
  <svg class="dsn-logo" aria-hidden="true" ...><!-- paden --></svg>
  <span class="dsn-visually-hidden">Starter Kit: terug naar homepage</span>
</a>
```

```tsx
// React: standalone
<Logo />

// React: decoratief
<a href="/">
  <Logo aria-hidden={true} />
  <span className="dsn-visually-hidden">Starter Kit: terug naar homepage</span>
</a>

// React: custom title
<Logo title="Mijn Organisatie" />
```

**Tests:** React (14 tests)

---

## Toegankelijkheidscomponenten

**Status:** Klaar (HTML/CSS, React): 1 component total

### SkipLink

**Status:** Klaar (HTML/CSS, React)

**Locatie:** `packages/components-{html|react}/src/skip-link/` / `SkipLink/`

**Tokens:** `tokens/components/skip-link.json`

**Props:** `href` (required), `children` (default: `"Ga direct naar de hoofdinhoud"`), `className` + alle `React.AnchorHTMLAttributes<HTMLAnchorElement>` attributen

**Kenmerken:**

- Eerste focusbaar element op de pagina: plaatsen vóór `<header>` en `<nav>` in de DOM
- Standaard verborgen via `clip-path: inset(50%)`: blijft in de accessibility tree (screenreaders kunnen het vinden)
- Zichtbaar bij `:focus-visible`: gepositioneerd in de hoek van het viewport met focus-stijlen
- Z-index 600: boven modals (500), drawer (500) en backdrop (400)
- Voldoet aan WCAG 2.2 succescriterium 2.4.1 (Bypass Blocks, Level A)
- `React.forwardRef<HTMLAnchorElement>`

**CSS-klassen:**

| Klasse          | Element | Beschrijving                                       |
| --------------- | ------- | -------------------------------------------------- |
| `dsn-skip-link` | `<a>`   | Verbergt de link; onthult hem bij `:focus-visible` |

**Design tokens:**

| Token                                 | Waarde                   | Beschrijving                                         |
| ------------------------------------- | ------------------------ | ---------------------------------------------------- |
| `--dsn-skip-link-z-index`             | `600`                    | Boven modals en backdrop                             |
| `--dsn-skip-link-padding-block`       | `{dsn.space.block.md}`   | Verticale padding bij focus                          |
| `--dsn-skip-link-padding-inline`      | `{dsn.space.inline.lg}`  | Horizontale padding bij focus                        |
| `--dsn-skip-link-border-radius`       | `{dsn.border.radius.md}` | Afgeronde hoeken bij focus                           |
| `--dsn-skip-link-offset-block-start`  | `{dsn.space.block.md}`   | Afstand van boven het viewport bij focus             |
| `--dsn-skip-link-offset-inline-start` | `{dsn.space.inline.md}`  | Afstand van de linkerkant van het viewport bij focus |

**Gebruik:**

```html
<!-- HTML/CSS: altijd als eerste element in <body> -->
<a href="#main-content" class="dsn-skip-link">Ga direct naar de hoofdinhoud</a>
<header>...</header>
<main id="main-content" tabindex="-1">...</main>
```

```tsx
// React
<SkipLink href="#main-content">Ga direct naar de hoofdinhoud</SkipLink>
<header>...</header>
<main id="main-content" tabIndex={-1}>...</main>
```

**Tests:** React (10 tests)

---

## Formuliercomponenten

**Status:** Klaar (HTML/CSS, React): 28 componenten in totaal

**Locatie:** `packages/components-{html|react}/src/`

### Invoercomponenten

#### TextInput

**Tokens:** `tokens/components/text-input.json`, verwijst naar `form-control.json`

**Maten:** `default`, `large`

**Toestanden:** default, hover, focus, active, disabled, invalid, read-only

**Props:** `disabled`, `invalid`, `readOnly`, `size`, `inlineSize`

**Breedtevarianten:** `xs`, `sm`, `md`, `lg`, `xl`, `full`

**Tests:** React (9 tests)

#### TextArea

**Tokens:** `tokens/components/text-area.json`, verwijst naar `form-control.json`

**Maten:** `default`, `large`

**Props:** `disabled`, `invalid`, `readOnly`, `size`, `rows`, `inlineSize` (`md`, `lg`, `xl`, `full`)

**Tests:** React (9 tests)

#### NumberInput

**Tokens:** `tokens/components/number-input.json`, bouwt voort op de tokens van TextInput

**Props:** `min`, `max`, `step`, `disabled`, `invalid`, `readOnly`, `size`, `inlineSize`

**Tests:** React (9 tests)

#### PasswordInput

**Tokens:** `tokens/components/password-input.json`, bouwt voort op de tokens van TextInput

**Props:** alle props van TextInput, type="password"; `inlineSize` beperkt tot `md`, `lg`, `xl`, `full`

**Tests:** React (9 tests)

#### EmailInput

**Tokens:** `tokens/components/email-input.json`, bouwt voort op de tokens van TextInput

**Props:** alle props van TextInput, type="email"; `inlineSize` beperkt tot `md`, `lg`, `xl`, `full`

**Tests:** React (9 tests)

#### TelephoneInput

**Tokens:** `tokens/components/telephone-input.json`, bouwt voort op de tokens van TextInput

**Props:** alle props van TextInput, type="tel"; `inlineSize` beperkt tot `md`, `lg`, `xl`, `full`, default `md`

**Tests:** React (9 tests)

#### SearchInput

**Tokens:** `tokens/components/search-input.json`, bouwt voort op de tokens van TextInput

**Kenmerken:** zoekicoon links, met een berekende padding die ruimte maakt voor het icoon

**Props:** alle props van TextInput, type="search"; `inlineSize` beperkt tot `md`, `lg`, `xl`, `full`

**Tests:** React (9 tests)

#### TimeInput

**Tokens:** `tokens/components/time-input.json`, bouwt voort op de tokens van TextInput

**Kenmerken:** wrapper met een interactieve klokknop (`Button subtle small iconOnly`) aan het eind van de regel. `showPicker()` wordt aangeroepen via een interne ref. Geen prop `inlineSize`: vaste breedte `sm`.

**Props:** `invalid`, `disabled`, `readOnly` en alle native attributen van `<input type="time">`

**Tests:** React (9 tests)

#### DateInput

**Tokens:** `tokens/components/date-input.json`, bouwt voort op de tokens van TextInput

**Kenmerken:** wrapper met een interactieve kalenderknop (`Button subtle small iconOnly`, icoon `calendar-event`) aan het eind van de regel. Hetzelfde patroon als TimeInput. `showPicker()` via een interne ref, samengevoegd met `handleRef`. Vaste breedte `md`: geen prop `inlineSize`.

**Props:** `invalid`, `disabled`, `readOnly` en alle native attributen van `<input type="date">`

**Tests:** React (9 tests)

#### Select

**Tokens:** `tokens/components/select.json`, bouwt voort op de tokens van TextInput

**Kenmerken:** wrapper met een icoon `chevron-down` aan het eind van de regel. De native pijl van de browser is verborgen via `appearance: none`. Het icoon verdwijnt bij `disabled`. Breedtevarianten op de wrapper (hetzelfde patroon als SearchInput).

**Props:** `invalid`, `inlineSize` en alle native attributen van `<select>`

**Tests:** React (9 tests)

#### DateInputGroup

**Kenmerken:** drie losse `NumberInput`-velden (dag xs, maand xs, jaar sm) met labels ernaast. De prop `id` maakt automatisch `{id}-dag`, `{id}-maand` en `{id}-jaar`. `onChange` geeft altijd het hele object `{ day, month, year }` terug. Zet het in een `FormFieldset` voor een volledig, toegankelijk formulierveld.

**Props:** `value` (`{ day, month, year }`), `onChange`, `invalid`, `disabled`, `id`

**Tests:** React (9 tests)

#### FileInput

**Tokens:** `tokens/components/file-input.json`

**Kenmerken:** Gestyled `<input type="file">` via `::file-selector-button` CSS pseudo-element. Knopstijl volgt `dsn-button--default` automatisch. Ondersteunt `multiple` en `accept` attributen. Geen wrapper element — de component is het `<input>` zelf. Nooit breder dan de container (`max-inline-size: var(--dsn-form-control-inline-size-full)`): in een smalle container kort de browser de bestandsnaam in, op een breed scherm houdt het veld zijn eigen breedte.

**Props:** `invalid`, en alle native `<input type="file">` attributen (behalve `type`)

**HTML:**

```html
<input type="file" class="dsn-file-input" id="bijlage" />
```

**Tests:** React (14 tests)

#### RangeInput

**Tokens:** `tokens/components/range-input.json`, `accent-color` references `form-control.accent-color`

**Kenmerken:** Native `<input type="range">`, gekleurd met `accent-color`, met de waarde ernaast (`aria-hidden`; de regelaar leest hem voor via `aria-valuetext`). De input is een pointer target hoog. Met `editable` staat er een `NumberInput` (`inlineSize="sm"`, id `{id}-number`) in plaats van de waarde: het label wijst naar het invulveld, de regelaar krijgt dezelfde naam via `aria-labelledby`. Het veld begrenst bij blur en Enter op `min`/`max` en rondt af op `step`; een half getypt getal (`1,`) verandert de waarde niet. `formatValue` geldt dan alleen voor `aria-valuetext`.

**Props:** `id`, `value`, `min`, `max`, `step`, `onChange`, `formatValue`, `editable`, `disabled`, en de native attributen van de regelaar

**HTML:**

```html
<label class="dsn-form-field-label" for="intensity">Intensiteit</label>
<div class="dsn-range-input">
  <input
    id="intensity"
    class="dsn-range-input__input"
    type="range"
    min="0.3"
    max="2"
    step="0.1"
    value="1.2"
    aria-valuetext="1,2"
  />
  <span class="dsn-range-input__value" aria-hidden="true">1,2</span>
</div>
```

**Figma:** rail en knop tekent de browser in de shadow DOM; de matrix meldt dat met een `warnings`-regel. Assen `state` (`default`, `focus`), `disabled`, `editable` (met een TextInput-instance).

**Tests:** React (25 tests)

#### ColorInput

**Tokens:** `tokens/components/color-input.json`; de kiezer leent rand, hoekafronding, achtergrond en de toestanden hover en disabled van `form-control` en `text-input`

**Kenmerken:** Een `dsn-text-input` (`dsn-color-input__text`, monospace) voor een kleur in elk CSS-formaat, met de native `<input type="color">` ernaast (`dsn-color-input__picker`, een pointer target groot). De kiezer heeft een eigen, visueel verborgen label (`pickerLabel`) en het id `{id}-picker`. De kiezer kent alleen `#rrggbb`: `pickerValue` is dezelfde kleur als hex, omgerekend door de aanroeper. Een gekozen kleur gaat naar `onPick`, of anders naar `onChange`, en vervangt het formaat door hex. `invalid` zet `aria-invalid` alleen op het tekstveld. De ref wijst naar het tekstveld. Afhankelijk van `text-input.css`; de React-CSS importeert die zelf.

**Props:** `id`, `value`, `pickerValue`, `pickerLabel`, `onChange`, `onPick`, `invalid`, `disabled`, en de native attributen van het tekstveld

**HTML:**

```html
<label class="dsn-form-field-label" for="accent">Basiskleur</label>
<div class="dsn-color-input">
  <label for="accent-picker" class="dsn-visually-hidden"
    >Kleurkiezer voor accent-1</label
  >
  <input
    id="accent-picker"
    type="color"
    class="dsn-color-input__picker"
    value="#0057b0"
  />
  <input
    id="accent"
    type="text"
    class="dsn-text-input dsn-color-input__text"
    value="oklch(0.468 0.164 255.8)"
    spellcheck="false"
    autocomplete="off"
  />
</div>
```

**Figma:** het kleurvlak is `::-webkit-color-swatch`, een pseudo-element; de matrix meldt dat met een `warnings`-regel. Assen `state` (`default`, `hover`, `focus`, op het tekstveld), `disabled`, `invalid`. Het tekstveld is een TextInput-instance.

**Tests:** React (14 tests)

### Selectiecomponenten

#### Checkbox

**Tokens:** `tokens/components/checkbox.json`

**Fluid maten:** `calc(var(--dsn-text-font-size-md) * var(--dsn-text-line-height-md))`

**Icoongrootte:** 67% van de checkbox

**Iconen:** `check.svg` (checked), `minus.svg` (indeterminate)

**Toestanden:** default, hover, focus, checked, indeterminate, disabled, checked-disabled

**Props:** `checked`, `indeterminate`, `disabled`

**Tests:** React (7 tests)

#### Radio

**Tokens:** `tokens/components/radio.json`

**Fluid maten:** `calc(var(--dsn-text-font-size-md) * var(--dsn-text-line-height-md))`

**Icoongrootte:** 33% van de radio (binnenste cirkel)

**Kleur bij checked en disabled:** wit, voor contrast met de disabled achtergrond

**Toestanden:** default, hover, focus, checked, disabled, checked-disabled

**Props:** `checked`, `disabled`

**Tests:** React (7 tests)

#### CheckboxOption

**Tokens:** `tokens/components/checkbox-option.json`

**Kenmerken:** combineert Checkbox en Label, met toegankelijke aanraakdoelen

**Aanraakdoelen:** gebruikt `padding-block` om aan WCAG 2.5.5 te voldoen

**Props:** `label`, `checked`, `indeterminate`, `disabled`

**Tests:** React (13 tests)

#### RadioOption

**Tokens:** `tokens/components/radio-option.json`

**Kenmerken:** combineert Radio en Label, met toegankelijke aanraakdoelen

**Aanraakdoelen:** gebruikt `padding-block` om aan WCAG 2.5.5 te voldoen

**Props:** `label`, `checked`, `disabled`

**Tests:** React (13 tests)

### Groepscomponenten

#### CheckboxGroup

**Tokens:** `tokens/components/checkbox-group.json`

**Kenmerken:** eenvoudige div-container voor `CheckboxOption`-items. De fieldset/legend-structuur zit in `FormFieldset`: zet `CheckboxGroup` altijd in een `FormFieldset`, voor een toegankelijke groepering.

**Props:** `children`, standaard div-attributen

**Tests:** React (8 tests)

#### RadioGroup

**Tokens:** `tokens/components/radio-group.json`

**Kenmerken:** eenvoudige div-container voor `RadioOption`-items. De fieldset/legend-structuur zit in `FormFieldset`: zet `RadioGroup` altijd in een `FormFieldset`, voor een toegankelijke groepering.

**Props:** `children`, standaard div-attributen

**Tests:** React (9 tests)

### Formulierveld-containers en hulpcomponenten

#### FormField

**Tokens:** `tokens/components/form-field.json`

**Kenmerken:** div/label-container voor velden met één waarde (TextInput, EmailInput, Select, enz.). Combineert label, beschrijving, control, foutmelding en status. Maakt id's voor beschrijving, foutmelding en status en zet `aria-describedby` op het control door het kind-element te klonen (bestaande waarden blijven staan). Volgorde: beschrijving, foutmelding, status.

**Ongeldige toestand:** rode rand links via de tokens `form-field.invalid`

**Props:** `label`, `htmlFor`, `labelSuffix`, `labelHeadingLevel`, `labelHeadingAppearance`, `description`, `error`, `status`, `statusVariant`, `statusLive`, `children`

**Tests:** React (26 tests)

#### FormFieldset

**Tokens:** `tokens/components/form-fieldset.json`

**Kenmerken:** fieldset/legend-container voor groepscontrols (CheckboxGroup, RadioGroup, DateInputGroup). Combineert FormFieldLegend, FormFieldDescription, FormFieldErrorMessage en het groepscontrol. Maakt id's voor beschrijving, foutmelding en status en zet `aria-describedby` op de `<fieldset>` zelf: een groep heeft geen enkel control om de koppeling aan te hangen.

**Ongeldige toestand:** rode rand links als de prop `error` is gezet (net als bij FormField)

**Props:** `legend`, `legendSuffix`, `legendHeadingLevel`, `legendHeadingAppearance`, `description`, `error`, `status`, `statusVariant`, `statusLive`, `id`, `children`

**Tests:** React (17 tests)

#### FormFieldLabel

**Tokens:** `tokens/components/form-field-label.json`

**Kenmerken:** aanduiding voor verplicht, ondersteuning voor een suffix

**Props:** `htmlFor`, `required`, `suffix`, `children`

**Tests:** React (12 tests)

#### FormFieldDescription

**Tokens:** `tokens/components/form-field-description.json`

**Kenmerken:** hulptekst bij formuliervelden. Heeft een `id` nodig plus `aria-describedby` op het control; FormField en FormFieldset regelen dat voor je. Alleen tekst: de inhoud waarnaar verwezen wordt, wordt platgeslagen tot één string, dus een lijst verliest zijn semantiek en een link is niet te bereiken of te activeren. VoiceOver in Safari leest een lijst in een beschrijving helemaal niet voor. Gebruik `<br>` (met een spatie aan beide kanten) om meerdere eisen op eigen regels te zetten, of zet een echte lijst boven het formulierveld, buiten de verwijzing van `aria-describedby`.

**Props:** `as`, `id`, `children`

**Tests:** React (9 tests)

#### FormFieldErrorMessage

**Tokens:** `tokens/components/form-field-error-message.json`

**Kenmerken:** foutmeldingen bij validatie. Heeft een `id` nodig plus `aria-describedby` op het control; FormField en FormFieldset regelen dat voor je.

**Props:** `id`, `showIcon`, `children`

**Tests:** React (11 tests)

#### FormFieldStatus

**Tokens:** `tokens/components/form-field-status.json`

**Kenmerken:** statusmeldingen (bijv. het aantal tekens). Met `live` wordt de melding een `aria-live="polite"`-regio, voor een status die tijdens het invullen verandert.

**Props:** `id`, `variant`, `showIcon`, `live`, `children`

**Tests:** React (11 tests)

### Gedeelde tokens van formuliercontrols

**form-control.json**

Basistokens voor alle invoervelden:

- Eigenschappen: font-family, font-size, font-weight, color, background-color, border-color, border-radius, border-width, padding, min-block-size, max-inline-size
- Toestanden: default, hover, focus, active, disabled, invalid, read-only
- Maatvarianten: default, large
- Breedtevarianten: xs, sm, md, lg, xl, full

---

## Web Components registreren

> **Uitgefaseerd:** `@dsn-starter-kit/components-web` is sinds 7.3.0 uitgefaseerd en verdwijnt in 8.0.0. Gebruik de HTML/CSS-componenten, of `components-react`. Waarom staat in [DR-2026-23](decisions/DR-2026-23-geen-webcomponenten-laag.md).

Web Components worden bij het importeren **NIET** automatisch geregistreerd, om bijwerkingen te voorkomen. Je registreert ze zelf:

```ts
// Option 1: Register all components at once
import { defineAllComponents } from '@dsn-starter-kit/components-web';
defineAllComponents();

// Option 2: Register specific components
import { defineButton, defineIcon } from '@dsn-starter-kit/components-web';
defineButton();
defineIcon();

// Option 3: Register with custom tag names
import { defineButton } from '@dsn-starter-kit/components-web';
defineButton('my-custom-button');
```

**Standaard tagnamen:**

- `dsn-button`
- `dsn-heading`
- `dsn-icon`
- `dsn-link`
- `dsn-ordered-list`
- `dsn-paragraph`
- `dsn-unordered-list`

**Waarom zelf registreren?**

- Geen bijwerkingen bij het importeren (betere tree-shaking)
- Eigen tagnamen per project mogelijk
- Voorkomt fouten door dubbele registratie
- Volgt de gangbare praktijk voor Web Components

---

## Aantallen

**Totaal aantal componenten:** 75 (React)

**Implementaties:**

- **React:** 75 componenten, in `packages/components-react/src/`
- **HTML/CSS:** 70 CSS-bestanden, in `packages/components-html/src/`, voor alle 75 componenten
- **Web Component:** 7 componenten (Button, Heading, Icon, Link, OrderedList, Paragraph, UnorderedList); uitgefaseerd, verdwijnt in 8.0.0

Elk component heeft een HTML/CSS-laag: `manifest.json` registreert alle 75 met
`"platforms": ["html-css", "react"]`.

Vijf ervan hebben geen eigen CSS-bestand nodig, omdat ze het block van een ander
component renderen: EmailInput, NumberInput, PasswordInput en TelephoneInput
renderen `dsn-text-input`, en FormFieldLegend rendert `dsn-form-field-label`.
Daardoor zijn 70 bestanden genoeg voor 75 componenten.

Een component dat op een ander leunt, declareert dat met een comment
`@dsn-depends-on: <component>` in zijn CSS, zodat de build het na zijn afhankelijkheid
uitschrijft. Dat dekt twee gevallen: een ander component overschrijven bij gelijke
specificiteit (SearchInput, Select, DateInput en TimeInput over TextInput), en
classes van een ander component in de eigen markup renderen (de sorteerknop in een
kolomkop van Table draagt `dsn-button`, ButtonLink draagt `dsn-button`, LinkButton
draagt `dsn-link`, en MenuLink, File en HeadingGroup doen hetzelfde).

In het tweede geval moet de React-CSS die afhankelijkheid ook importeren, anders
wordt de class gebruikt zonder dat zijn regels ooit geladen worden.
`tests/css-dependencies.test.ts` dwingt beide helften af.

De CSS laden is maar de helft van het probleem. Zodra een element twee
componentklassen draagt, beslist de bronvolgorde over elke eigenschap die ze allebei
zetten, want één class geeft elke selector dezelfde specificiteit. Schrijf zulke
overrides als samengestelde selector (`.dsn-button.dsn-date-input__button`), niet als
losse. `packages/components-html/scripts/cascade-independence.test.ts` controleert
dit voor elk element in de repo dat twee componentklassen combineert. Zie
[DR-2026-08](./decisions/DR-2026-08-formuliercontrols-krijgen-een-html-css-laag.md)
en
[DR-2026-09](./decisions/DR-2026-09-css-afhankelijkheden-declareren-per-laag.md).

**Testdekking:** 2121 tests in 85 test suites

---

## Gerelateerde documentatie

- **[Architectuur](./01-architecture.md)**: token-architectuur
- **[Design tokens-referentie](./02-design-tokens-reference.md)**: alle tokenwaarden
- **[Ontwikkelworkflow](./04-development-workflow.md)**: componenten toevoegen
- **[Storybook-configuratie](./05-storybook-configuration.md)**: documentatie van componenten
