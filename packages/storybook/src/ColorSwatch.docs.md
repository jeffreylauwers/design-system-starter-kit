# ColorSwatch

Eén kleur met zijn naam, zijn waarde en eventueel het contrast met een eis; of, compact, alleen het kleurvlak.

## Doel

ColorSwatch toont een kleur zo dat je hem ziet, leest en kunt gebruiken. De gewone swatch is een knop met het kleurvlak, de naam en de waarde, en eventueel het contrast en een opmerking. Wat activeren doet, bepaal je zelf, meestal de waarde kopiëren. Of het contrast de eis haalt, staat er met een icoon en een getal, nooit alleen met kleur.

De compacte vorm is alleen het kleurvlak. Hij is geen knop en is decoratief: je zet hem naast een tekst of knop die de kleur al noemt, zodat je de kleur ook ziet.

<!-- VOORBEELD -->

## Wel gebruiken als...

- Je een kleur uit een palet wilt tonen met zijn naam en waarde.
- De gebruiker de waarde van een kleur kopieert of er een andere actie mee uitvoert.
- Je wilt laten zien of een kleur een contrasteis haalt.
- Je een kleur naast een knop of tekst wilt laten zien die de kleur noemt: gebruik dan de compacte vorm.

## Niet gebruiken als...

- De gebruiker een kleur moet invoeren: gebruik dan [ColorInput](?path=/docs/components-colorinput--docs).
- Je een status wilt tonen: gebruik dan [StatusBadge](?path=/docs/components-statusbadge--docs).
- De kleur zelf informatie draagt die nergens anders staat: zet die informatie dan in tekst, en gebruik de compacte vorm hooguit als aanvulling.

## Goed gebruik

### De swatch als knop

De gewone swatch is altijd een `<button>`. Geef `onClick` mee voor wat activeren doet, en `actionLabel` als dat iets anders is dan kopiëren: het komt aan het eind van de toegankelijke naam ("color-default: #2f3a8c, kopieer").

Meld zelf dat er iets gebeurd is, bijvoorbeeld "Gekopieerd", met een live region. De swatch doet dat niet.

### Contrast

Geef `contrast` mee als `{ ratio, required, apca? }`: de verhouding met de achtergrond, de eis (4,5 voor tekst, 3 voor randen en iconen) en eventueel de APCA-waarde. Gehaald krijgt een vinkje, niet gehaald een waarschuwingsdriehoek en een vette letter. De getallen staan in Nederlandse notatie, met een komma.

### Opmerking

Met `note` zet je een korte opmerking onder de waarde, bijvoorbeeld dat een kleur gelijk is aan een andere of een fallback is. Houd hem kort: de opmerking komt ook in de toegankelijke naam.

### De compacte vorm

`compact` toont alleen het kleurvlak. Hij is geen knop en krijgt geen focus. `name`, `value`, `contrast`, `note` en `actionLabel` doen dan niets.

Het vlak is vierkant en even hoog als een Button van dezelfde grootte, zodat ze naast elkaar op één lijn staan. Kies met `size` dezelfde grootte als de knop ernaast: `default` (standaard) of `small`. Zonder `compact` doet `size` niets.

Omdat het vlak `aria-hidden="true"` is, moet de kleur in de tekst ernaast staan, zoals in "Gebruik #2f3a8c". Wil je dat de gebruiker op de kleur zelf klikt, gebruik dan de gewone swatch.

In HTML is de compacte vorm een `<span class="dsn-color-swatch dsn-color-swatch--compact" aria-hidden="true">` zonder inhoud; voor de kleine maat komt `dsn-color-swatch--size-small` erbij.

### De kleur

De kleur komt binnen via `--dsn-color-swatch-color` op het element; in React via de prop `color`. Dat is data, geen stijlkeuze, en dus geen token. Elke CSS-kleur werkt: hex, `rgb()`, `oklch()`.

## Design tokens

<!-- tokens: color-swatch --dsn-focus-outline-width --dsn-focus-outline-style --dsn-focus-outline-color --dsn-focus-outline-offset --dsn-focus-inverse-outline-color -->

## Toegankelijkheid

- De gewone swatch is een `<button type="button">`. De toegankelijke naam is één zin in een visueel verborgen span: naam, waarde, contrast, opmerking en actie. Zo hangt hij niet af van hoe een browser losse tekstdelen aan elkaar plakt, en bevat hij de zichtbare tekst (WCAG 2.5.3).
- De zichtbare onderdelen zijn `aria-hidden`, zodat ze niet dubbel worden voorgelezen.
- Gehaald of niet gehaald staat er met een icoon en een getal, nooit alleen met kleur (WCAG 1.4.1).
- Het kleurvlak houdt zijn kleur in forced colors (`forced-color-adjust: none`), ook in de compacte vorm. De rand om het vlak haalt 3:1, zodat een kleur die op de achtergrond lijkt toch zichtbaar begrensd is.
- De gewone swatch is minimaal een klikdoel breed, en het kleurvlak een klikdoel hoog (WCAG 2.5.8).
- De compacte vorm is decoratief (`aria-hidden="true"`) en krijgt geen focus. De tekst ernaast noemt de kleur.
- Er is geen hover-stijl: de swatch werkt op touch hetzelfde als met een muis.
