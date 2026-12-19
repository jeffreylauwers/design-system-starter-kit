# DR-2026-22: Headings in componenten zijn een eigen element met eigen tokens

**ID:** DR-2026-22
**Datum:** December 2026
**Status:** Accepted
**Auteurs:** Jeffrey Lauwers

---

## Context

Veel componenten hebben een kop: Card, ModalDialog, Drawer, Popover, Alert, Note en TableOfContents. In de kit stonden daarvoor twee patronen naast elkaar.

| Patroon                       | Componenten                        | Markup                                                                       |
| ----------------------------- | ---------------------------------- | ---------------------------------------------------------------------------- |
| A: klassen van Heading erbij  | Alert, Note, TableOfContents       | `<h2 class="dsn-heading dsn-heading--heading-3 dsn-alert__heading">`         |
| B: eigen klasse, eigen tokens | Card, ModalDialog, Drawer, Popover | `<h2 class="dsn-modal-dialog-heading">`, tokens `dsn.modal-dialog.heading.*` |

Binnen patroon B liep ook de naamgeving uiteen. Card heeft sinds DR-2026-11 het element `dsn-card__heading`; ModalDialog, Drawer en Popover hadden een los block (`dsn-modal-dialog-heading`, `dsn-drawer-heading`, `dsn-popover-heading`).

Patroon A gaf drie problemen:

1. **Kleuren uit de omgeving lekten naar binnen.** Hero en PageFooter zetten in een donkere variant `--dsn-heading-level-1-color` t/m `-level-6-color` om naar een lichte kleur, zodat de koppen in de lopende tekst leesbaar blijven (regel 8 in CLAUDE.md). Een Alert of Note in zo'n container heeft een eigen, lichte achtergrond, maar zijn kop gebruikte `--dsn-heading-level-3-color` en werd dus ook licht: lichte tekst op een lichte achtergrond.
2. **Bronvolgorde besliste.** `.dsn-heading--heading-3` zet `margin-block-end`, `.dsn-alert__heading` zette die terug op `0`. Beide hebben specificiteit (0,1,0), dus de volgorde waarin de CSS laadt bepaalt de uitkomst. Dat is precies wat `cascade-independence.test.ts` en de sectie "Een ander component overschrijven op gelijke specificiteit" in `docs/06-css-naming-conventions.md` willen voorkomen.
3. **Een wijziging in de kopschaal raakte componenten.** Wie `heading-3` groter maakt voor artikelpagina's, maakte ook de koppen van alle Alerts en Notes groter.

Het onderliggende punt: het niveau van een kop (`h2`, `h3`) hangt af van waar het component op de pagina staat, het uiterlijk niet. De schaal `heading-1` t/m `heading-6` is bedoeld voor de opbouw van lopende tekst. Een kop in een component is een onderdeel van de interface.

---

## Opties overwogen

### Optie 1: Alles naar patroon A

Elke kop in een component krijgt `dsn-heading dsn-heading--heading-N` en een element-klasse voor de layout.

**Voordeel:** Eén bron voor typografie, geen extra tokens.
**Nadeel:** Alle drie de problemen hierboven, voor nog meer componenten. ModalDialog, Drawer en Popover hebben bovendien `tabindex="-1"` en een eigen focusstijl op de kop (DR-2026-12); die zouden dan naast de regels van Heading moeten bestaan.

### Optie 2: Patroon A, met zwaardere selectors

Zoals optie 1, maar de component-klasse wint met een zwaardere selector (`.dsn-heading.dsn-alert__heading`), en de component zet de kleur zelf.

**Voordeel:** Lost de bronvolgorde op.
**Nadeel:** Het component moet elke eigenschap van Heading die het niet wil terugzetten, ook eigenschappen die Heading later krijgt. De koppeling met de kopschaal blijft.

### Optie 3: Eigen element met eigen tokens, verwijzend naar de gedeelde heading-tokens (gekozen)

De kop is een element `dsn-{component}__heading`. Het component heeft tokens `dsn.{component}.heading.*` die verwijzen naar `dsn.heading.font-family`, `font-weight` en `color`, en naar de tekstschaal (`dsn.text.font-size.*`, `line-height.*`).

**Voordeel:** Lettertype, gewicht en kleur blijven gelijk aan de gewone koppen, via de tokens. De grootte kiest het component zelf. Overrides voor een donkere container raken de kop niet, en er zijn geen twee component-klassen op één element. Grote design systems doen het ook zo: Bootstrap heeft `.card-title` en `.modal-title`, GOV.UK `govuk-notification-banner__title` en `govuk-summary-card__title`.
**Nadeel:** Vijf tokens per component met een kop. Bij een theme dat de koppen in componenten anders wil dan de koppen in de tekst is dat juist de bedoeling.

---

## Beslissing

**Een kop die bij een component hoort, is een element van dat component: `dsn-{component}__heading`, met tokens `dsn.{component}.heading.*`. Hij draagt geen `dsn-heading`-klassen. Het niveau bepaalt alleen het HTML-element.**

