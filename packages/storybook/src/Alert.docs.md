# Alert

Belangrijk bericht dat de gebruiker informeert over de huidige activiteit of toestand.

## Doel

De Alert component toont een prominent bericht op de pagina: bij een succesvolle actie, een foutmelding, een waarschuwing of een informatief bericht. Vier varianten: **info**, **positive**, **negative** en **warning**: geven elk een eigen signaalkleur, linkerborder en achtergrond. Een decoratief icoon versterkt de status visueel; een visueel verborgen variant-label vóór de heading maakt de variant ook voor screenreadergebruikers expliciet.

<!-- VOORBEELD -->

## Wel gebruiken als...

- Je de gebruiker feedback wilt geven na een actie (formulier ingediend, fout, sessiewaarschuwing).
- Je een paginabreed bericht wilt tonen dat de aandacht vraagt maar geen interactie vereist.
- Je validatiefouten bovenaan een formulier wilt samenvatten (negative variant met lijst).
- Je contextuele informatie wilt geven die relevant is voor de huidige stap of pagina.

## Niet gebruiken als...

- De informatie één regel tekst is zonder heading: gebruik een **StatusBadge** of **FormFieldStatus**.
- Het bericht interactief is (bijv. een link of knop vereist): gebruik een **Alert** met `children` die een link bevatten, of een **Button** als de actie centraal staat.
- Je een klein inline statuslabel wilt: gebruik een **StatusBadge**.
- Het bericht tijdelijk is en na enkele seconden verdwijnt: gebruik een toast/snackbar patroon (nog niet beschikbaar).
- De content redactioneel of contextgevend is zonder dat het systeem een toestand meldt: gebruik een **Note**.

## Goed gebruik

### Variantkeuze

Een Alert communiceert altijd een toestand die het systeem heeft vastgesteld. Elke variant draagt daarmee een expliciet semantisch signaal: iets is gelukt, mislukt, in behandeling of vereist aandacht. Een neutrale variant ontbreekt bewust: als het systeem iets te melden heeft, is er altijd een toon. Zonder toon is er geen reden voor een Alert.

- **Info**: standaard, voor informatieve berichten zonder urgentie (`"Uw aanvraag wordt verwerkt"`).
- **Positive**: succesberichten na een geslaagde actie (`"Uw gegevens zijn opgeslagen"`).
- **Negative**: fout- of validatieberichten (`"Er zijn fouten opgetreden"`).
- **Warning**: waarschuwingen die aandacht vragen maar niet blokkerend zijn (`"Uw sessie verloopt binnenkort"`).

### Icoon

- Gebruik de aanbevolen iconen per variant voor consistentie:
  - **info** → `info-circle`
  - **positive** → `circle-check`
  - **negative** → `exclamation-circle`
  - **warning** → `alert-triangle`
- Het icoon is altijd decoratief (`aria-hidden="true"`): de heading draagt de betekenis.
- Gebruik `iconStart={null}` om het icoon te onderdrukken bij compacte weergave.

### Heading

- De heading is verplicht: het is de primaire informatiedrager.
- Houd de heading beknopt: één zin die de kern van het bericht weergeeft.
- Pas `headingLevel` aan op de documentstructuur (standaard `h2`).
- Het niveau bepaalt alleen het HTML-element. Het uiterlijk komt uit de eigen tokens van Alert (`--dsn-alert-heading-*`), dus de kop ziet er op elk niveau hetzelfde uit, ook in een Hero of PageFooter met een donkere achtergrond.
- Zet in de HTML/CSS-laag alleen `dsn-alert__heading` op de kop, zonder `dsn-heading` en `dsn-heading--heading-3`. Met die klassen hangt het af van de volgorde waarin de CSS laadt of de kop de headings van de pagina volgt, en daarmee hun kleur in een donkere container.

### Variant-label (screenreaders)

- Elke variant krijgt automatisch een visueel verborgen tekst vóór de heading: **info** → `Informatie: `, **positive** → `Succes: `, **negative** → `Foutmelding: `, **warning** → `Let op: `. Screenreadergebruikers krijgen zo dezelfde signaalinformatie die ziende gebruikers uit kleur en icoon halen.
- In de HTML/CSS-laag is dit een `<span class="dsn-visually-hidden">Foutmelding: </span>` als eerste kind van de heading.
- Benoemt de heading de variant zelf al (bijv. `"Foutmelding"`)? Onderdruk het label dan met `variantLabel=""` om een dubbele aankondiging te voorkomen.
- Gebruik `variantLabel` met eigen tekst voor anderstalige interfaces, bijv. `variantLabel="Error: "`. Neem het scheidingsteken en de spatie op in de waarde.

### Content

- Body content (`children`) is optioneel. Gebruik het voor aanvullende uitleg, een opsomming van validatiefouten of een link.
- Bij een lijst met validatiefouten: gebruik een `<ul>` in `children` met één fout per `<li>`.
- Zet geen interactieve elementen in de heading: gebruik `children` voor links of acties.

### Live regions

- `role="alert"` is altijd aanwezig: het is een assertieve live region.
- Gebruik Alert **alleen voor dynamisch toegevoegde berichten** die verschijnen na een gebruikersactie. Bij statische inhoud (al aanwezig bij paginalading) voegt `role="alert"` geen waarde toe.
- Omsluit de Alert met `aria-live="polite"` als je minder urgente meldingen wilt (experimenteel: heeft voorrang op `role="alert"`).

## Design tokens

<!-- tokens: alert -->

## Toegankelijkheid

- `role="alert"` maakt de component een assertieve live region: screenreaders lezen het voor zodra het in de DOM verschijnt.
- Het icoon heeft altijd `aria-hidden="true"`: de heading is de informatiedrager.
- Een visueel verborgen variant-label vóór de heading-tekst benoemt de variant voor screenreadergebruikers (`Informatie: `, `Succes: `, `Foutmelding: `, `Let op: `). Aanpasbaar of te onderdrukken via de `variantLabel` prop. Er is bewust gekozen voor echte (verborgen) tekst in plaats van een `aria-label` op het icoon: tekst wordt wél meevertaald door vertaaltools, werkt in braille-weergave en blijft beschikbaar wanneer het icoon wordt onderdrukt via `iconStart={null}`.
- Pas `headingLevel` aan op de documenthiërarchie zodat de heading in de juiste nesting valt.
- Alert is niet klikbaar: voor interactieve alertberichten: voeg links of knoppen toe via `children`.
