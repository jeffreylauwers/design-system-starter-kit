# DR-2026-19: Popover en PopoverMenu plaatsen zich met CSS Anchor Positioning, met JavaScript als terugval

**ID:** DR-2026-19
**Datum:** December 2026
**Status:** Accepted
**Auteurs:** Jeffrey Lauwers

---

## Context

Popover en PopoverMenu openen met de HTML Popover API (`popover="auto"`). Een open popover staat in de top layer, en daar bepaalt de UA-stylesheet zijn plek: `position: fixed; inset: 0; margin: auto`. Iets moet hem bij zijn trigger zetten.

**De React-laag deed dat met JavaScript.** `positionPopover()` in `packages/components-react/src/utils/popover.ts` meet de trigger met `getBoundingClientRect()`, rekent `top` en `left` uit (RTL-bewust, binnen het viewport met 8px marge) en zet ze inline. Dat gebeurt één keer, bij openen. Scrolt de pagina daarna, dan blijft de popover op zijn plek in het viewport staan en raakt hij los van de trigger. Bij de bouw van de Popover (PR #156) is CSS Anchor Positioning bewust overgeslagen: alleen Chrome ondersteunde het.

**De HTML/CSS-laag deed het niet.** De `dsn-popover--placement-*`-modifiers werkten alleen binnen `.dsn-popover-wrapper`, voor een paneel zonder `popover`-attribuut dat absoluut aan de wrapper hing. Met het attribuut ging het mis. Gemeten op `main` in Chrome 158, met de HTML uit de docs: zonder wrapper stond de popover linksboven in beeld (onze `margin: 0` heft de centrering van de UA-stylesheet op); met de wrapper won de `position: absolute` van de modifier van de `position: fixed` op `:popover-open`, en kwam de popover op y=818 in een viewport van 813px, net onder beeld. De docs zeiden dat hij gecentreerd stond. Gezien bij het testen van #416 (PR #424), opgepakt in #425.

**Wat er nu is.** Volgens MDN browser-compat-data (8.1.11) zitten de onderdelen in alle drie de engines:

| Onderdeel                                              | Chrome | Safari | Firefox |
| ------------------------------------------------------ | ------ | ------ | ------- |
| `position-area`                                        | 129    | 26     | 147     |
| `position-try-fallbacks` (`flip-block`, `flip-inline`) | 128    | 26     | 147     |
| Impliciet anker via `popovertarget`                    | 133    | 26     | 147     |
| `showPopover({ source })`                              | 137    | 26     | 144     |
| Impliciet anker via `source`                           | 133    | 26     | 147     |

---

## Gemeten

Een testpagina opent per geval een popover via `popovertarget` (of `showPopover({ source })`) en vergelijkt de positie met die van de trigger: welke kant, welke rand lijnt uit, de afstand, en of hij binnen beeld staat. Per component 18 gevallen: vier plaatsingen in LTR en RTL, zes randgevallen voor omklappen, en `source` in LTR en RTL.

| Browser     | Resultaat                                                                                                                                                                                                                                      |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chrome 158  | 36 van 36 goed, op een LTR- en op een RTL-pagina, ook met een RTL-blok op een LTR-pagina en andersom. Op 500px breed klapt `bottom` om naar de eindrand; `end`/`start` passen nergens en blijven binnen beeld, over de trigger heen.           |
| Firefox 161 | Goed zolang de schrijfrichting van de popover gelijk is aan die van `<html>`: alle LTR-gevallen op een LTR-pagina, alle RTL-gevallen op een RTL-pagina. Bij een afwijkende richting staat de popover aan de verkeerde kant, soms buiten beeld. |
| Safari 27.2 | Alle gevallen goed, op een LTR- en op een RTL-pagina, ook met een RTL-blok op een LTR-pagina en andersom.                                                                                                                                      |

**Het probleem in Firefox** zit niet in de keuze van de waarden. Gemeten met een RTL-popover op een LTR-pagina: `self-block-end span-self-inline-end`, `bottom span-left` (fysiek, gekozen met `:dir(rtl)`), en elk van die met een expliciete `justify-self` geven allemaal dezelfde verkeerde positie. Het vak klopt, de uitlijning erin niet. Er is geen CSS-variant gevonden die het omzeilt.

---

## Opties overwogen

### Optie 1: JavaScript houden

Alleen de HTML/CSS-laag krijgt Anchor Positioning; de React-laag blijft bij `positionPopover()`.

**Voordeel:** De React-laag werkt in elke browser hetzelfde, ook bij gemengde schrijfrichting in Firefox.
**Nadeel:** Twee manieren van plaatsen voor hetzelfde component. De React-popover schuift niet mee bij scrollen en klapt niet om, alleen klemmen tegen de rand.

### Optie 2: Alleen Anchor Positioning

`positionPopover()` verdwijnt. In een browser zonder ondersteuning staat de popover midden in beeld.

**Voordeel:** Eén manier van plaatsen, minder code.
**Nadeel:** Safari vóór 26 en Firefox vóór 147 krijgen een popover los van zijn trigger. Dat zijn onder meer iPhones die niet naar iOS 26 kunnen, en die blijven nog jaren in gebruik.

### Optie 3: Anchor Positioning, met JavaScript als terugval (gekozen)

De CSS plaatst. De React-laag opent met `showPopover({ source: trigger })` als de browser dat kan, en valt anders terug op `positionPopover()`.

**Voordeel:** Waar het kan, schuift de popover mee bij scrollen en klapt hij om; dezelfde CSS doet dat ook zonder React. Oudere browsers houden een popover bij de trigger.
**Nadeel:** Twee codepaden in `usePopover`. Firefox zet de React-popover bij gemengde schrijfrichting verkeerd neer, waar `positionPopover()` het goed deed.

---

## Beslissing

**De plaatsing bij de trigger doet CSS Anchor Positioning, in beide lagen. De React-laag valt terug op de JavaScript-plaatsing in browsers die het niet kunnen.**

```css
@supports (position-area: self-block-end span-self-inline-end) {
  .dsn-popover[popover] {
    position-area: self-block-end span-self-inline-end;
    position-try-fallbacks:
      flip-block,
      flip-inline,
      flip-block flip-inline;
    margin-block-start: var(--dsn-space-block-sm);
  }
  /* --placement-top, -end en -start: ander vak, marge aan de kant van de trigger */
}
```

Daarbij horen deze deelbesluiten.

### 1. `self-*`-waarden, niet de gewone logische

`block-end` en `inline-end` volgen de schrijfrichting van het containing block. Voor een popover in de top layer is dat altijd de richting van `<html>`. Een RTL-blok op een LTR-pagina zou dan niet spiegelen; in Chrome gemeten, en zo staat het ook in de spec. `self-block-end` en `span-self-inline-end` volgen de popover zelf. In Chrome en Safari werkt dat in elke combinatie; in Firefox niet bij gemengde richting, maar daar werkt geen enkele variant.

### 2. Omklappen met `flip-block`, `flip-inline` en beide

In die volgorde: eerst de andere kant van de trigger, dan de andere uitlijning, dan beide. Bij het omklappen wisselt de browser de marge mee, dus de afstand tot de trigger blijft kloppen. Past geen van de vier, dan blijft de popover binnen het viewport en mag hij over de trigger heen vallen.

### 3. De afstand is een marge

`--dsn-space-block-sm` of `--dsn-space-inline-sm`, aan de kant van de trigger, dezelfde tokens die de wrapper gebruikte. Geen nieuwe componenttoken: de JS-terugval gebruikt 4px, en dat is de waarde van die tokens op een smal scherm.

### 4. Alleen op `[popover]`

De regels staan op `.dsn-popover[popover]` en `.dsn-popover-menu[popover]`. Een paneel zonder dat attribuut heeft geen trigger als anker.

### 5. Zonder ondersteuning: midden in beeld

Binnen `@supports not (...)` krijgt een open popover `margin: auto` terug, de centrering van de UA-stylesheet. Voor de HTML/CSS-laag in een oude browser is dat de terugval. De React-laag zet daar inline `top` en `left`, en dan worden die automatische marges 0.

### 6. React detecteert `source`, niet alleen `position-area`

De React-laag kiest het CSS-pad alleen als `CSS.supports('position-area', ...)` waar is én `showPopover()` de optie `source` kent. Chrome 129 tot en met 136 kent wel `position-area`, maar niet `source`; zonder die tweede controle zou de popover daar zonder anker openen, linksboven in beeld. `source` is niet met CSS te testen. De browser leest de opties van `showPopover()` wel vóórdat hij controleert of het element een popover is, dus een getter op `source`, aangeroepen op een los `<div>`, laat zien of hij de optie kent. De aanroep gooit daarna een fout, en er opent niets.

De JS-terugval zet daarnaast inline `margin: 0` en `position-area: none`, zodat de marge uit de CSS niet bij de eigen afstand van 4px optelt.

### 7. React gebruikt nog steeds geen `popovertarget`

`isOpen` blijft de bron van de open-staat. `showPopover({ source: trigger })` maakt de trigger tot anker zonder de browser de open-staat te laten beheren.

### 8. De wrappers zijn verouderd

`dsn-popover-wrapper` en `dsn-popover-menu-wrapper` hebben voor een popover met het attribuut geen functie meer. Hun CSS blijft, alleen nog voor een paneel zonder `popover`-attribuut (`:not([popover])`), zodat ze een popover met het attribuut niet meer uit beeld duwen. Voorbeelden, docs en Figma-matrices gebruiken ze niet meer. Ze verdwijnen in de volgende major.

---

## Impact

| Dimensie                                     | Voor (JS)                       | Na (Anchor Positioning)                                 |
| -------------------------------------------- | ------------------------------- | ------------------------------------------------------- |
| HTML/CSS-laag bij de trigger                 | nee (linksboven of onder beeld) | ja, zonder JavaScript                                   |
| Schuift mee bij scrollen                     | nee                             | ja                                                      |
| Te weinig ruimte                             | klemmen tegen de rand           | omklappen, anders binnen het viewport                   |
| RTL-blok op een LTR-pagina                   | goed                            | goed in Chrome en Safari; verkeerd in Firefox 161       |
| Oudere browsers (Safari < 26, Firefox < 147) | goed                            | React: JS-terugval; HTML/CSS: midden in beeld           |
| Figma-sets Popover en PopoverMenu            | -                               | gelijk (gemeten: gegenereerde JSON identiek aan `main`) |

---

## Gevolgen

**Wat makkelijker wordt:**

- Een popover uit de HTML/CSS-laag staat zonder JavaScript bij zijn trigger, met dezelfde `placement`-modifiers als in React.
- In React blijft de popover bij de trigger als de pagina scrolt.

**Wat moeilijker wordt:**

- `usePopover` heeft twee paden. Een wijziging in de plaatsing moet in de CSS én in `positionPopover()`.
- Wie een popover zelf met JavaScript opent, moet `showPopover({ source: trigger })` gebruiken; zonder `source` staat hij linksboven.

**Nieuwe verplichtingen voor contributors:**

- Test een wijziging in de plaatsing in Chrome, Safari en Firefox, ook met een RTL-blok op een LTR-pagina. jsdom kent Anchor Positioning niet; de unit-tests dekken alleen welk pad `usePopover` kiest.
- Haal `positionPopover()` pas weg als Safari 26 en Firefox 147 de ondergrens zijn die we ondersteunen.

---

## Supersedes / superseded by

Herzie dit record wanneer Firefox de uitlijning bij gemengde schrijfrichting oplost (dan vervalt het bekende probleem in de docs), of wanneer de JS-terugval weg kan (zie hierboven).

---

## Gerelateerde records

- [DR-2026-02](DR-2026-02-twee-lagenpatroon-html-css-plus-react.md): HTML/CSS als bron van waarheid; de plaatsing zit nu in die laag
- [DR-2026-12](DR-2026-12-dialogs-focus-bij-openen-op-de-heading.md): focus bij openen, ook in `usePopover`
- Issue #425, en #416 / PR #424 waar het probleem werd gezien
- CSS Anchor Positioning: https://drafts.csswg.org/css-anchor-position-1/
