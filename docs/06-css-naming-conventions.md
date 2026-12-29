# Naamgeving van CSS en tokens

**Laatst bijgewerkt:** 29 december 2026

Consistente naamgeving maakt CSS en tokens voorspelbaar: je kunt de naam van een klasse afleiden uit de structuur van een component, en de structuur van een component afleiden uit de naam van een klasse. Dit document legt de regels vast die gelden voor alle CSS-klassen, CSS custom properties en design tokens in dit design system.

---

## Inhoud

1. [Namespace prefix `dsn-`](#namespace-prefix-dsn-)
2. [CSS-klassen: BEM](#css-klassen-bem)
   - [Block](#block)
   - [Element](#element)
   - [Headings in een component](#headings-in-een-component)
   - [Modifier](#modifier)
   - [Toestandsklassen](#toestandsklassen)
3. [CSS Custom Properties](#css-custom-properties)
   - [Globale design tokens](#globale-design-tokens)
   - [Component tokens](#component-tokens)
   - [Lokale alias: scoping-patroon](#lokale-alias-scoping-patroon)
   - [Inverse context](#inverse-context)
4. [Design token namen: JSON](#design-token-namen-json)
5. [Utility-klassen](#utility-klassen)
6. [Bestandsstructuur CSS](#bestandsstructuur-css)
7. [Snelle referentie](#snelle-referentie)
8. [Veelgemaakte fouten](#veelgemaakte-fouten)

---

## Namespace prefix `dsn-`

Alle CSS-klassen en CSS custom properties beginnen met het prefix `dsn-` (Design System Namespace). Dit voorkomt botsingen met applicatie-CSS of third-party libraries.

```css
/* ✅ correct */
.dsn-button { }
--dsn-color-neutral-bg-default

/* ❌ fout: geen prefix */
.button { }
--color-neutral-bg-default
```

---

## CSS-klassen: BEM

We gebruiken [BEM](https://getbem.com/) (Block Element Modifier) als naamgevingsconventie. BEM maakt de relatie tussen HTML-elementen en hun stijlregels expliciet leesbaar zonder de DOM-structuur te kennen.

### Structuur

```
dsn-[block]
dsn-[block]__[element]
dsn-[block]--[modifier]
dsn-[block]__[element]--[modifier]
```

- Enkelvoudige koppeltekens (`-`) scheiden woorden binnen een naam: `form-field`, `text-input`
- Dubbele underscore (`__`) voor elementen
- Dubbele koppeltekens (`--`) voor modifiers

### Block

Een block is een zelfstandig, herbruikbaar component. De blocknaam is gelijk aan de componentnaam, in lowercase kebab-case.

```css
.dsn-button {
}
.dsn-text-input {
}
.dsn-form-field {
}
.dsn-status-badge {
}
```

### Element

Een element is een onderdeel van een block dat geen zelfstandige betekenis heeft buiten dat block. Elementen worden altijd geschreven als `block__element`: nooit als geneste namen (`block__element__sub-element`).

```css
.dsn-button__label {
} /* tekstlabel in een button */
.dsn-alert__heading {
} /* heading in een alert */
.dsn-note__icon {
} /* icoon in een note */
.dsn-select__icon {
} /* icoon in een select */
```

```html
<!-- ✅ Correct: één niveau diep -->
<div class="dsn-alert">
  <span class="dsn-alert__icon">...</span>
  <h2 class="dsn-alert__heading">Fout</h2>
  <div class="dsn-alert__content">...</div>
</div>

<!-- ❌ Fout: geneste element-naam -->
<div class="dsn-alert">
  <div class="dsn-alert__content">
    <p class="dsn-alert__content__text">...</p>
    <!-- niet doen -->
  </div>
</div>
```

### Headings in een component

Een kop die bij een component hoort (de titel van een Card, ModalDialog, Drawer, Popover, Alert, Note of TableOfContents) is een **element van dat component** met eigen tokens, geen `dsn-heading`. De naam is `dsn-{component}__heading`, de tokens `dsn.{component}.heading.*`. Die tokens verwijzen naar de gedeelde heading-tokens (`dsn.heading.font-family`, `font-weight`, `color`) en naar de tekstschaal (`dsn.text.font-size.*`, `line-height.*`), niet naar een kopniveau als `dsn.heading.level-3`. Zie [DR-2026-22](decisions/DR-2026-22-headings-in-componenten-als-eigen-element.md).

```html
<!-- ✅ Eigen element: het niveau volgt de pagina, het uiterlijk het component -->
<h2 class="dsn-modal-dialog__heading">Titel</h2>
<h3 class="dsn-alert__heading">Gelukt</h3>

<!-- ❌ Klassen van Heading op een component-kop -->
<h2 class="dsn-heading dsn-heading--heading-3 dsn-alert__heading">Gelukt</h2>

<!-- ❌ Los block in plaats van element -->
<h2 class="dsn-modal-dialog-heading">Titel</h2>
```

Drie redenen:

- **Niveau en uiterlijk zijn los van elkaar.** Het niveau hangt af van waar het component op de pagina staat, het uiterlijk niet. De kopschaal `heading-1` t/m `heading-6` is voor de opbouw van lopende tekst.
- **Geen lek uit de omgeving.** Een container met een donkere achtergrond (Hero, PageFooter) zet `--dsn-heading-level-*-color` om naar een lichte kleur. Een component met een eigen achtergrond moet daar niet in meegaan.
- **Geen afhankelijkheid van bronvolgorde.** Twee component-klassen op één element met dezelfde eigenschap winnen op volgorde, zie [Een ander component overschrijven op gelijke specificiteit](#een-ander-component-overschrijven-op-gelijke-specificiteit).

`dsn-heading` hoort bij inhoud: een kop in lopende tekst, of in een container die zelf geen eigen typografie heeft (Container, BreakoutSection, Hero). HeadingGroup is zelf een heading en draagt `dsn-heading`.

### Modifier

Een modifier past het uiterlijk of gedrag van een block of element aan. Modifiers staan **altijd naast** de basis-klasse, nooit alleen.

```html
<!-- ✅ Correct: modifier naast basis-klasse -->
<button class="dsn-button dsn-button--strong">Label</button>

<!-- ❌ Fout: modifier zonder basis-klasse -->
<button class="dsn-button--strong">Label</button>
```

#### Variant-modifiers

Veranderen het visuele karakter van een component.

```css
.dsn-button--strong {
} /* primaire, prominente knop */
.dsn-button--subtle {
} /* teruggetrokken knop */
.dsn-note--info {
} /* informatieve variant */
.dsn-note--warning {
} /* waarschuwingsvariant */
```

#### Grootte-modifiers

Altijd geschreven als `--size-{naam}`.

```css
.dsn-button--size-small {
} /* ✅ */
.dsn-button--small {
} /* ❌: ontbreekt 'size-' prefix */
.dsn-button--sm {
} /* ❌: afkorting, niet leesbaar */
```

#### Toestandsmodifiers

Beschrijven een specifieke visuele toestand van een component.

```css
.dsn-button--loading {
} /* laadstatus */
.dsn-button--icon-only {
} /* alleen icoon, label visueel verborgen */
.dsn-note--no-heading {
} /* note zonder heading */
```

### Toestandsklassen

HTML-attributen als `disabled`, `aria-invalid` en `aria-expanded` worden direct als CSS-selector gebruikt voor interactieve toestandsstijlen: niet als BEM-modifier:

```css
/* ✅: via HTML-attribuut of pseudo-klasse */
.dsn-button:disabled {
}
.dsn-button:hover {
}
.dsn-button:focus-visible {
}
.dsn-text-input[aria-invalid='true'] {
}

/* ❌: HTML-toestand als BEM-modifier herhalen is overbodig */
.dsn-button--disabled {
}
```

---

## CSS Custom Properties

### Globale design tokens

Globale tokens zijn beschikbaar in de volledige applicatie en volgen de structuur `--dsn-{categorie}-{subgroep?}-{eigenschap}`.

```
--dsn-{categorie}-{subgroep?}-{eigenschap}
```

```css
--dsn-color-neutral-bg-default
--dsn-color-positive-border-active
--dsn-space-block-md
--dsn-border-width-medium
--dsn-focus-outline-color
--dsn-box-shadow-sm
```

### Component tokens

Component tokens geven toegang tot component-specifieke waarden die thema's kunnen overschrijven. Ze volgen `--dsn-{component}-{variant?}-{eigenschap}`.

```
--dsn-{component}-{variant?}-{eigenschap}
```

```css
--dsn-button-strong-background-color
--dsn-button-strong-color
--dsn-note-info-background-color
--dsn-text-input-focus-border-color
--dsn-alert-padding-block
```

### Lokale alias: scoping-patroon

Binnen een component-CSS-bestand worden lokale custom properties gebruikt als runtime-alias. Dit maakt variant-switching mogelijk zonder specificiteitsproblemen en houdt stijlregels voor states compact.

**Patroon: vier stappen:**

```css
/* Stap 1: definieer de lokale alias op het block, wijs standaardvariant toe */
.dsn-button {
  --dsn-button-background-color: var(--dsn-button-default-background-color);
  --dsn-button-color: var(--dsn-button-default-color);
}

/* Stap 2: overschrijf de alias per variant-modifier */
.dsn-button--strong {
  --dsn-button-background-color: var(--dsn-button-strong-background-color);
  --dsn-button-color: var(--dsn-button-strong-color);
}

/* Stap 3: gebruik uitsluitend de lokale alias in de stijlregels */
.dsn-button {
  background-color: var(--dsn-button-background-color);
  color: var(--dsn-button-color);
}

/* Stap 4: hover/focus updaten enkel de alias, niet de volledige stijlregel */
.dsn-button:hover {
  --dsn-button-background-color: var(
    --dsn-button-default-hover-background-color
  );
}
```

**Voordelen:**

- Eén set stijlregels voor alle varianten: geen gedupliceerde `background-color`-declaraties per modifier.
- States (`:hover`, `:focus`, `:disabled`) overschrijven enkel de alias, niet de volledige stijlregel.
- Thema-overrides hoeven alleen de component-token aan te passen, niet de component-CSS.

> **Lokale tokens zijn privé.** Ze bestaan alleen binnen de component-CSS en worden nooit extern gedocumenteerd of gebruikt. Alleen de component tokens (in de token-JSON-bestanden) zijn publieke API.

### Inverse context

Wanneer een container-component (Hero, PageHeader, PageFooter) kleur-overrides definieert voor een inverse/donkere achtergrond, moeten **alle** tekst-componenten met een eigen `--dsn-*-color` custom property worden meegenomen, inclusief `PreHeading`. De override-lijst in de CSS moet compleet zijn:

```css
/* ✅ Compleet: alle tekst-componenten overschreven */
--dsn-pre-heading-color: var(--dsn-hero-color-inverse);
--dsn-heading-level-1-color: var(--dsn-hero-color-inverse);
/* ... en zo ook level-2 t/m level-6 */
--dsn-paragraph-color: var(--dsn-hero-color-inverse);

/* ❌ Onvolledig: PreHeading mist → donkere tekst op donkere achtergrond */
--dsn-heading-level-1-color: var(--dsn-hero-color-inverse);
--dsn-paragraph-color: var(--dsn-hero-color-inverse);
```

Controleer bij elke nieuwe inverse container of `--dsn-pre-heading-color` is opgenomen. Kunnen er ook links of lijsten in de container staan, neem dan ook hun kleuren mee: `--dsn-link-color` (met `-hover-color`, `-active-color` en `-text-decoration-color`), `--dsn-unordered-list-color` en `--dsn-ordered-list-color` (met hun `-marker-color`), en `--dsn-icon-list-color` en `--dsn-icon-list-icon-color`.

`tests/inverse-text-colors.test.ts` bewaakt de lijst voor Hero en PageFooter; voeg een nieuwe inverse container daar toe. Toon in een story ook alle tekst-componenten met `TextComponentsSample`, zodat axe het contrast controleert.

---

## Design token namen: JSON

Token-namen in JSON volgen een gelaagde structuur van algemeen naar specifiek:

```
dsn.{categorie}.{concept}.{eigenschap}.{toestand?}.{variant?}
```

### Ordeningsregels

1. Categorie (algemeen → specifiek)
2. Toestanden: `active`, `checked`, `disabled`, `focus`, `hover`, `visited`
3. Varianten: `inverse`, groottes
4. Alfabetisch binnen hetzelfde niveau

### Voorbeelden

```
dsn.color.neutral.bg-default
dsn.color.neutral.bg-hover
dsn.color.neutral.bg-active

dsn.button.strong.background-color
dsn.button.strong.hover.background-color
dsn.button.size.small.font-size

dsn.focus.outline-color
dsn.focus.outline-width
dsn.focus.background-color
```

De JSON-structuur wordt door Style Dictionary vertaald naar CSS custom properties:

- `dsn.color.neutral.bg-default` → `--dsn-color-neutral-bg-default`
- `dsn.button.strong.background-color` → `--dsn-button-strong-background-color`

---

## Utility-klassen

Utility-klassen volgen geen BEM-structuur. Ze zijn globale helpers met één verantwoordelijkheid, herkenbaar aan hun enkelvoudige naam na het `dsn-`-prefix.

```css
.dsn-visually-hidden {
} /* verberg visueel, maar behoud voor screenreaders */
```

Utility-klassen hebben nooit elementen of modifiers. Ze worden geplaatst op elk element dat de utility nodig heeft, ongeacht het block.

---

## Bestandsstructuur CSS

Elk component-CSS-bestand volgt dezelfde vaste sectievolgorde, gescheiden door een sectionheader-comment:

```css
/* ===========================
   Local color tokens (neutral = default)
   =========================== */
/* Variant-alias definities en overrides */

/* ===========================
   Base layout
   =========================== */
/* Display, grid/flex, padding, border */

/* ===========================
   [Element A]
   =========================== */

/* ===========================
   [Element B]
   =========================== */

/* ===========================
   [Modifier naam]
   =========================== */
```

---

## Snelle referentie

| Situatie                    | Klasse of property                                  |
| --------------------------- | --------------------------------------------------- |
| Zelfstandig component       | `dsn-button`                                        |
| Onderdeel van een component | `dsn-button__label`                                 |
| Visuele variant             | `dsn-button--strong`                                |
| Grootte                     | `dsn-button--size-small`                            |
| Visuele toestand            | `dsn-button--loading`                               |
| Interactieve toestand       | `.dsn-button:disabled`, `.dsn-button:focus-visible` |
| Globale token (CSS)         | `--dsn-color-neutral-bg-default`                    |
| Component token (CSS)       | `--dsn-button-strong-background-color`              |
| Lokale alias (interne CSS)  | `--dsn-button-background-color`                     |
| Token (JSON)                | `dsn.button.strong.background-color`                |
| Utility                     | `dsn-visually-hidden`                               |

---

## Veelgemaakte fouten

### Geneste element-namen

```css
/* ❌ */
.dsn-form-field__label__icon {
}

/* ✅: vlak, element van het block */
.dsn-form-field__label-icon {
}
```

### Modifier zonder basis-klasse

```html
<!-- ❌ -->
<div class="dsn-note--info">...</div>

<!-- ✅ -->
<div class="dsn-note dsn-note--info">...</div>
```

### Hardcoded waarden in plaats van tokens

```css
/* ❌ */
.dsn-button--strong {
  background-color: #1b59a4;
}

/* ✅ */
.dsn-button--strong {
  --dsn-button-background-color: var(--dsn-button-strong-background-color);
}
```

### Grootte-modifier zonder `size-` prefix

```css
/* ❌ */
.dsn-button--small {
}

/* ✅ */
.dsn-button--size-small {
}
```

### CamelCase of PascalCase in klasse- of tokennamen

```css
/* ❌ */
.dsn-formField {
}
.dsn-FormField {
}

/* ✅ */
.dsn-form-field {
}
```

### HTML-toestand als BEM-modifier

```css
/* ❌: attribuut en klasse zijn dubbel */
.dsn-button--disabled {
}

/* ✅: volg het HTML-attribuut */
.dsn-button:disabled {
}
```

### Een ander component overschrijven op gelijke specificiteit

Sommige velden dragen twee block-klassen tegelijk: `class="dsn-text-input dsn-select"`.
De override moet dan op specificiteit winnen, niet op volgorde. Bundlers splitsen CSS
per component-chunk, en welke chunk als laatste in het document belandt ligt niet vast.

```css
/* ❌: gelijke specificiteit, wint alleen als select.css na text-input.css staat */
.dsn-select {
  padding-inline-end: var(--dsn-select-padding-inline-end-with-icon);
}

/* ✅: compound selector, wint altijd en documenteert de vereiste markup */
.dsn-text-input.dsn-select {
  padding-inline-end: var(--dsn-select-padding-inline-end-with-icon);
}
```

Dit geldt voor elk veld met `@dsn-depends-on: text-input`: SearchInput, Select, DateInput,
TimeInput en ColorInput. Neem ook de toestandsselectors mee (`:disabled`, `:read-only`,
`[aria-invalid='true']`), die botsen op dezelfde manier.

Dezelfde botsing komt in een tweede vorm voor, en die is makkelijker te missen:
een element dat naast zijn eigen element-klasse óók de block-klasse van een ander
component draagt. De knop in DateInput is `class="dsn-button ...
dsn-date-input__button"`, en beide selectors zetten `position`.

```css
/* ❌: wint alleen als date-input.css ná button.css staat */
.dsn-date-input__button {
  position: absolute;
}

/* ✅: compound selector, wint altijd */
.dsn-button.dsn-date-input__button {
  position: absolute;
}
```

De volgorde is hier extra onbetrouwbaar, omdat button.css in méér chunks zit dan
alleen die van Button: elk component dat `@dsn-depends-on: button` declareert
neemt hem mee. In de Storybook-bundel landen de chunks van Table en MenuLink ná
die van DateInput, waardoor `position: relative` uit button.css won en de knop op
zijn statische positie viel, onder het veld.

Verzwaar je zo'n regel, kijk dan meteen naar de regels eromheen. Een media query
verhoogt de specificiteit niet, dus een `@media (forced-colors: active)` of
`@media (prefers-reduced-motion)` die dezelfde eigenschap op de kale klasse zet,
verliest vanaf dat moment. Die moeten mee.

`packages/components-html/scripts/cascade-independence.test.ts` bewaakt dit: hij
leest de markup uit de repo, zoekt elementen die twee componentklassen dragen, en
faalt zodra een override dezelfde eigenschap met een ándere waarde zet zonder
verzwaarde selector. Vier bestaande gevallen staan daar op een lijst met bekende
schuld, precies omdat hun begeleidende regels mee moeten.

### Klassen van een ander component: declareer de afhankelijkheid

Volgorde is één probleem, aanwezigheid een tweede. Rendert een component klassen
van een ander component, dan moet die CSS ook echt geladen worden. Chunking laadt
alleen wat de modulegraaf aanwijst, dus een klasse zonder import blijft stil zonder
stijl.

De HTML/CSS-laag is de bron van waarheid en declareert het:

```css
/* packages/components-html/src/table/table.css */
/* @dsn-depends-on: button */
```

`packages/components-html/scripts/build.js` gebruikt die declaratie om de volgorde
in `dist/components.css` te bepalen. Gebruik hier bewust géén `@import`: die zou
letterlijk in de gebundelde CSS blijven staan, met een pad dat vanaf `dist/` nergens
op uitkomt.

De React-laag is hiervan afgeleid en haalt dezelfde afhankelijkheden op, vóór zijn
eigen import:

```css
/* packages/components-react/src/Table/Table.css */
@import '../../../components-html/src/button/button.css';

@import '../../../components-html/src/table/table.css';
```

Zet dit in het CSS-bestand, niet als `import '../Button/Button.css'` in de `.tsx`.
Alleen in het CSS-bestand ligt de volgorde ten opzichte van de eigen regels vast.

`tests/css-dependencies.test.ts` bewaakt beide kanten: elke `dsn-*` klasse die een
React-component rendert moet bereikbaar zijn via zijn imports, en elke
`@dsn-depends-on` moet door de bijbehorende React-CSS worden opgehaald.

De afweging achter dit patroon staat in
[DR-2026-09](./decisions/DR-2026-09-css-afhankelijkheden-declareren-per-laag.md).
Let op: dit is niet zichtbaar in de Storybook dev-server, die serveert uit één
modulegraaf en splitst niet per chunk. Verifieer tegen een productiebuild.

---

## Gerelateerde documentatie

- **[Architectuur](./01-architecture.md)**: token-architectuur, drie niveaus
- **[Design tokens-referentie](./02-design-tokens-reference.md)**: welke tokens er zijn, en wanneer je welke gebruikt
- **[Ontwikkelworkflow](./04-development-workflow.md)**: tokens wijzigen, goede gewoonten in CSS
