# Design tokens-referentie

**Laatst bijgewerkt:** 29 december 2026

Hoe de semantische tokens zijn ingedeeld, en wanneer je welke gebruikt. De waarden staan hier niet: die verschillen per thema en staan op één andere plek.

---

## Inhoud

1. [Waar staat wat?](#waar-staat-wat)
2. [Overzicht](#overzicht)
3. [Kleuren](#kleuren)
4. [Fluid-schaal en densities](#fluid-schaal-en-densities)
5. [Typografie](#typografie)
6. [Ruimte](#ruimte)
7. [Maten](#maten)
8. [Randen](#randen)
9. [Focus](#focus)
10. [Schaduwen](#schaduwen)
11. [Z-index](#z-index)
12. [Beweging](#beweging)
13. [Breakpoints](#breakpoints)

---

## Waar staat wat?

| Je zoekt                                     | Bron                                                                                                                                                                             |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| De waarde en beschrijving van een token      | De pagina [Design Tokens](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/foundations-design-tokens--docs) in Storybook, live per thema, modus en density |
| De bron van structurele tokens               | `packages/design-tokens/src/tokens/themes/{thema}/base.json`                                                                                                                     |
| De bron van kleuren                          | `packages/design-tokens/src/tokens/themes/{thema}/colors-light.json` en `colors-dark.json`. De kleurgroepen van Start worden gegenereerd uit `theme.config.json`                 |
| Wat er per density verschilt                 | `packages/design-tokens/src/tokens/project-types/{density}/`                                                                                                                     |
| Component-tokens                             | De docs-pagina van het component, en `packages/design-tokens/src/tokens/components/`                                                                                             |
| Hoe tokens heten en hoe de lagen samenhangen | [Naamgeving](./06-css-naming-conventions.md#design-token-namen-json) en [Token-architectuur](./01-architecture.md#token-architectuur)                                            |
| Hoe je een token wijzigt of toevoegt         | [Tokens wijzigen](./04-development-workflow.md#tokens-wijzigen)                                                                                                                  |

---

## Overzicht

Een token `dsn.space.block.md` heet in CSS `--dsn-space-block-md`.

| Groep                  | Waarvoor                                                              | Verschilt per  |
| ---------------------- | --------------------------------------------------------------------- | -------------- |
| `dsn.color.*`          | Kleurgroepen, schaduwkleuren en transparant                           | Thema en modus |
| `dsn.viewport.*`       | Het bereik waarin de fluid-schaal meegroeit                           | Thema          |
| `dsn.text.*`           | Lettertypen, gewichten, groottes, regelhoogtes, maximale regelbreedte | Thema, density |
| `dsn.heading.*`        | Lettertype, gewicht en kleur die alle koppen delen                    | Thema en modus |
| `dsn.space.*`          | Ruimte binnen en tussen componenten                                   | Thema, density |
| `dsn.icon.*`           | Icoongroottes, afgeleid van de tekst                                  | Thema, density |
| `dsn.pointer-target.*` | Minimale maat van een klikgebied                                      | Thema          |
| `dsn.form-control.*`   | Wat alle invoervelden delen, inclusief hun breedtes                   | Thema en modus |
| `dsn.border.*`         | Afronding en randdikte                                                | Thema          |
| `dsn.focus.*`          | De focusindicator                                                     | Thema en modus |
| `dsn.backdrop.*`       | De laag achter een dialoog                                            | Thema en modus |
| `dsn.box-shadow.*`     | Schaduwen                                                             | Thema en modus |
| `dsn.z-index.*`        | Stapelvolgorde                                                        | Nergens        |
| `dsn.transition.*`     | Duur en verloop van overgangen                                        | Nergens        |
| `dsn.breakpoint.*`     | Referentiewaarden voor breakpoints                                    | Nergens        |

"Nergens" wil zeggen: de meegeleverde thema's gebruiken dezelfde waarde. Een eigen thema mag ervan afwijken.

---

## Kleuren

### Kleurgroepen

Elke groep heeft een inverse variant voor gebruik op een donkere of gekleurde achtergrond.

| Groep      | Inverse            | Gebruik                                        |
| ---------- | ------------------ | ---------------------------------------------- |
| `neutral`  | `neutral-inverse`  | Grijstinten van de interface                   |
| `accent-1` | `accent-1-inverse` | Primair accent, voor de primaire merkkleur     |
| `accent-2` | `accent-2-inverse` | Secundair accent, voor de secundaire merkkleur |
| `accent-3` | `accent-3-inverse` | Tertiair accent, voor de tertiaire merkkleur   |
| `action-1` | `action-1-inverse` | Primaire acties, zoals buttons                 |
| `action-2` | `action-2-inverse` | Secundaire acties, zoals links en navigatie    |
| `info`     | `info-inverse`     | Informatieve meldingen                         |
| `negative` | `negative-inverse` | Fouten en destructieve acties                  |
| `positive` | `positive-inverse` | Succes en bevestiging                          |
| `warning`  | `warning-inverse`  | Waarschuwingen                                 |

### Eigenschappen per kleurgroep

Elke groep heeft dezelfde eigenschappen:

| Soort       | Eigenschappen                                                                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| Achtergrond | `bg-document` (de pagina), `bg-elevated` (lagen boven de pagina, in de donkere modus lichter), `bg-subtle`, `bg-default`, `bg-hover`, `bg-active` |
| Rand        | `border-subtle`, `border-default`, `border-hover`, `border-active`                                                                                |
| Tekst       | `color-document` (de lopende tekst op de pagina), `color-subtle`, `color-default`, `color-hover`, `color-active`                                  |

Combineer een achtergrond, rand en tekst uit dezelfde groep:

```css
.component {
  background-color: var(--dsn-color-neutral-bg-default);
  border-color: var(--dsn-color-neutral-border-default);
  color: var(--dsn-color-neutral-color-default);
}

.component:hover {
  background-color: var(--dsn-color-neutral-bg-hover);
  color: var(--dsn-color-neutral-color-hover);
}
```

---

## Fluid-schaal en densities

Lettergroottes en ruimte groeien mee met de viewport tussen `dsn.viewport.min-inline-size` en `dsn.viewport.max-inline-size`, standaard 360px en 1440px. Onder de ondergrens blijft een token op zijn **min**-waarde, boven de bovengrens op zijn **max**-waarde, en daartussen groeit hij in een rechte lijn. 1440 / 360 = 4, dezelfde factor als de zoom van 400% uit WCAG 1.4.10.

Elke maat heeft een eigen min- en max-token in het thema, zodat een white-label organisatie per maat kan afwijken. Standaard is elke max de min × 1,25.

```json
"font-size": {
  "min": { "md": { "$value": "1rem" } },
  "max": { "md": { "$value": "calc(1rem * 1.25)" } }
}
```

Een density (projecttype) bepaalt per maat of die fluid is, met `fluid({min}, {max})`. De build (de transform `dsn/fluid` in `src/config/config.js`) maakt daar een `clamp()` van:

```json
// project-types/default/typography.json
"md": { "$value": "fluid({dsn.text.font-size.min.md}, {dsn.text.font-size.max.md})" }
```

```css
--dsn-text-font-size-md: clamp(1rem, 0.91667rem + 0.37037vw, 1.25rem);
```

| Density             | Lettergroottes     | Ruimte             |
| ------------------- | ------------------ | ------------------ |
| `default`           | fluid              | fluid              |
| `information-dense` | vast (min-waarden) | vast (min-waarden) |

`information-dense` zet daarnaast de tussenruimte van Grid vast op een kleinere maat.

Bewust niet geschaald: ruimtematen van 1px en 2px (min = max), het pointer target, randen en layoutbreedtes. Zie [DR-2026-13](./decisions/DR-2026-13-fluid-schaal-met-min-max-per-maat.md).

---

## Typografie

- **Font-size** loopt van `sm` tot en met `4xl`. `md` is lopende tekst, `sm` kleine tekst, en vanaf `lg` zijn de maten voor inleidingen en koppen. Gebruik in een component de token zonder `min` of `max` in de naam; die twee zijn bouwstenen voor de fluid-schaal.
- **Line-height** heeft dezelfde maten. Gebruik altijd de regelhoogte met dezelfde naam als de lettergrootte: grotere tekst heeft een kleinere regelhoogte nodig.
- **Font-weight** kent `default` en `bold`.
- **Font-family** kent `default` en `monospace`. Koppen gebruiken `dsn.heading.font-family`, zodat een thema een eigen koplettertype kan kiezen.
- **Onderstreping:** `dsn.text.underline-offset` is de afstand tussen tekst en onderstreping. De tokens `text-underline-offset` van Link, Details en BreadcrumbNavigation verwijzen hiernaar. Pas de afstand dus hier aan, niet per component.

---

## Ruimte

Kies eerst de soort, dan de maat: `dsn.space.{soort}.{maat}`.

| Soort    | Gebruik                                              |
| -------- | ---------------------------------------------------- |
| `block`  | Verticale ruimte binnen een component, zoals padding |
| `inline` | Horizontale ruimte binnen een component              |
| `text`   | Ruimte tussen tekst en iconen                        |
| `row`    | Verticale ruimte tussen componenten                  |
| `column` | Horizontale ruimte tussen componenten                |

De min-waarden zijn een veelvoud van `dsn.space.base` (8px), de basiseenheid van het 8pt-grid. De maten lopen van `2xs` tot en met `6xl`, met `md` als standaard. `text` loopt van `3xs` tot en met `3xl`. De grootste maten, `5xl` en `6xl`, zijn bij `row` en `column` groter dan bij `block` en `inline`: daar scheiden ze hele secties.

`dsn.space.none` is expliciet geen ruimte. Gebruik dit in component-tokens in plaats van een hardcoded `0`.

---

## Maten

### Icoongroottes

Een icoon is zo hoog als een regel tekst van dezelfde maat, en groeit dus mee met de fluid-schaal. Kies daarom de icoonmaat met dezelfde naam als de lettergrootte ernaast. De maten van checkbox en radio gebruiken dezelfde berekening.

```css
--dsn-icon-size-md: calc(
  var(--dsn-text-font-size-md) * var(--dsn-text-line-height-md)
);
```

### Pointer target

`dsn.pointer-target.min-block-size` en `min-inline-size` zijn de minimale maat van elk klikgebied, op basis van WCAG 2.5.5 (Target Size).

### Breedte van content

- `dsn.page.max-inline-size`: maximale breedte van de inhoud in paginacomponenten
- `dsn.text.max-inline-size`: maximale regellengte voor leesbare lopende tekst

### Breedte van formuliercontrols

`dsn.form-control.inline-size.{maat}` geeft een veld een vaste breedte op basis van het verwachte aantal tekens. Zonder vaste maat geldt `dsn.form-control.max-inline-size`. Niet elk formuliercontrol biedt elke breedte: TextArea, EmailInput, PasswordInput, TelephoneInput en SearchInput hebben geen `xs` en `sm`. Welke breedte bij welk veld past, staat in [Patronen voor formulierflows](./07-form-flow-patterns.md#veldbreedte).

### Vaste maten in componenttokens

Een component-token verwijst naar een semantic-token als er een gedeelde maat bestaat. Een vaste maat (`px`, `rem`, `em` of `%`) mag alleen als de maat bij dat ene component hoort, zoals de breedte van een dialoog of de hoogte van een voortgangsbalk. De `$description` bevat dan "Vaste componentmaat", met de reden erachter. `tests/component-token-dimensions.test.ts` laat een vaste maat zonder die markering falen.

Gebruik voor een nieuwe vaste maat `rem`, zodat het component meegroeit met de lettergrootte van de gebruiker. Kies alleen `px` als dat meegroeien niet gewenst is, en zet dat in de `$description`.

---

## Randen

- **Afronding:** `square`, `sm`, `md`, `lg` en `round`. `square` is expliciet geen afronding.
- **Dikte:** `none`, `thin`, `medium` en `thick`. `none` is expliciet geen rand, bijvoorbeeld om de rand van een fieldset weg te halen.

Gebruik `square` en `none` in plaats van een hardcoded `0`, zodat een thema er alsnog van kan afwijken.

---

## Focus

De focusindicator is voor alle componenten gelijk. Hij heeft een dubbele outline: een `outline` als hoofdindicator en een `box-shadow` als inverse outline erachter, zodat de focus op elke achtergrondkleur zichtbaar is.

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

Beide thema's gebruiken een gele achtergrond, in de stijl van GOV.UK. Start heeft een gestippelde outline, Wireframe een doorgetrokken.

---

## Schaduwen

Schaduwen geven diepte aan.

| Token                 | Gebruik                |
| --------------------- | ---------------------- |
| `dsn.box-shadow.none` | Expliciet geen schaduw |
| `dsn.box-shadow.sm`   | Cards en chips         |
| `dsn.box-shadow.md`   | Dropdowns en tooltips  |
| `dsn.box-shadow.lg`   | Modals en dialogs      |

In Start bestaat elke schaduw uit twee slagschaduwlagen (direct en ambient) en een outline-laag met alleen spread (highlight). Tussen de lichte en donkere modus verschillen alleen de kleuren: `dsn.color.shadow.*`. Het Wireframe-thema maakt alle schaduwen bewust `none`.

---

## Z-index

De naam van een token is gelijk aan zijn getal, zodat er ruimte blijft voor tussenliggende niveaus.

| Token             | Gebruikt door                                         |
| ----------------- | ----------------------------------------------------- |
| `dsn.z-index.300` | PageHeader (sticky en auto-hide)                      |
| `dsn.z-index.350` | Popover en PopoverMenu                                |
| `dsn.z-index.400` | Backdrop                                              |
| `dsn.z-index.500` | Nu geen component; bedoeld voor lagen als een dialoog |
| `dsn.z-index.600` | SkipLink, altijd bovenaan                             |

ModalDialog en Drawer hebben geen z-index nodig: ze openen met `showModal()`, en de browser zet ze dan boven alle andere inhoud.

---

## Beweging

- **Duur:** `instant`, `fast`, `normal`, `slow` en `slower`. Gebruik `normal` voor hover en andere kleine toestandswisselingen.
- **Easing:** `default`, `enter` (iets verschijnt), `exit` (iets verdwijnt), `move` (iets verplaatst) en `linear`.

```css
.component {
  transition: background-color var(--dsn-transition-duration-normal)
    var(--dsn-transition-easing-default);
}
```

**Reduced motion:** alle duration-tokens worden `0ms` via één centraal `@media (prefers-reduced-motion: reduce)`-blok, dat aan elke volledige CSS-configuratie wordt toegevoegd. Media queries per component zijn dus niet nodig.

---

## Breakpoints

`dsn.breakpoint.sm`, `md`, `lg` en `xl` zijn referentiewaarden. Ze zijn als CSS custom property beschikbaar voor JavaScript, maar **werken niet in CSS `@media`-regels**: browsers lossen custom properties in media queries niet op. Gebruik daar de `em`-waarde direct, en neem die over uit de pagina Design Tokens. Zie [DR-2026-03](./decisions/DR-2026-03-breakpoints-als-reference-only-tokens.md).

---

## Gerelateerde documentatie

- **[Architectuur](./01-architecture.md)**: token-architectuur en het model met drie assen
- **[Componenten](./03-components.md)**: hoe componenten tokens gebruiken
- **[Ontwikkelworkflow](./04-development-workflow.md)**: tokens toevoegen en bijwerken
