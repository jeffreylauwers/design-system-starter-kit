# CodeBlock

Een blok met een of meer regels code, in een lettertype met vaste tekenbreedte.

## Doel

CodeBlock toont code die iemand leest of overneemt, zoals een installatiecommando of een stukje configuratie. Witruimte en regeleinden blijven zoals ze zijn ingevoerd, dus inspringing en uitlijning blijven kloppen. Een regel die te lang is, breekt niet af: het blok scrollt horizontaal.

<!-- VOORBEELD -->

## Wel gebruiken als...

- Je een commando wilt tonen dat de gebruiker overneemt, zoals `pnpm add ...`.
- Je meerdere regels code of configuratie wilt tonen waarin de inspringing betekenis heeft.
- Je een voorbeeld van invoer of uitvoer wilt tonen waarin tekens moeten uitlijnen.

## Niet gebruiken als...

- Het om een los woord of een kort stukje code in een zin gaat: gebruik dan `<code>` binnen een [Paragraph](?path=/docs/components-paragraph--docs).
- Het om gewone tekst gaat die toevallig lang is: gebruik dan [Paragraph](?path=/docs/components-paragraph--docs).

## Goed gebruik

### Code zoals hij is

Zet de code letterlijk in het blok, met de regeleinden en de inspringing zoals ze moeten worden overgenomen. In React geef je de code mee als één string, bijvoorbeeld een template literal: ``<CodeBlock>{`regel 1\nregel 2`}</CodeBlock>``. De `<code>` binnenin maakt het component zelf.

In HTML staat de code direct na `<code>` en sluit `</code></pre>` direct na de laatste regel. Elke spatie en elk regeleinde binnen `<pre>` komt in beeld, ook een witregel aan het begin of eind.

### Scrollen en een naam

Past de langste regel niet in het blok, dan scrollt het blok horizontaal. Om dat ook met het toetsenbord te kunnen, moet het blok focus kunnen krijgen en een naam hebben:

- **React:** geef `aria-labelledby` (of `aria-label`) mee. Het component zet dan zelf `tabIndex={0}` en `role="region"`. Zonder naam blijft het een gewoon `<pre>`, zonder extra tabstop.
- **HTML:** zet `tabindex="0"`, `role="region"` en `aria-labelledby` zelf op de `<pre>`.

Kan de code breder worden dan het blok, bijvoorbeeld omdat hij uit gegevens komt of het scherm smal is, geef het blok dan een naam. Een korte code die altijd past, heeft geen naam nodig.

Verwijs met `aria-labelledby` bij voorkeur naar een tekst die al zichtbaar boven het blok staat, zoals een kop of de alinea die de code inleidt.

### Altijd van links naar rechts

Code loopt altijd van links naar rechts, ook op een pagina in een taal die van rechts naar links loopt. Het React-component zet daarom standaard `dir="ltr"`; zet dat in HTML zelf op de `<pre>`.

## Design tokens

<!-- tokens: code-block -->

## Toegankelijkheid

- `<pre>` met daarin `<code>`: schermlezers lezen de code als tekst. De code zelf heeft geen eigen ARIA-rol nodig.
- Een blok dat horizontaal scrollt, moet met het toetsenbord te scrollen zijn (WCAG 2.1.1). Daarvoor krijgt het `tabindex="0"`, een zichtbare focusindicator en een naam via `role="region"` met `aria-labelledby`.
- `dir="ltr"` houdt de volgorde van de tekens goed op een pagina die van rechts naar links loopt.
- De tekst haalt een contrast van 4,5:1 op de achtergrond van het blok, in light en dark mode.
