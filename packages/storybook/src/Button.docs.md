# Button

Een interactief besturingselement dat een actie triggert wanneer het wordt geactiveerd.

## Doel

De Button component biedt een consistente, toegankelijke manier om acties te triggeren binnen de interface. Hij ondersteunt meerdere visuele varianten om hiërarchie en intentie uit te drukken, drie formaten voor verschillende contexten, en optionele iconen voor extra visuele ondersteuning. In de maten `default` en `large` is de button minimaal 48×48px (WCAG 2.5.5), en hij biedt volledige keyboard- en screenreader-ondersteuning.

<!-- VOORBEELD -->

## Wel gebruiken als...

- De gebruiker een actie moet uitvoeren, zoals opslaan, verwijderen of navigeren naar een volgende stap.
- Je visuele hiërarchie wilt aanbrengen tussen primaire (`strong`), secundaire (`default`), en tertiaire (`subtle`) acties.
- Je sentiment wilt communiceren, zoals een destructieve actie (`strong-negative`) of een bevestiging (`strong-positive`).
- Een icoon de betekenis van de actie kan verduidelijken (bijv. een prullenbak-icoon bij "Verwijderen").

## Niet gebruiken als...

- De gebruiker naar een andere pagina of URL gaat en het eruit moet zien als een knop: gebruik dan [ButtonLink](?path=/docs/components-buttonlink--docs).
- De gebruiker naar een andere pagina of URL gaat en een tekstlink volstaat: gebruik dan [Link](?path=/docs/components-link--docs).
- De actie iets op de pagina doet, maar minder nadruk moet krijgen en eruit mag zien als een link: gebruik dan [LinkButton](?path=/docs/components-linkbutton--docs).
- De gebruiker een keuze maakt uit een aantal opties: gebruik dan [RadioGroup](?path=/docs/components-radiogroup--docs).
- De pagina meer dan twee `strong` buttons naast elkaar bevat: dit verzwakt de visuele hiërarchie.

## Goed gebruik

- **Eén primaire actie per context.** Gebruik maximaal één `strong` button per sectie of dialoog. Ondersteunende acties gebruiken `default` of `subtle`.
- **Gebruik duidelijke, actieve labels.** Schrijf labels als werkwoorden: "Opslaan", "Verwijderen", "Volgende". Vermijd vage labels als "OK" of "Klik hier".
- **Gebruik sentiment-varianten bewust.** Reserveer `strong-negative` voor destructieve acties (verwijderen, annuleren) en `strong-positive` voor bevestigende acties (goedkeuren, voltooien).
- **Iconen verduidelijken, niet versieren.** Voeg alleen een icoon toe als het de betekenis van de actie versterkt. Gebruik `iconStart` voor acties (bijv. prullenbak + "Verwijderen") en `iconEnd` voor richtingen (bijv. "Volgende" + pijl).
- **Icon-only buttons vereisen een toegankelijke tekstlabel.** Geef de tekst mee als `children`: de button verbergt dit visueel via `dsn-button__label`, maar schermlezers lezen het voor. Gebruik `iconStart` of `iconEnd` voor het icoon. Gebruik geen `aria-label` op de button: dit wordt niet vertaald door browser-vertaaltools.
- **Gebruik `loading` voor asynchrone acties.** Toon de loading state wanneer de actie tijd kost (bijv. formulier versturen). De button wordt automatisch `disabled` tijdens loading.
- **Respecteer minimale aanraakdoelen.** Kies standaard de maat `default` of `large`: die zijn minimaal 48×48px (WCAG 2.5.5). De maat `small` is 40px hoog; gebruik hem alleen waar de ruimte echt beperkt is.

## Design tokens

<!-- tokens: button --dsn-focus-background-color --dsn-focus-color --dsn-focus-outline-width --dsn-focus-outline-style --dsn-focus-outline-color --dsn-focus-outline-offset --dsn-focus-inverse-outline-color -->

## Toegankelijkheid

- **De toegankelijke naam komt altijd uit `dsn-button__label`.** De tekst in de `<span class="dsn-button__label">` is de naam die schermlezers voorlezen. Gebruik nooit `aria-label` op de button: browser-vertaaltools vertalen dat attribuut niet, en de naam wijkt dan af van wat er visueel staat of zou moeten staan.
- **Icon-only buttons houden hun label.** `dsn-button--icon-only` (`iconOnly` in React) verbergt het label visueel, maar laat het beschikbaar voor schermlezers. Het icoon zelf krijgt `aria-hidden="true"`, zodat alleen het label wordt voorgelezen. Kies een label dat de actie beschrijft ("Sluiten", "Instellingen"), niet het icoon ("Kruisje").
- **Geef herhaalde acties context mee.** Staat dezelfde icon-only button in elke rij van een tabel of lijst, zet dan binnen het label een `<span class="dsn-visually-hidden">` met de rij-context, bijvoorbeeld "Toon acties" plus "voor product: Laptop Pro". Ziende gebruikers halen die context uit de rij; schermlezergebruikers horen zo welke rij de knop bedient, ook als ze de knoppen los opvragen.
- **Disabled gebruikt het native `disabled` attribuut.** De button valt daarmee uit de tab-volgorde, reageert niet op klik of toetsenbord, en schermlezers melden hem als niet beschikbaar. Omdat een disabled button niet focusbaar is, ontdekken toetsenbordgebruikers hem soms niet: leg daarom in de tekst eromheen uit waarom een actie nog niet kan, of laat de button actief en toon een foutmelding na activeren.
- **Loading is ook disabled.** Met `loading` is de button `disabled` en krijgt hij `aria-busy="true"`. Het label blijft staan, zodat de naam van de button niet verandert terwijl de actie loopt.
- **Gebruik het juiste `type`.** De React-component gebruikt standaard `type="button"`. Zet `type="submit"` alleen op de knop die een formulier verstuurt.
- **Toetsenbord en focus.** De button is bereikbaar met Tab en te activeren met Enter en Spatie. De focus state heeft een duidelijke outline met een tweede, inverse rand, zodat hij op elke achtergrond zichtbaar is.
- **Aanraakdoel.** In de maten `default` en `large` is de button minimaal 48×48px (WCAG 2.5.5), ook in de icon-only variant. De maat `small` is minimaal 40px hoog en 48px breed: dat haalt WCAG 2.5.8 (24×24px), maar niet 2.5.5. Gebruik `small` daarom alleen waar de ruimte echt beperkt is.