### 1. Tokens verwijzen naar gedeelde tokens, niet naar een kopniveau

`font-family`, `font-weight` en `color` verwijzen naar `{dsn.heading.*}`. `font-size` en `line-height` verwijzen naar de tekstschaal, niet naar `{dsn.heading.level-3.*}`: een wijziging in de kopschaal mag het component niet raken. Bij de overstap zijn de waarden gelijk gekozen aan wat het component tot nu toe toonde, dus er verandert niets zichtbaar.

| Component                 | Tokens                                                        | Grootte                      |
| ------------------------- | ------------------------------------------------------------- | ---------------------------- |
| Alert, Note               | `dsn.alert.heading.*`, `dsn.note.heading.*` (nieuw)           | `xl`, gelijk aan `heading-3` |
| TableOfContents           | `dsn.table-of-contents.heading.*`, `.plain.heading.*` (nieuw) | `xl`, in `plain` `md`        |
| Card, ModalDialog, Drawer | bestonden al                                                  | `lg`                         |
| Popover                   | bestond al                                                    | `md`                         |

### 2. Een element, geen los block

`dsn-modal-dialog-heading`, `dsn-drawer-heading` en `dsn-popover-heading` worden `dsn-modal-dialog__heading`, `dsn-drawer__heading` en `dsn-popover__heading`, zoals Card in DR-2026-11. De oude namen zijn uitgefaseerd in 7.2.0 en verdwijnen in 8.0.0 (DR-2026-20); `pnpm codemod v8/heading-elements` hernoemt ze (DR-2026-21). De React-componenten `ModalDialogHeading`, `DrawerHeading` en `PopoverHeading` houden hun naam en zetten de nieuwe klasse.

### 3. Oude markup van Alert, Note en TableOfContents blijft werken

In de HTML/CSS-laag mag `dsn-heading dsn-heading--heading-3` op `dsn-alert__heading` blijven staan: er verdwijnt geen klasse. Er staan dan wel weer twee component-klassen met dezelfde eigenschappen op één element, dus de volgorde waarin de CSS laadt beslist: laadt `heading.css` als laatste, dan volgt de kop de kopschaal en de kleur van een donkere container. De docs en de changelog raden aan de klassen weg te halen. React rendert de nieuwe markup zelf.

### 4. Wanneer wél `dsn-heading`

Een kop in lopende tekst, ook in een container zonder eigen typografie (Container, BreakoutSection, Hero), is gewoon een Heading. HeadingGroup is zelf een kop en draagt `dsn-heading`.

### 5. Figma volgt dezelfde regel

De kop van Alert, Note en TableOfContents is in Figma geen instance van Heading meer, maar een tekstlaag die gebonden is aan de variables `alert/heading/*`, `note/heading/*` en `table-of-contents/heading/*`. Op de set staat een tekstproperty: `heading` bij Alert en TableOfContents, `headingText` bij Note, omdat `heading` daar al de naam van de variant-as is.

---

## Impact

| Wat                                          | Waar                                                                             |
| -------------------------------------------- | -------------------------------------------------------------------------------- |
| Nieuwe tokens                                | `design-tokens/src/tokens/components/{alert,note,table-of-contents}.json`        |
| Kop als element, oude namen als alias        | `components-html/src/{alert,note,table-of-contents,modal-dialog,drawer,popover}` |
| React zonder `Heading` in Alert, Note en TOC | `components-react/src/{Alert,Note,TableOfContents}`                              |
| Figma-matrices en manifest-bindingen         | `figma-sync/src/matrices`, `*.manifest.json`                                     |
| Codemod                                      | `packages/codemods/src/transforms/v8-heading-elements.ts`                        |
| De regel                                     | `docs/06-css-naming-conventions.md`, "Headings in een component"                 |

---

## Gevolgen

- Een nieuw component met een kop krijgt een element `__heading` en vijf tokens. Regel 12 in CLAUDE.md legt dat vast.
- Een kop in een component verandert niet mee als iemand de kopschaal aanpast. Wil een theme dat wel, dan past het de verwijzing in de component-token aan.
- Een container met een donkere achtergrond hoeft alleen de koppen in de tekst om te zetten. Componenten met een eigen achtergrond regelen hun eigen kleur.
- De Figma-library moet opnieuw worden opgebouwd: Alert en Note hebben geen Heading-instance meer, en hun tekstproperty heeft een andere naam.

---

## Gerelateerde records

- [DR-2026-11](DR-2026-11-card-secties-en-dom-volgorde.md): Card kreeg al `dsn-card__heading` als element in plaats van een los block
- [DR-2026-12](DR-2026-12-dialogs-focus-bij-openen-op-de-heading.md): de focus bij openen op de kop van ModalDialog, Drawer en Popover
- [DR-2026-20](DR-2026-20-uitfaseren-in-een-minor-verwijderen-in-een-major.md): uitfaseren in een minor, verwijderen in een major
- [DR-2026-21](DR-2026-21-codemods-voor-mechanische-hernoemingen.md): de codemod voor de hernoemde klassen
