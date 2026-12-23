# DR-2026-23: Geen webcomponenten: `components-web` wordt uitgefaseerd

**ID:** DR-2026-23
**Datum:** December 2026
**Status:** Accepted
**Auteurs:** Jeffrey Lauwers

---

## Context

Naast HTML/CSS en React heeft de kit een derde laag: `@dsn-starter-kit/components-web`, custom elements met Shadow DOM. Die laag dekt 7 van de 75 componenten: Button, Heading, Icon, Link, OrderedList, Paragraph en UnorderedList. De aanleiding voor dit besluit was de vraag om hem verder aan te vullen.

Er zijn geen teams bekend die het package gebruiken. Het kost wel onderhoud: een eigen build die CSS en iconen genereert, eigen tests, en een controle tegen de manifest.

De laag heeft bovendien problemen die uit de Shadow DOM komen. Gemeten met de gebouwde bundel in Chromium, in een formulier met twee velden en één verzendknop:

| Verzendknop                                                               | Klik verstuurt | Enter in een veld verstuurt |
| ------------------------------------------------------------------------- | -------------- | --------------------------- |
| `<button class="dsn-button">`                                             | ja             | ja                          |
| `<dsn-button type="submit">`                                              | nee            | nee                         |
| Proefversie met `ElementInternals` en `requestSubmit()`, in de Shadow DOM | ja             | nee                         |
| `<button class="dsn-button">` in een custom element zonder Shadow DOM     | ja             | ja                          |

- **Formulieren:** de echte `<button>` zit in de Shadow DOM en hoort daardoor bij geen formulier. Een custom element kan nog geen volwaardige verzendknop zijn; het voorstel daarvoor staat sinds 2019 open ([WICG/webcomponents#814](https://github.com/WICG/webcomponents/issues/814)).
- **Labels en foutmeldingen:** verwijzingen op `id` (`for`, `aria-describedby`) stoppen bij de grens van de Shadow DOM. [Chrome 152](https://developer.chrome.com/release-notes/152) heeft daar Reference Target voor. Of Firefox en Safari het standaard ondersteunen, is niet bevestigd.
- **Lijsten:** de `<li>`'s staan in de pagina, dus `.dsn-ordered-list > li` raakt ze niet. De ruimte tussen de items is 0 in plaats van `--dsn-ordered-list-gap`.

---

## Opties overwogen

### Optie 1: Alle componenten als webcomponent met Shadow DOM

De laag aanvullen tot 75 componenten, volgens het bestaande patroon.

**Voordeel:** Eén tag per component, en de CSS is afgeschermd van die van de pagina.
**Nadeel:** Voor formuliercomponenten moeten verzenden, labels en foutmeldingen worden nagebouwd, en verzenden met Enter lukt dan nog niet. Een derde laag voor elk component, zonder gebruikers.

### Optie 2: Alleen webcomponenten voor gedrag, om gewone HTML heen

Een custom element zonder Shadow DOM staat om de bestaande HTML van een component en voegt alleen gedrag toe. Zonder JavaScript blijft de HTML werken.

**Voordeel:** Formulieren, labels en de CSS van `components-html` werken zoals in gewone HTML. Weinig componenten: de meeste hebben geen JavaScript nodig, en ModalDialog, Popover, PopoverMenu en de modale Drawer werken in recente browsers al zonder eigen JavaScript.
**Nadeel:** Lost een probleem op waar nu geen gebruiker voor is.

### Optie 3: Stoppen met de laag (gekozen)

`components-web` uitfaseren en verwijderen. HTML/CSS en React blijven over.

**Voordeel:** Minder onderhoud, en geen derde route die minder goed werkt dan de eerste. HTML/CSS dekt alle 75 componenten en werkt in elk framework en CMS.
**Nadeel:** Wie zonder React werkt, schrijft het gedrag van een paar componenten zelf.

---

## Beslissing

**De kit levert geen webcomponenten meer. `@dsn-starter-kit/components-web` is uitgefaseerd en verdwijnt in 8.0.0. HTML/CSS is de route voor wie geen React gebruikt.**

De uitfasering volgt [DR-2026-20](DR-2026-20-uitfaseren-in-een-minor-verwijderen-in-een-major.md): aankondigen in een minor en minstens 8 weken later verwijderen. Er zijn geen bekende gebruikers, maar het package staat openbaar op npm, dus onbekende gebruikers zijn niet uit te sluiten.

Tot de verwijdering krijgt het package geen nieuwe componenten.

---

## Impact

| Wat              | Gevolg                                                                                        |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `components-web` | `@deprecated` op alle publieke classes en `define`-functies; de werking verandert niet        |
| Manifest         | Het veld `deprecated` blijft leeg: dat geldt voor een component, niet voor één platform ervan |
| Codemod          | Geen: overstappen vraagt andere markup, geen hernoeming (DR-2026-21)                          |
| Breaking change  | Ja, in 8.0.0                                                                                  |

---

## Gevolgen

- Een nieuw component heeft twee lagen, HTML/CSS en React. Dat was al de regel ([DR-2026-02](DR-2026-02-twee-lagenpatroon-html-css-plus-react.md)).
- Voor deze componenten schrijft een team zonder React het gedrag zelf: RangeInput (schuif en invoerveld gelijk houden), File (uploadstatus voorlezen), Checkbox (`indeterminate`), PageHeader (verbergen bij scrollen, focus op het zoekveld) en de niet-modale Drawer (sluiten met Escape).

---

## Review trigger

Herzie dit besluit in een van deze gevallen:

- **Een team zonder React heeft het gedrag van een component nodig.** Bouw dan alleen dat component, volgens optie 2.
- **Een team moet componenten afschermen van de CSS van een andere site.** Dan is Shadow DOM het juiste middel. Controleer eerst hoe browsers dan omgaan met verzendknoppen en met verwijzingen op `id`.

---

## Gerelateerde records

- [DR-2026-02](DR-2026-02-twee-lagenpatroon-html-css-plus-react.md): HTML/CSS als bron van waarheid, React als wrapper
- [DR-2026-20](DR-2026-20-uitfaseren-in-een-minor-verwijderen-in-een-major.md): het proces voor uitfaseren
