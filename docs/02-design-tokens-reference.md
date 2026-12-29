# Design tokens-referentie

**Laatst bijgewerkt:** 1 mei 2026

Volledige referentie van alle design tokens in de Design System Starter Kit.

---

## Inhoud

1. [Typografie](#typografie)
2. [Ruimte](#ruimte)
3. [Maten](#maten)
4. [Kleuren](#kleuren)
5. [Randen](#randen)
6. [Focus](#focus)
7. [Schaduwen](#schaduwen)
8. [Z-index](#z-index)
9. [Beweging](#beweging)
10. [Breakpoints](#breakpoints)

---

## Typografie

### Font-family

#### Start

```json
{
  "dsn": {
    "text": {
      "font-family": {
        "default": "Fira Sans, sans-serif",
        "monospace": "Fira Mono, monospace"
      }
    },
    "heading": {
      "font-family": "Fira Sans, sans-serif"
    }
  }
}
```

#### Wireframe

```json
{
  "dsn": {
    "text": {
      "font-family": {
        "default": "'Comic Sans MS', 'Comic Sans', 'Comic Neue', cursive",
        "monospace": "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Monaco, Consolas, monospace"
      }
    }
  }
}
```

### Font-weight

- `default`: 400
- `bold`: 700

### Fluid-schaal en densities

Lettergroottes en ruimte groeien mee met de viewport tussen `dsn.viewport.min-inline-size` (360px) en `dsn.viewport.max-inline-size` (1440px). Onder 360px blijft een token op zijn **min**-waarde, boven 1440px op zijn **max**-waarde, en daartussen groeit hij in een rechte lijn. 1440 / 360 = 4, dezelfde factor als de zoom van 400% uit WCAG 1.4.10.

Elke maat heeft een eigen min- en max-token in het thema (`themes/*/base.json`), zodat een white-label organisatie per maat kan afwijken. Standaard is elke max de min × 1,25.

```json
"font-size": {
  "min": { "md": { "$value": "1rem" } },
  "max": { "md": { "$value": "calc(1rem * 1.25)" } }
}
```

Een projecttype bepaalt per maat of die fluid is, met `fluid({min}, {max})`. De build (de transform `dsn/fluid` in `src/config/config.js`) maakt daar een `clamp()` van:

```json
// project-types/default/typography.json
"md": { "$value": "fluid({dsn.text.font-size.min.md}, {dsn.text.font-size.max.md})" }
```

```css
--dsn-text-font-size-md: clamp(1rem, 0.91667rem + 0.37037vw, 1.25rem);
```

| Density (projecttype) | Lettergroottes     | Ruimte             |
| --------------------- | ------------------ | ------------------ |
| `default`             | fluid              | fluid              |
| `information-dense`   | vast (min-waarden) | vast (min-waarden) |

Bewust niet geschaald: ruimtematen van 1px en 2px (min = max), het pointer target (3rem), randen en layoutbreedtes.

### Font-size

| Token | Min (360px) | Max (1440px) | Information-dense |
| ----- | ----------- | ------------ | ----------------- |
| `sm`  | 14px        | 17.5px       | 14px              |
| `md`  | 16px        | 20px         | 16px              |
| `lg`  | 20px        | 25px         | 20px              |
| `xl`  | 24px        | 30px         | 24px              |
| `2xl` | 32px        | 40px         | 32px              |
| `3xl` | 40px        | 50px         | 40px              |
| `4xl` | 48px        | 60px         | 48px              |

### Line-height

**Gekoppeld aan de font-size** (in procenten)

| Token | Waarde | Gebruik       |
| ----- | ------ | ------------- |
| `sm`  | 150%   | Kleine tekst  |
| `md`  | 150%   | Lopende tekst |
| `lg`  | 125%   | Grote tekst   |
| `xl`  | 125%   | Koppen        |
| `2xl` | 125%   | Grote koppen  |
| `3xl` | 125%   | Displaytekst  |
| `4xl` | 110%   | Hero-tekst    |

### Onderstreping

| Token                       | CSS-variabele                 | Waarde | Doel                                                                    |
| --------------------------- | ----------------------------- | ------ | ----------------------------------------------------------------------- |
| `dsn.text.underline-offset` | `--dsn-text-underline-offset` | 4px    | Afstand tussen tekst en onderstreping, voor Link, Details en Breadcrumb |

De componenttokens `text-underline-offset` van Link, Details en BreadcrumbNavigation verwijzen hiernaar. Pas de afstand dus hier aan, niet per component.

---

## Ruimte

### Basiseenheid

- **Waarde:** 0.5rem (8px)
- **Doel:** basiseenheid van het 8pt-grid

### Geen ruimte

- `none`: 0px. Expliciet geen ruimte; gebruik dit in component-tokens in plaats van een hardcoded `0`.

### Soorten ruimte

**Vijf soorten:**

1. **Block**: verticale ruimte binnen componenten
2. **Inline**: horizontale ruimte binnen componenten
3. **Text**: ruimte tussen tekst en iconen
4. **Column**: horizontale ruimte tussen componenten
5. **Row**: verticale ruimte tussen componenten

### Ruimteschaal

**De min-waarden zijn berekend uit `space-base` (0.5rem = 8px); max = min × 1,25.** Bij density `default` groeit de waarde van min naar max; bij `information-dense` blijft hij op min. Tokens: `dsn.space.{block,inline,text,column,row}.{size}`, met `.min.{size}` en `.max.{size}` in het thema.

| Token | Factor | Min (360px) | Max (1440px) | Gebruik               |
| ----- | ------ | ----------- | ------------ | --------------------- |
| `2xs` | 0.125  | 1px         | 1px (vast)   | Haarlijn              |
| `xs`  | 0.25   | 2px         | 2px (vast)   | Minimaal              |
| `sm`  | 0.5    | 4px         | 5px          | Krap                  |
| `md`  | 1      | 8px         | 10px         | Standaard             |
| `lg`  | 1.5    | 12px        | 15px         | Ruim                  |
| `xl`  | 2      | 16px        | 20px         | Los                   |
| `2xl` | 2.5    | 20px        | 25px         | Tussen secties        |
| `3xl` | 3      | 24px        | 30px         | Groot                 |
| `4xl` | 4      | 32px        | 40px         | Extra groot           |
| `5xl` | 6/8    | 48px/64px   | 60px/80px    | Scheiding van secties |
| `6xl` | 8/20   | 64px/160px  | 80px/200px   | Grote secties         |

`5xl` en `6xl` verschillen per soort: block en inline gebruiken 6 en 8, column en row 8 en 20. Text-ruimte loopt van `3xs` (1px) tot `3xl`.

---

## Maten

### Icoongroottes

**Fluid, gekoppeld aan de typografie** (`font-size × line-height`)

Icoongroottes schalen fluid mee met de viewport, omdat ze naar de fluid font-size-tokens verwijzen. De maten van checkbox en radio gebruiken dezelfde berekening en schalen dus mee:

```css
--dsn-icon-size-md: calc(
  var(--dsn-text-font-size-md) * var(--dsn-text-line-height-md)
);
```

| Token | Berekening                        | Start bij 360px | Start bij 1440px |
| ----- | --------------------------------- | --------------- | ---------------- |
| `sm`  | `font-size.sm × line-height.sm`   | 21px            | 26.25px          |
| `md`  | `font-size.md × line-height.md`   | 24px            | 30px             |
| `lg`  | `font-size.lg × line-height.lg`   | 25px            | 31.25px          |
| `xl`  | `font-size.xl × line-height.xl`   | 30px            | 37.5px           |
| `2xl` | `font-size.2xl × line-height.2xl` | 40px            | 50px             |
| `3xl` | `font-size.3xl × line-height.3xl` | 50px            | 62.5px           |
| `4xl` | `font-size.4xl × line-height.4xl` | 52.8px          | 66px             |

### Pointer target (WCAG)

- **min-block-size:** 3rem (48px)
- **min-inline-size:** 3rem (48px)
- **Reden:** WCAG 2.5.5 Target Size

### Breedte van content

Maximale breedtes voor de paginalayout en leesbare tekstregels.

| Token                      | CSS-variabele                | Waarde | Doel                                              |
| -------------------------- | ---------------------------- | ------ | ------------------------------------------------- |
| `dsn.page.max-inline-size` | `--dsn-page-max-inline-size` | 75rem  | Maximale breedte van content in paginacomponenten |
| `dsn.text.max-inline-size` | `--dsn-text-max-inline-size` | 65ch   | Maximale regellengte voor leesbare lopende tekst  |

### Breedte van formuliercontrols

Vaste breedtes op basis van het verwachte aantal tekens, en een standaard maximale breedte. Niet elk formuliercontrol biedt elke breedte: TextArea, EmailInput, PasswordInput, TelephoneInput en SearchInput hebben geen `xs` en `sm`.

| Token                               | CSS-variabele                         | Waarde | Doel                                                    |
| ----------------------------------- | ------------------------------------- | ------ | ------------------------------------------------------- |
| `dsn.form-control.max-inline-size`  | `--dsn-form-control-max-inline-size`  | 25rem  | Standaard maximale breedte als er geen vaste maat geldt |
| `dsn.form-control.inline-size.xs`   | `--dsn-form-control-inline-size-xs`   | 10ch   | Zeer korte velden (postcode, jaar, CVV)                 |
| `dsn.form-control.inline-size.sm`   | `--dsn-form-control-inline-size-sm`   | 14ch   | Korte velden (tijd UU:MM, korte codes)                  |
| `dsn.form-control.inline-size.md`   | `--dsn-form-control-inline-size-md`   | 20ch   | Middelgrote velden (datum, telefoonnummer)              |
| `dsn.form-control.inline-size.lg`   | `--dsn-form-control-inline-size-lg`   | 32ch   | Standaardvelden (naam, e-mail), de standaard            |
| `dsn.form-control.inline-size.xl`   | `--dsn-form-control-inline-size-xl`   | 48ch   | Langere velden (URL)                                    |
| `dsn.form-control.inline-size.full` | `--dsn-form-control-inline-size-full` | 100%   | Volle breedte, volgt de container                       |

### Vaste maten in componenttokens

Een component-token verwijst naar een semantic-token als er een gedeelde maat bestaat. Een vaste maat (`px`, `rem`, `em` of `%`) mag alleen als de maat bij dat ene component hoort, zoals de breedte van een dialoog of de hoogte van een voortgangsbalk. De `$description` bevat dan "Vaste componentmaat", met de reden erachter. `tests/component-token-dimensions.test.ts` laat een vaste maat zonder die markering falen.

Gebruik voor een nieuwe vaste maat `rem`, zodat het component meegroeit met de lettergrootte van de gebruiker. Kies alleen `px` als dat meegroeien niet gewenst is, en zet dat in de `$description`.

---

## Kleuren

### Kleurgroepen (14 in totaal)

**Basisgroepen:**

1. `neutral`: grijstinten van de interface
2. `accent-1`: primair accent (voor de primaire merkkleur)
3. `accent-2`: secundair accent (voor de secundaire merkkleur)
4. `accent-3`: tertiair accent (voor de tertiaire merkkleur)
5. `action-1`: primaire acties (buttons)
6. `action-2`: secundaire acties (links, navigatie)
7. `info`: informatieve meldingen
8. `negative`: fouten, destructieve acties
9. `positive`: succes, bevestiging
10. `warning`: waarschuwingen

**Inverse varianten:**

11. `neutral-inverse`
12. `accent-1-inverse`, `accent-2-inverse`, `accent-3-inverse`
13. `action-1-inverse`, `action-2-inverse`
14. `info-inverse`, `negative-inverse`, `positive-inverse`, `warning-inverse`

### Eigenschappen per kleurgroep

Elke kleurgroep heeft 14 eigenschappen:

**Achtergronden:**

- `bg-document`: achtergrond van document of pagina
- `bg-subtle`: subtiele achtergrond
- `bg-default`: standaard achtergrond
- `bg-hover`: achtergrond bij hover
- `bg-active`: achtergrond bij active

**Randen:**

- `border-subtle`: subtiele rand
- `border-default`: standaard rand
- `border-hover`: rand bij hover
- `border-active`: rand bij active

**Tekst/voorgrond:**

- `color-default`: standaard tekstkleur
- `color-hover`: tekst bij hover
- `color-active`: tekst bij active
- `color-subtle`: subtiele tekstkleur
- `color-document`: tekstkleur van document of body

### Voorbeeld

```css
/* Using neutral color set */
background-color: var(--dsn-color-neutral-bg-default);
border-color: var(--dsn-color-neutral-border-default);
color: var(--dsn-color-neutral-color-default);

/* Hover state */
.button:hover {
  background-color: var(--dsn-color-action-1-bg-hover);
  color: var(--dsn-color-action-1-color-hover);
}
```

---

## Randen

### Border-radius

#### Start

- `square`: 0px. Expliciet geen afronding; gebruikt voor alerts, checkboxes en formuliercontrols
- `sm`: 4px
- `md`: 8px
- `lg`: 16px
- `round`: 999px

#### Wireframe

- `square`: 0px
- `sm`: 2px
- `md`: 4px
- `lg`: 8px
- `round`: 999px

### Border-width

- `none`: 0px. Expliciet geen rand; gebruikt om de rand van een fieldset weg te halen (checkbox-group, radio-group)
- `thin`: 1px
- `medium`: 2px
- `thick`: 4px

---

## Focus

**Focusindicatoren voor toegankelijkheid, voor alle componenten gelijk**

Focusindicatoren gebruiken een dubbele outline: een `outline` als hoofdindicator en een `box-shadow` als inverse outline erachter, zodat de focus op elke achtergrondkleur zichtbaar is.

```css
/* Focus pattern used by all interactive components */
.component:focus-visible {
  background-color: var(--dsn-focus-background-color);
  color: var(--dsn-focus-color);
  outline: var(--dsn-focus-outline-width) var(--dsn-focus-outline-style)
    var(--dsn-focus-outline-color);
  outline-offset: var(--dsn-focus-outline-offset);
  box-shadow: 0 0 0
    calc(var(--dsn-focus-outline-offset) + var(--dsn-focus-outline-width))
    var(--dsn-focus-inverse-outline-color);
}
```

### Start (in de stijl van GOV.UK)

- `background-color`: #ffdd00 (geel)
- `color`: #0b0c0c (zwart)
- `outline-color`: #0b0c0c (zwart)
- `inverse.outline-color`: #ffdd00 (geel)
- `outline-offset`: 0px
- `outline-style`: dashed
- `outline-width`: 2px

### Wireframe (zwart-wit met gele focus)

- `background-color`: #ffdd00 (geel)
- `color`: #000000 (zwart)
- `outline-color`: #000000 / #FFFFFF (licht/donker)
- `inverse.outline-color`: #FFFFFF / #000000 (licht/donker)
- `outline-offset`: 2px
- `outline-style`: solid
- `outline-width`: 2px

---

## Schaduwen

Schaduwen geven diepte aan. Elke schaduw bestaat uit twee slagschaduwlagen (direct en ambient) en een outline-laag met alleen spread (highlight). Alleen de kleur-tokens verschillen tussen lichte en donkere modus.

| Token                 | CSS-variabele           | Start                            | Wireframe     |
| --------------------- | ----------------------- | -------------------------------- | ------------- |
| `dsn.box-shadow.none` | `--dsn-box-shadow-none` | `none`                           | `none`        |
| `dsn.box-shadow.sm`   | `--dsn-box-shadow-sm`   | schaduw in 2 lagen + 1px outline | `none` (plat) |
| `dsn.box-shadow.md`   | `--dsn-box-shadow-md`   | schaduw in 2 lagen + 1px outline | `none` (plat) |
| `dsn.box-shadow.lg`   | `--dsn-box-shadow-lg`   | schaduw in 2 lagen + 1px outline | `none` (plat) |

**Gebruik:** `sm` voor cards en chips, `md` voor dropdowns en tooltips, `lg` voor modals en dialogs. Het Wireframe-thema maakt alle schaduwen bewust `none`.

---

## Z-index

Z-index-tokens bepalen de stapelvolgorde van lagen in de interface. De naam van een token is gelijk aan zijn getal, zodat er ruimte blijft voor tussenliggende niveaus.

| Token             | CSS-variabele       | Waarde | Gebruikt door                         |
| ----------------- | ------------------- | ------ | ------------------------------------- |
| `dsn.z-index.300` | `--dsn-z-index-300` | 300    | PageHeader (sticky/auto-hide)         |
| `dsn.z-index.350` | `--dsn-z-index-350` | 350    | Popover, tooltips, dropdowns          |
| `dsn.z-index.400` | `--dsn-z-index-400` | 400    | Backdrop (achter modals en drawers)   |
| `dsn.z-index.500` | `--dsn-z-index-500` | 500    | ModalDialog, Drawer                   |
| `dsn.z-index.600` | `--dsn-z-index-600` | 600    | SkipLink (altijd bovenaan, voor a11y) |

Z-index-tokens zijn gelijk in alle thema's en modi.

---

## Beweging

### Transition-duration

Vijf semantische duren voor overgangen in de interface. Onder `@media (prefers-reduced-motion: reduce)` zijn ze allemaal `0ms`.

| Token   | CSS-variabele                       | Waarde |
| ------- | ----------------------------------- | ------ |
| instant | `--dsn-transition-duration-instant` | 0ms    |
| fast    | `--dsn-transition-duration-fast`    | 100ms  |
| normal  | `--dsn-transition-duration-normal`  | 200ms  |
| slow    | `--dsn-transition-duration-slow`    | 350ms  |
| slower  | `--dsn-transition-duration-slower`  | 500ms  |

### Transition-easing

Vijf semantische easing-curves voor consistente beweging.

| Token   | CSS-variabele                     | Waarde                             |
| ------- | --------------------------------- | ---------------------------------- |
| default | `--dsn-transition-easing-default` | `cubic-bezier(0.25, 0.1, 0.25, 1)` |
| enter   | `--dsn-transition-easing-enter`   | `cubic-bezier(0, 0, 0.2, 1)`       |
| exit    | `--dsn-transition-easing-exit`    | `cubic-bezier(0.4, 0, 1, 1)`       |
| move    | `--dsn-transition-easing-move`    | `cubic-bezier(0.4, 0, 0.2, 1)`     |
| linear  | `--dsn-transition-easing-linear`  | `linear`                           |

**Gebruik in componenten:**

```css
.dsn-button {
  transition:
    background-color var(--dsn-transition-duration-normal)
      var(--dsn-transition-easing-default),
    color var(--dsn-transition-duration-normal)
      var(--dsn-transition-easing-default),
    border-color var(--dsn-transition-duration-normal)
      var(--dsn-transition-easing-default);
}
```

**Reduced motion:** alle duration-tokens worden `0ms` via één centraal `@media (prefers-reduced-motion: reduce)`-blok, dat aan elke volledige CSS-configuratie wordt toegevoegd. Media queries per component zijn dus niet nodig.

---

## Aantallen tokens

**Totaal aantal tokens (stand bij v5.34.0):**

- Semantische tokens: ~435 per configuratie (inclusief breedte van content, breedte van formuliercontrols, schaduwen, z-index en breakpoints)
- Component-tokens: ~700 (component-JSON-bestanden per categorie: layout, content, display/feedback, navigatie, branding, formulier)
- **Totaal: ~1135+ tokens per volledige configuratie**
- **Aantal configuraties: 8** (2 thema's × 2 modi × 2 projecttypes)

---

## Breakpoints

Referentie-breakpoints voor responsive design. Ze zijn beschikbaar als CSS custom properties voor gebruik in JavaScript, maar **werken niet in CSS `@media`-regels**: browsers lossen custom properties in media queries niet op. Gebruik in CSS de `em`-waarden direct.

| Token               | CSS-variabele         | Waarde | Ongeveer |
| ------------------- | --------------------- | ------ | -------- |
| `dsn.breakpoint.sm` | `--dsn-breakpoint-sm` | 36em   | ~576px   |
| `dsn.breakpoint.md` | `--dsn-breakpoint-md` | 44em   | ~704px   |
| `dsn.breakpoint.lg` | `--dsn-breakpoint-lg` | 64em   | ~1024px  |
| `dsn.breakpoint.xl` | `--dsn-breakpoint-xl` | 74em   | ~1184px  |

---

## Gerelateerde documentatie

- **[Architectuur](./01-architecture.md)**: token-architectuur en het model met drie assen
- **[Componenten](./03-components.md)**: hoe componenten tokens gebruiken
- **[Ontwikkelworkflow](./04-development-workflow.md)**: tokens toevoegen en bijwerken
