# Changelog

**Versiegeschiedenis van de Design System Starter Kit**

Alle noemenswaardige wijzigingen in dit project staan in dit bestand.

---

## Unreleased

Nog niet gepubliceerde wijzigingen. Schrijf nieuwe changelog-entries hieronder; bij de volgende release wordt deze kop gepromoveerd naar het definitieve versienummer.

### Theme-configurator: ongebruikt bestand verwijderd

`src/types.ts` is weg. Geen enkel bestand importeerde het. Aan de werking van de configurator verandert niets.

### Installatie-uitleg: de design tokens importeer je zelf

De docs zeiden dat `@dsn-starter-kit/core/css` de design tokens bevat. Dat klopt niet: er zit alleen een reset en utility-classes in. Wie de uitleg volgde, kreeg componenten zonder kleur, lettertype en ruimte. [Aan de slag](00-getting-started.md), de introductie in Storybook en de README's noemen nu ook het package `design-tokens` en deze import, als eerste:

```tsx
import '@dsn-starter-kit/design-tokens/css';
import '@dsn-starter-kit/core/css';
import '@dsn-starter-kit/components-react/css';
```

De voorbeelden voor HTML/CSS en Web Components in Aan de slag zijn ook hersteld. Een nieuwe test controleert dat elk voorbeeld de tokens vóór de componenten laadt. Aan de packages zelf verandert niets.

### Verouderde demobestanden uit `components-html` verwijderd

`src/button/button.html` en `src/icon/icon-demo.html` zijn weg. Het waren losse demopagina's die nergens werden gebruikt en niet meer klopten met de CSS. De voorbeelden van Button en Icon staan in Storybook. Aan de componenten zelf verandert niets.

## Version 7.4.0 (December 29, 2026)

Minor release, zonder breaking changes. Nieuw: toon het label van een FormField of de legend van een FormFieldset als heading, voor een pagina met één vraag (`labelHeadingLevel`, `labelHeadingAppearance`, `legendHeadingLevel` en `legendHeadingAppearance`). Uitgefaseerd: het token `--dsn-form-field-label-suffix-margin-inline-start`. Het werkt nog, staat nu op `0` en verdwijnt in 8.0.0, op zijn vroegst 8 weken na deze release (23 februari 2027). Gebruik je de HTML/CSS-laag, zet dan een spatie of regeleinde vóór de suffix van een label, anders plakt hij aan het label vast; React doet dat zelf. De toegankelijke naam is nu "Naam (niet verplicht)", met spatie: pas tests aan die op de volledige naam zoeken. Zichtbaar anders: links, lijsten en koppen zijn leesbaar op een donkere Hero of PageFooter, en de rode lijn van een ongeldige FormFieldset loopt over de volle hoogte. Figma: de componenten lijken meer op de code en gebruiken vaker instances van elkaar. Bij een herimport kunnen aangepaste teksten in geplaatste instances terugvallen, en moeten instances van Table opnieuw; de items hieronder noemen welke. Docs: de documentatie is weer gelijk aan de code, en de introductie legt uit hoe je de packages via npm installeert.

### FormFieldLabel: token `--dsn-form-field-label-suffix-margin-inline-start` verdwijnt (uitgefaseerd)

**Wat verandert.** Het token voor de marge vóór de suffix is uitgefaseerd in 7.4.0 en staat nu op `0` in plaats van op `--dsn-space-text-sm`. Geef je het zelf een waarde, dan werkt die nog. Verdwijnt in 8.0.0, op zijn vroegst 23 februari 2027.

**Waarom.** Vóór de suffix staat nu een spatie, zodat de toegankelijke naam klopt. Met de marge erbij werd de ruimte te groot.

**Migratie.** Haal je eigen waarde voor het token weg, en zet in HTML een spatie of regeleinde vóór de suffix. In React hoef je aan de markup niets te doen.

Voor:

```html
<label class="dsn-form-field-label" for="naam">
  Naam<span class="dsn-form-field-label-suffix">(niet verplicht)</span>
</label>
```

Na:

```html
<label class="dsn-form-field-label" for="naam">
  Naam
  <span class="dsn-form-field-label-suffix">(niet verplicht)</span>
</label>
```

### Overzicht van componenten verwijst naar de bron

[Componenten](03-components.md) herhaalt geen props, tokens, CSS-klassen en voorbeelden meer. Het is nu een overzicht per categorie, met per component een link naar de docs-pagina in Storybook, de CSS, het React-component en de tokens. Ook OptionLabel, PageBody, PageLayout en FormFieldLegend, die ontbraken, staan erin. Keuzes die nergens anders beschreven zijn, staan onder Implementatienotities. Een nieuwe test controleert dat elk component uit het manifest in de juiste tabel staat en dat de links kloppen. De aantallen componenten, tests en stories staan niet meer in de README's, de docs en de introductie in Storybook, omdat ze steeds verouderden. Aan de componenten zelf verandert niets.

### Documentatie weer gelijk aan de code

De [design tokens-referentie](02-design-tokens-reference.md) herhaalt geen waarden meer, want die klopten niet meer, vooral voor Wireframe. Het document legt nu uit welke tokens er zijn en wanneer je welke gebruikt. De waarden staan op de pagina Design Tokens in Storybook, live per thema. Een nieuwe test controleert dat elke groep semantische tokens en elke kleurgroep in het document staat.

In de andere docs zijn fouten hersteld. Losse componenten importeren uit `components-react/Button` stond beschreven, maar kan niet: gebruik `import { Button } from '@dsn-starter-kit/components-react'`. Het HTML-voorbeeld in [Aan de slag](00-getting-started.md) gebruikte de niet-bestaande klasse `dsn-heading--level-1`; dat is nu `dsn-heading--heading-1`. Verder kloppen de verwijzingen in de beslisdocumenten, de Storybook-configuratie, de indeling van de repository en de genoemde versies weer.

### Introductie in Storybook bijgewerkt

De introductie legt nu uit hoe je de packages via npm installeert. De stappen om de starter kit lokaal te draaien, hier en in de hoofd-README, werken weer: eerst `pnpm build`, daarna `pnpm dev`. De lijst met templates is compleet en gebruikt de namen uit de zijbalk. Container staat nu overal, ook in het manifest, beschreven als kader om gerelateerde inhoud.

### Docs-pagina's: Toegankelijkheid vóór Design tokens

Op alle docs-pagina's in Storybook staat Toegankelijkheid nu vóór Design tokens. De richtlijnen staan zo bij elkaar, met de tokentabel als naslag erna. De inhoud is niet veranderd. De vaste volgorde in `CLAUDE.md`, `CONTRIBUTING.md`, `docs/05-storybook-configuration.md` en de skills `/new-component-issue` en `/update-docs` is mee aangepast.

### Checklist voor een nieuw component gelijkgetrokken

Het GitHub-template, de skill `/new-component-issue`, `CONTRIBUTING.md` en `CLAUDE.md` noemen nu dezelfde stappen voor een nieuw component, inclusief de `exports` map, het manifest en de Figma-matrix ([#330](https://github.com/jeffreylauwers/design-system-starter-kit/issues/330), [#331](https://github.com/jeffreylauwers/design-system-starter-kit/issues/331)). De skill `/new-issue` leest het GitHub-template in plaats van een eigen kopie bij te houden. Een test controleert dat er in geen van de vier een stap ontbreekt.

### Hero en BreakoutSection: stories met de echte paginabreedte

De stories van Hero en BreakoutSection staan nu in een `PageBody`, met de paginabreedte uit de tokens in plaats van een vaste `960px`. De voorbeelden van BreakoutSection begrenzen de inhoud met de klasse `dsn-page-body__inner` in plaats van losse stijlen. Aan de componenten zelf verandert niets.

### Hero en PageFooter: leesbare tekst op een donkere achtergrond

Links en lijsten in een Hero met `inverse`, `image` of `image-blend` krijgen nu een lichte kleur. Voorheen had een link in een inverse Hero dezelfde kleur als de achtergrond en was hij onzichtbaar. In een inverse PageFooter geldt dat nu ook voor PreHeading, headings, genummerde lijsten, IconList en een link tijdens het indrukken. De HTML en de tokens veranderen niet.

**Overschrijf je deze kleuren zelf** op of boven de Hero of PageFooter, controleer dan of dat nog nodig is.

### `CLAUDE.md` ingekort, details naar `docs/`

`CLAUDE.md` bevat nu alleen de regels die voor elke taak gelden, met per soort werk een verwijzing naar het document dat je eerst leest. De details staan in de docs. Nieuw is [Patronen voor pagina's](08-page-patterns.md): paginastructuur, navigatie en het plaatsen van cards. De tokenvoorbeelden in `docs/04-development-workflow.md` gebruiken nu ook `$value`.

### Projectregels en docs spreken elkaar niet meer tegen

`CLAUDE.md`, `CONTRIBUTING.md`, de docs en de skill `/update-docs` beschrijven nu dezelfde werkwijze: welke CI-jobs er na de lokale controles nog draaien, de volgorde van de secties in een `.docs.md` en de weg via een PR. De voorbeelden in `CLAUDE.md` voor tokens en voor een inverse context zijn bijgewerkt.

### Lint: nul warnings als drempel

`pnpm lint` faalt nu ook op warnings, lokaal en in CI ([#345](https://github.com/jeffreylauwers/design-system-starter-kit/issues/345)). Voorheen maakten alleen errors de build rood, en konden warnings ongemerkt oplopen. De pre-commit hook blokkeert er niet op.

### FormField en FormFieldset: label of legend als heading

Staat er één vraag op een pagina, dan is die vraag ook de titel van de pagina ([#54](https://github.com/jeffreylauwers/design-system-starter-kit/issues/54), [#55](https://github.com/jeffreylauwers/design-system-starter-kit/issues/55)). De stories `LabelAsHeading` en `LegendAsHeading` tonen het patroon, en de docs beschrijven wanneer je het gebruikt.

**Nieuwe props:** `labelHeadingLevel` en `labelHeadingAppearance` op FormField, `legendHeadingLevel` en `legendHeadingAppearance` op FormFieldset. De heading komt om een label heen, maar in een legend. Een suffix staat in beide gevallen in de heading, op een eigen regel. Zonder deze props verandert er niets.

**CSS:** staat een `dsn-form-field-label` direct in een `dsn-heading`, of andersom, dan bepaalt de heading de typografie en de ruimte eronder. Voorheen hield het label zijn eigen lettergrootte, en telden de marges van legend en heading bij elkaar op.

### FormFieldLabel en FormFieldLegend: spatie voor de suffix

De toegankelijke naam van een veld met een suffix is nu "Naam (niet verplicht)" in plaats van "Naam(niet verplicht)" ([#608](https://github.com/jeffreylauwers/design-system-starter-kit/issues/608)). React zet een spatie tussen de tekst en de suffix, ook via FormField en FormFieldset. Die spatie is nu ook de zichtbare ruimte. De marge die daar eerst voor zorgde staat nu op `0`, en het token ervoor is uitgefaseerd (zie hierboven). In React blijft de ruimte vrijwel gelijk.

**Gebruik je de HTML/CSS-laag,** zet dan een spatie of regeleinde vóór de `<span class="dsn-form-field-label-suffix">`. De HTML-tab in Storybook liet die spatie eerder weg, en zonder spatie plakt de suffix nu aan het label vast. **Zoeken je tests** op de volledige naam van een veld met suffix, pas die dan aan.

**Figma:** de ruimte voor de suffix is gelijk aan die in code (ongeveer 4px in plaats van 8px). Importeer de variabelen, FormFieldLabel en FormField opnieuw.

### FormFieldset: rode lijn over de volle hoogte

De rode lijn van een ongeldige FormFieldset begint nu bij de bovenkant van de legend, net als bij FormField ([#607](https://github.com/jeffreylauwers/design-system-starter-kit/issues/607)). Browsers laten de rand van een `<fieldset>` halverwege de `<legend>` beginnen, en dat viel vooral op bij een legend als heading. De legend van een ongeldige groep heeft daarom nu een `float`. De HTML en de tokens veranderen niet.

### Figma: alle componenten nagelopen op visuele gelijkheid

Alle component sets in Figma zijn naast de code gelegd. Waar ze afweken zijn de matrices, de generator en de plugin aangepast; de CSS en de tokens niet.

- **Ruimte onder tekst:** Alert, Card, Details, File, ModalDialog, Note, PageFooter, Popover en TableOfContents misten de marge onder de paragraaf, de lijst of de foutmelding, en waren daardoor 8 tot 36px te laag.
- **Hero:** de inhoud staat verticaal in het midden, met ruimte tussen heading en paragraaf. `variant=image` toont een voorbeeldafbeelding, op een eigen laag die een designer vervangt.
- **MenuLink en Menu:** niveau 2, 3 en 4 springen in.
- **HeadingGroup:** de ruimte tussen pre-heading en heading is terug.
- **ColorInput:** toont het kleurvlak.
- **Focus:** FileInput, RangeInput en SkipLink tonen de gestreepte focusomtrek, gebonden aan `focus/outline-color` en `focus/outline-width`.
- **Select:** in de smalste maat breekt de tekst niet meer af naar een tweede regel.
- **Spinner:** het label van `size=large` staat op één regel.
- **DataList:** in de brede weergave zonder acties begint de waarde op de juiste plek, en met acties staan die tegen de rechterrand.
- **Details:** de lijn naast de inhoud staat onder het midden van de chevron.
- **PageFooter:** de zin en de link in het tekstblok sluiten op elkaar aan, met de punt erachter.

**Meer componenten als instance.** Zeven sets bouwden een ander component na met losse lagen. Dat zijn nu instances, dus een wijziging aan het geneste component werkt door:

- **Card:** Image (16:9) en Paragraph. De afbeelding vervangt de grijze placeholder, die alleen in code nog bestaat.
- **Menu:** MenuLink. De lijst is nu het slot `items`, waarin een designer zelf items toevoegt of weghaalt. Dupliceer daarvoor een bestaand item, dan blijven de indicator en de inspringing goed staan.
- **Hero:** PreHeading, Heading en Paragraph.
- **PageFooter:** Logo, Link en Paragraph.
- **TableOfContents** en de acties van **DataList:** Link.
- **Details:** Paragraph.

**Bij een herimport:** in Card, DataList, Details, Hero, Menu, ModalDialog, Note, PageFooter, Popover, Select en TableOfContents is de opbouw van de lagen veranderd. Een tekst die je in een geplaatste instance direct op de laag hebt aangepast, kan terugvallen op de standaardtekst. De component properties, zoals `value` van Select, blijven staan.

### Figma: acht componenten dichter bij de code

Card, DataList, File, FileInput, Image, ProgressBar, RangeInput en Table zagen er in Figma anders uit dan in code. De generator en de matrices zijn aangepast; de CSS en de tokens niet.

- **Card:** de afbeelding vult de volle breedte van de kaart (FILL), zonder witruimte eromheen, en toont het placeholder-icoon.
- **DataList:** gestapeld staat er weer ruimte boven de acties, als padding met het token `data-list/actions/margin-block-start-stacked`. In de brede weergave verdeelt de rij sleutel en waarde 3 : 7 in plaats van half om half.
- **File:** het media-vlak is 48px breed, gebonden aan zijn token, in plaats van zo breed als het icoon.
- **FileInput:** toont de knop "Bestand kiezen" en de tekst ernaast, ook bij hover, focus en disabled. De set was leeg.
- **Image:** heeft een neutrale afbeelding als image fill. Een designer vervangt die fill door eigen beeld.
- **ProgressBar:** toont de vulling (60%), die meeschaalt met de balk. De tekst over de balk is weg, en de ruimte boven de beschrijving klopt.
- **RangeInput:** toont rail, vulling en knop. De import brak halverwege af op `textAlignHorizontal: END`, een waarde die Figma niet kent; dat is opgelost.
- **Table:** bestaat uit de onderdelen `__row`, `__header-cell` en `__cell`, met slots voor rijen, cellen en de inhoud van een cel. De as `sort` staat nu op `__header-cell`, met `descending` erbij.
- **Absolute lagen in de plugin:** een absolute laag dieper in een component staat nu op de juiste plek in zijn ouder. De preview-laag van File stond daardoor ook verkeerd.
- **BreadcrumbNavigation:** het huidige item houdt zijn padding, net als de links ervoor. Een element met alleen tekst en padding blijft voortaan een frame in plaats van één tekstlaag.

**Bij een herimport:** in BreadcrumbNavigation zit de tekst van het huidige item een laag dieper, dus een aangepaste tekst in een geplaatste instance kan terugvallen op de standaardtekst. Table was een set en is nu een los component. De plugin verwijdert de oude set, dus geplaatste instances van Table raken los en moeten opnieuw. Op de pagina RangeInput kan nog een los component staan van de afgebroken import; verwijder dat met de hand.

## Version 7.3.0 (December 24, 2026)

Minor release, zonder breaking changes. Uitgefaseerd: het package `@dsn-starter-kit/components-web`. De zeven web components werken nog en verdwijnen in 8.0.0, op zijn vroegst 8 weken na deze release (18 februari 2027); gebruik de HTML/CSS-componenten of React (DR-2026-23), het item hieronder heeft een voor/na-voorbeeld. Zichtbaar anders in het thema Start: negative, positive en warning hebben nieuwe tinten die beter van elkaar te onderscheiden zijn (warning is nu een donker oker), de tekst- en randkleuren van elke kleurgroep met een eigen basiskleur zijn gelijk aan die basiskleur, en hover en active op een inverse achtergrond verschillen duidelijker van default. Info is een eigen kleurgroep die accent-1 niet meer volgt; de waarden zijn gelijk. Opgelost: menu-items in de navigatiebalk van de PageHeader volgen nu accent-1, net als de balk zelf, en een `<dsn-button icon-only>` heeft een toegankelijke naam; bestaande markup daarvan moet je aanpassen. Docs: Button, ButtonLink, Link en LinkButton verwijzen duidelijk naar elkaar, en links tussen docs-pagina's in Storybook werken weer.

### Figma: paginanamen zonder `dsn/`

De plugin zette elke component set op een pagina `dsn/{Component}`. In de paginalijst voegde die prefix niets toe, dus de pagina's heten nu gewoon `Button`, `Card` en `Icons`. De component sets houden hun naam (`dsn-button`), net als de collections (`dsn/Semantic`, `dsn/Density`, `dsn/Components`).

- **Bestaande Figma-bestanden:** de eerstvolgende import van een component of van de iconen hernoemt alle `dsn/`-pagina's in één keer. De sets houden hun id, dus geplaatste instances blijven gekoppeld. Draai eerst `pnpm build:figma`, zodat plugin en JSON dezelfde namen gebruiken.
- **Eigen pagina's van de designer:** de plugin herkent zijn pagina's nu aan een kenmerk in de plugin data in plaats van aan de prefix. Een eigen pagina die toevallig `Button` heet, blijft ongemoeid en houdt zijn plek.

### components-web: het package met Web Components verdwijnt (uitgefaseerd)

**Wat verandert.** `@dsn-starter-kit/components-web` is uitgefaseerd in 7.3.0. De zeven web components (Button, Heading, Icon, Link, OrderedList, Paragraph en UnorderedList) werken nog, maar er komen geen nieuwe bij. Verdwijnt in 8.0.0, op zijn vroegst 18 februari 2027.

**Waarom.** Er zijn geen bekende gebruikers, en HTML/CSS dekt alle 75 componenten in elk framework. De Shadow DOM geeft ook problemen: een `<dsn-button type="submit">` verstuurt het formulier niet, en een lijst mist de ruimte tussen de items. De afweging staat in [DR-2026-23](decisions/DR-2026-23-geen-webcomponenten-laag.md).

**Migratie.** Gebruik de HTML/CSS-componenten uit `components-html`, of `components-react`. Laad de CSS van `components-html` en haal de `define`-aanroepen weg.

Voor:

```html
<dsn-button variant="strong" type="submit">Opslaan</dsn-button>

<dsn-ordered-list>
  <li>Eerste stap</li>
</dsn-ordered-list>
```

Na:

```html
<button
  type="submit"
  class="dsn-button dsn-button--strong dsn-button--size-default"
>
  <span class="dsn-button__label">Opslaan</span>
</button>

<ol class="dsn-ordered-list">
  <li>Eerste stap</li>
</ol>
```

### PageHeader: menu-items in de navigatiebalk volgen accent-1

De navigatiebalk van de standaardvariant heeft een achtergrond van accent-1, maar de menu-items erop kregen de kleuren van action-2. Volgde action-2 niet accent-1, bijvoorbeeld bij een roze accent-1 en een groene action-1, dan stonden er groene menu-items op een roze balk. De inverse variant had dit probleem niet: die zet de menu-items al op `accent-1-inverse`.

- **Navigatiebalk:** `.dsn-page-header__navbar` zet `--dsn-menu-item-*`, `--dsn-menu-link-current-*` en `--dsn-button-subtle-*` op `accent-1`. Tekst, hover, active, de indicator en het huidige item komen zo uit dezelfde groep als de achtergrond. `accent-1.color-default` haalt 4,5:1 op `accent-1.bg-default`.
- **Popover en PopoverMenu:** de reset naar de gewone kleuren gold alleen in de inverse variant en geldt nu in elke PageHeader, zodat een lichte popover in de navigatiebalk de accent-1-kleuren niet overneemt.
- **Start:** geen zichtbaar verschil, omdat action-2 daar via action-1 ook accent-1 volgt.
- **Masthead en compacte variant:** ongewijzigd. Die hebben een neutrale achtergrond, dus de servicemenu-links en knoppen houden hun action-kleuren.

### Kleuren: Start zet elke basiskleur vast, met nieuwe tinten voor de signaalkleuren

Elke kleurgroep van Start met een eigen basiskleur staat nu vast op `color-default`, `border-default` en `inverse-bg-default`. De basiskleur zelf is dus de tekstkleur, de randkleur en het inverse vlak in light mode; dark mode krijgt één lichtere versie met dezelfde tint en chroma. In de themaconfigurator staan de drie vinkjes daarom aan, en kun je ze per groep uitzetten.

- **Signaalkleuren in OKLCH:** zo gelijkmatig mogelijk over de tintcirkel, zodat ze goed van elkaar te onderscheiden zijn. Negative `oklch(0.49 0.241 29.2)` → `oklch(0.53 0.211 20)`, positive `oklch(0.58 0.158 148.2)` → `oklch(0.495 0.122 155)`, warning `oklch(0.665 0.19 58.3)` → `oklch(0.51 0.107 75)`. Alle drie halen 4,5:1 op `bg-default`. Warning is daardoor een donker oker: een lichter geel of oranje kan niet vast op `color-default`.
- **Blauw blijft gelijk:** accent-1 houdt `oklch(0.468 0.164 255.8)`. Omdat de kleur nu vaststaat, is `accent-1.color-default` lichter (L 0.40 → 0.468) en `border-default` donkerder (L 0.52 → 0.468).
- **Neutral** staat ook vast, en de basiskleur staat nu in OKLCH: `#595959` → `oklch(0.464 0 0)`, dezelfde kleur. `neutral.color-default` gaat van `oklch(0.4 0 0)` naar `oklch(0.464 0 0)`, nog steeds 5,46:1 op `bg-default`.
- **Info volgt accent-1 niet meer.** Het is een eigen groep met dezelfde basiskleur en dezelfde vastgezette rollen, dus dezelfde waarden. Een eigen thema kan info nu een andere kleur geven zonder accent-1 mee te nemen. `dsn.color.info.*` is een `oklch()`-waarde in plaats van een verwijzing naar `{dsn.color.accent-1.*}`.
- **action-2 volgt action-1**, en action-1 volgt accent-1. accent-2 en accent-3 volgen accent-1 zoals voorheen. In CSS en JSON is de uitkomst hetzelfde; `dsn.color.action-2.*` verwijst nu naar `{dsn.color.action-1.*}`.
- **Theme-engine:** een `alias` mag naar een groep verwijzen die zelf een groep volgt, zolang de keten bij een eigen `base` eindigt. Een keten die rondgaat geeft een foutmelding. Nieuw: `resolveAlias()` en `aliasChain()`.
- **Theme-configurator:** een groep die gevolgd wordt kan zelf een andere groep volgen; wie hem volgt gaat mee. Bij "Eigen basiskleur" neemt een groep de basiskleur, vinkjes en curves over van de groep aan het eind van de keten, zodat er niets verandert tot je iets aanpast. Verwijder je een groep, dan houden de groepen die hem volgden die instellingen ook. De export zet korte lijsten, zoals `lock`, op één regel, net als Prettier, zodat een geëxporteerde `theme.config.json` meteen door `pnpm format:check` komt.
- **Docs:** de uitleg in de configurator, de README van de configurator en de pagina Design Tokens in Storybook beschrijven de vastgezette rollen, de keten van action-2 en info als eigen groep.

### Kleuren: hover en active op een inverse achtergrond verschillen duidelijker van default

`{groep}-inverse.bg-hover` en `bg-active` lagen te dicht bij `bg-default`: een hover op een sterk gekleurd vlak was nauwelijks te zien. De stap in lichtheid gaat van L 0.04 naar L 0.07, in light mode donkerder, in dark mode lichter. Het contrast tussen default en hover gaat daarmee van ongeveer 1,18:1 naar 1,33:1, tussen default en active van 1,40:1 naar 1,75:1.

- **Start:** de 20 waarden `bg-hover` en `bg-active` van de inverse groepen in `colors-light.json` en `colors-dark.json` zijn opnieuw gegenereerd. Bijvoorbeeld `accent-1-inverse` in light mode: hover `oklch(0.428 0.145 255.8)` → `oklch(0.398 0.135 255.8)`, active `oklch(0.388 0.131 255.8)` → `oklch(0.328 0.111 255.8)`. Tekst en lijnen op die vlakken halen nog steeds 4,5:1 en 3:1.
- **Theme-configurator:** rekent met dezelfde theme-engine, dus een nieuw of geëxporteerd thema krijgt de grotere stap ook. Een eerder geëxporteerd thema verandert pas als je het opnieuw genereert.
- **Dicht bij zwart of wit:** is er geen ruimte meer voor twee volle stappen, dan wordt de stap kleiner, zodat hover en active niet allebei op zwart of wit uitkomen. De constante `INVERSE_BG_STATE_STEP` in `packages/theme-engine/src/palette.ts` bepaalt de stap.

### Docs: Button, ButtonLink, Link en LinkButton verwijzen duidelijk naar elkaar

- **"Niet gebruiken als..."** in de docs van deze vier componenten verwijst nu naar de drie andere, langs twee vragen: navigeert het (`<a>`) of doet het iets op de pagina (`<button>`), en moet het eruitzien als een knop of als een link. Het advies over een switch of toggle button pattern is weg (die hebben we niet); Button verwijst voor een keuze naar RadioGroup.
- **Links tussen docs-pagina's werken weer.** `DocsMarkdown` gaf eigen `overrides` mee en schakelde daarmee Storybooks linkafhandeling uit. Die zit er weer in, en alle links in de `.docs.md`-bestanden hebben nu de vorm `?path=/docs/...` in plaats van `/docs/...`. `tests/docs-links.test.ts` bewaakt dat.

### Button (web component): knop met alleen een icoon heeft een toegankelijke naam

Een `<dsn-button icon-only>` had voor schermlezers geen naam (#383): `aria-label` bleef op het element zelf staan, en een label in de knop werd niet verborgen. Het component zet de tekst nu zelf in een `dsn-button__label`, net als de React-laag.

- **Zo gebruik je het:** het icoon in `slot="icon-start"` of `slot="icon-end"`, de tekst gewoon in de knop. `icon-only` verbergt de tekst visueel, een schermlezer leest hem voor.
- **Migratie:** vervang `<dsn-button icon-only aria-label="Sluiten"><svg>...</svg></dsn-button>` door `<dsn-button icon-only><svg slot="icon-start" aria-hidden="true">...</svg>Sluiten</dsn-button>`. Bestaande markup ziet er hetzelfde uit, maar krijgt pas een naam na deze aanpassing.
- **Demo:** `button-demo.html` werkt weer (hij importeerde een bestand dat niet bestond), gebruikt de iconslots en toont de verwijderde variant `link` niet meer.
- **Test:** `tests/web-button-name.test.ts` meet de toegankelijke naam en het verbergen in een echte browser.

## Version 7.2.0 (December 19, 2026)

Minor release, zonder breaking changes. Uitgefaseerd: `dsn-modal-dialog-heading`, `dsn-drawer-heading` en `dsn-popover-heading` in de HTML/CSS-laag, opgevolgd door `dsn-modal-dialog__heading`, `dsn-drawer__heading` en `dsn-popover__heading`. Ze werken nog en verdwijnen in 8.0.0, op zijn vroegst 8 weken na deze release (13 februari 2027); `pnpm codemod v8/heading-elements` hernoemt ze, en in React verandert er niets. Koppen in componenten zijn voortaan een eigen element met eigen tokens (DR-2026-22). Opgelost: de kop van een Alert of Note in een Hero of PageFooter met donkere achtergrond werd licht op de lichte achtergrond van het component. Nieuwe tokens: `dsn.alert.heading.*`, `dsn.note.heading.*` en `dsn.table-of-contents.heading.*`; zichtbaar verandert er niets. Figma: de collection met de semantische tokens heet `dsn/Semantic` (een bestaande `dsn/Primitives` wordt hernoemd), en de kop van Alert en Note is een tekstlaag met eigen variables in plaats van een Heading-instance, dus een bestaande library moet opnieuw worden opgebouwd. Nieuw: het package `codemods`, voorlopig privé en te draaien vanuit de repository.

### Headings in componenten: een eigen element met eigen tokens

Alert, Note en TableOfContents gaven hun kop de klassen van Heading (`dsn-heading dsn-heading--heading-3`), Card, ModalDialog, Drawer en Popover een eigen klasse met eigen tokens. [DR-2026-22](decisions/DR-2026-22-headings-in-componenten-als-eigen-element.md) kiest het tweede patroon voor alle componenten: een kop die bij een component hoort, is `dsn-{component}__heading` met tokens `dsn.{component}.heading.*`. Het niveau (`headingLevel`) bepaalt alleen het HTML-element. Zichtbaar verandert er niets.

- **Opgelost: kop van Alert en Note in een donkere container.** Een Hero of PageFooter met een donkere achtergrond zet de kleur van de koppen om naar licht. De kop van een Alert of Note gebruikte die kleur ook, en werd licht op de lichte achtergrond van het component. Hij heeft nu een eigen kleur-token.
- **Nieuwe tokens:** `dsn.alert.heading.*` en `dsn.note.heading.*` (font-family, font-weight, color, font-size, line-height), en `dsn.table-of-contents.heading.*` met `dsn.table-of-contents.plain.heading.font-size` en `line-height` voor de kleinere kop in `plain`. Ze verwijzen naar `dsn.heading.*` en naar de tekstschaal, niet naar een kopniveau, zodat een wijziging in de kopschaal deze koppen niet raakt.
- **HTML/CSS:** zet op de kop alleen `dsn-alert__heading`, `dsn-note__heading` of `dsn-table-of-contents__heading`. Markup met daarnaast `dsn-heading dsn-heading--heading-N` blijft werken, maar dan beslist weer de volgorde waarin de CSS laadt: laadt `heading.css` na de CSS van het component, dan volgt de kop de kopschaal en de kleur van een donkere container. Zonder die klassen draagt de kop maar één component-klasse en hangt de uitkomst niet van de volgorde af.
- **React:** Alert, Note en TableOfContents renderen de kop zelf als `h1`–`h6`, zonder `Heading`. De props blijven gelijk.
- **Figma:** de kop van Alert en Note is geen Heading-instance meer, maar een tekstlaag gebonden aan `alert/heading/*` en `note/heading/*`; TableOfContents bindt aan `table-of-contents/heading/*`. De tekst is een property op de set: `heading` bij Alert, `headingText` bij Note (daar is `heading` al de variant-as). De manifest-bindingen zijn daarop aangepast. Een bestaande library moet opnieuw worden opgebouwd. Maten en posities van alle varianten zijn gelijk aan die van vóór de wijziging.
- **Regel:** `docs/06-css-naming-conventions.md` heeft een sectie "Headings in een component", en CLAUDE.md regel 12.

### ModalDialog, Drawer en Popover: `dsn-*-heading` wordt `dsn-*__heading` (uitgefaseerd)

**Wat verandert.** De kop van ModalDialog, Drawer en Popover is een element van het component, zoals `dsn-card__heading`. De klassen `dsn-modal-dialog-heading`, `dsn-drawer-heading` en `dsn-popover-heading` zijn uitgefaseerd in 7.2.0 en werken nog als alias. Verdwijnt in 8.0.0, op zijn vroegst 13 februari 2027.

**Waarom.** Het waren losse blocks, terwijl de kop alleen binnen zijn component bestaat. Card heeft de kop in 4.0.0 al een element gemaakt (DR-2026-11); [DR-2026-22](decisions/DR-2026-22-headings-in-componenten-als-eigen-element.md) trekt dat gelijk voor alle componenten.

**Migratie.** Draai `pnpm codemod v8/heading-elements src`, of pas het met de hand aan. In React verandert er niets: `ModalDialogHeading`, `DrawerHeading` en `PopoverHeading` zetten de nieuwe klasse zelf. De tokens (`--dsn-modal-dialog-heading-*` enzovoort) heten hetzelfde.

| Voor                       | Na                          |
| -------------------------- | --------------------------- |
| `dsn-modal-dialog-heading` | `dsn-modal-dialog__heading` |
| `dsn-drawer-heading`       | `dsn-drawer__heading`       |
| `dsn-popover-heading`      | `dsn-popover__heading`      |

Voor:

```html
<h2 class="dsn-modal-dialog-heading" id="dialog-title" tabindex="-1" autofocus>
  Titel
</h2>
```

Na:

```html
<h2 class="dsn-modal-dialog__heading" id="dialog-title" tabindex="-1" autofocus>
  Titel
</h2>
```

### Figma: de collection met de semantische tokens heet `dsn/Semantic`

De Figma-plugin zette de `dsn.*`-tokens in een collection `dsn/Primitives`. Volgens de [token-architectuur](01-architecture.md#token-architectuur) bestaat er geen primitief niveau: die tokens zijn semantisch. De collection heet nu `dsn/Semantic`; zie de herziening in [DR-2026-05](decisions/DR-2026-05-figma-genereren-uit-code-via-plugin.md#herziening-dsnsemantic-in-plaats-van-dsnprimitives).

- **Alleen de naam:** dezelfde variables, modes en aliassen. Component-bindingen in `figma-sync` (`dsn/Semantic → color/neutral/bg-document`, de kleur van de iconen, de kleuren in de effect styles) wijzen naar de nieuwe naam.
- **Bestaande Figma-bestanden:** `variables.json` geeft bij de collection `renamedFrom: ["dsn/Primitives"]` mee. De plugin hernoemt een bestaande `dsn/Primitives` in plaats van een tweede collection aan te maken, zodat de variables hun id en de bindingen van designers behouden. Een collection die al met de hand is hernoemd, wordt gewoon gebruikt.
- **Test:** de smoke test van de plugin begint met een bestand met `dsn/Primitives` en controleert dat er daarna precies één `dsn/Semantic` is, met dezelfde id en dezelfde variable.

### codemods: breaking changes in klassen, tokens en importpaden met één commando

Een afnemer paste een hernoemde klasse, token of importpad tot nu toe met de hand aan (#581). Het nieuwe package `packages/codemods` doet dat met één commando, als proof of concept voor de breaking change `default-fixed-space` uit 7.0.0. [DR-2026-21](decisions/DR-2026-21-codemods-voor-mechanische-hernoemingen.md) legt vast wanneer een codemod verplicht is.

- **`pnpm codemod`:** `pnpm codemod v7/default-fixed-space ../my-app/src` herschrijft de bestanden, `--dry` toont alleen wat er zou veranderen, `pnpm codemod v7` draait alles voor een major en `pnpm codemod list` toont de codemods met hun opties. De uitvoer noemt per wijziging bestand en regel, en meldt regels die de codemod niet kan herschrijven, zoals een klassenaam uit een variabele.
- **`v7/default-fixed-space`:** vervangt `.dsn-density-fixed-space`, de export `css/scoped/density-default-fixed-space` en de bestanden `{thema}-{mode}-default-fixed-space.css`. Met `--density default` (standaard) wordt het `dsn-density-default` en `density-default`, met `--density information-dense` `dsn-density-dense` en `density-information-dense`; daarna staat erbij wat er voor de gebruiker verandert.
- **Eén tekstmotor voor elke taal:** een codemod is een lijst regels oud/nieuw die op de tekst werkt, dus in HTML, CSS, SCSS, JSX, Vue, Twig en Markdown tegelijk. Een naam matcht alleen als geheel: `dsn-note` raakt `dsn-note__body` en `dsn-note--info` niet. Twee keer draaien verandert niets.
- **Niet gegenereerd uit de manifest:** een diff ziet een verwijdering en een toevoeging, geen hernoeming, en de manifest beschrijft geen tokens, dichtheidsklassen of importpaden. Een React-prop hernoemen kan de tekstmotor niet veilig; daarvoor komt er een parser bij zodra de eerste prop-hernoeming er is.
- **Wanneer verplicht:** bij elk item `(uitgefaseerd)` of `(breaking)` dat een klasse, token of importpad hernoemt, geschreven in de minor die het uitfaseert. Niet bij andere markup (zoals de Popover-wrappers voor 8.0.0) of bij verwijderen zonder opvolger. `docs/04-development-workflow.md` heeft een sectie "Codemods" onder "Uitfaseren en breaking changes".
- **Privé:** het package wordt nog niet gepubliceerd, dus `npx` werkt nog niet; draai het vanuit de repository. Publiceren vraagt een build naar JavaScript en een trusted publisher op npmjs.com.
- **Tests:** voor/na-voorbeelden per laag in `packages/codemods/src/transforms/v7-default-fixed-space.test.ts`, de motor en de CLI in `apply.test.ts` en `cli.test.ts`, en `tests/codemods.test.ts` controleert dat de namen waar een codemod naar herschrijft in de kit bestaan en dat elke codemod in de changelog staat.

## Version 7.1.0 (December 18, 2026)

Minor release, zonder breaking changes. Uitgefaseerd: `dsn-popover-wrapper` en `dsn-popover-menu-wrapper` in de HTML/CSS-laag. Ze werken nog en verdwijnen in 8.0.0, op zijn vroegst 8 weken na deze release (12 februari 2027); het item hieronder heeft een voor/na-voorbeeld. Popover en PopoverMenu zetten zich nu met CSS Anchor Positioning bij hun trigger, ook zonder JavaScript. Nieuwe componenten: ColorInput, RangeInput, ColorSwatch en CodeBlock. Zichtbaar anders: een uitgeschakelde TextInput, TextArea of Select toont weer de disabled-stijl, de compacte BreadcrumbNavigation toont op brede schermen geen terug-pijl meer, en de Hero heeft een minimale hoogte in `rem`. Nieuw basistoken `dsn.text.underline-offset`. Verder: een vastgezette huisstijlkleur werkt ook in dark mode, de theme configurator is opnieuw ingedeeld met het voorbeeld op de hele pagina, toegankelijkheidsfouten laten de Storybook-tests falen, en er is een vastgelegd proces voor uitfaseren en breaking changes (DR-2026-20).

### Design tokens: vaste maten in componenttokens nagelopen

In `components/` hadden 23 tokens een vaste maat in plaats van een verwijzing naar een basistoken (#579). De gegenereerde CSS is functioneel gelijk.

- **Nieuw basistoken `dsn.text.underline-offset`** in `base.json` van Start en Wireframe. De `text-underline-offset` van Link, Details en BreadcrumbNavigation verwijzen er nu naar, in plaats van elk een eigen vaste waarde te hebben. Het token van Link heeft daarbij `$type` `dimension` gekregen in plaats van `string`.
- **Hero:** `min-block-size` is `25rem` in plaats van `400px`, zodat het vlak meegroeit met de lettergrootte van de gebruiker. Bij de standaard lettergrootte is dat dezelfde hoogte.
- **Grid:** `padding-inline` verwijst naar `{dsn.space.none}`, en `max-width` heeft een `$type` gekregen.
- **Bewuste componentmaten:** de overige vaste maten (onder meer de breedtes van ModalDialog, Drawer, Popover, SidebarLayout en Card-groep, de paginabreedte en de hoogte van ProgressBar) blijven staan. Hun `$description` zegt nu "Vaste componentmaat" met de reden.
- **Design Tokens-pagina:** Storybook toont het nieuwe token onder Typography, in een tabel Underline.
- **Test:** `tests/component-token-dimensions.test.ts` laat een nieuwe vaste maat in een componenttoken falen als de `$description` die markering mist. `docs/02-design-tokens-reference.md` beschrijft de regel onder "Vaste maten in componenttokens".

### Uitfaseren en breaking changes: proces, sjabloon en controle

Er was geen geschreven werkwijze voor het uitfaseren (#576). Tussen 2.0.0 en 7.0.0 kwamen vijf majors, en wat verdween werd zelden vooraf aangekondigd. `default-fixed-space` kwam in 4.3.0 en verdween in 7.0.0, zonder waarschuwing ertussen. [DR-2026-20](decisions/DR-2026-20-uitfaseren-in-een-minor-verwijderen-in-een-major.md) legt de werkwijze vast, `docs/04-development-workflow.md` beschrijft hem in de sectie "Uitfaseren en breaking changes".

- **Uitfaseren in een minor, minstens 8 weken later verwijderen in een major.** Het nieuwe komt naast het oude, het oude blijft werken tot de major en heeft altijd een migratiepad. Komt de volgende major eerder, dan schuift het item door.
- **Majors bundelen:** hooguit één per maand, alleen als er uitgefaseerde items klaarstaan die hun 8 weken hebben gehad, verzameld in een GitHub-milestone per major. Geen `next`-branch.
- **Markeren op elke laag:** `deprecated` in de manifest, `@deprecated` in JSDoc, een CSS-comment, `$deprecated` op een token, een waarschuwing in de docs en een changelog-item.
- **Manifest:** het schema kent nu een optioneel veld `deprecated` op een component en op een prop in `api.props`, met `since` (een minor), `removal` (een major), `replacement` (verplicht) en `reason`. Het type `Deprecation` staat in `manifest.d.ts`. De wrappers van Popover zijn CSS-klassen zonder eigen entry, dus `manifest.json` is ongewijzigd.
- **Changelog-sjabloon:** elk item `(breaking)` of `(uitgefaseerd)` is een eigen kop met **Wat verandert.**, **Waarom.** en **Migratie.**, en daarna een voor/na-codevoorbeeld of een tabel. `breakingItemProblems()` in `scripts/release-notes.mjs` controleert dat in `tests/release-notes.test.ts`, voor Unreleased en elke release na 7.0.0.
- **Eerste toepassing:** de wrappers van Popover en PopoverMenu, al uitgefaseerd in #425, hebben een eigen item volgens het sjabloon gekregen, met "Verdwijnt in 8.0.0" in de CSS-comments en `docs/03-components.md`. De CSS-comments noemen ook de versie van uitfaseren: "Deprecated since 7.1.0, removed in 8.0.0". De controle meldt nu ook een bullet `- **Verouderd:**` of `- **Uitgefaseerd:**`.
- **Geen MEMORY.md meer in de Definition of Done:** CLAUDE.md verwees voor de actuele staat naar `MEMORY.md`, dat nooit in de repository heeft gestaan, zodat een cloudsessie het niet kon lezen of bijwerken. CLAUDE.md wijst nu naar de changelog, de manifest, de decision records en de open issues. In het issue-sjabloon en de skills `new-issue` en `new-component-issue` is het punt vervangen door een decision record of een regel in CLAUDE.md, waar dat past.
- **Engels:** de testnamen in `tests/release-notes.test.ts` en de foutmeldingen van `scripts/release-notes.mjs` zijn vertaald naar het Engels.

### FormFieldLegend en Container: eigen tests

`FormFieldLegend` en `Container` waren de enige React-componenten zonder `.test.tsx` (#578). `FormFieldLegend.test.tsx` controleert dat er een `<legend>` met `dsn-form-field-label` rendert die de fieldset een naam geeft, dat de `suffix` als `dsn-form-field-label-suffix` binnen de legend staat, en dat `className`, overige attributen en `ref` worden doorgegeven. `Container.test.tsx` dekt de basisrender, de elementen via `as`, de modifier `elevated`, en het doorgeven van `className`, attributen en `ref`. De prop-JSDoc van `FormFieldLegend` is vertaald naar het Nederlands, zodat de Controls-tabel in Storybook Nederlands toont.

### Button: sectie Toegankelijkheid in de documentatie

`Button.docs.md` is het referentiebestand voor een `.docs.md`, maar stopte na Design tokens (#577). De sectie Toegankelijkheid beschrijft nu de naam via `dsn-button__label` in plaats van `aria-label`, het icon-only patroon, rij-context met `dsn-visually-hidden`, het gedrag bij `disabled` en `loading`, en het aanraakdoel per maat. Daarbij staat dat de maat `small` 40px hoog is en dus WCAG 2.5.8 haalt, maar niet 2.5.5. De zinnen in Doel en Goed gebruik die voor alle maten 48×48px beloofden, zijn daarop aangepast.

### CI: toegankelijkheidsfouten laten de Storybook-tests falen

De CI-job "Storybook tests" draaide axe al op elke story, maar een overtreding gaf alleen een waarschuwing: de standaard van `@storybook/addon-a11y` is `test: 'todo'`. `preview.ts` zet nu globaal `a11y: { test: 'error' }` (#575), zodat een overtreding de story en daarmee de build laat falen.

Bij het aanzetten faalden 113 van de 684 stories. Opgelost:

- **RangeInput:** met `editable` kreeg de regelaar zijn naam (`aria-labelledby`) pas in een `useEffect` na de eerste paint. Dat is nu een `useLayoutEffect`, zodat de regelaar nooit even zonder naam is.
- **KitchenSinkPage:** elf losse formuliervelden zonder naam hebben een `aria-label` gekregen, zoals de Checkbox daar al had.
- **CodeBlock:** de stories LongText en RTL long text scrollen, en krijgen nu een naam. Het blok wordt dan een focusbare regio, zoals de documentatie van CodeBlock voorschrijft.
- **With Sidebar Page:** in de varianten met inhoudsopgave waren er twee naamloze `<aside>`-elementen. De `<aside>` van de inhoudsopgave heet nu "Inhoudsopgave"; de documentatie van het template zegt dat ook.

Twee groepen overtredingen horen bij wat de story laat zien. Daarvoor staan in `story-helpers.tsx` twee parameters die alleen de betreffende axe-regels uitzetten, alle andere regels tellen mee: `BARE_FORM_CONTROL_A11Y` (`label`, `select-name`) voor de stories van losse formuliervelden zonder FormField, en `REPEATED_LANDMARK_A11Y` voor AllVariants van PageFooter en TableOfContents. Een tijdelijke story met een `<img>` zonder `alt` liet de test-runner aantoonbaar falen. `docs/05-storybook-configuration.md` beschrijft de instelling en hoe je een uitzondering maakt.

### BreadcrumbNavigation: terug-pijl van de compacte variant niet meer zichtbaar op brede schermen

In de Thema Configurator toonde de compacte BreadcrumbNavigation (scènes Niveau 2, 3 en 4) de terug-pijl ook als er genoeg ruimte was. Het icoon draagt zowel `dsn-icon` als `dsn-breadcrumb-navigation__back-icon`, en beide regels hadden dezelfde specificiteit. Welke won, hing af van de volgorde in de gebundelde `dist/index.css`, en die verschilt per build. In de gepubliceerde configurator kwam `.dsn-icon { display: inline-block }` als laatste en won hij. Storybook had er geen last van, omdat het de broncode laadt in een volgorde waarin Icon eerst komt.

De regels van de terug-pijl en het scheidingsteken heten nu `.dsn-icon.dsn-breadcrumb-navigation__back-icon` en `.dsn-icon.dsn-breadcrumb-navigation__separator`, zodat ze op specificiteit winnen. Daarmee kloppen ook hun breedte en hoogte altijd. Beide stonden als bekende uitzondering in `scripts/cascade-independence.test.ts` en zijn daar weggehaald, zodat de test ze nu bewaakt.

### Storybook: Controls van ColorSwatch en CodeBlock sturen weer het voorbeeld

Op de docs-pagina's van ColorSwatch en CodeBlock deed het Controls-paneel niets zichtbaars: het stuurde de story `Default`, terwijl het voorbeeld erboven `WithContrast` en `MultipleLines` toont. `<Controls of={...}>` wijst nu naar de story in het voorbeeld. De nieuwe test `tests/docs-controls.test.ts` controleert op elke `.docs.mdx` dat Controls dezelfde story sturen als de `<Story>` direct erboven.

### Nieuw component: ColorSwatch, met een compacte vorm

ColorSwatch (#547) is van kandidaat in de Thema Configurator een systeemcomponent geworden. Hij toont één kleur met zijn naam, zijn waarde en eventueel het contrast met een eis. De swatch is een knop: de aanroeper bepaalt wat activeren doet, meestal de waarde kopiëren. Gehaald of niet staat er met een icoon en een getal, nooit alleen met kleur. De toegankelijke naam is één zin in een visueel verborgen span; de Nederlandse teksten daarin ("contrast", "haalt ... niet", standaard "kopieer" via `actionLabel`) blijven, net als bij Spinner, een Nederlandse standaard.

De compacte vorm (#564, `compact`, `dsn-color-swatch--compact`) toont alleen het kleurvlak, zonder naam, waarde en contrast. Hij is geen knop maar een decoratieve `<span aria-hidden="true">`, voor een kleur naast een knop of tekst die de kleur noemt. Het vlak is vierkant en even hoog als een Button van dezelfde grootte: `size` is `default` of `small` (`dsn-color-swatch--size-small`), en de tokens verwijzen naar de hoogte van Button, zodat ze altijd samen uitlijnen. De kleur komt in beide vormen binnen via `--dsn-color-swatch-color`; het kleurvlak houdt zijn kleur in forced colors en heeft een rand van 3:1.

De tokens staan in `color-swatch.json`. Ten opzichte van het voorstel in #547 heet de tekstkleur `text-color` en niet `color`, omdat `--dsn-color-swatch-color` al de getoonde kleur is; het kleurvlak heeft een eigen `chip-border-radius`, die de compacte vorm deelt, en de maat van de compacte vorm komt uit `compact-*` en `compact-size-small-*`. De Figma-matrix heeft de assen `compact`, `contrast` (`none`, `pass`, `fail`) en `size` (alleen bij compact). Hoe een designer de kleur van het vlak aanpast, en of de contrastverhouding een eigen property krijgt, staat als open binding in het manifest.

De configurator gebruikt ColorSwatch nu bij de schakeringen van een kleurgroep en, in de compacte vorm, bij de voorgestelde kleur onder Huisstijlkleur vastzetten. De eigen klasse `tc-lock__chip` en de map `src/candidates/` zijn verwijderd.

### Nieuw component: CodeBlock

CodeBlock (#563) toont een of meer regels code in een eigen blok, in het lettertype met vaste tekenbreedte van het thema, met de witruimte en regeleinden zoals ze zijn ingevoerd. Een regel die te lang is, breekt niet af: het blok scrollt horizontaal. Code loopt altijd van links naar rechts; de React-wrapper zet standaard `dir="ltr"`.

Krijgt het blok een naam (`aria-labelledby` of `aria-label`), dan wordt het in React een focusbare regio (`tabIndex={0}`, `role="region"`), zodat je het met het toetsenbord kunt scrollen. Zonder naam blijft het een gewoon `<pre>`, zonder extra tabstop. In HTML zet je die attributen zelf. De tokens staan in `code-block.json` en nemen de waarden over van de eigen klasse `tc-code` van de Thema Configurator; de configurator gebruikt bij Exporteren nu CodeBlock, en `tc-code` is verwijderd. CodeBlock heeft een Figma-matrix met één variant en een tekst-property `code`.

### Thema Configurator: uitleg bij Kleur in één Details

De uitleg onder de kleurgroepen (Huisstijlkleur vastzetten, Schakeringen bijsturen, Hoe werkt de kleurafleiding? en de tabel Kleursterkte per spoor) staat nu in één Details met de summary "Informatie kleur opties", standaard dicht. De pagina Kleur opent zo op de kleurgroepen zelf.

### Thema Configurator: minder eigen UI

De toelichting onder de checkboxen bij Huisstijlkleur vastzetten en Gekoppelde lichtheid is nu een `Paragraph` met variant `small-print`, in plaats van de eigen klasse `tc-lock__feedback`. De contrastparen van de focusindicator staan in een `IconList`, met een groen vinkje of een rood uitroepteken naast de tekst, in plaats van de eigen lijst `tc-checks`.

### Thema Configurator: de scènes zijn de templates uit Storybook

De scènes in Weergave zijn nu de templates uit Storybook, in deze volgorde: de Kitchen Sink, de homepages, de detailpagina's en de pagina's van de formulierflow (introductie, de stappen, controle en bevestiging). De Select groepeert ze met een optgroup per soort. Het voorbeeld rendert de stories uit `packages/storybook/src/templates` zelf, dus wat je in Storybook ziet, zie je in de configurator met je eigen thema. De waarde van een scène is het id van de story in Storybook. Elke template wordt pas geladen als je hem kiest. Links en formulieren in het voorbeeld navigeren niet. De eigen scènes Componenten, Pagina, Formulier, Artikel en Typografie zijn verwijderd; de configurator opent met de Kitchen Sink.

### Thema Configurator: onderdelen als menu met detailpagina's

In de Drawer Configureren hebben de onderdelen zelf ook een menu met MenuButtons naar een detailpagina. Kleur heeft een pagina per kleurgroep, in plaats van uitklappers; daaronder staan de knop "Kleurgroep toevoegen" en de uitleg over vastzetten, bijsturen en de kleurafleiding, uitgeschreven. Typografie heeft Lettertypen, Lettergroottes, Regelhoogte en Viewport, Ruimte een pagina per concept, Interactie Focus, Beweging en Klikdoel. "Over de Thema Configurator" gaat nu over de hele configurator en staat uitgeschreven, zonder Details. "Zet terug naar Start-thema" is een Subtle Button in de ActionGroup, ver van de LinkButton "Over de Thema Configurator". Onder `lg` staat de titel in de PageHeader op twee regels.

### Thema Configurator: voorbeeld op de hele pagina, instellingen in zijpanelen

De configurator opent nu met alleen het voorbeeld van de scène Componenten. Bovenaan staat een PageHeader met links Configureren, in het midden de titel en rechts Weergave. Configureren opent een niet-modale Drawer van links met een menu (Kleur, Typografie, Ruimte, Vorm, Schaduw, Interactie), daaronder Exporteren, Importeren en Delen, en als LinkButtons "Zet terug naar Start-thema" en "Over de Thema Configurator". Tussen de drie secties zit dezelfde ruimte als in de Drawer van de PageHeader. Elk item opent een detailpagina in dezelfde Drawer, met Terug in de header en een schuifanimatie naar rechts en terug naar links. Weergave opent een Drawer van rechts met scène, modus, viewport en dichtheid. Vanaf `lg` schuift het voorbeeld opzij voor een open zijpaneel; op een klein scherm staat er één tegelijk open.

De interface van de configurator is nu Start dark en information-dense; het voorbeeld houdt zijn eigen dichtheid. De tabs en de SegmentedControls zijn vervangen door het menu en door radiobuttons. De kandidaten SegmentedControl en Tabs en de strook met componenten bij Vorm en Schaduw zijn verwijderd. Exporteren, Importeren (voorheen "inlezen") en Delen zijn elk een eigen pagina.

### Huisstijlkleur vastzetten werkt ook in dark mode

Een vastgezette huisstijlkleur (`lock` in `theme.config.json`) gold alleen in light mode. In dark mode kregen `color-default`, `border-default` en `inverse-bg-default` elk hun eigen afgeleide kleur, en geen daarvan was de huisstijlkleur. Nu komt in dark mode op alle vastgezette rollen één kleur: de basiskleur met dezelfde tint en chroma in OKLCH, zo weinig lichter gemaakt als nodig is voor de strengste eis van die rollen. Dat is 4.5:1 op bg-default als `color-default` erbij zit, anders 3:1. Met `inverse-bg-default` erbij moet ook de donkere inverse tekst leesbaar zijn. Haalt de basiskleur de eis al, dan blijft hij precies gelijk. Hover en active worden van die kleur afgeleid, net als in light mode. Rollen die niet vastgezet zijn, veranderen niet.

Voor een kleur die lichter is dan de achtergrond geeft meer OKLCH-lichtheid bij gelijke tint en chroma altijd meer contrast, ook als de kleur buiten sRGB valt en wordt teruggebracht. De eerste lichtheid die slaagt, is dus de kleur die het dichtst bij de huisstijl ligt. Geen enkel thema gebruikt `lock` op dit moment, dus de tokens van Start veranderen niet. De configurator toont in dark mode onder elke vastgezette rol dezelfde hex, met de afwijking van de huisstijlkleur (ΔE).

### Taalregel: documentatie in het Nederlands, code in het Engels

CLAUDE.md heeft een nieuwe kritieke regel (11). Documentatie, READMEs, Storybook-docs, token-descriptions en teksten voor eindgebruikers zijn Nederlands. Comments, namen in code, story-exports, manifest-velden, testnamen, scriptmeldingen en commit-berichten zijn Engels. Bestaande bestanden worden in aparte PR's per package omgezet.

### Documentatie vertaald naar het Nederlands

`docs/`, de root-README, `CONTRIBUTING.md` en de READMEs van `core`, `design-tokens`, `theme-engine`, `components-html`, `components-react` en `components-web` zijn nu Nederlands. Comments in codevoorbeelden blijven Engels. De koppen `## Version x.y.z` in deze changelog blijven ongewijzigd, omdat `scripts/release-notes.mjs` ze leest. Het verouderde aantal van 12 tokenconfiguraties is gecorrigeerd naar 8 (2 thema's × 2 modi × 2 projecttypes).

### Code-comments vertaald naar het Engels

De comments in `theme-engine`, `theme-configurator`, `design-tokens`, `components-html`, `components-react`, `storybook`, `figma-plugin`, `figma-sync` en de scripts en tests in de root zijn nu Engels: `//`, `/* */` en JSDoc, inclusief de comments in `@example`-blokken. Er verandert geen code. Voorbeeldteksten die een eindgebruiker ziet, zoals labels en alt-teksten, blijven Nederlands, net als verwijzingen naar Nederlandse koppen in de READMEs.

Een uitzondering staat nu in regel 11 van CLAUDE.md: de JSDoc boven de props in een `*Props`-interface van `components-react` blijft Nederlands. react-docgen zet die tekst in de Controls-tabel van Storybook, dus een lezer van de docs ziet hem.

Nog Nederlands, en buiten deze ronde gelaten: de velden `purpose` en `reason` in de `*.manifest.json`-bestanden, een deel van de testnamen, de meldingen van de figma-plugin smoke test en een deel van de scriptmeldingen.

### Storybook-docs: koppeling via `<Meta of>` beschreven zoals hij werkt

`docs/05-storybook-configuration.md` sprak zichzelf tegen: de stappen voor een nieuw component zeiden dat je `DocsPage` uit de `.docs.mdx` importeert en `parameters.docs.page` zet, terwijl een opmerking verderop zei dat die circulaire import Storybook laat crashen. Geen van beide klopte. Elke docs-pagina hangt aan het component via `<Meta of>` in de MDX (tag `attached-mdx` in de Storybook-index), en `parameters.docs.page` doet zonder autodocs niets. De docs beschrijven nu dat patroon, zonder `DocsPage`-import; de oudere stories-bestanden die hem nog hebben werken gewoon. Daarnaast wijzen drie links in de inhoudsopgave van `docs/06-css-naming-conventions.md` weer naar bestaande koppen.

### TextInput, TextArea, Select: uitgeschakeld veld toont weer de disabled-stijl

Een uitgeschakeld tekstveld kreeg de read-only-stijl, met een transparante rand, in plaats van de disabled-stijl (#554). Een `disabled` `<input>` of `<textarea>` matcht ook `:read-only`, en die regel stond na de `:disabled`-regel, met dezelfde specificiteit. Zichtbaar werd het bij ColorInput, waar de kleurkiezer de disabled-rand wel had.

- **CSS:** in `text-input.css` en `text-area.css` staat de `:disabled`-regel nu na `:read-only`. Geen hogere specificiteit, en hover sluit disabled en read-only nog steeds uit. Dat geldt ook voor de velden die op `dsn-text-input` bouwen, zoals DateInput, TimeInput, SearchInput en ColorInput.
- **Select:** `.dsn-text-input.dsn-select:disabled` zet nu ook `--dsn-text-input-disabled-color`; de `:read-only`-regel van Select zette de gewone tekstkleur terug.
- **Figma:** in de sets TextInput, TextArea en Select veranderen alleen de varianten met `disabled=true` (28, 20 en 7): rand of tekstkleur volgt nu de disabled-tokens.

### ColorInput: een kleur intypen in elk CSS-formaat, of kiezen met de kleurkiezer

Nieuw component ColorInput (#546), uit de kandidaten van de theme configurator.

- **HTML/CSS:** `dsn-color-input` met de native `input type="color"` (`dsn-color-input__picker`, een pointer target groot) en een `dsn-text-input` (`dsn-color-input__text`, monospace) voor een kleur in elk CSS-formaat, zoals `oklch()`. De kiezer volgt hover en disabled van het tekstveld; invalid staat alleen op het tekstveld. Export `@dsn-starter-kit/components-html/color-input`.
- **React:** `ColorInput` met `id`, `value`, `pickerValue` (dezelfde kleur als `#rrggbb`), `pickerLabel` (visueel verborgen label van de kiezer), `onChange`, `onPick` en `invalid`. De ref wijst naar het tekstveld. De React-CSS importeert ook `text-input.css`, zodat ColorInput los te gebruiken is.
- **Tokens:** `color-input.json`, met de toestanden hover en disabled voor de kiezer erbij.
- **Manifest en Figma:** `color-input.manifest.json` en de matrix `color-input.js` met de assen `state`, `disabled` en `invalid`. Het tekstveld is een TextInput-instance; het kleurvlak is een pseudo-element en staat als `warnings`-regel in de matrix.
- **Theme configurator:** gebruikt het systeemcomponent; `candidates/ColorInput/` is weg.

### RangeInput: een getal kiezen binnen een bereik, met een schuifregelaar

Nieuw component RangeInput (#548), uit de kandidaten van de theme configurator.

- **HTML/CSS:** `dsn-range-input` met de native `input type="range"` (`dsn-range-input__input`), gekleurd met `accent-color`, en de waarde ernaast (`dsn-range-input__value`, `aria-hidden`; de regelaar leest hem voor via `aria-valuetext`). De input is een pointer target hoog. Export `@dsn-starter-kit/components-html/range-input`.
- **Variant met invulveld:** `dsn-range-input--editable` zet een `dsn-text-input` met `inline-size-sm` (`dsn-range-input__number`) in plaats van de waarde, zodat de gebruiker de waarde ook kan typen. Dat helpt mensen die een regelaar niet precies kunnen bedienen. In React is dat `editable`: het veld krijgt het id `{id}-number`, het label wijst ernaar en de regelaar krijgt dezelfde naam via `aria-labelledby`. Tijdens het typen schuift de regelaar mee; bij blur en Enter wordt de waarde begrensd op `min`/`max` en afgerond op `step`, zonder foutmelding.
- **Tokens:** `range-input.json`; `accent-color` verwijst naar `form-control.accent-color`, net als Checkbox en Radio (de kandidaat gebruikte `accent-1-inverse.bg-default`).
- **Manifest en Figma:** `range-input.manifest.json` en de matrix `range-input.js` met de assen `state`, `disabled` en `editable`. Rail en knop tekent de browser zelf; de matrix meldt dat met een `warnings`-regel.
- **Theme configurator:** gebruikt het systeemcomponent; `candidates/RangeInput/` is weg.

### Popover, PopoverMenu: plaatsing bij de trigger met CSS Anchor Positioning

Popover en PopoverMenu zetten zich nu met CSS Anchor Positioning bij hun trigger, ook in de HTML/CSS-laag zonder JavaScript (#425, DR-2026-19). In de HTML/CSS-laag stond een popover tot nu toe nooit bij zijn trigger: zonder wrapper linksboven in beeld, met de wrapper uit de docs net onder beeld (gemeten op `main` in Chrome 158: y=818 in een viewport van 813px). De docs zeiden dat hij gecentreerd stond.

- **CSS:** een popover die opent via `popovertarget` (of `commandfor`, of `showPopover({ source })`) heeft zijn trigger als impliciet anker. Per `placement`-modifier zet `position-area` hem in het juiste vak, met `self-*`-waarden zodat `start` en `end` ook in een RTL-blok op een LTR-pagina spiegelen. Met `position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline` klapt hij om als er geen ruimte is. De afstand tot de trigger is een marge van `--dsn-space-block-sm` of `--dsn-space-inline-sm`. Zonder ondersteuning (Safari vóór 26, Firefox vóór 147) staat hij midden in beeld.
- **React:** `usePopover` opent met `showPopover({ source: trigger })` als de browser Anchor Positioning en de optie `source` kent (Chrome 137, Safari 26, Firefox 147); de popover schuift dan mee bij scrollen, wat de JS-plaatsing niet deed. Anders zet `positionPopover()` hem zoals voorheen met JavaScript neer. Geen wijziging in de React-API.
- **Gemeten:** in Chrome 158 en Safari 27.2 alle gevallen goed (vier plaatsingen, LTR en RTL, omklappen bij de randen, `source`), ook met een RTL-blok op een LTR-pagina. Firefox 161 klopt op een pagina die helemaal LTR of helemaal RTL is, maar zet de popover verkeerd neer als zijn schrijfrichting afwijkt van die van `<html>`. Dat staat als bekend probleem in de docs.
- **Wrappers:** de wrappers van Popover en PopoverMenu zijn uitgefaseerd, zie het item hieronder.
- **Tests:** `supportsAnchoredPopover()` (detectie) en per pad of `usePopover` `source` meegeeft of inline `top` en `left` zet. jsdom kent Anchor Positioning niet, dus de plaatsing zelf is in de browser nagemeten.
- **Docs:** "Plaatsing" en "Zonder JavaScript" bij Popover en PopoverMenu, `docs/03-components.md`, en DR-2026-19.

### Popover, PopoverMenu: `dsn-popover-wrapper` en `dsn-popover-menu-wrapper` verdwijnen (uitgefaseerd)

**Wat verandert.** `dsn-popover-wrapper` en `dsn-popover-menu-wrapper` zijn uitgefaseerd, samen met de placement-regels voor een paneel zonder `popover`-attribuut binnen zo'n wrapper. Uitgefaseerd in 7.1.0; ze werken nog. Verdwijnt in 8.0.0, op zijn vroegst 12 februari 2027. Alleen de HTML/CSS-laag is geraakt: de React-componenten gebruiken de wrappers niet. Voorbeelden, docs en de Figma-matrices gebruiken ze niet meer; de gegenereerde Figma-sets zijn gelijk gebleven.

**Waarom.** Met het `popover`-attribuut staat het paneel in de top layer en zet CSS Anchor Positioning het bij de trigger (#425, DR-2026-19). Een wrapper is dan overbodig, en een paneel dat absoluut aan een wrapper hangt valt weg achter `overflow` en stacking contexts.

**Migratie.** Haal de wrapper weg, geef het paneel `popover` en een `id`, en zet `popovertarget` op de trigger. De `placement`-modifier blijft.

Voor:

```html
<div class="dsn-popover-wrapper">
  <button type="button" class="dsn-button dsn-button--default">
    <span class="dsn-button__label">Filters</span>
  </button>
  <div class="dsn-popover dsn-popover--placement-bottom" role="dialog">...</div>
</div>
```

Na:

```html
<button
  type="button"
  class="dsn-button dsn-button--default"
  popovertarget="popover-filters"
>
  <span class="dsn-button__label">Filters</span>
</button>
<div
  id="popover-filters"
  class="dsn-popover dsn-popover--placement-bottom"
  popover="auto"
  role="dialog"
  aria-labelledby="popover-filters-heading"
>
  ...
</div>
```

Voor PopoverMenu is het hetzelfde, met `dsn-popover-menu-wrapper` en `dsn-popover-menu`.

### ci: GitHub Release bij elke tag

Een gepushte tag stond op GitHub alleen onder Tags. De enige Release was 4.3.0, met de hand gemaakt, en die bleef daardoor "Latest" terwijl 7.0.0 al op npm stond.

- **Nieuwe job in `publish.yml`:** `github-release` draait na een geslaagde publish, alleen voor een tag, en maakt de Release aan. Hij heeft `contents: write`; de publish-job houdt `contents: read`. Bestaat de Release al, dan laat de job hem staan.
- **Tekst uit de changelog:** `scripts/release-notes.mjs` neemt de inleiding van `## Version x.y.z`, tot de eerste subkop, met een link naar de hele sectie op de tag. Bij een versie die twee keer in de changelog staat (de nummering van vóór 1.0.0) neemt hij de bovenste. Zonder sectie faalt de job.
- **Achteraf aangemaakt:** de Releases voor 5.0.0, 6.0.0 en 7.0.0, met hetzelfde script.
- **Docs:** "GitHub Release" onder "Publiceren naar npm" in `docs/04-development-workflow.md`.

### theme-configurator: afronding, kandidaat-componenten naar de backlog

De laatste stap van de theme configurator (#529, onderdeel van #520).

- **Kandidaten naar de backlog:** ColorInput (#546), ColorSwatch (#547) en RangeInput (#548) hebben een issue om systeemcomponent te worden, met een voorstel voor tokens, manifest en Figma-matrix. Tot die af zijn, blijven ze in `packages/theme-configurator/src/candidates/`.
- **SegmentedControl en Tabs blijven kandidaat, zonder issue:** de UI van de configurator staat nog open, en daar komt mogelijk een andere oplossing voor. `candidates/README.md` en hun eigen README zeggen dat.
- **Docs en deploy:** de verwijzingen naar de configurator vanuit de design-tokens README en de Storybook-introductie gingen al mee in 7.0.0. De deploy op GitHub Pages en de doorverwijzing vanaf `/color-palette-generator/` zijn gecontroleerd.
- **Test:** de test die de CSS-export vergelijkt met een echte build krijgt een time-out van 30 seconden. Alleen duurt hij ongeveer 1,3 seconde, maar met de hele suite ernaast ging hij over de standaardgrens van 5 seconden.

## Version 7.0.0 (December 1, 2026)

Major release. Het project type `default-fixed-space` is verwijderd: de bestanden `{theme}-{mode}-default-fixed-space.css`, de export `./css/scoped/density-default-fixed-space` en de klasse `.dsn-density-fixed-space` bestaan niet meer. Gebruik `default` of `information-dense`. Ook `<dsn-button variant="link">` in components-web is weg; die variant had nooit een stijl. Zichtbaar anders: de verduistering achter ModalDialog en Drawer komt nu uit de Backdrop-tokens (een andere kleur en 4px vervaging), en 126 kleurwaarden van Start zijn licht verschoven nu ze uit de theme engine komen. Wie thema, mode of dichtheid met klassen kiest, krijgt nu ook de componenttokens mee. Verder: de theme configurator (de opvolger van de color palette generator) met export als zip of CSS, thema's die de build zelf vindt plus de export `themes.json`, `autoComplete="bday"` op DateInputGroup, een FileInput die niet meer uit een smalle container loopt, een `api`-blok per component in de manifest, veel verbeteringen in Figma, en publiceren via npm Trusted Publishing in plaats van een token.

### ci: publiceren via npm Trusted Publishing

De publish-workflow gebruikt geen `NPM_TOKEN` meer, maar npm Trusted Publishing (OIDC): GitHub geeft de run een kortlevend ID-token en npm wisselt dat in als het package deze repository en `publish.yml` vertrouwt (#394). Het oude token moest elke 90 dagen opnieuw, met Bypass 2FA, en npm perkt zulke tokens in.

- **`publish.yml`:** zonder `NODE_AUTH_TOKEN` en zonder `registry-url` bij `setup-node`; die laatste schreef een `.npmrc` met een placeholder-token dat het OIDC-token in de weg kan zitten. `pnpm publish -r --provenance` blijft: pnpm pakt elk package in, herschrijft `workspace:*` naar echte versies en geeft de tarball aan `npm publish`, dat de uitwisseling doet.
- **Controle vooraf:** `scripts/check-npm-trusted-publishing.mjs` controleert dat npm minstens 11.5.1 is en doet per publiek package dezelfde OIDC-uitwisseling als npm bij het publiceren, zonder iets te publiceren. Hij draait vóór elke publish, zodat een ontbrekende trusted publisher de release stopt voordat er iets op npm staat.
- **`repository` in elk publiek package:** `url`, `directory`, plus `homepage` en `bugs`. Bij trusted publishing maakt npm zelf provenance aan, en de registry weigert dan een package zonder passende `repository.url` (422). De controle vooraf toetst dit veld, en dat deel werkt ook lokaal. Bijkomend voordeel: de package-pagina op npm linkt naar de repository en naar de issues. Versie 6.0.0 had overigens geen provenance, ondanks `--provenance` in de workflow: de publish-log toont geen ondertekening, dus de vlag kwam niet bij npm aan.
- **Modus `verify-oidc`:** de workflow handmatig starten met deze modus draait alleen die controle.
- **Docs:** "Publishing to npm" in `docs/04-development-workflow.md` beschrijft het instellen op npmjs.com, de controle, en de eerste publicatie van een nieuw publiek package.

### FileInput: loopt niet meer uit een smalle container

`.dsn-file-input` had geen maximale breedte. Een `<input type="file">` rekt niet mee met zijn container: hij is zo breed als de knop plus de tekst ernaast, in Chrome op een breed scherm 389,5px. In het instelpaneel van de theme configurator (384px) liep het veld 10px uit, en in Storybook op een viewport van 320px 25px, met een horizontale scrollbalk.

- **Begrensd op de container:** `max-inline-size: var(--dsn-form-control-inline-size-full)`. In een smalle container kort de browser de bestandsnaam in. Op een breed scherm verandert er niets: het veld houdt zijn eigen breedte, gemeten 389,5 bij 56px vóór en na.
- **Waarom niet `--dsn-form-control-max-inline-size`:** die 25rem van TextInput, Select en TextArea is breder dan het paneel van 384px, dus alleen die grens lost het niet op. Samen met `inline-size: 100%`, zoals bij TextInput, zou het veld op een breed scherm 25rem worden, nauwelijks breder dan zijn eigen 389,5px; een browser met een langere tekst naast de knop zou de bestandsnaam dan eerder inkorten dan nu.
- **Geen nieuwe token, geen wijziging in Figma:** het veld gebruikt de bestaande form-control-token, net als de andere velden. De gegenereerde Figma-set is gelijk gebleven.
- **Theme configurator:** de lokale regel `.tc-file-input` uit #542 is weg.
- **Docs:** de token-tabel van FileInput toont `--dsn-form-control-inline-size-full`, met uitleg over de breedte; `docs/03-components.md` noemt het ook.

### theme-configurator: export als zip of CSS, delen en inlezen

De configurator exporteert een thema dat direct in de starter kit past, of één CSS-bestand voor een project dat de packages van npm gebruikt (#528, onderdeel van #520).

- **Zip:** `theme.config.json`, `base.json`, `colors-light.json` en `colors-dark.json` in een map, met een README met de stappen (uitpakken, `pnpm build`) en zo nodig de Fontsource-fonts. Standaard vervangt het thema Start (map `start/`); "komt naast Start" geeft een map met de naam van het thema, die de build vanzelf vindt (#523). Met de standaardinstellingen is "vervangt Start" byte voor byte gelijk aan de bestanden in de repo.
- **Naam:** een veld voor de weergavenaam (`name` in `theme.config.json`). Daaruit volgt de map- en klassenaam (`Gemeente Utrecht` wordt `gemeente-utrecht`), gecontroleerd als mapnaam: geldig, geen bestaand thema, en hooguit 22 tekens voor de Figma-modes. Bij "komt naast Start" staat erbij hoeveel thema's in Figma passen (DR-2026-14).
- **CSS voor npm:** light en dark onder `dsn-theme-{naam}` en `dsn-mode-dark`, met precies de regels die de build in `css/scoped/{naam}-light.css` en `-dark.css` zou schrijven als het thema een map naast Start en Wireframe was: alle tokens die per thema verschillen plus wat ernaar verwijst, componenttokens inbegrepen, en een regel per dichtheid bij een eigen schaal. Plus de light-kleuren in een Hero met een afbeelding en, bij eigen duren, een `prefers-reduced-motion`-blok. De kop noemt de versie van `design-tokens` en de link naar de configurator. Met de standaardinstellingen zijn de tokens en waarden gelijk aan `start-light.css`, `start-dark.css` en `start-light-hero-image.css`.
- **Delen:** de config staat gecomprimeerd in de link (`#thema=…`, een paar honderd tekens) en gaat bij het openen voor de bewaarde sessie. Start zelf heeft geen hash. Een onbruikbare link meldt dat en laat het thema staan.
- **Inlezen:** een `theme.config.json` uit de zip of uit een themamap opent weer in de configurator; een bestand met fouten of zonder de kleurgroepen van Start meldt wat er mis is.
- **Weg:** de downloads per bestand en de Generieke JSON. De DTCG-, Tokens Studio- en Generic-functies uit de oude kleurgenerator zijn verwijderd.
- **theme-engine:** het scoped-algoritme staat nu in `scoped.ts` (`scopedFiles`, `readDeclarations`, `themeModeSelector`, `densitySelectors`); de token-build gebruikt het via `scoped.js`, met byte voor byte dezelfde output. `flattenTokens` doet de CSS-transforms van de build ook voor tijdwaarden (`1500ms` wordt `1.5s`) en hex-kleuren (kleine letters, zes cijfers), en geeft het `$type` mee. Met componenttokens erbij is elk thema in de repo zo token voor token gelijk aan `dist/css`.
- **Nieuwe dependency:** `fflate` in de configurator, voor de zip en de compressie van de link.

### design-tokens: thema's automatisch vinden

Een thema toevoegen is een map neerzetten in `packages/design-tokens/src/tokens/themes/` (#523, onderdeel van #520). Een thema stond op zeven plekken geregistreerd, plus een achtste die niet in het issue stond: `hero.css` importeerde het hero-bestand van elk thema apart.

- **De build vindt de thema's:** `src/config/themes.js` leest de mappen, met Start voorop en de rest op naam. Een map zonder `base.json`, `colors-light.json` of `colors-dark.json`, een naam met andere tekens dan kleine letters, cijfers en streepjes, of een ontbrekende `start` laat de build stoppen met alle problemen tegelijk. Start blijft het thema op `:root` en achter de standaardexports; wie Start vervangt, past de bestanden in `themes/start/` aan.
- **Weergavenaam:** `theme.config.json` kent `name` (in Start: "Start"). Zonder naam, of zonder `theme.config.json` zoals Wireframe, wordt het de mapnaam met een hoofdletter.
- **`dist/json/themes.json`:** de lijst die de build schrijft, met `id` en `name` per thema. Export `@dsn-starter-kit/design-tokens/themes.json`. De Storybook-toolbar en de themakeuze op de pagina Design Tokens lezen hem; de titel in de toolbar is nu "Start" in plaats van "Start Theme", en de thema's hebben geen eigen icoon meer.
- **Exports met wildcards:** de acht losse `css/scoped/*`-entries zijn twee patronen geworden, `./css/scoped/*` en `./css/scoped/*-hero-image-light` (de exportnaam wijkt daar af van de bestandsnaam `{thema}-light-hero-image.css`). Alle bestaande importpaden blijven werken; getest met Node, Vite en TypeScript.
- **Hero:** het nieuwe `css/scoped/hero-image` bevat de light-kleuren van alle thema's, en `hero.css` importeert alleen dat bestand. Zo krijgt een nieuw thema in een hero met afbeelding ook in dark mode zijn light-kleuren.
- **Figma:** de build stopt nog steeds boven de 10 modes van Figma Professional, maar legt nu uit waarom: elk thema krijgt drie Density-modes (DR-2026-14), dus er passen drie thema's in, en een vierde vraagt een andere indeling van de collections. De payload voor twee thema's is ongewijzigd. De smoke test van de plugin telt de verwachte modes uit `themes.json`.
- **figma-sync:** lost `@import` van een package op met Node, via de exports-map en zijn wildcards, in plaats van de map letterlijk te lezen.
- **Storybook:** `fromConfigName` kan een themanaam met een streepje aan (`gemeente-utrecht-light-default`).
- **Tests:** `tests/token-descriptions.test.ts` loopt alle themamappen af; `tests/theme-discovery.test.ts` dekt de volgorde, de naam, de fouten en de Figma-melding; `tests/package-exports.test.ts` begrijpt wildcards en lost elk scoped pad per thema op met Node.
- **Geprobeerd met een derde thema:** een kopie van Start met een andere accentkleur bouwde 12 configuraties, verscheen in de toolbar en de themakeuze, en kreeg in een hero met afbeelding zijn light-kleuren. De Figma-build gaf 9 Density-modes; met een vierde stopte hij met de uitleg.

### theme-configurator: vorm, schaduw, focus, beweging en klikdoel instellen

De tabs Vorm en Schaduw zijn gevuld, en er is een tab Interactie bij (#527, onderdeel van #520).

- **Vorm:** radius-presets Hoekig, Subtiel, Zacht (Start) en Rond, en een basisradius waaruit sm (de helft) en lg (het dubbele) volgen; per maat kun je afwijken. Kies welke radius formuliervelden krijgen. Lijndiktes thin, medium en thick in hele pixels, oplopend.
- **Schaduw:** intensiteit, afstand, vervaging en een tint uit een kleurgroep, voor sm, md en lg tegelijk. Dark mode krijgt vanzelf een sterkere schaduw (zoals Start: 60/40% tegenover 12/6%). Intensiteit 0 maakt de schaduwkleuren transparant, zoals Wireframe. Elke schaduw houdt de drie lagen van Start, zodat `shadow.js` en de Figma effect styles hem blijven lezen.
- **Focus:** achtergrond, tekst, outline en inverse ring per modus, met de contrastparen erbij: tekst 4,5:1 op de focusachtergrond, outline 3:1 op de pagina, inverse ring 3:1 op een inverse vlak. Het voorbeeld neemt de kleuren pas over als elk paar voldoet. Stijl, dikte (minimaal 2px) en afstand van de outline.
- **Beweging:** de duur van fast, normal, slow en slower en de easing van default, enter, exit en move (presets of een eigen `cubic-bezier()`), met een voorbeeld dat stilstaat bij verminderde beweging. Het voorbeeld van het thema zet na een gewijzigde duur het `prefers-reduced-motion`-blok opnieuw, zodat verminderde beweging blijft winnen.
- **Klikdoel:** vanaf 48px (3rem), alleen groter.
- **Strook op componenten:** bij Vorm en Schaduw staan Button, TextInput, Card, StatusBadge, de drie schaduwen en de focusstaat met het thema, in een eigen iframe.
- **Export:** de schaduw- en focuskleuren komen in `colors-light.json` en `colors-dark.json`, de rest in `base.json`. Met standaardinstellingen blijven alle bestanden gelijk aan Start.
- **Na een kleurwijziging:** haalt een focuskleur zijn contrast niet meer, of verdwijnt de groep van de schaduwtint, dan zet de configurator dat deel terug op Start en meldt het.
- **theme-engine:** `theme.config.json` kent `shape`, `shadow`, `focus`, `motion` en `pointerTarget`, met validatie (ook het focuscontrast). `readThemeSettings` leest ze uit de bestanden van een thema, `applyBaseSettings` en `applyColorSettings` schrijven ze terug. `tests/theme-colors.test.ts` bewaakt dat de JSON klopt met een config die ze heeft.

### design-tokens: een thema met een eigen fluid schaal bouwt

Een thema met eigen lettergroottes, ruimte of viewport, zoals een export uit de theme configurator, liet `pnpm build:tokens` stoppen bij de scoped CSS zolang Wireframe de schaal van Start hield. Een fluid maat is in default een uitgerekende `clamp()` per thema en in information-dense een `var()` naar de min-waarde, dus de declaratie verschilde per thema én per dichtheid. Gemeten met een modulaire schaal in Start: 49 tokens.

- **Op één element wint het themabestand:** verschilt een declaratie in een themabestand per dichtheid, dan krijgt hij daar een regel per dichtheid (binnen een dense container, default binnen dense of op hetzelfde element, dense op hetzelfde element), met de specificiteit van de themaklasse. Het dichtheidsbestand houdt specificiteit 0 voor wat per thema verschilt, zoals al bij de padding van formuliervelden. De klassenroute geeft zo ook met een eigen schaal exact de waarden van de volledige config, in elke importvolgorde. DR-2026-18 is herzien (regel 4).
- **Zonder eigen schaal verandert er niets:** de output van de build is byte voor byte gelijk.
- **Met een eigen schaal zijn de themabestanden groter:** 1239 tokens in plaats van 906, 98 kB in plaats van 68 kB (gzip 9,4 tegen 6,1 kB).
- **Grens:** staan er boven een themaklasse een dense container, daarin een default container en daarin weer een dense container, dan krijgt het element met de themaklasse de maten van default. Een dichtheidsklasse op hetzelfde element als de themaklasse, een container erboven, en `dsn-density-default` binnen een dense container kloppen wel.
- **Tests:** `tests/scoped-tokens.test.ts` draait elk scenario ook op een tijdelijke build met een eigen schaal in Start, met zes nieuwe scenario's waarin een dichtheidscontainer boven een themaklasse staat (twintig in totaal, in twee importvolgordes). `tests/scoped-tokens-build.test.ts` legt de regels per dichtheid vast in plaats van het stoppen.
- **theme-configurator:** de export waarschuwt niet meer bij een eigen schaal (`hasOwnFluidScale` en de Note "Eigen schaal" zijn weg).

### theme-configurator: typografie en ruimte instellen

De tabs Typografie en Ruimte van de configurator zijn gevuld (#526, onderdeel van #520).

- **Lettertypen:** een font per rol (broodtekst, koppen, monospace) uit een vaste lijst van negentien open-source fonts (alle SIL Open Font License 1.1), gegroepeerd in Sans-serif, Serif en Monospace. De Start-fonts Fira Sans en Fira Mono staan erin. Je kiest alleen gewichten die de font echt heeft; bij een andere font schuift een gewicht naar het dichtstbijzijnde. Het voorbeeld laadt fonts die `@dsn-starter-kit/core` niet al laadt via Fontsource op jsDelivr, met vastgezette versies.
- **Lettergroottes:** een handmatige schaal (min en max per maat, standaard de waarden van Start) of een modulaire (basis en ratio voor de kleinste en de grootste viewport, met de bekende ratio's als presets en een eigen ratio). Met uitleg bij beide, een tabel in px en een grafiek van elke maat over het viewportbereik.
- **Regelhoogte per maat,** met een hint als `sm` of `md` (broodtekst) onder 1,5 komt.
- **Viewportbereik:** de kleinste en de grootste viewport van de fluid schaal; min moet kleiner zijn dan max, anders blijft de oude waarde staan met een foutmelding.
- **Ruimte:** basiseenheid, groeifactor en per concept (block, inline, text, column, row) een tabel met vermenigvuldigers, de waarde in px en een balkje. Maten tot en met 2px groeien niet mee, zoals in Start.
- **Voorbeeld:** een nieuwe scène Typografie met elke maat, koppen, lopende tekst en code. `resolveTheme` en `changedTokens` rekenen nu met de dichtheid van het voorbeeld: in Compact staan tekst en ruimte op hun min-waarde, net als in de build.
- **Export:** `base.json` is te downloaden, op het sjabloon van Start; met standaardinstellingen blijft hij byte voor byte gelijk aan Start. Bij andere fonts noemt de export de packages `@fontsource/{font}` en de imports per gewicht.
- **theme-engine:** `theme.config.json` kent de optionele sleutels `typography`, `viewport` en `space`, met validatie (onbekende sleutels op het hoogste niveau worden nu geweigerd). `readBaseSettings` leest ze uit een `base.json`, `applyBaseSettings` schrijft ze terug in de vorm van Start (rem, en bij een handmatige schaal max als `calc(min * factor)`). Start heeft ze niet in zijn config; zonder deze sleutels blijft `base.json` zoals hij is. Een nieuwe test in `tests/theme-colors.test.ts` bewaakt dat `base.json` klopt met een config die ze wel heeft.
- **Opgelost in de configurator:** visueel verborgen labels lieten de pagina zelf scrollen (het paneel is nu hun containing block), en een open groep met een brede tabel maakte het paneel breder dan 320px.

### theme-configurator: huisstijlkleur vastzetten en schakeringen bijsturen

Kleur in de configurator gaat verder dan één basiskleur per groep (#525, onderdeel van #520).

- **Vastzetten:** zet de huisstijlkleur exact op `color-default`, `border-default` en `inverse-bg-default`, los of alle drie tegelijk, in light mode. Per rol staan de gehaalde ratio, de eis en de APCA-waarde erbij. Haalt de kleur een eis niet, dan is de rol niet aan te vinken en stelt de configurator de dichtstbijzijnde donkerdere kleur voor, over te nemen met één knop. Hover en active worden van de vastgezette kleur afgeleid. Dark mode leidt af zoals altijd en toont hoe ver hij afwijkt (ΔE).
- **Schakeringen bijsturen:** per groep lichtheid (alleen met gekoppelde lichtheid uit), chroma en een tintverschuiving naar de donkere stappen, met een grafiek van lichtheid, chroma en tint per stap.
- **Verwijzen:** een groep kan een andere groep in zijn geheel volgen, ook de inverse; de export schrijft verwijzingen, zoals Start.
- **APCA:** elke swatch toont de APCA-waarde (Lc) naast de WCAG 2-ratio.
- **Kandidaat RangeInput:** de schuifregelaar van de browser met de waarde ernaast; gebruikt voor de intensiteit en de curves.
- **theme-engine:** `theme.config.json` kent per groep `lock`, `curves` en `linkedLightness`. De validatie weigert een vastzetting die de eisen niet haalt, zodat geen instelling een export met een contrastfout oplevert; een test loopt alle combinaties langs.
- **Sneller:** een groep rendert zijn inhoud pas als hij open is, en het voorbeeld volgt de instellingen uitgesteld, zodat schuifregelaars vloeiend blijven.

### theme-configurator: nieuwe opzet met live voorbeeld

De configurator is opnieuw opgezet, met de componenten van de starter kit en een live voorbeeld (#524, onderdeel van #520).

- **Instellen en voorbeeld naast elkaar:** vanaf `lg` het instelpaneel links en het voorbeeld rechts; op een kleiner scherm kies je bovenin tussen Instellen en Voorbeeld. Werkt vanaf 320px breed, zonder horizontale scroll.
- **Voorbeeld:** vier scènes (Componenten, Pagina met inverse Hero en PageFooter, Formulier volgens `docs/07-form-flow-patterns.md`, Artikel), in light of dark, op 360, 768 of 1280 pixels of passend, en in de dichtheid standaard of compact. Een viewport breder dan de ruimte wordt verkleind getoond.
- **Dogfooding:** de configurator zelf is Start dark en gebouwd met `components-react`. Het voorbeeld staat in een iframe met een eigen document, zodat een wijziging alleen het voorbeeld raakt; een test bewijst dat.
- **Kandidaat-componenten:** SegmentedControl, Tabs, ColorInput en ColorSwatch, in `packages/theme-configurator/src/candidates/`. Ze hebben definitieve `dsn-`-namen, een HTML/CSS-laag, een React-wrapper, tests en een README met de status "kandidaat". Systeemcomponent worden ze via #529.
- **Alle functies van de generator zijn er weer:** kleurgroepen, eigen groepen, intensiteit, HEX en OKLCH, inverse, contrastbadges, kopiëren (gemeld via een live region) en de export.

### design-tokens: omschakelen met klassen geldt nu ook voor componenten

Wie thema, mode of dichtheid met klassen koos (`css` plus `css/scoped/*`, de route uit `docs/00-getting-started.md`), kreeg alleen andere primitieven. Componenttokens zoals `--dsn-button-default-color` staan op `:root` als `var()` en worden daar opgelost, dus een knop in een container met `dsn-theme-start dsn-mode-dark` hield de tekstkleur van light: donkere tekst op een donkere achtergrond. In Chromium gemeten weken in Start dark 324 van de 1485 tokens af van `css/dark`. Met `dsn-theme-wireframe` veranderden lettertype, radii en lijnen helemaal niet mee, en `dsn-density-dense` liet koppen, marges en paddings fluid.

- **Scoped bestanden herhalen hun afhankelijken:** `css/scoped/{start,wireframe}-{light,dark}` bevatten nu elke token die per thema of mode verschilt plus alles wat ernaar verwijst (906 tokens, was 337), `css/scoped/density-*` hetzelfde voor dichtheid (340, was 60 en 62). De declaraties komen letterlijk uit de volledige configs. De klassenroute geeft zo exact dezelfde waarden als de volledige config van die combinatie, ook gecombineerd en genest, in elke importvolgorde (DR-2026-18).
- **`dsn-density-default` bestaat nu:** `css/scoped/density-default` stond alleen op `:root`, waardoor de klasse uit de documentatie niets deed. Hij zet binnen een dense container de default-maten terug.
- **Nieuwe browsertest:** `tests/scoped-tokens.test.ts` vergelijkt in Chromium (Playwright) veertien scenario's met de volledige config, `tests/scoped-tokens-build.test.ts` legt de afleidingsregels vast. `playwright` is een devDependency van de root, en de CI-job die `pnpm test` draait installeert Chromium. Lokaal: `pnpm exec playwright install chromium`.
- **Ongewijzigd:** de volledige configs (`css`, `css/dark`, SCSS, JS, JSON), de hero-image-bestanden en Storybook, die de volledige config op `:root` laadt. De exports blijven gelijk; `variables-dark-scoped.css` volgt `scoped/start-dark.css`.

### Geen hardgecodeerde fallbacks meer in de component-CSS

Na de vorige wijziging stonden er nog een paar hardgecodeerde waarden in een `var()`-fallback, in strijd met regel 2 in `CLAUDE.md`.

- **Breedtes van zijbalk en inhoudsopgave zijn tokens:** `--dsn-sidebar-layout-sidebar-inline-size` (`20rem`) en `--dsn-sidebar-layout-toc-inline-size` (`16rem`) staan nu in `tokens/components/sidebar-layout.json`. Namen en waarden blijven gelijk, en overschrijven per pagina met een `style` op de `dsn-sidebar-layout` werkt nog steeds. De docs van With Sidebar Page noemden `16rem` als breedte van de zijbalk; dat is altijd `20rem` geweest. PageBody en With Sidebar Page hebben nu een token-tabel, en de verouderde sectie "Toekomstige uitbreiding: side navigation" bij PageBody beschrijft nu `dsn-sidebar-layout`.
- **Scroll-schaduw van ModalDialog en Drawer:** `var(--dsn-color-shadow-scroll, rgba(0, 0, 0, 0.12))` is `var(--dsn-color-shadow-scroll)`. De token bestaat in elk thema en elke mode, dus de fallback gold nooit.
- **Geen schijn-fallback meer voor `color-mix()`:** Backdrop en het `::backdrop` van ModalDialog en Drawer hadden vóór de `color-mix()`-regel een losse regel `background-color: var(--dsn-backdrop-background-color)`. Die werkte niet als fallback: een declaratie met `var()` is bij het parsen altijd geldig, dus de `color-mix()`-regel wint ook in een browser zonder `color-mix()`, blijkt pas bij de berekende waarde ongeldig, en de achtergrond wordt transparant. De regel is weg, en er komt geen `@supports`-tak voor in de plaats: de kleurtokens zelf zijn al `oklch()` en `color-mix()`, en die vragen dezelfde browserversies. Bij `::backdrop` was de regel sowieso dode code, want custom properties erven pas naar `::backdrop` vanaf Chrome 122, Firefox 120 en Safari 17.4. Niets verandert zichtbaar.
- **Backdrop-docs:** "Wel gebruiken als" raadde Backdrop aan achter een Modal Dialog of Drawer, terwijl die een eigen `::backdrop` hebben. Backdrop is nu bedoeld voor een eigen modaal patroon zonder `<dialog>`. De sectie over de z-index klopt weer: ModalDialog en Drawer staan in de top layer en hebben geen `z-index` nodig.
- **`tests/css-token-references.test.ts`:** de twee breedtes staan niet meer in `NOT_A_TOKEN`.

### ModalDialog en Drawer: de verduistering komt uit de Backdrop-tokens

Het `::backdrop` van ModalDialog en Drawer las `var(--dsn-backdrop-background, rgba(0, 0, 0, 0.5))` en `var(--dsn-backdrop-blur, blur(2px))`. De eerste token bestaat niet (hij heet `--dsn-backdrop-background-color`), dus in elk thema en elke mode gold de hardgecodeerde fallback van 50% zwart. De tweede gaf `backdrop-filter: 4px`, een ongeldige waarde: er werd niets vervaagd.

- **Zelfde opbouw als Backdrop:** `background-color` met `color-mix()` op `--dsn-backdrop-background-color` en `--dsn-backdrop-opacity`, en `backdrop-filter: blur(var(--dsn-backdrop-blur))`. Geen hardgecodeerde fallbacks meer.
- **Zichtbaar anders:** in Start light is de verduistering nu `oklch(0.424 0 0)` op 50% in plaats van zwart op 50%, in Start dark `oklch(0.12 0 0)` op 50%, en de pagina erachter vervaagt 4px. In Wireframe blijft het zwart op 50%, nu ook met vervaging.
- **Nieuwe test `tests/css-token-references.test.ts`:** elke `var(--dsn-...)` in components-html en in de shadow-CSS van components-web wijst naar een token, naar een custom property die de CSS zelf zet, of naar een benoemde uitzondering. Een custom property die de CSS zet en die geen token is, moet ook gelezen worden, zodat een tikfout in een override-lijst opvalt.
- **Docs:** de token-tabellen van ModalDialog en Drawer tonen de drie Backdrop-tokens; Backdrop en `docs/03-components.md` noemen dat de `::backdrop` dezelfde tokens gebruikt.

### design-tokens: Wireframe krijgt de kleur van de Backdrop

- **Backdrop dimt nu ook in Wireframe:** `dsn.backdrop.background-color` stond alleen in Start. In de configs van Wireframe bestond `--dsn-backdrop-background-color` daardoor niet, en de Backdrop (`.dsn-backdrop`) was er transparant: hij vervaagde de pagina alleen. De token staat nu in `themes/wireframe/colors-light.json` en `colors-dark.json`, met dezelfde verwijzingen als Start: `neutral-inverse.bg-document` in light en `neutral.bg-document` in dark. In Wireframe is dat in beide modes zwart, op de dekking van `dsn.backdrop.opacity`.
- **Nieuwe test `tests/theme-token-parity.test.ts`:** elk thema definieert in `colors-light.json`, `colors-dark.json` en `base.json` dezelfde tokens als Start, en light en dark van een thema hebben dezelfde tokens. Een token die in één thema ontbreekt, laat nu de tests falen in plaats van stil een lege custom property op te leveren.

### theme-configurator: de color palette generator heet nu theme configurator

Het fundament voor de theme configurator (#522, onderdeel van #520).

- **Nieuwe naam en URL:** het package heet `@dsn-starter-kit/theme-configurator` (`packages/theme-configurator/`) en staat op `/theme-configurator/`. Het oude adres `/color-palette-generator/` stuurt door.
- **Begint bij Start:** de configurator start met de basiskleuren en verwijzingen uit `themes/start/theme.config.json`, niet meer met eigen standaardkleuren. De tien groepen van Start blijven staan; eigen groepen kun je toevoegen, hernoemen en verwijderen.
- **Export op het sjabloon van Start:** `colors-light.json` en `colors-dark.json` zijn het volledige bestand van Start met de ingestelde kleuren; schaduw, focus, beschrijvingen en de rest gaan ongewijzigd mee. Nieuw is de export van `theme.config.json`: zet die in `themes/start/` en `pnpm build:tokens` schrijft de kleuren. Met de standaardinstellingen is de export byte voor byte gelijk aan Start, en een test bouwt hem met de Style Dictionary-config.
- **Sessie bewaard:** de laatste instellingen blijven in localStorage. "Terug naar Start" begint opnieuw.
- **theme-engine:** de fluid-berekening (`toPx`, `splitTopLevel`, de clamp-formule) verhuist uit `config.js` naar `@dsn-starter-kit/theme-engine`, zodat de configurator dezelfde `clamp()` uitrekent als de build. De build-output is ongewijzigd. Nieuw zijn ook `mergeTokenTrees` en `flattenTokens`, waarmee de configurator alle semantische tokens uitrekent zoals de build ze in CSS schrijft (`resolveTheme`).
- **`.claude/launch.json`:** de configurator start op poort 5174; de poort ging eerst niet door.

### design-tokens: Start-kleuren komen uit de theme engine

De kleurgroepen van Start worden niet meer met de hand bijgehouden. `themes/start/theme.config.json` legt per groep een basiskleur vast, of een verwijzing naar een andere groep, en `pnpm --filter @dsn-starter-kit/design-tokens generate:colors` schrijft daaruit `colors-light.json` en `colors-dark.json` (#521).

- **Nieuw privé package `@dsn-starter-kit/theme-engine`:** de rekenlogica van de color palette generator (kleurgroepen in OKLCH met de WCAG-contrastregels), nu gedeeld door de generator en de token-build. Het package heeft geen build: Node, Vite en Vitest lezen de TypeScript-bron direct.
- **Kleuren licht verschoven:** 126 van de 600 kleurwaarden veranderen, met een maximale afwijking van ΔEOK 0,043. Lichtheid en tint blijven vrijwel gelijk; vooral de chroma (verzadiging) verschuift, vooral in hover, active en subtle in dark mode. Volgens CSS Color 4 zie je een verschil pas vanaf ongeveer 0,02. Deze tokens gaan daaroverheen:

| Mode  | Token                            | Was                        | Wordt                      | ΔEOK  |
| ----- | -------------------------------- | -------------------------- | -------------------------- | ----- |
| dark  | `accent-1-inverse.bg-active`     | `oklch(0.665 0.18 255.8)`  | `oklch(0.665 0.148 255.8)` | 0,032 |
| dark  | `accent-1-inverse.bg-hover`      | `oklch(0.625 0.176 255.8)` | `oklch(0.625 0.148 255.8)` | 0,028 |
| dark  | `accent-1.border-active`         | `oklch(0.6 0.203 255.8)`   | `oklch(0.6 0.164 255.8)`   | 0,039 |
| dark  | `accent-1.border-hover`          | `oklch(0.56 0.19 255.8)`   | `oklch(0.56 0.164 255.8)`  | 0,026 |
| dark  | `accent-1.color-subtle`          | `oklch(0.68 0.133 255.8)`  | `oklch(0.68 0.112 255.8)`  | 0,021 |
| dark  | `negative-inverse.bg-hover`      | `oklch(0.645 0.241 29.2)`  | `oklch(0.645 0.217 29.2)`  | 0,024 |
| dark  | `negative.color-subtle`          | `oklch(0.68 0.197 29.2)`   | `oklch(0.68 0.164 29.2)`   | 0,033 |
| dark  | `positive-inverse.bg-active`     | `oklch(0.66 0.19 148.2)`   | `oklch(0.66 0.158 148.2)`  | 0,032 |
| dark  | `positive.color-active`          | `oklch(0.8 0.145 148.2)`   | `oklch(0.8 0.102 148.2)`   | 0,043 |
| dark  | `positive.color-hover`           | `oklch(0.76 0.135 148.2)`  | `oklch(0.76 0.114 148.2)`  | 0,021 |
| dark  | `positive.color-subtle`          | `oklch(0.68 0.127 148.2)`  | `oklch(0.68 0.107 148.2)`  | 0,020 |
| dark  | `warning.color-hover`            | `oklch(0.76 0.163 58.3)`   | `oklch(0.76 0.137 58.3)`   | 0,026 |
| dark  | `warning.color-subtle`           | `oklch(0.68 0.154 58.3)`   | `oklch(0.68 0.129 58.3)`   | 0,025 |
| light | `negative-inverse.border-subtle` | `oklch(0.674 0.159 29.2)`  | `oklch(0.675 0.133 29.2)`  | 0,026 |
| light | `positive-inverse.border-active` | `oklch(0.831 0.123 148.2)` | `oklch(0.83 0.087 148.2)`  | 0,036 |
| light | `warning-inverse.border-hover`   | `oklch(0.77 0.125 58.3)`   | `oklch(0.77 0.105 58.3)`   | 0,020 |
| light | `warning-inverse.border-subtle`  | `oklch(0.64 0.125 58.3)`   | `oklch(0.64 0.105 58.3)`   | 0,020 |

- **Info verwijst als hele groep naar accent-1:** ook `dsn.color.info-inverse.*` is nu een verwijzing naar `dsn.color.accent-1-inverse.*`. De oude eigen waarden lagen er al dicht bij; in dark mode verschuiven `info-inverse.bg-hover` en `bg-active` daardoor net als die van accent-1.
- **Contrast ook na afronden:** de engine controleert elke contrastregel nu ook op de afgeronde `oklch()`-waarde die in de JSON terechtkomt. Eerst zakte `inverse-border-default` in een paar randgevallen naar 2,99:1. Voor Start verandert dit niets.
- **CI:** de build faalt als `colors-*.json` niet overeenkomt met `theme.config.json`. Wijzig een kleur dus in de config, niet in de JSON; beschrijvingen en tokens buiten de kleurgroepen bewerk je wel in de JSON. Zie "Changing Theme Colors" in `docs/04-development-workflow.md`.
- **Figma:** draai `pnpm build:figma` en importeer de variables opnieuw om de verschoven waarden over te nemen.

### Formulieren: `autocomplete` vastgelegd en gecorrigeerd

- **DateInputGroup:** nieuwe prop `autoComplete="bday"`. De drie velden krijgen dan `autocomplete="bday-day"`, `"bday-month"` en `"bday-year"`, zodat de browser een geboortedatum kan invullen (WCAG 1.3.5). Zonder de prop blijven de velden `autocomplete="off"`, zoals eerst.
- **Templates:** de geboortedatum in `FormStepExtendedPage` en `FormStepAllTypesPage` gebruikt `autoComplete="bday"`. Huisnummer, Toevoeging en Tussenvoegsel hebben geen `autocomplete` meer: `address-line2` en `additional-name` betekenen iets anders (tweede adresregel, tweede voornaam).
- **Docs:** nieuwe sectie "Autocomplete" in `docs/07-form-flow-patterns.md` met de waarden voor veelgebruikte Nederlandse velden, velden zonder passende waarde, gegevens over iemand anders en wanneer `off`.

### design-tokens: project type `default-fixed-space` verwijderd

Er zijn nog twee project types (density): `default` (fluid tekst en ruimte) en `information-dense` (vaste tekst en ruimte).

- **Breaking:** de bestanden `{theme}-{mode}-default-fixed-space.css`, `css/scoped/density-default-fixed-space.css` (export `./css/scoped/density-default-fixed-space`) en de klasse `.dsn-density-fixed-space` bestaan niet meer. Gebruik `default` of `information-dense`.
- **Storybook:** de Density-toolbar en de `TokenControls` tonen alleen nog Default en Information Dense.
- **Figma:** `dsn/Density` heeft per theme drie modes in plaats van vijf (6 in totaal). De plugin verwijdert geen modes: in een bestaand Figma-bestand blijven de `*-default-fixed-space-*`-modes staan tot je ze daar handmatig weghaalt.

### figma-plugin en figma-sync: de code opnieuw ingedeeld

Een interne herindeling van de Figma-plugin en de generator (#509 t/m #515). De uitkomst in Figma is gelijk gebleven: elke stap is vergeleken met een snapshot van de vorige, en in Figma getest. Bouw de plugin opnieuw (`pnpm build:figma`), verder hoeft er niets.

- **Vangnet:** `pnpm figma:snapshot` en `pnpm figma:snapshot:compare` leggen de JSON van de generators en de eindstand van de plugin-mock vast, en vergelijken ze na een wijziging. Een nieuwe CI-job `figma` bouwt de Figma-keten en draait de smoke test. Zie "Figma-plugin wijzigen" in `docs/04-development-workflow.md`.
- **Contract:** `figma-plugin/src/contract.js` is de enige plek voor de schema-namen, de paginanamen, de importvolgorde en hoe de plugin de root van een variant bouwt. De generators importeren het; de UI sorteert de gekozen bestanden niet meer zelf maar laat dat aan de plugin. Zie [DR-2026-17](decisions/DR-2026-17-figma-contract-in-de-plugin.md).
- **Kleinere bestanden:** `components.js` in de plugin (2300 regels) en `to-figma.js` en `extract.js` in de generator (2700 en 1300 regels) zijn opgesplitst in modules met één taak. De indeling staat onder "Opbouw van de code" in beide README's.
- **State per variant:** wat de plugin per variant onthoudt, staat in `context.variant` en wordt per variant vers gemaakt (`createVariantState`). Eerst werden ongeveer tien losse velden op twee plekken teruggezet.
- **Opgeruimd:** dode code en dubbele hulpfuncties weg; de toleranties van de bindingen in `figma-sync/src/tolerances.js`. De kleurmeting (`diagnoseColors`) is verhuisd naar `figma-plugin/scripts/`: in Figma werd hij nooit aangezet, in de smoke test is hij de controle op #388.

### figma-sync: PageHeader compleet in Figma

De laatste 11 open punten uit #497: er staan geen open Figma-bindingen meer in de manifest.

- **As `searchOpen`** (`initialSearchOpen`): het zoekpaneel onder de balk, en de zoekknop wordt een sluitknop. Alleen op small en in de compact-layout; de set gaat van 8 naar 14 varianten.
- **Instances:** de menuknop, de zoekknop en de zoekknop in het paneel zijn Button-instances, de zoekvelden SearchInput-instances. Exposed, zodat de labels (`menuButtonLabel`, `searchButtonLabel`, `closeButtonLabel`, `searchSubmitLabel`) en de placeholder (`searchInputPlaceholder`) op de instance staan.
- **Aan en uit:** `showMenuButton` (`hideMenuButton`), `showSearchButton` (`hideSearchButton`) en `showSearchbox` (`searchSlot`).
- Bewust niet in Figma, met de reden in de manifest: `sticky` (scrollgedrag) en `menuButtonBadge` (de badge staat in het label van een Button).
- Een SearchInput kan nu in elke set een instance zijn: de host voegt veld en icoon samen zoals de SearchInput-set zelf.
- Een binding met `instance` kan een `layer` hebben: de `data-figma-slot` van de juiste instance als er meer van hetzelfde component zijn.
- Een grid van één rij met kolommen van `auto` en `fr` wordt horizontale auto layout: de balk en de compact-layout van PageHeader, en File. Het logo van PageHeader staat daardoor verticaal in het midden.
- Een blok dat in CSS met `margin-inline: auto` gecentreerd staat, staat in Figma ook in het midden: de masthead, de navbar en de compact-layout van PageHeader, en PageFooter.
- **Logo zonder extra laag:** de Logo-component is zelf het vlak met de vormen erin (geen frame ertussen), de vormen schalen mee en de verhouding staat vast. Een Logo-instance in PageHeader heeft een vaste maat van 124x32, met de hoogte aan `page-header/logo/max-block-size`.
- **Maximale breedte als variable:** een blok met `max-inline-size` en `margin-inline: auto` (de inner van de masthead, de navbar, de compact-layout, het zoekpaneel en de balk van PageHeader, de inner van PageFooter en Hero) is FILL met een `maxWidth`, gebonden aan `page/max-inline-size`, en staat in het midden. Het zoekpaneel vulde eerst de hele breedte.
- **Uitgerekte MenuLinks en logo:** een MenuLink hugt in PageHeader zijn link (in de set vult de link het item), en het logo krijgt zijn hoogte van 32px als echte maat; de plugin past een `width` of `height` op een laag binnen een instance nu toe.
- **Randen per zijde zonder kleur:** de plugin zette `strokeWeights` alleen als er ook een `strokes` in de spec stond. De indicator van een MenuLink in een horizontaal menu (onderaan in plaats van links) kwam daardoor niet aan.
- **Logo en MenuLink als instance:** het logo is een Logo-instance en de navigatie-items zijn MenuLink-instances, zoals `<Logo>` en `<MenuLink>` in React. De indicator onderaan (horizontaal menu) en de kleuren in inverse gaan als override mee; bij het logo per vorm. De plugin houdt de vector van Logo bij een nieuwe import van `logo.json`, zodat die overrides blijven staan.
- **Slots:** `logo`, `primary-navigation` en `secondary-navigation`. Een designer zet er zijn eigen logo in, en voegt navigatie-items toe of haalt ze weg, zoals met `logoSlot`, `primaryNavigation` en `secondaryNavigation` in React. Een slot mag nu dieper in de variant hangen dan direct onder de root; de plugin bewaart het bij een herimport, met wat een designer erin zette.
- De kleur van een icoon in een geneste instance (de knoppen van een inverse PageHeader) gaat op de vectoren van het icoon, niet meer als vulling op de icoon-instance zelf. Dat gaf een wit vlak achter het icoon.

### figma-sync: File volgt de opbouw van React

De File-set is opnieuw opgebouwd, en de 15 open punten van File uit #497 zijn opgelost. De oude set toonde een leeg media-vlak, een vinkje en een verwijderknop tegelijk, en kende geen loading, uploaded of klikbare rij.

- **Assen:** `status` (default, loading, uploaded, error), `actions` (none, delete, view, download) en `state` (hover en active, alleen bij view). Alleen de combinaties die React rendert: 10 varianten. De oude as `variant` heet nu `status`, en `actions` heeft andere waarden. Geplaatste instances moet een designer na de herimport nalopen.
- **Properties:** `fileName`, `meta` (type en grootte als één tekst), `mediaIcon` (file-description of photo) en `showPreview` (een preview-laag waar een designer een image fill in zet).
- **Instances:** de verwijder- en de downloadknop zijn Link-instances met het icoon vooraan aan (`deleteLabel` en `ctaLabel` zijn hun label), de foutmelding is een FormFieldErrorMessage-instance.
- **Nieuw in figma-sync:** `data-figma-properties="showIconStart=true"` zet een BOOLEAN-property op een geneste instance; de plugin zet hem met `setProperties`.
- **Bewust niet:** `loadingLabel`, `uploadedLabel` en `errorLabel` (visueel verborgen), en `ctaVariant` (zit in de as `actions`).

### figma-plugin: overrides op geneste lagen overleven een herimport

Een set die een andere als instance gebruikt, legt overrides op de lagen van die instance: het label "Sluiten" op de knop van een Drawer, de labels van de Link in File, de nummers in een OrderedList. Na een nieuwe import van de doelset (`button.json`, `link.json`) waren die weg, omdat de plugin de lagen in elke variant opnieuw aanmaakte. Figma koppelt een override aan de laag zelf.

- De plugin hergebruikt bij een herimport elk frame en elke tekstlaag op dezelfde plek in de variant, net als al gebeurde met geneste instances, slots en de tekstlaag van Heading. Een hergebruikte laag wordt eerst teruggezet op de stand van een verse laag.
- De plugin zet randdiktes per zijde (`strokeWeights`) ook als de spec geen `strokes` noemt. Een override die alleen de zijde van een rand verlegt, zoals de indicator van een MenuLink in een horizontaal menu, kwam anders niet aan.
- De smoke test controleert na een nieuwe import van elke doelset niet alleen de sizing, maar ook de tekst, de gebonden variables en de randen per zijde van de geneste lagen. Zonder het hergebruik valt die controle 11 keer om.

### figma-sync: Spinner en Logo krijgen hun eigen kleuren in Figma

De cirkels van Spinner en de vlakken van Logo zijn SVG's die hun stijl uit de CSS halen. Die stijl ging niet mee naar Figma: de plugin behandelde ze als icoon, zocht ze tevergeefs in de iconset (de melding "Icoon dsn-spinner\_\_circle staat niet op de pagina dsn/Icons") en kleurde ze in één kleur, gebonden aan de documentkleur.

- De extractor schrijft per vorm de computed stijl (vulling, lijn, lijndikte, streepjes, lijneinden) in de SVG, en geeft per vorm de kleuren en lijndikte met hun tokens mee.
- De plugin zoekt zo'n SVG niet meer op in de iconset, en bindt per laag: bij Spinner `spinner/track-color` en `spinner/color` op de lijnen, en `spinner/stroke-width` waar de spinner op ware grootte staat; bij Logo `logo/color/primary` en `logo/color/label`.
- De boog van Spinner is één boogpad. Met `stroke-dasharray` maakte Figma er vier streepjes van, omdat het patroon per bochtsegment van de cirkel loopt.
- Het logo in Logo, PageHeader en PageFooter komt uit `logo_starter-kit.svg`, met de letters "Starter Kit". De matrices hadden een overgetypte rechthoek zonder letters.
- In Figma veranderen Spinner, Logo, en PageHeader en PageFooter (die het logo tonen). Bouw de plugin opnieuw (`pnpm --filter @dsn-starter-kit/figma-plugin build`) en importeer ze opnieuw.

### figma-sync: de kleine open punten tussen manifest en Figma

22 open punten uit #497 zijn opgelost; alleen File en PageHeader staan nog open.

In Figma erbij:

- **DateInputGroup:** de velden zijn instances van TextInput (exposed, met `value` en `placeholder` per veld); ze waren lege frames. Nieuwe as `disabled`.
- **FormField:** een as `status` met een FormFieldStatus-instance onder het veld; de variant kies je op de instance. Een as en geen boolean, omdat de varianten met beschrijving geen auto layout hebben en een verborgen laag daar lege ruimte achterliet.
- **HeadingGroup:** `appearance` loopt nu tot en met heading-6.
- **IconList:** een as `iconColor` (default, positive, negative, warning) op het item, niet op de lijst: de items staan in een slot, en een designer wisselt de kleur per item. `info` is in de tokens dezelfde kleur als de standaardkleur.
- **Link:** `state` krijgt `current` (geen onderstreping).
- **Note:** `showIconStart`. Geen instance swap `iconStart`: die heeft in Figma één standaardwaarde voor de hele set en zette elke variant op hetzelfde icoon. Elke variant houdt zijn eigen icoon, zoals bij Alert.
- **TableOfContents:** een TEXT-property `heading`.

Bewust niet in Figma, met de reden in de manifest: Drawer `modal`, FormField `statusVariant` (op de instance), Hero `image-blend` en `backgroundImage`, Image `objectFit`, Link `external`, ModalDialog `alert`, OrderedList `start`, ProgressBar `label`, `value` en `max`, Spinner `hideLabel`, TableOfContents `headingLevel` en TextArea `rows`.

### figma-sync: Link staat in Figma weer onderstreept

De rustvarianten van Link hadden in Figma geen onderstreping. `text-decoration` erft niet: de lijn staat op de `<a>`, en de extractor las de `<span>` met het label, die zelf `none` heeft. De extractor neemt de lijn nu over van de voorouder waar de browser hem vandaan haalt. Alleen de drie rustvarianten van Link veranderen; de andere 59 sets zijn ongewijzigd.

### figma-sync: iconen en badges in Menu, MenuButton en DotBadge

Vier open punten uit #497 zijn opgelost:

- **Menu `iconStart`:** een as `iconStart`, alleen in de verticale stand (een horizontaal Menu heeft geen levels). De verticale stand heeft nu een level-2-item, zodat te zien is wat `iconStart` doet: het springt in met de breedte van een icoon plus de gap. 2 naar 3 varianten.
- **PopoverMenu `iconStart`:** bewust niet in Figma. De items staan in een slot, en de inspringing hoort bij het MenuLink-item zelf.
- **MenuButton `dotBadge`:** een DotBadge-instance in de rechterbovenhoek, met `showDotBadge` (standaard uit).
- **DotBadge `pulse`:** bewust niet in Figma. Het is een animatie die na 4,5 seconden stopt en eindigt op de stand zonder pulse.

Nieuw in figma-sync: `absoluteConstraints` in een matrix geeft een absolute laag met een `data-figma-slot` zijn constraints, zodat de dot van MenuButton in de hoek blijft als een designer de knop breder maakt. De items van PopoverMenu renderen de dot ook, anders verschilt hun opbouw van de MenuButton-set.

### figma-sync: MenuLink compleet in Figma

Vijf open punten uit #497 zijn opgelost, allemaal bij MenuLink:

- **`level`:** de as loopt nu tot en met 4, zoals in code.
- **`iconStart` en `iconEnd`:** `showIconStart`, `iconStart`, `showIconEnd` en `iconEnd`, net als MenuButton. Standaard uit.
- **`numberBadge`:** een NumberBadge-instance achter het label, met `showNumberBadge` (standaard uit). Variant en getal kiest een designer op de instance.
- **`expanded`:** een as `expanded`, alleen bij `expand=with-expand` en `interaction=default`. In code draait de chevron 180 graden; een draaiing gaat in een geneste instance niet als override mee, dus de matrix rendert `chevron-up`.

36 naar 56 varianten. De labeltekst staat nu op HUG in plaats van FILL: er staan lagen achter, en in de CSS heeft het label bewust geen `flex: 1`, zodat badge en icoon direct achter de tekst staan.

### figma-sync: Table-caption gelijk aan React, PopoverMenu krijgt een set

Zes open punten uit #497 zijn opgelost:

- **Table `caption`:** de as `caption` (`with-caption`, `no-caption`) is weg. De caption staat in elke variant, met een TEXT-property `caption`, net als in React waar hij verplicht is. 4 naar 2 varianten. Bij een herimport gaan de varianten met caption over in de nieuwe; de twee zonder caption blijven in Figma staan en ruimt een designer zelf op.
- **Table `scrollable`:** bewust niet in Figma. De scrollschaduwen hangen af van de scrollpositie, en die bestaat in een statisch component niet.
- **PopoverMenu:** een nieuwe set `dsn-popover-menu`: het paneel met een slot `items` en drie MenuButton-instances als standaardinhoud. `isOpen` staat niet in Figma (altijd open, zoals Popover), `children` vult het slot.
- **`placement` bij Popover en PopoverMenu:** bewust niet in Figma. De set is alleen het paneel, en een designer zet dat zelf op zijn plek.

`iconStart` van PopoverMenu blijft open: hij gaat door naar Menu en volgt het open punt `iconStart` daar.

### figma-sync: hover en active bij Card, Details, Link en MenuLink

Negen open punten uit #497 zijn opgelost:

- **Link:** `state` krijgt `active`. 9 naar 12 varianten.
- **Details:** een as `interaction` (`default`, `hover`, `active`), gemeten op de summary. 2 naar 6 varianten.
- **MenuLink:** een as `interaction`, gemeten op de link en gekruist met `current`, dat eigen hover- en active-tokens heeft. 12 naar 36 varianten.
- **Card:** een as `state` (`default`, `hover`). De matrix rendert de kop als stretched link, want alleen een card met `href` heeft hover. `href` zelf staat bewust niet in Figma: in rust verandert hij niets aan het uiterlijk. 4 naar 8 varianten.
- **BreadcrumbNavigation:** `hover` en `active` staan bewust niet in Figma. Ze horen bij één link in het kruimelpad, niet bij de navigatie als geheel, en de kleuren zijn die van Link.

Bestaande varianten zijn laag voor laag gelijk aan hun nieuwe `default`-tegenhanger, dus bij een herimport blijven geplaatste instances hangen.

`data-figma-unwrap` op een blok met precies één inline kind geeft dat kind nu de plek en breedte van het blok. Zonder die regel verloor de kop van Card zijn FILL zodra er een `<a>` in stond.

### figma-sync: formulieropties en meldingen compleet in Figma

Vijf van de open punten uit #497 staan nu in de Figma-matrix, met hun binding in de manifest:

- **CheckboxOption:** `state` krijgt `indeterminate` en er komt een as `invalid`, dezelfde assen als Checkbox. 8 naar 15 varianten.
- **RadioOption:** een as `invalid`, net als Radio. 8 naar 10 varianten.
- **FormFieldErrorMessage en FormFieldStatus:** een BOOLEAN-property `showIcon` (standaard aan) op de icoonlaag. Bij FormFieldStatus is hij `optional`, want `default` heeft geen icoon.

Bestaande varianten van CheckboxOption en RadioOption gaan bij een herimport over in de variant met `invalid=false`; geplaatste instances blijven hangen. CheckboxGroup en RadioGroup wijzen daardoor naar de nieuwe variantnamen en moeten na de optie-sets opnieuw geïmporteerd worden.

Gevonden drift: de `positive`-variant van FormFieldStatus had in Figma het icoon `circle-check`, terwijl React, Storybook en de CSS `check` gebruiken. Figma toont nu ook `check`.

### figma-sync: alle enum-assen uit de manifest

Elke as in een Figma-matrix die een enum-prop is, leest zijn waarden nu met `axisValues` uit de manifest: 31 assen in 27 matrices, waar dat eerst alleen bij Button en de vier velden met `inlineSize` zo was. `axisValues` geeft ook de waarden terug zoals Figma ze spelt (`values` op de binding, zoals `16-9` voor `16:9`), en zet getallen om naar tekst (`level` van Heading). `tests/manifest-figma.test.ts` faalt als een matrix een enum-as toch overtypt.

De Figma-output van alle 60 component sets is ongewijzigd, op `generatedAt` na.

### components-web: gecontroleerd tegen de manifest

`tests/manifest-web.test.ts` legt de zeven web components naast hun `api`-blok (#488): elk attribuut in `observedAttributes` hoort bij een prop (in kebab-case, of wat `attribute` zegt), elke prop met een waarde is een attribuut, de enum-waarden zijn gelijk, en elk named `<slot>` staat in `api.slots`.

- **`attribute` op een prop:** de naam in de web component als die niet de kebab-case vorm is. Icon gebruikt `label` voor wat in React `aria-label` heet.
- **Aangevuld in de manifest:** `target` en `rel` bij Link, en `start` bij OrderedList. Die attributen hadden de web components al.
- **`<dsn-button variant="link">` bestaat niet meer.** `ButtonVariant` in components-web noemde een variant `link`, maar de klasse `dsn-button--link` bestaat nergens in de CSS: zo'n knop zag eruit als een knop zonder variant. React en de manifest kennen de variant niet. Wie hem gebruikt, krijgt nu een typefout.

### components-html: elk component heeft een api-blok

De laatste 19 componenten hebben een `api`-blok (#488): BreadcrumbNavigation, Menu, MenuButton, MenuLink, PageBody, PageFooter, PageHeader, PageLayout, PopoverMenu, TableOfContents, ActionGroup, Body, BreakoutSection, Container, Grid, Stack, Hero, Logo en SkipLink. Daarmee is `api` verplicht in `manifest-schema.json` en `manifest.d.ts`; een nieuw component krijgt er meteen een.

De React-lezer kent nu ook array-props (`items` van TableOfContents, prop-type `array`) en defaults van prop-namen tussen aanhalingstekens (`'aria-label': ariaLabel = 'Acties'`). Een as die verdeeld is over waarden mag nu ook zonder basiswaarde: SkipLink bestaat in Figma alleen met focus.

PopoverMenu heeft geen Figma-matrix en staat ook niet in de lijst van bewust overgeslagen componenten in de README van figma-sync. Dat staat als open punt.

Gevonden drift, nu gelijk aan React:

- MenuButton noemde in `primaryProps` de props `level` en `current`; die heeft MenuButton niet (MenuLink wel).
- ActionGroup noemde `orientation`; in React heet die `direction`.
- Hero noemde `background`; in React heet die `variant`.
- Logo noemde `decorative`; die prop bestaat niet. Logo heeft `title`.

### components-html: api-blok voor content

ButtonLink, Heading, HeadingGroup, Icon, IconList, Link, LinkButton, OrderedList, Paragraph, PreHeading en UnorderedList hebben een `api`-blok (#488). ButtonLink en LinkButton hebben geen eigen set in Figma (dat zijn Button en Link), Icon ook niet (de iconen zijn losse componenten op `dsn/Icons`). De `name` van Icon noemt alle 51 iconen; een nieuw icoon laat `tests/manifest-react.test.ts` falen tot het ook in de manifest staat.

De Figma-test herkent een geneste instance nu ook aan `data-figma-instance` (de Heading in HeadingGroup), en de React-lezer kent prop-namen tussen aanhalingstekens (`'aria-label'` bij Icon).

Gevonden drift, nu gelijk aan React:

- Heading en HeadingGroup noemden voor `appearance` de waarden `1` tot en met `6` met de default `"matches level"`; in React is dat `heading-1` tot en met `heading-6`, zonder default. Heading noemde `level` verplicht; in React is het optioneel met de default `2`.
- Paragraph noemde `size`; in React heet die `variant`.
- Icon noemde voor `size` alleen `sm` tot en met `xl`; React kent ook `2xl`, `3xl` en `4xl`. `name` is geen vrije string maar een van de 51 iconnamen.
- ButtonLink noemde `href` verplicht; in React is die optioneel. De `variant`-waarden staan nu in de volgorde van de union.
- Link noemde `href` verplicht; dat is in React een gewoon, optioneel attribuut van `<a>`.
- PreHeading noemde `children` verplicht; in React is die optioneel.

### components-html: api-blok voor de formulieronderdelen

FormField, FormFieldset, FormFieldLabel, FormFieldLegend, FormFieldDescription, FormFieldErrorMessage en FormFieldStatus hebben een `api`-blok (#488). Bij FormField hangen `label`, `labelSuffix`, `description` en `error` aan de properties van hun geneste instances. FormFieldset en FormFieldLegend hebben geen eigen set in Figma.

De Figma-test bekijkt de markup van een matrix nu met elke waarde van elke as, zodat een onderdeel dat alleen bij `invalid=true` bestaat (de foutmelding van FormField) ook meetelt. De React-lezer volgt een import uit de map van een ander component (`../FormFieldStatus`).

Gevonden drift, nu gelijk aan React:

- FormField en FormFieldset noemden in `primaryProps` de props `invalid` en `required`; die bestaan niet. Een fout geef je door met `error`.
- FormFieldLabel en FormFieldLegend noemden `required`; in React is dat `suffix`, zoals "(niet verplicht)".

### components-html: api-blok voor display-feedback, en open punten

Alert, Backdrop, Card, DataList, Details, DotBadge, Drawer, File, Image, ModalDialog, Note, NumberBadge, Popover, ProgressBar, Spinner, StatusBadge en Table hebben een `api`-blok (#488).

- **`values` op een binding:** de waarden zoals Figma ze spelt. Een andere schrijfwijze (`16-9` voor `16:9` bij Image), een deel van een enum (File toont twee van de vier statussen), of labels voor false en true (`with-border`, `no-border` voor `noBorder` bij DataList).
- **`open` op een binding:** iets is nog niet bekend, zoals waarom een prop niet in Figma staat. `pnpm --filter @dsn-starter-kit/components-html report:figma-open` zet alle open punten in een tabel, om later apart op te pakken.
- **Geneste instances worden strenger gecontroleerd:** een property van een geneste instance kan alleen als de matrix `instances: true` heeft en het blok in de markup staat.
- **De React-lezer** kent nu ook `type XProps = A & {…}` (Table), types uit relatieve imports (`PopoverPlacement`) en refs.

Gevonden drift, nu gelijk aan React:

- Image noemde in `primaryProps` een prop `aspectRatio` (`1/1`, `4/3`, `16/9`, `3/2`); in React heet die `ratio` (`16:9`, `4:3`, `1:1`).
- File noemde `state`; in React heet die `status`.
- Drawer noemde `position` (`start`, `end`); in React is dat `side` (`right`, `left`).

Bij DotBadge, NumberBadge, StatusBadge en Drawer staan de varianten in Figma in een andere volgorde dan in de React-union. De binding noemt de Figma-volgorde; de Figma-output is ongewijzigd.

### components-html: api-blok voor de formuliervelden

TextInput, TextArea, Select, SearchInput, DateInput, TimeInput, FileInput, EmailInput, PasswordInput, NumberInput, TelephoneInput en DateInputGroup hebben een `api`-blok (#488).

- **`unset`:** de `inlineSize`-as heeft in Figma een waarde `auto` voor "niet gezet". Een binding noemt die nu (`"unset": "auto"`), en de matrices van TextInput, TextArea, Select en SearchInput lezen de as met `axisValues` uit de manifest. De Figma-output van die vier is ongewijzigd.
- **Nieuwe prop-types:** `function` (een callback zoals `onChange`) en `object` (de `value` van DateInputGroup).
- **De React-lezer** staat in `tests/helpers/react-api.ts` en begrijpt nu ook types uit `@dsn-starter-kit/core` en `Exclude<…>`.
- **EmailInput, PasswordInput, NumberInput en TelephoneInput** hebben geen eigen set in Figma; hun props hebben een binding `none` met die reden.

Gevonden drift, nu gelijk aan React:

- `inlineSize` had in de `primaryProps` van acht velden de default `full`, maar React zet geen default (in Figma heet dat `auto`). Alleen TelephoneInput heeft een default: `md`.
- `passwordAutocomplete` van PasswordInput miste de waarde `off`.

### components-html: api-blok voor de formulieropties

Checkbox, Radio, CheckboxOption, RadioOption, OptionLabel, CheckboxGroup en RadioGroup hebben een `api`-blok in hun manifest (#488). Het model kan daarvoor meer uitdrukken dan bij Button:

- **Een waarde op een gedeelde as:** `checked` en `indeterminate` staan bij Checkbox samen op de as `state`, met `unchecked` als basis (`{ "kind": "variant", "property": "state", "value": "checked" }`)
- **Figma-slots:** de opties van CheckboxGroup en RadioGroup (`"kind": "slot"`)
- **Properties van een geneste instance:** het label van CheckboxOption staat op zijn OptionLabel (`"instance": "OptionLabel"`)
- **Geërfde props:** `tests/manifest-react.test.ts` volgt `CheckboxOptionProps extends CheckboxProps`, zodat `invalid` en `indeterminate` ook bij CheckboxOption gecontroleerd worden

De `primaryProps` van OptionLabel noemden een verplichte prop `htmlFor`, die het component niet heeft: OptionLabel is een `<span>`. Dat is nu `disabled`, zoals in React.

`tests/manifest-figma.test.ts` houdt bij welke componenten nog geen `api`-blok hebben (`WITHOUT_API`). Die lijst kan alleen krimpen.

### components-html: manifest per component, met een gecontroleerde API voor Button

De manifest staat niet meer in één bestand van 900 regels. Elk component heeft een eigen `src/{component}/{component}.manifest.json` naast zijn CSS; `scripts/build-manifest.js` valideert die bestanden en voegt ze samen tot `manifest.json`. Dat bestand blijft ingecheckt en gepubliceerd, maar is nu gegenereerd: de componenten staan alfabetisch, en verder is de inhoud gelijk. In CI faalt de build als `manifest.json` achterloopt op de losse bestanden. Regenereren: `pnpm --filter @dsn-starter-kit/components-html build:manifest`.

Nieuw is een optioneel `api`-blok (manifest-versie 1.1.0) met de volledige API: alle props, slots en states, en per onderdeel hoe het in Figma terugkomt (`variant`, `boolean`, `text`, `instance-swap`, of `none` met een reden). Button heeft het als eerste. Daarmee is bijvoorbeeld vastgelegd dat `loading` en `fullWidth` bewust niet in Figma staan (#323); tot nu toe stond dat alleen in een code-commentaar.

Drie controles houden het eerlijk:

- **Validator:** regels die het schema niet kan uitdrukken, zoals "`none` heeft een reden nodig" en "`primaryProps` mag `api.props` niet tegenspreken"
- **`tests/manifest-react.test.ts`:** de manifest tegen `ButtonProps` (namen, union-waarden in volgorde, optioneel, defaults)
- **`tests/manifest-figma.test.ts`:** de manifest tegen de assen en component properties van de Figma-matrix

De Figma-matrix van Button leest de waarden van `variant` en `size` nu uit de manifest (`figma-sync/src/manifest.js`). De gegenereerde Figma-output is ongewijzigd. In `primaryProps` van Button staan de `variant`-waarden nu in de volgorde van de union in React. Zie [DR-2026-16](./decisions/DR-2026-16-manifest-als-gecontroleerde-api-beschrijving.md) voor de afweging tegen component contracts.

## Version 6.0.0 (November 13, 2026)

Major release. 57 component-tokens die geen enkel component las, zijn verwijderd uit de design tokens. De weergave verandert niet, maar wie een van deze custom properties in eigen CSS uitleest, moet die verwijzing weghalen: zie "Component-tokens: 57 ongebruikte tokens verwijderd". Verder: bugfixes in File, UnorderedList en OrderedList, zichtbare randen op inverse vlakken in het wireframe-thema, beschrijvingen bij alle tokens, Nederlandstalige docs-pagina's met token-tabellen uit de design tokens, en in Figma schaduwen als effect styles en fluid maten die thema en viewport volgen.

### Storybook: componentdocumentatie volledig Nederlands

De vaste kopjes op de Docs-pagina's van alle componenten waren nog Engels. Ze zijn nu Nederlands:

| Was            | Wordt                 |
| -------------- | --------------------- |
| Use when       | Wel gebruiken als...  |
| Don't use when | Niet gebruiken als... |
| Best practices | Goed gebruik          |
| Accessibility  | Toegankelijkheid      |

Ook de losse Engelse kopjes zijn vertaald: States (Toestanden), Anatomy (Opbouw), HTML attributes (HTML-attributen), In form field context (In een formulierveld) en Row height richtlijnen (Richtlijnen voor rijhoogte).

Bullets onder Wel/Niet gebruiken als... die na het nieuwe kopje niet als lopende zin lazen, zijn herschreven, zoals "Tabulaire data weergeven" naar "Je tabulaire data wilt weergeven". Bullets die al aansloten, zijn ongewijzigd. CLAUDE.md, `docs/05-storybook-configuration.md` en het `/update-docs`-commando noemen de nieuwe kopjes, zodat nieuwe componenten ze meteen goed krijgen.

### Storybook: Design Tokens-pagina uit de design tokens

De pagina Foundations/Design Tokens was met de hand gevuld: 2261 regels met tokennamen en waarden. Er stonden geen beschrijvingen op, en 222 van de 596 semantische tokens ontbraken, zoals de volledige inverse-schalen van Accent 2 en 3 en Action 1 en 2, de meeste `form-control`-tokens en de `min`/`max`-bouwstenen van de fluid schaal. De handgeschreven waarden en namen werden bovendien nergens getoond, omdat de tabel de live waarde laat zien.

- **`TokenTable` kiest zelf:** een tabel krijgt een `prefix`, `exclude` of losse `tokens` en haalt namen en beschrijvingen uit `token-docs.json`. Preview en live waarde blijven zoals ze waren. Nieuwe kolom: Beschrijving.
- **Compleet:** alle semantische tokens staan op de pagina. De `min`/`max`-bouwstenen staan per schaal in een uitklapblok, Form Controls is een eigen sectie met alle 47 tokens, en `--dsn-color-transparent`, `--dsn-color-shadow-scroll`, `--dsn-focus-inverse-outline-color`, `--dsn-space-base` en de `--dsn-viewport-*`-tokens hebben een plek gekregen.
- **Nederlands:** de lopende tekst op de pagina is Nederlands; de kopjes blijven Engels.
- **Bewaking:** `tests/design-tokens-page.test.ts` faalt als een semantisch token in geen of in meer dan één tabel staat, of als een tabel naar een token wijst dat niet bestaat.

### Component-tokens: 57 ongebruikte tokens verwijderd

Deze tokens las geen enkel component: wie ze aanpaste, zag geen verschil. Ze stonden wel in de npm-dist, in Figma en in de token-tabellen in Storybook. Wie een van deze custom properties zelf overschreef, kan die regel weghalen; er verandert niets aan de weergave.

- **CheckboxGroup en RadioGroup:** `border-width`, `margin`, `padding` en alle `legend-*`-tokens. De groepen zijn een lijst zonder `<fieldset>`; de legend hoort bij FormFieldset. Alleen `gap` blijft.
- **TextInput en TextArea:** `focus-`, `hover-` en `invalid-box-shadow-x`, `-y` en `-blur`, `focus-color`, `invalid-color` en `outline-offset`, plus `text-input-column-gap`. De ring is een `inset`-schaduw met alleen `spread` en `box-shadow-color`; die tokens blijven.
- **Radio:** `color` en de `hover-`, `active-`, `focus-`, `disabled-` en `invalid-color`. De stip bestaat alleen in de `checked`-staten, met eigen tokens.
- **Drawer en ModalDialog:** `z-index`. Beide openen in de top layer, waar `z-index` geen effect heeft.
- **Overig:** `form-field-margin-block-start` en `-end`, `breadcrumb-navigation-item-min-block-size`, `time-input-icon-color` en `-icon-hover-color` (de knop gebruikt de Button-tokens) en `password-input-padding-inline-end`. `password-input.json` is daarmee leeg en verdwenen.
- **Bewaking:** `tests/component-tokens-used.test.ts` faalt bij een component-token dat geen component gebruikt, direct of via een ander token.

### Storybook: token-tabellen uit de design tokens

De token-tabellen op de componentpagina's waren met de hand geschreven en liepen uit de pas met de JSON: geen enkele van de 968 beschrijvingen was gelijk aan de `$description`, ongeveer 100 gebruikte tokens ontbraken (zoals alle `checked-*`- en `indeterminate-*`-staten van Checkbox) en een paar rijen wezen naar tokens die niet bestaan, zoals `--dsn-text-input-hover-border-color`.

- **Nieuw build-bestand:** de token-build schrijft `dist/json/token-docs.json`, met per token de CSS-naam, de description en het component. Export: `@dsn-starter-kit/design-tokens/token-docs.json`.
- **Markers in plaats van tabellen:** een `.docs.md` bevat onder `## Design tokens` een marker als `<!-- tokens: checkbox-group -->`. `DocsMarkdown` maakt daar een tabel van, dus namen en descriptions staan alleen nog in de JSON.
- **Afgeleide componenten:** EmailInput, NumberInput, PasswordInput, TelephoneInput, DateInput, TimeInput, SearchInput, ButtonLink en LinkButton tonen geen kopie van de TextInput-, Button- of Link-tabel meer, maar verwijzen ernaar.
- **Bewaking:** `tests/token-docs.test.ts` faalt bij een marker naar een onbekend component of token, bij een component-tokenbestand zonder marker, bij een handgeschreven token-tabel en bij een onbekende token-naam in de tekst.

### CheckboxGroup, RadioGroup en DateInputGroup: gap via row en column

De `gap` tussen de opties van CheckboxGroup en RadioGroup verwees naar `space.block.sm`, ruimte _binnen_ een component. Het gaat om ruimte tussen onderdelen onder elkaar, dus nu `space.row.sm`, zoals bij IconList, OrderedList en UnorderedList. DateInputGroup gaat om dezelfde reden van `space.inline.md` naar `space.column.md`. De waarden zijn gelijk in elk thema en elke density: visueel verandert er niets.

### Component-tokens: descriptions volgens de schrijfregels

De `$description` van alle 942 tokens in `components/*.json` is herschreven, en de 135 tokens zonder description hebben er nu een. Dezelfde regels als bij de thema- en basistokens: rol in plaats van waarde, Nederlands, geen em dashes.

- **Geen componentnaam:** de tokennaam zegt al welk component het is. "Achtergrond van de default button op hover" wordt "Achtergrondkleur in variant ‘default’ bij ‘hover’ status."
- **CSS-termen in het Nederlands**, zoals in `base.json`: "Lijnkleur van de rand", "Ruimte boven de inhoud", "Lettergrootte" in plaats van "Border van", "Font-size van".
- **Vaste opbouw:** eigenschap, onderdeel, variant, maat en status, in die volgorde. Varianten en maten staan tussen aanhalingstekens zoals in de API (‘strong-negative’, ‘small’).
- **Tekstkleur of voorgrondkleur:** "Tekstkleur" alleen waar het om tekst gaat (koppen, labels, invoer), anders "Voorgrondkleur", zoals bij de kleurtokens.
- **Geen delegatie-uitleg** zoals "zelfde als Card" of "hergebruikt van het formulierveldlabel": de tokenwaarde laat al zien waar een waarde vandaan komt.
- `project-types/information-dense/grid.json` krijgt dezelfde tekst als `components/grid.json`. `tests/token-descriptions.test.ts` controleert nu ook de component-tokens, en weigert in alle groepen een concrete waarde zoals `8px` of `500ms`.

### Checkbox en Radio: grootte via tokenreferenties

`checkbox.size`, `checkbox.icon.size`, `radio.size` en `radio.icon.size` rekenden met `var(--dsn-...)` in plaats van met tokenreferenties, en omzeilden zo de delegatieketen. Ze gebruiken nu `{dsn.text.font-size.md}`, `{dsn.text.line-height.md}`, `{dsn.checkbox.size}` en `{dsn.radio.size}`.

- **CSS:** ongewijzigd, de custom properties hebben dezelfde waarde.
- **JS en SCSS:** krijgen nu een bruikbare waarde. In JS stond eerst de letterlijke string `calc(var(--dsn-...) * ...)`, nu de opgeloste waarde; in SCSS verwijst de waarde nu naar `$dsn-text-font-size-md` en verwante variabelen.
- **Figma-sync:** de omweg in `src/config/figma.js` die `var(--...)` in tokenwaarden alsnog naar pixels omrekende, is weg. Geen token gebruikt dat nog; de Figma-variables blijven gelijk.
- De descriptions van deze vier tokens noemen geen percentages meer en bevatten geen em dashes.

### Basistokens: descriptions zonder waarden

De `$description` van alle tokens in `themes/start/base.json` en `themes/wireframe/base.json` is herschreven, net als die in de project-types (`default/space.json`, `default/typography.json`, `information-dense/typography.json`). Daar komt de uiteindelijke description van onder meer `text.font-size.*` en `space.*` vandaan, dus de CSS-commentaren en Figma-variables tonen nu de nieuwe tekst.

- **Rol in plaats van waarde:** "8px tot 10px (fluid ...)" wordt "Verticale ruimte binnen een component, zoals padding boven en onder." Een tekst klopt zo ook als een project een waarde aanpast.
- **Space:** elke maat binnen een familie (`block`, `inline`, `text`, `column`, `row`) krijgt dezelfde zin; het verschil tussen de families is wat de tekst uitlegt.
- **Bouwstenen:** `*.min.*` en `*.max.*` heten "Bouwsteen voor ...: de maat op de kleinste/grootste viewport".
- **Gelijk in elk bestand:** start en wireframe hadden 27 afwijkende teksten, waaronder een andere uitleg van `form-control.inline-size`. Alle bestanden hebben nu dezelfde tekst; `tests/token-descriptions.test.ts` bewaakt dat ook voor `base.json` en de project-types.
- Geen WCAG-verwijzingen, gebruiksinstructies of em dashes meer in deze descriptions.

### Wireframe: zichtbare randen op inverse vlakken

In het wireframe-theme hadden `border-default`, `border-hover` en `border-active` van elke `*-inverse`-kleurfamilie dezelfde kleur als het inverse vlak eronder: zwart op zwart in light, wit op wit in dark. De rand was dus onzichtbaar (contrast 1:1). De randen, ook `border-subtle`, hebben nu een vaste waarde: `#FFFFFF` in light (op het zwarte inverse vlak) en `#000000` in dark (op het witte inverse vlak). Daarbij heeft `neutral-inverse` in wireframe nu overal vaste waarden in plaats van aliassen naar `neutral`. `neutral` en `neutral-inverse` zijn zo de twee bronschalen; alle andere families verwijzen daarnaar. Alle andere inverse families erven dit via hun alias, dus alle 60 combinaties halen nu 21:1. Wireframe werkt niet met subtiele kleuren: elke rand is hard zwart of wit. Zichtbaar effect: de bovenrand van een inverse PageFooter is in wireframe nu te zien. Het start-theme verandert niet.

### Kleurtokens: descriptions helpen bij kiezen

De `$description` van alle kleurtokens in de thema-laag (`colors-light.json` en `colors-dark.json` van start en wireframe) is herschreven. De oude teksten herhaalden de tokennaam ("Subtiele rand"); de nieuwe zeggen waarvoor je een token kiest. Ze komen terecht in de CSS-commentaren en in de Figma-variables.

- **Patroon:** een zin over de rol, met de familie erin ("met fout-tint", "voor primaire acties, zoals knoppen", "op een omgekeerd vlak"). Border- en color-tokens krijgen een tweede zin met de contrasteis, bijvoorbeeld "Moet een contrastverhouding van 3:1 of meer hebben met neutral.bg-default." De koppelingen volgen de kleurengenerator.
- **border-subtle** heet nu expliciet een lijnkleur zonder 3:1-eis. Hij is dus niet bedoeld voor een rand die een element herkenbaar maakt. In het start-theme haalt hij die verhouding nergens; in wireframe wel, omdat dat theme geen subtiele kleuren kent en elke rand hard zwart of wit is.
- **Geen waarden en zo min mogelijk componentnamen**, zodat een tekst klopt als een project de kleur aanpast.
- **Gelijk in elk bestand:** `tests/token-descriptions.test.ts` controleert dat de vier kleurbestanden dezelfde descriptions hebben en dat er geen em dash in staat.

### UnorderedList en OrderedList: ruimte na een geneste lijst (#454)

Na een item met een geneste lijst stond 12px in plaats van 4px. De `margin-block-end` van de geneste lijst (bedoeld voor de ruimte onder een losse lijst) liep door het `li` heen en collapste met de gap van dat `li`. Een lijst direct in een `li` heeft nu geen eigen marge meer (`li > .dsn-unordered-list` en `li > .dsn-ordered-list`), dus de ruimte is overal `--dsn-unordered-list-gap` of `--dsn-ordered-list-gap`. Dat geldt ook voor een OrderedList in een UnorderedList en andersom. Een losse lijst houdt zijn `margin-block-end`. Browser en Figma (zie #453) kloppen hiermee weer met elkaar.

- **Nummering in de docs:** `OrderedList.docs.md` beloofde hiërarchische nummering (1.1, 1.2). De CSS geeft elk niveau een eigen `decimal`-teller, dus een geneste lijst begint weer bij 1. De docs zeggen dat nu; de CSS en figma-sync blijven zoals ze zijn.

### Figma: schaduwen als effect styles (#326)

Schaduwen komen nu mee naar Figma. De import van `variables.json` maakt drie effect styles aan: `box-shadow/sm`, `box-shadow/md` en `box-shadow/lg`. De kleur van elke laag hangt aan een variable in `dsn/Primitives` (`color/shadow/direct`, `ambient` en `highlight`), dus de styles volgen de theme- en light/dark-schakelaar. Drawer en ModalDialog gebruiken `box-shadow/lg`, Popover `box-shadow/md`. De waarschuwing "box-shadow moet een Figma effect style worden" is weg.

- **Formuliervelden:** de dikkere rand bij hover, focus en invalid (een `inset`-schaduw) staat nu als effect op TextInput, TextArea, Select, SearchInput, DateInput, TimeInput en DateInputGroup. De kleur is gebonden aan `text-input/*/box-shadow-color` en `text-area/*/box-shadow-color`. De spread is gebonden aan `*/box-shadow-spread`. Figma tekent de inner shadow onder de stroke, dus de rand oogt er 1px dunner dan in de browser; een vaste spread van 3 kwam in Figma niet aan, dus de binding wint. De focusring van SkipLink komt mee, met een vaste spread omdat die een `calc()` van twee tokens is.
- **`color-mix()` wordt uitgerekend** (`in srgb`, met voorvermenigvuldigde alpha zoals in CSS). De schaduwkleuren waren daarom eerder geen variable.
- **Wireframe-tokens:** `dsn.color.shadow.direct`, `ambient` en `highlight` bestaan nu ook in het wireframe-theme, met de waarde `transparent`. Wireframe tekent nog steeds geen schaduw (`box-shadow.*` blijft `none`), maar de effect styles hebben zo in elke mode een kleur.
- **Dark mode van ModalDialog, Popover en Drawer:** de achtergrond van de root staat in de CSS als shorthand (`background: var(...)`). figma-sync las alleen `background-color`, dus de root hield een vaste witte vulling, zonder melding. Header en footer bleven daardoor wit in `start-dark`. De shorthand wordt nu gelezen en de vulling bindt aan `modal-dialog/background-color`, `popover/background-color` en `drawer/background-color`.
- **Spread vraagt clip content:** Figma tekent de spread van een schaduw op een frame alleen als `clip content` aan staat; anders staat het veld grijs op 0. Daardoor ontbrak de rand van een leeg tekstveld, van TextArea en van de velden in DateInputGroup. Een frame met zo'n schaduw clipt nu, tenzij er een laag buiten valt; dan meldt de build het.
- **Afgeronde hoeken:** een afgeronde root zet in Figma `clip content` aan als alle lagen erin binnen de root vallen. Rechthoekige secties steken dan niet meer over de hoeken van ModalDialog en Popover uit.
- **Select bij hover (CSS):** de hover-rand van `dsn-text-input` sluit `:read-only` uit, en een browser rekent een `<select>` daartoe. Select kreeg daardoor bij hover geen dikkere rand, ook niet in de browser. `.dsn-text-input.dsn-select:hover:not(:disabled)` zet hem nu wel.
- **Bestaande Figma-bestanden:** importeer eerst `variables.json` opnieuw; anders houden de lagen losse effects en meldt de plugin dat de style ontbreekt.
- Zie [DR-2026-15](decisions/DR-2026-15-schaduwen-als-effect-styles-met-gebonden-kleur.md).

### Figma: flex-items in een rij huggen

Een kind van een `display: flex`-rij zonder eigen breedte en zonder `flex-grow` staat in Figma nu op HUG in plaats van op een vaste breedte, net als in de browser. Een item van BreadcrumbNavigation groeit zo mee met zijn tekst. Hetzelfde geldt voor de menu-links in PageHeader en PageFooter, de onderdelen van de header van PageHeader en de velden van DateInputGroup. Een item dat in de browser smaller is gedrukt, of een cel in een tabelrij, blijft vast.

### Figma: fluid maten volgen theme én viewport (#328)

De `dsn/Density`-collection in Figma heeft nu een mode per theme × project-type × viewport (10 modes: `start-default-vp-small` tot en met `wireframe-information-dense`). De viewports heten in de mode-namen `vp-small` (360px) en `vp-large` (1440px) in plaats van `mobile` en `desktop`. Vijftien fluid waarden die van het theme afhangen, zoals de icon-sizes, `form-control/padding-block-*` en de padding naast het icoon in DateInput, TimeInput, SearchInput en Select, stonden vastgeprikt op 1440px en volgen nu de artboard-schakelaar. Daardoor binden die paddings in Figma weer aan een variable in plaats van een vaste waarde.

- **Voor designers:** zet het theme in `dsn/Primitives` en in `dsn/Density` gelijk (`start-light` hoort bij `start-default-…`).
- **Bestaande Figma-bestanden:** de plugin hernoemt de oude modes (`default-mobile` wordt `start-default-vp-small`) met behoud van hun id, dus een gekozen mode op een frame blijft staan.
- **Maten meegebonden:** een `width` of `height` die uit een token komt wordt nu aan de variable gebonden, zodat checkboxes, radio's en iconen op een `vp-large`-artboard meeschalen. Alleen op een vaste as; een grid-kolom die precies zijn icoon omvat (Alert, Note) hugt nu om dat icoon. Het icoon zelf schaalt in Alert en Note in beide richtingen mee, en de control van Checkbox en Radio (`inset: 0`, zonder eigen token) neemt de maatbinding van zijn ouder over. `border-radius: 50%` wordt in Figma 999 in plaats van de helft van de gemeten maat, zodat de Radio ook op 30px rond blijft.
- **Fluid herkend door te meten:** een token is fluid als zijn waarde tussen de viewports verschilt. `checkbox/size` en `radio/size` (een `calc()` met `var()`, zonder `clamp`) stonden daardoor eerder ongemerkt op 1440px.
- Zie [DR-2026-14](decisions/DR-2026-14-density-collection-draagt-de-theme-as.md).

## Version 5.0.0 (November 4, 2026)

Major release. SummaryList heet nu DataList: React-componenten, CSS-klassen, custom properties, tokens en het CSS-exportpad krijgen een nieuwe naam, zonder alias voor de oude. Gedrag en markup-structuur blijven gelijk, dus een zoek-en-vervang is genoeg. Daarnaast is de hele toolchain naar de nieuwste majors gebracht (React 19, TypeScript 6.0, ESLint 10, Style Dictionary 5), wat voor afnemers vooral de types van `triggerRef` en de notatie van duur-tokens raakt. In Figma bouwt figma-sync meer componenten op uit instances en slots.

### Dev-dependencies naar de nieuwste majors

De hele toolchain is bijgewerkt. Voor wie de packages gebruikt verandert er weinig; de punten die je kunt merken staan bovenaan.

- **Tokens:** duur-tokens met `$type: "duration"` komen in CSS en SCSS nu in seconden. `--dsn-dot-badge-pulse-duration` is `1.5s` in plaats van `1500ms`, `--dsn-spinner-duration` is `0.8s` in plaats van `800ms`. De waarde is gelijk; dit is de standaardtransform van Style Dictionary 5. De JS-export heeft per token een extra veld `key` met de referentienaam (`{dsn.text.font-family.default}`).
- **React-types:** `triggerRef` van `Popover` en `PopoverMenu` accepteert nu `RefObject<HTMLElement | null>`. In React 19 geeft `useRef(null)` precies dat type terug; met React 18 werkt het zoals voorheen. De gebouwde types breiden de React-module niet meer uit met het `popover`-attribuut, omdat React 19 dat zelf kent en de dubbele declaratie botste.
- **Node:** de ontwikkelomgeving vraagt nu Node `^22.22.2`, `^24.15.0` of `>=26` (de minimumversies van jsdom, lint-staged en tsdown).

Bijgewerkt: React 19, Vite 8, Vitest 5, jsdom 30, TypeScript 6.0, ESLint 10 met flat config (`eslint.config.mjs`), Style Dictionary 5, Husky 9, lint-staged 17, tsdown 0.23, eslint-config-prettier 10, eslint-plugin-react-hooks 7 en @testing-library/jest-dom 7. `eslint-plugin-react` wordt sinds april 2025 niet meer onderhouden en is vervangen door `@eslint-react/eslint-plugin`. TypeScript blijft op 6.0, omdat typescript-eslint en de docgen van Storybook TypeScript 7 nog niet ondersteunen.

### SummaryList heet nu DataList (breaking)

Het component is een key-value lijst op basis van `<dl>` en wordt breder gebruikt dan alleen voor de samenvatting van een formulier. De naam volgt nu wat het is in plaats van één toepassing. Gedrag, markup-structuur, props en tokenwaardes zijn ongewijzigd: alleen de namen veranderen. Er is geen alias voor de oude namen, dus een zoek-en-vervang is nodig.

| Laag              | Oud                                                                                                                 | Nieuw                                                                        |
| ----------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| React             | `SummaryList`, `SummaryListRow`, `SummaryListKey`, `SummaryListValue`, `SummaryListActions` (en hun `*Props`-types) | `DataList`, `DataListRow`, `DataListKey`, `DataListValue`, `DataListActions` |
| CSS-klassen       | `dsn-summary-list`, `dsn-summary-list__*`, `dsn-summary-list--*`                                                    | `dsn-data-list`, `dsn-data-list__*`, `dsn-data-list--*`                      |
| Custom properties | `--dsn-summary-list-*`                                                                                              | `--dsn-data-list-*`                                                          |
| Tokens            | `dsn.summary-list.*`                                                                                                | `dsn.data-list.*`                                                            |
| CSS-exportpad     | `@dsn-starter-kit/components-html/summary-list`                                                                     | `@dsn-starter-kit/components-html/data-list`                                 |
| Storybook         | `components-summarylist--*`                                                                                         | `components-datalist--*`                                                     |

In Figma maakt de eerstvolgende import een nieuwe component set `DataList` aan. De bestaande set `SummaryList` blijft staan en moet met de hand worden opgeruimd of vooraf hernoemd.

### figma-sync: Heading met een level-as, MenuButton met icoon-properties

De Heading-set heeft naast `appearance` nu een as `level` (1 t/m 6), net als de twee props in React: 36 varianten, waarvan er per appearance zes hetzelfde zijn. Elke variant bindt aan de tokens van zijn appearance. Als instance in een andere set volgt het level uit de tag: de kop in Alert is `level=2`, die in Note `level=3`. Een matrix legt dat vast met de nieuwe optie `variantFromTag`; HeadingGroup wijst `level=2` aan met `data-figma-variant`, omdat de Heading daar een span is.

MenuButton heeft geen `icon`-as meer. De iconen werken nu zoals bij Button: `showIconStart` (standaard aan), `iconStart`, `showIconEnd` en `iconEnd`. Bij de volgende import gaat de oude variant `icon=with-icon` over in de nieuwe en houden instances daarvan hun koppeling. Instances van `icon=no-icon` raken los, want die varianten worden verwijderd; zet daar `showIconStart` uit. IconList had zijn `icon`-as al niet meer: het icoon van een item is een instance swap ([#400](https://github.com/jeffreylauwers/design-system-starter-kit/issues/400)).

Fix in de plugin: een tweede import van een set met een grid (Alert, Note, File) brak af met `Cannot set grid row count: Cannot delete occupied row/column`. De hergebruikte instances (Heading, Paragraph) werden tijdelijk direct in het grid gehangen; in een vol grid maakte Figma daar een rij voor bij, en daarna mocht de variant niet meer van layout wisselen. Omdat de bindingen op dat moment al losgemaakt waren, hield de variant vaste waarden: geen variables op kleur, padding of randen, en dus geen dark mode. Een variant houdt bij een herimport nu zijn layout, en hergebruikte instances en slots staan buiten de layout tot ze hun plek krijgen. De mock van de smoke test kent nu de gridregels van Figma (een nieuw kind krijgt de eerste vrije cel, een bezette rij kan niet weg), en de smoke test controleert na elke import of elk grid-kind op zijn cel staat.

### figma-sync: icon-only knoppen als instance, en Drawer en Popover met slots

De icon-only knoppen in Drawer, Popover, MenuLink, DateInput, TimeInput en Table zijn in Figma nu instances van de icon-only Button, net als de sluitknop van ModalDialog. Elke knop krijgt zijn eigen icoon via de instance swap `icon` (`x`, `chevron-down`, `calendar-event`, `clock`, en per sorteerstand `arrows-sort` of `sort-ascending`) en zijn label als verborgen laag. Een wijziging aan Button werkt daardoor ook in die zes door.

Drawer en Popover zijn opgebouwd zoals ModalDialog. De body en de footer zijn slots, met een Paragraph en een instance van ActionGroup als standaardinhoud. De `footer`-as is weg: wil een designer geen footer, dan zet hij het slot uit. Drawer houdt zijn `side`-as, en zijn body vult de hoogte tussen header en footer (`flex-grow` in een kolom met vaste hoogte wordt FILL). Bestaande varianten met footer gaan over naar de nieuwe naam, zodat geplaatste instances aan hun variant blijven hangen; die zonder footer schuiven naar achteren en zijn met de hand op te ruimen.

Popover is nu één component met de popover zelf als root, en hangt niet meer absoluut aan een lege wrapper. De set heet daardoor `dsn-popover` en komt als nieuwe set naast de oude `dsn-popover-wrapper`, die met de hand op te ruimen is.

Verder:

- **MenuLink:** de uitklapknop staat verticaal gecentreerd. De generator vertaalt `align-self` nu naar de uitlijning van de ouder, zodat een kind dat zichzelf centreert niet meer meerekt.
- **DateInput en TimeInput:** de knop staat absoluut, rechts en verticaal gecentreerd, met constraints, zodat hij rechts blijft als het veld breder wordt. De plugin zet die constraints pas aan het eind van de import, als alle maten vastliggen: anders schuift Figma de knop mee met de resize van het veld, en kwam hij buiten het veld te staan. Het veld blijft een gemeten laag. De variant met `showValue=true` én `showPlaceholder=true` is weg: die toonde een datum en was gelijk aan de variant met alleen de waarde. Beide sets gaan van 20 naar 15 varianten.

### figma-sync: icon-only Button (#451)

De Button-set in Figma heeft een `iconOnly`-as. Icon-only bestaat alleen voor `strong`, `default` en `subtle`, dus de set groeit van 108 naar 144 varianten. Een icon-only variant bindt aan de eigen `icon-only-padding`-tokens en heeft één icoon in een eigen instance swap `icon`. Het label blijft als verborgen laag in de knop, met de TEXT-property `label`: dat is de toegankelijke naam. Bestaande varianten gaan bij de volgende import over naar `iconOnly=false`, zodat geplaatste instances aan hun variant blijven hangen.

De sluitknop van ModalDialog is nu een instance van de icon-only Button, met `x` als icoon. Daarvoor kan de generator een ander icoon in een geneste instance doorgeven als property (`setProperties`), in plaats van te stoppen omdat de opbouw anders is. Hij herkent ook de visually-hidden techniek en zet zo'n laag in Figma op verborgen.

### figma-sync: ActionGroup als component met een slot

ActionGroup krijgt in Figma een eigen set, met een `direction`-as (horizontal, vertical). De knoppen staan in een slot met twee Buttons als standaardinhoud. Het slot breekt af naar een nieuwe regel en draagt beide gaps, gebonden aan `action-group/column-gap` en `action-group/row-gap`. Een knop die een designer erin sleept, krijgt zo vanzelf dezelfde ruimte. De `<li>`'s komen niet mee: met de nieuwe markering `data-figma-unwrap` staan de knoppen direct in het slot.

De footer van ModalDialog bevat nu een instance van ActionGroup, en de matrix gebruikt daarvoor de huidige markup (`<ul>` met `<li>`'s, sinds #295). Een designer past de knoppen aan in het slot van die geneste ActionGroup. Dat werkt ook in een geplaatste dialog en blijft staan na een volgende import, gemeten in Figma Desktop.

De generator meet nu ook de gap tussen rijen van een auto layout die afbreekt (`counterAxisSpacing`) en bindt die aan zijn token. Dat geldt voor elk frame dat afbreekt, niet alleen voor slots.

### figma-sync: slots voor lijsten, groepen en de body en footer van ModalDialog (#450)

De items van UnorderedList, OrderedList en IconList, de opties van CheckboxGroup en RadioGroup, en de inhoud van de body en de footer van ModalDialog staan in Figma nu in een slot. Een designer zet er in een instance zelf items, opties of knoppen bij of haalt ze weg, zonder te detachen. De standaardinhoud is drie items of drie opties; de body heeft een Paragraph en de footer zijn twee knoppen. De header is geen slot, omdat de sluitknop er in code altijd in staat.

Een matrix wijst een slot aan met `data-figma-children`. Het slot hangt altijd direct onder de root: alleen dan blijft wat een designer erin zette een volgende import staan. Dat is eerst gemeten in Figma Desktop. Verdwijnt een slot uit de spec, dan verwijdert de plugin het slot met zijn property.

In Figma vervallen de `options`-as van CheckboxGroup en RadioGroup en de `footer`-as van ModalDialog. Die drie worden daardoor een los component in plaats van een set: de eerstvolgende import verwijdert de oude set en meldt dat, en geplaatste instances ervan raken los. Een item of optie in een slot kan in Figma niet exposed zijn, dus de tekst van een item zet je in het paneel van dat item en niet in dat van de lijst.

### figma-sync: lijsten uit list items, met bolletjes en nummers (#401, #373)

UnorderedList, OrderedList en IconList bestaan in Figma nu uit 10 instances van één list item. Dat item heet `__item` en staat op de pagina van zijn lijst, links ervan. Door de underscore publiceert Figma het niet naar de bibliotheek: afnemers zien alleen de hele lijst. Een matrix maakt zo'n onderdeel met `partOf`. De tekst van elk item staat in het properties panel (`label`), en wie minder items nodig heeft zet er zelf een paar uit. Later vult een slot de lijst met dezelfde items (#450).

De bolletjes en nummers zijn er nu ook. `::marker` is een pseudo-element en kwam daarom nooit mee; de extractor tekent het teken nu zelf als laag, met de markerkleur gebonden aan `--dsn-unordered-list-marker-color` en `--dsn-ordered-list-marker-color`. De items van UnorderedList en OrderedList hebben een `level`-as (1, 2, 3) voor de geneste weergave. Het nummer van een OrderedList-item is een TEXT-property `number`; het icoon van een IconList-item is een instance swap. TableOfContents en PageFooter krijgen er hun bolletjes door.

In Figma vervallen de `length`-as van UnorderedList en OrderedList en de `icon`-as van IconList, waardoor de drie lijsten geen component set meer zijn maar een los component. De eerstvolgende import verwijdert de oude set en meldt dat in de log. Instances die van die set geplaatst waren, raken los en moeten opnieuw uit de bibliotheek worden gekozen. Importeer de drie item-sets samen met de lijsten: de plugin zet de items dan vanzelf eerst.

## Version 4.3.0 (October 12, 2026)

Minor release. Spacing groeit nu mee met de viewport, net als tekst. Token-namen, markup en API's blijven gelijk. Wel veranderen er waardes: projecten op de density `default` krijgen op brede schermen meer ruimte. Buttons en formuliervelden worden daar 52px hoog in plaats van 48px, en 48px blijft het minimum. Wie het oude gedrag wil houden, kiest de nieuwe density `default-fixed-space`. Daarnaast meet figma-sync meer componenten in hun desktopstand, en zijn een paar sets in Figma eenvoudiger geworden.

### Fluid spacing naast de fluid type scale (PR #446)

Ruimte groeit nu mee met de viewport, net als tekst. Elke maat heeft in het thema een min-waarde (op 360px) en een max-waarde (op 1440px): `dsn.text.font-size.min.*` / `max.*` en `dsn.space.{block,inline,text,column,row}.min.*` / `max.*`. Het bereik zelf staat in `dsn.viewport.min-inline-size` en `max-inline-size`. Standaard is elke max de min × 1.25. Maten van 1px en 2px schalen niet mee, en het klikdoel (`dsn.pointer-target`, 3rem) blijft vast.

Een project-type kiest per maat met `fluid({min}, {max})` of hij meegroeit. De build maakt daar een `clamp()` van. Er zijn nu drie densities:

- `default`: fluid tekst en fluid ruimte. Dit is nieuw, en daardoor groeit de spacing in bestaande projecten op `default` mee.
- `default-fixed-space`: fluid tekst met vaste ruimte. Dit is het oude gedrag van `default`.
- `information-dense`: tekst en ruimte zijn vast.

Ook voor tekst verandert er iets. Medium gaat nu van 16px naar 20px tussen 360px en 1440px. Eerder was dat 16px naar 20,5px tot ongeveer 1730px. Icons, checkboxes en radio's volgen de font-size, dus die schalen vanzelf mee. In de Figma-export staat de spacing nu in de `dsn/Density`-collection, met een mobile- en een desktop-mode op 360px en 1440px.

Componenten met een vaste maat die bij de tekst hoort, schalen nu mee:

- **Spinner**: `--dsn-spinner-size` is `icon.size.md` (24 → 30px), de grote variant is het dubbele (48 → 60px).
- **File**: `--dsn-file-media-size` is twee keer `icon.size.md` (48 → 60px).
- **DotBadge**: de dot is een derde van `icon.size.md` (8 → 10px), de offsets zijn `space.block.sm` en `space.inline.sm`.
- **Card**: het icoon in de afbeeldingsplaceholder krijgt het nieuwe token `--dsn-card-image-placeholder-icon-size` (`icon.size.2xl`, 40 → 50px). Eerder stond die maat hardcoded in de CSS.
- **Popover en PopoverMenu**: de afstand tot de trigger is `space.block.sm` en `space.inline.sm` in plaats van een hardcoded 0.25rem.
- **DateInput en TimeInput**: de 1px padding die Chromium boven en onder de datum- en tijdvelden zet, is weg. Op een brede viewport werden deze velden daardoor 2px hoger dan een gewone text input.

In Figma:

- **Meetbreedte**: de matrices van `figma-sync` meten op 360px in plaats van 375px. Blok-componenten zijn daardoor 328px breed in plaats van 343px. De mobile- en desktop-modes van `dsn/Density` vallen zo precies op de grenzen van de fluid schaal.
- **Afgeleide fluid waarden**: waarden die alleen van viewport en density afhangen, krijgen nu een waarde per viewport in `dsn/Density`, in plaats van een op 1440px vastgeprikte waarde in `dsn/Primitives`. Waar de bron naar een spacing- of font-size-token verwijst, is het een alias. Het gaat om `form-control/font-size`, `form-control/padding-inline-*` en `icon/size/4xl`.
- **Nog steeds vastgeprikt**: vijftien waarden die ook per theme verschillen, zoals de icon-sizes sm t/m 3xl en `form-control/padding-block-*`, staan nog op 1440px. Ze staan als `viewportPinned` in het report.

Documentatie:

- **Storybook**: "Foundations/Design Tokens" heeft een nieuwe sectie "Fluid Scale" met een live demo. Die laat zien waar de huidige viewport op de schaal zit en wat de fluid tokens daar opleveren. De tabellen voor font-sizes en spacing tonen min → max in plaats van de oude vaste waarden en clamps.
- **Docs**: `docs/02-design-tokens-reference.md` en `docs/01-architecture.md` beschrijven de min- en max-tokens, `fluid()` en de drie densities.
- **Beslisdocument**: DR-2026-13 legt vast waarom we kozen voor min/max per maat, uitgerekend in de build.

Bewust vast gebleven:

- het klikdoel van 3rem en de small button van 2.5rem;
- de ruimte voor password managers;
- layoutbreedtes, zoals Drawer, Popover, ModalDialog, Grid, Page en de minimale card-breedte;
- de logohoogte, de dikte van de ProgressBar en de navbar-hoogte van PageHeader;
- de scrollschaduwen, onderstrepingen en randen.

### Figma-sync: desktopvarianten en een eenvoudiger panel (PR #432 t/m #445)

Een reeks verbeteringen uit de setcontrole van de gegenereerde Figma-componenten:

- **Desktopvarianten**: PageHeader, PageFooter, SummaryList en BreadcrumbNavigation hebben een `viewport`-as met een small- en een large-variant. Elke variant wordt op zijn eigen viewportbreedte gemeten en geverifieerd tegen de bijbehorende mode van `dsn/Density`. Bij SummaryList komt daarmee ook de brede weergave met subgrid mee, bij PageFooter de vierkolommenstand (#438, #442, #443, #445).
- **Grid-plaatsing**: kinderen met `grid-column: span n` en automatische plaatsing komen nu mee in plaats van met een waarschuwing te vervallen. De plugin gebruikt de juiste waarde `ROW_AUTO_FLOW`, en een geweigerde plaatsingsstand is een waarschuwing in plaats van het einde van de import (#442, #444).
- **Minder assen**: CheckboxOption, RadioOption, FormFieldDescription, FormFieldErrorMessage en NumberBadge hebben geen as meer voor tekstlengte of aantal. Het frame groeit met zijn inhoud mee (`hugRoot`), en dat scheelt 11 varianten (#432).
- **Losse componenten**: een matrix zonder assen wordt een los component in plaats van een set met één optie. Dat geldt voor PreHeading, Logo, FormFieldLabel, FormFieldDescription en FormFieldErrorMessage. Eenmalig gaan daardoor de bestaande instances van die vijf verloren (#437).
- **FormFieldLabel**: het suffix is een schakelaar met een eigen tekst-property (#435).
- **Toestanden**: `:active` is een gemeten toestand, en Checkbox en Radio hebben een eigen `invalid`-as (#433).
- **Details**: de dichte stand is in Figma echt dicht en de chevron draait mee (#434).
- **Note**: een Note zonder kop heeft één grid-rij in plaats van een lege tweede rij (#436).

### Figma-plugin: lettertypes laden vóór de variables (PR #431)

Een wissel van lettertype in een bestaande Figma-bibliotheek brak de variables-import af met "unloaded font". Een font-family-variable die al aan tekstlagen hangt, zet die lagen bij een nieuwe waarde direct om, en Figma weigert dat zolang het lettertype niet geladen is. De plugin laadt nu eerst elke familie uit de font-family-variables, in al haar stijlen, en schrijft daarna de waardes. Een familie die Figma niet kent levert een waarschuwing op in plaats van een fout. De mock van de smoke test stelt dezelfde eis.

## Version 4.2.0 (October 6, 2026)

Minor release, zonder breaking changes. Het Start-thema heeft een nieuw uiterlijk: een opnieuw gegenereerd kleurenpalet in OKLCH en Fira Sans met Fira Mono als lettertype. Token-namen, markup en API's zijn ongewijzigd; alleen waardes veranderen. Wie de lettertypes zelf host, moet Fira Sans en Fira Mono aanbieden in plaats van IBM Plex. De kleurtokens van het Start-thema staan nu als `oklch()` in de CSS-, SCSS- en JS-output, dus een toolchain die kleurwaardes zelf parset moet die notatie aankunnen.

### Start-thema: Fira Sans en Fira Mono als lettertype

Het Start-thema gebruikt nu Fira Sans in plaats van IBM Plex Sans voor bodytekst en koppen: `dsn.text.font-family.default` en `dsn.heading.font-family` in `themes/start/base.json`. Alle component-tokens delegeren daarnaar en volgen vanzelf. Het monospace-lettertype (`dsn.text.font-family.monospace`) gaat van IBM Plex Mono naar Fira Mono. Het Wireframe-thema is ongewijzigd.

`reset.css` in `core` laadt Fira Sans (400 en 700) en Fira Mono (400) van Google Fonts. IBM Plex Sans en IBM Plex Mono worden niet meer geladen. Wie de lettertypes zelf host, moet Fira Sans en Fira Mono aanbieden.

De matrices van `figma-sync` meten met Fira Sans, en de variables-export zet `Fira Sans` en `Fira Mono` in de font-family-variables. In Figma is er geen terugval: beide moeten op de machine van de designer geïnstalleerd zijn.

### Kleurtokens mogen in OKLCH staan

De token-build en de Figma-route begrijpen nu `oklch()` als kleurwaarde. CSS, SCSS en JS krijgen de waarde ongewijzigd. Voor Figma, dat alleen sRGB kent, zet een gedeelde conversie (`packages/design-tokens/src/config/color.js`) de waarde om: zowel voor de variables in `variables.json` als voor de gemeten kleuren in de component-specs van `figma-sync`, zodat bindingen blijven kloppen. Kleuren buiten sRGB worden in chroma teruggebracht, gelijk aan de hex-voorvertoning van de color-palette-generator.

### Start-thema: nieuw kleurenpalet in OKLCH

De kleuren van het Start-thema (light en dark) zijn opnieuw gegenereerd met de color-palette-generator en staan nu als `oklch()` in `themes/start/colors-light.json` en `colors-dark.json`. De token-namen en de verwijzingen tussen groepen (`accent-2`, `accent-3`, `action-1` en `action-2` naar `accent-1`) zijn ongewijzigd; alleen de waardes veranderen. Het Wireframe-thema blijft op hex.

Zichtbare verschuivingen: tekst- en randkleuren zijn in light mode donkerder, de gekleurde achtergronden zijn minder verzadigd, en de inverse-groepen in dark mode zijn een middentoon in plaats van een lichte tint. `neutral-inverse.bg-document` gaat in light mode van `#242424` naar ongeveer `#4e4e4e`, waardoor ook de backdrop lichter wordt.

De inverse-groepen komen ongewijzigd uit de generator, die zelf afdwingt dat `color-default` en `color-subtle` op elke inverse achtergrond 4,5:1 halen (zie de entry hieronder). In dark mode staat `bg-default` daardoor op L 0.585 bij `neutral-inverse` en `accent-1-inverse` (en `info-inverse`) en op L 0.605 bij `negative-inverse`; de overige inverse achtergronden en randen van die groepen schuiven mee. De tekst van `negative-inverse` is de gewone donkere tint in plaats van zwart.

### Color-palette-generator: inverse tekst haalt 4,5:1 op elke inverse achtergrond

De generator garandeert nu dat `color-default` en `color-subtle` van een inverse-groep minimaal 4,5:1 halen op alle zes de inverse achtergronden (`bg-document`, `bg-elevated`, `bg-subtle`, `bg-default`, `bg-hover`, `bg-active`), in light en dark. Voorheen werd `color-default` alleen tegen `bg-default` gecontroleerd en `color-subtle` alleen tegen `bg-document`, waardoor een export net onder de grens kon uitkomen.

Haalt een combinatie de grens niet, dan schuift de hele inverse achtergrondreeks in stappen van L 0.005 van de tekst af: lichter in dark mode, donkerder in light mode. De zes achtergronden schuiven samen, dus de volgorde van default, hover en active blijft gelijk. De controle rekent met de sRGB-waarde na gamut-mapping, en ook met de afgeronde waarde die de `oklch()`-export wegschrijft.

Voor het standaardpalet verandert dit in dark mode `bg-default` van `accent-1-inverse` (L 0.58 naar 0.585), `accent-2-inverse` (0.546 naar 0.606), `action-1-inverse` (0.546 naar 0.591) en `negative-inverse` (0.577 naar 0.607), en in light mode die van `action-1-inverse` (0.546 naar 0.536). Bij de drie groepen waar de tekst eerst zwart werd, blijft de tekst nu de gewone donkere tint. Een nieuwe test in `tests/color-palette-generator.test.ts` dwingt de grens af voor het standaardpalet, op zowel de `oklch()`- als de hex-export.

## Version 4.1.0 (October 1, 2026)

Minor release, zonder breaking changes. Aanleiding was een vergelijking van onze overlays met het artikel van Hidde de Vries over dialogs, modaliteit en popovers. Nieuw is het component `PopoverMenu`, een lijst met acties of links zonder dialog-rol, en de prop `alert` op `ModalDialog` voor een alertdialog. De `Popover` is nu expliciet een niet-modale dialog. De niet-modale `Drawer` staat in de top layer, zodat een sticky header er niet meer overheen valt. ModalDialog, Drawer en Popover zetten de focus bij openen op de heading; de Popover deed dat nog niet. Verder geven de HTML-voorbeelden aan hoe je dialogs en popovers zonder eigen JavaScript opent, met `commandfor`/`command` en `popovertarget`. De bestaande markup en API's blijven werken; waar de HTML-laag een nieuwe aanpak aanbeveelt, staat dat bij de entry.

### PopoverMenu: nieuw component, en de Popover is expliciet een dialog

Nieuw component `PopoverMenu`: een lijst met acties of links in een zwevend paneel, geopend vanuit een triggerknop. Anders dan `Popover` heeft het paneel geen `role="dialog"`: het is een gewone lijst (`<ul class="dsn-menu" role="list">`) met `MenuButton`- en `MenuLink`-items, zodat een screenreader een actielijst niet meer als dialoogvenster aankondigt. Het menu sluit zichzelf zodra een item gekozen is. Nieuwe tokens in `popover-menu.json`; ze delegeren allemaal naar `dsn.popover.*`, ook de padding ([#419](https://github.com/jeffreylauwers/design-system-starter-kit/issues/419)).

`Popover` blijft de niet-modale dialog, met dezelfde API; de `label`-prop blijft bestaan. Het gedrag dat beide delen (Popover API, positionering, `aria-expanded`, focusherstel) staat nu in een interne hook ([#410](https://github.com/jeffreylauwers/design-system-starter-kit/issues/410)).

**Migratie (aanbevolen, niet breaking).** Een `Popover` met alleen een `Menu` erin wordt een `PopoverMenu`:

| Voor                                                                                        | Na                                                                                                  |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `<Popover label="…"><PopoverBody><Menu>…</Menu></PopoverBody></Popover>`                    | `<PopoverMenu>…</PopoverMenu>`                                                                      |
| `onClick={close}` op elk item                                                               | weg: het menu sluit zelf; `onClick` alleen voor de actie                                            |
| `class="dsn-popover" role="dialog" aria-modal="false" aria-label="…"` + `dsn-popover__body` | `class="dsn-popover-menu"`, zonder rol of naam, met `<ul class="dsn-menu" role="list">` direct erin |

Het actiemenu in de Table-docs, de accountmenu's in de PageHeader-stories en de KitchenSink zijn omgezet. In een inverse `PageHeader` krijgt `.dsn-popover-menu` dezelfde kleurreset als `.dsn-popover`.

### ModalDialog: alertdialog-variant

Nieuwe prop `alert` op `ModalDialog` voor dringende meldingen die een reactie vragen, zoals de bevestiging van een destructieve actie. Het `<dialog>` krijgt dan `role="alertdialog"`, en de `ModalDialogBody` wordt via `aria-describedby` gekoppeld, zodat een screenreader bij openen naast de titel ook de boodschap voorleest. De focus blijft op de heading (DR-2026-12). `ModalDialogBody` krijgt daarvoor altijd een automatisch `id`. Geen visuele wijziging en geen nieuwe CSS. Nieuwe story `Alert` ([#415](https://github.com/jeffreylauwers/design-system-starter-kit/issues/415)).

**Voor wie alleen de HTML/CSS-laag gebruikt:** zet `role="alertdialog"` op de `<dialog>`, geef de body een `id` en verwijs ernaar met `aria-describedby`.

### Drawer: non-modale variant in de top layer

De non-modale Drawer (`modal={false}`) opende via `dialog.show()`, en bleef daarmee in de gewone stapelvolgorde. Een sticky `PageHeader` kon eroverheen vallen, en een voorouder met `transform` of `filter` brak de `position: fixed`. Het paneel is nu een `<dialog popover="manual">` en opent via `.showPopover()`: het staat in de top layer, net als de modale variant, zonder de pagina inert te maken. De CSS reageert daarvoor naast `[open]` ook op `:popover-open`. Omdat `hidePopover()` de focus niet herstelt, zet de Drawer hem zelf terug naar waar hij vóór het openen stond, als hij nog in het paneel stond. API ongewijzigd ([#411](https://github.com/jeffreylauwers/design-system-starter-kit/issues/411)).

**Voor wie alleen de HTML/CSS-laag gebruikt:** zet `popover="manual"` op de `<dialog>` van een non-modale Drawer en open hem met `.showPopover()` in plaats van `.show()`.

### Focus bij openen: decision record, en de Popover volgt hetzelfde patroon

Nieuw decision record [DR-2026-12](decisions/DR-2026-12-dialogs-focus-bij-openen-op-de-heading.md) legt vast waarom ModalDialog, Drawer en Popover bij openen de focus op de heading zetten, en niet op het eerste formulierveld of de minst destructieve knop. Code-commentaar en de Accessibility-secties verwijzen ernaar. De Drawer-docs beschrijven nu ook correct hoe de focus bij sluiten terugkeert in de non-modale variant ([#414](https://github.com/jeffreylauwers/design-system-starter-kit/issues/414)).

**Gedragswijziging in `Popover`.** De Popover zette de focus bij openen op het eerste interactieve element; met een `PopoverHeader` was dat de sluitknop. Nu krijgt de `PopoverHeading` de focus, en zonder heading de popover zelf. `PopoverHeading` rendert daarvoor `tabindex="-1"`, met een focusomtrek alleen bij toetsenbordgebruik. Wie de HTML/CSS-laag gebruikt: zet `tabindex="-1"` op de `dsn-popover-heading` en focus die bij openen. `PopoverMenu` blijft op het eerste item focussen.

### Popover: focus alleen terug naar de trigger wanneer dat zinvol is

Bij elke sluiting zette de Popover de focus terug op de trigger, ook na een klik ergens anders op de pagina. Nu gebeurt dat alleen als de focus bij het sluiten nog in de popover stond, zoals bij Escape, de sluitknop of een actie in de popover. Na een klik buiten de popover blijft de focus waar de gebruiker klikte. Geen API-wijziging ([#413](https://github.com/jeffreylauwers/design-system-starter-kit/issues/413)).

### HTML/CSS-laag: dialogs en popovers openen zonder eigen JavaScript

De HTML-voorbeelden van ModalDialog, Drawer, Popover en PopoverMenu openen en sluiten nu declaratief, zonder `onclick`. Dialogs gebruiken invoker commands (`commandfor` met `command="show-modal"` en `command="close"`), popovers `popovertarget` en `popovertargetaction="hide"`. De heading krijgt `autofocus`, zodat de focus bij openen op de titel komt, net als in de React-laag. De sluitknop van de Popover deed in pure HTML niets en sluit nu. Triggers met `popovertarget` hebben geen vaste `aria-expanded` meer: de browser geeft die status zelf door. Elke docs-pagina heeft een sectie "Zonder JavaScript" met browserondersteuning (`command`/`commandfor`: Chrome 135, Firefox 144, Safari 26.2) en een terugval met een paar regels JS. De non-modale Drawer heeft een kort script nodig voor Escape en het terugzetten van de focus; de story "Non-modal" toont het. De React-componenten gebruiken invokers bewust niet: daar is `isOpen` de bron van de open-staat. Geen wijziging in de React-API ([#416](https://github.com/jeffreylauwers/design-system-starter-kit/issues/416)).

### ModalDialog: docs over sluiten gecorrigeerd

De JSDoc van `onClose` en de props-tabel in `docs/03-components.md` noemden "klik buiten het venster" als manier om te sluiten, maar dat gedrag bestaat niet en is ook niet de bedoeling: een modaal venster sluit expliciet, via de sluitknop, Escape of een actie. De Storybook-docs leggen nu uit waarom een klik op de backdrop niet sluit. Alleen documentatie, geen gedragswijziging ([#412](https://github.com/jeffreylauwers/design-system-starter-kit/issues/412)).

## Version 4.0.0 (September 26, 2026)

Major release, met twee breaking changes. De Card bestaat nu uit vier secties en de heading staat in de DOM vóór de afbeelding; dat verandert de verplichte HTML-markup en de React-compositie. De maat van invulvelden heet voortaan `inline-size` in plaats van `width`, in tokens, CSS-klassen, de React-prop en het core-type, en TextArea, EmailInput, PasswordInput, TelephoneInput en SearchInput bieden geen `xs` en `sm` meer. Beide secties hieronder hebben een migratietabel. Kleiner, maar ook breaking: `--dsn-menu-link-current-indicator-width` is vervangen door `--dsn-menu-item-indicator-width`. Verder additief: een Popover-actiemenu in Table, de menu-indicator bij hover en active, en een rustiger auto-hide in PageHeader. De `figma-sync`- en `figma-plugin`-wijzigingen tellen niet mee voor de versie, omdat die packages private zijn.

### Invulvelden: `width` heet nu `inline-size`, en niet elk veld biedt elke maat (breaking)

De breedte van invulvelden heet voortaan overal `inline-size`, in lijn met de logische CSS-eigenschap `max-inline-size` die de maat zet. Dat geldt voor tokens, CSS-klassen, de React-prop en het core-type.

Daarnaast bieden TextArea, EmailInput, PasswordInput, TelephoneInput en SearchInput geen `xs` en `sm` meer: die maten zijn te smal voor de inhoud van deze velden. TelephoneInput krijgt standaard `md`.

**Migratie.**

| Voor                                     | Na                                             |
| ---------------------------------------- | ---------------------------------------------- |
| `--dsn-form-control-width-{maat}`        | `--dsn-form-control-inline-size-{maat}`        |
| token `dsn.form-control.width.{maat}`    | `dsn.form-control.inline-size.{maat}`          |
| `dsn-text-input--width-{maat}`           | `dsn-text-input--inline-size-{maat}`           |
| `dsn-text-area--width-{maat}`            | `dsn-text-area--inline-size-{maat}`            |
| `dsn-select-wrapper--width-{maat}`       | `dsn-select-wrapper--inline-size-{maat}`       |
| `dsn-search-input-wrapper--width-{maat}` | `dsn-search-input-wrapper--inline-size-{maat}` |
| React-prop `width="lg"`                  | `inlineSize="lg"`                              |
| type `FormControlWidth` uit `core`       | `FormControlInlineSize`                        |

De klassen `dsn-text-area--inline-size-xs/sm` en `dsn-search-input-wrapper--inline-size-xs/sm` bestaan niet. Bij EmailInput, PasswordInput en TelephoneInput blijven de `xs`- en `sm`-klassen technisch werken omdat ze de CSS van TextInput delen, maar de React-types staan ze niet meer toe en de documentatie raadt ze af. Gebruik voor een telefoonveld in HTML voortaan `dsn-text-input--inline-size-md`, dan komt het overeen met de React-default.

In Figma heet de variant-as van TextInput, TextArea, Select en SearchInput nu `inlineSize`; TextArea en SearchInput hebben daar geen `xs` en `sm` meer.

### Card: vier secties, en de heading staat vóór de afbeelding (breaking)

De Card bestaat nu uit vier optionele secties: pre-header, header, body en footer (DR-2026-11). De heading staat in de DOM vóór de afbeelding, zodat een screenreader een betekenisvolle alt-tekst ná het kopje voorleest. De afbeelding staat visueel nog steeds bovenaan, via `order: -1`. Dat lost issue #300 op (WCAG 1.3.2). De standaard-tokens zijn zo gekozen dat een bestaande card er hetzelfde uitziet.

**Migratie in React.** `CardHeader` bevat voortaan de heading, de afbeelding verhuist naar `CardPreHeader`. Oude code blijft renderen, maar met de afbeelding in de verkeerde sectie, dus pas elke card aan:

```tsx
// Voor
<Card href="/artikel">
  <CardHeader><Image … /></CardHeader>
  <CardBody>
    <CardHeading level={2}>Titel</CardHeading>
    <Paragraph>Tekst</Paragraph>
  </CardBody>
  <CardFooter>
    <Link href="/artikel" aria-hidden tabIndex={-1}>Lees meer</Link>
  </CardFooter>
</Card>

// Na
<Card href="/artikel">
  <CardHeader>
    <CardHeading level={2}>Titel</CardHeading>
  </CardHeader>
  <CardPreHeader><Image … /></CardPreHeader>
  <CardBody>
    <Paragraph>Tekst</Paragraph>
  </CardBody>
  <CardFooter>
    <CardAffordance>Lees meer</CardAffordance>
  </CardFooter>
</Card>
```

Een lege `<CardHeader />` voor de placeholder wordt `<CardPreHeader />`.

**Migratie in HTML/CSS.**

| Voor                                                          | Na                                                       |
| ------------------------------------------------------------- | -------------------------------------------------------- |
| `dsn-card__header` met de afbeelding                          | `dsn-card__pre-header`, in de DOM ná `dsn-card__header`  |
| heading in `dsn-card__body`                                   | heading in `dsn-card__header`                            |
| `dsn-card-heading`                                            | `dsn-card__heading`                                      |
| `dsn-card-heading__link`                                      | `dsn-card__link`                                         |
| `<a class="dsn-link" aria-hidden tabindex="-1">` in de footer | `<span class="dsn-card__affordance" aria-hidden="true">` |

**Tokens.** `--dsn-card-body-padding-block` en `--dsn-card-body-padding-inline` zijn gesplitst in `-start` en `-end`, net als `--dsn-card-footer-padding-inline`. Nieuw zijn tokens per sectie voor de pre-header en header, `--dsn-card-min-block-size`, `--dsn-card-footer-column-gap`, en typografie-tokens voor label, description en meta. De pre-header-tokens verwijzen naar die van de header.

**Nieuw.** `CardLabel` voor een card zonder heading-semantiek, `CardDescription` en `CardMeta` met eigen typografie, en `CardAffordance` voor een visuele "Lees meer" zonder tweede tabstop. De stretched link is nu een losse class, dus hij mag ook op een link in de footer staan. Een afbeelding in de pre-header loopt door tot de rand; overige inhoud van de pre-header houdt zijn padding.

**Figma-sync.** De as `header` van de Card-set heet nu `preHeader` (`with-pre-header`, `no-pre-header`). Bij een herimport komen dat als nieuwe varianten binnen; de oude blijven met een melding staan. Daarnaast volgt de generator voortaan `order` in flex- en grid-containers, zodat de lagen in Figma in de visuele volgorde staan en niet in de DOM-volgorde.

### PageHeader: auto-hide komt minder snel terug

Bij `sticky="auto-hide"` schoof de header bij de kleinste beweging omhoog al terug in beeld, ook bij een terugverende swipe op touch. Hij komt nu pas terug na 64px omhoog scrollen. Omlaag scrollen verbergt hem nog steeds direct, en binnen de bovenste 100px blijft hij altijd zichtbaar. De slide-animatie gebruikt voortaan `--dsn-transition-duration-slow` (350ms) in plaats van `normal` (200ms).

### Figma-sync: velden met een icoon worden één frame, en ingeklapte tekst houdt zijn eigen tokens

Uit de setcontrole van de formuliervelden.

**SearchInput, Select, DateInput en TimeInput zijn nu één frame.** Ze bestonden uit een wrapper met een absoluut geplaatst icoon en daaronder het veld, waardoor het icoon in Figma achter het veld verdween en niets meeschoof. Nu levert het veld zijn achtergrond, rand en bindingen, en staat het icoon of de knop als gewoon kind in een horizontale auto layout. Bij Select, DateInput en TimeInput vult de tekst de rij, zodat de versiering rechts uitlijnt; bij SearchInput hugt de tekst achter het icoon. Padding en tussenruimte komen uit de meting. Deze sets heten voortaan naar het component (`dsn-select`) en niet naar hun wrapper-div.

**Een element dat tot tekst inklapt houdt zijn eigen tokens.** Tot nu toe nam het de tokens van zijn ouder over, waardoor het label van DateInputGroup aan `text/*` hing in plaats van aan `form-field-label/*`. Dat raakt de hele bibliotheek: de kop in Alert bindt nu aan `heading/level-3`, de tekst in Card aan `card/heading`, een optielabel aan `option-label/*`. Een kale tekstnode erft nog steeds van zijn element, en een `<option>` ook, want de browser tekent een dichte `<select>` met de stijl van het veld.

**Verder:** Select heeft nu alle zeven inline-size-varianten, TextArea en SearchInput de vijf die ze toestaan (zie de inline-size-wijziging hierboven); Select heeft een `value`-tekstproperty voor de gekozen optie; en TextArea wordt gemeten met `rows="4"`, de standaard van het component, in plaats van de twee regels van een kale textarea.

### Figma-sync: disabled en invalid zijn eigen schakelaars, en tekst loopt het veld uit

`disabled` en `invalid` waren waarden van de `state`-as, dus een designer kon niet tegelijk hover en invalid kiezen. Het zijn nu eigen assen met `false` en `true`, die Figma als schakelaar toont. Dat geldt voor Button, Link, de zeven formuliervelden, FormField, DateInputGroup, OptionLabel, Checkbox, Radio, CheckboxOption en RadioOption.

Een matrix kan met `skipVariant` combinaties weglaten die niets betekenen: hover én disabled bestaat niet, en twee vlaggen tegelijk ook niet. Daardoor blijft het aantal varianten vrijwel gelijk; alleen CheckboxOption en RadioOption groeien van 6 naar 8, want een uitgevinkte én een aangevinkte optie kan nu ook disabled zijn.

In de tekstvelden hugt de tekstlaag voortaan, en het veld knipt af (`clipsContent`). Te lange tekst loopt daarmee het veld uit in plaats van af te breken, net als in de browser, en de tekst staat verticaal gecentreerd en links. TextArea doet dit niet: daar breekt tekst wél af, dus die houdt FILL en lijnt bovenaan uit.

Bij een herimport gaat een bestaande variant over in zijn nieuwe tegenhanger: `state=disabled` wordt `state=default` plus `disabled=true`, met dezelfde node-id. Geplaatste instances blijven dus hangen. Aan de componentcode is niets veranderd.

### Figma-sync: tekstvelden krijgen Show Value en Show Placeholder

TextInput, TextArea, SearchInput, DateInput en TimeInput kwamen in Figma binnen als leeg frame. Een waarde of placeholder staat in de browser niet als tekst in de DOM, dus er viel niets te meten. Ze krijgen nu twee assen, `showValue` en `showPlaceholder`, die Figma als schakelaar toont, met daarbij een tekstlaag voor de waarde of de placeholder. De tekst is via de TEXT-properties `value` en `placeholder` in het properties panel in te vullen. Staan beide aan, dan toont de variant de waarde, net als de browser. Select doet niet mee.

De placeholder bindt aan zijn eigen tokens, zoals `text-input/placeholder/color`; daarvoor leest de generator nu ook `::placeholder`-regels. DateInput en TimeInput tonen hun formaathint (`dd-mm-jjjj`, `--:--`) in de tekstkleur van het veld, net als in de browser.

Het aantal varianten gaat maal vier, TextInput bijvoorbeeld van 35 naar 140. De variant met beide assen op `false` is exact de oude variant. Bij een herimport hernoemt de plugin een bestaande variant naar die stand in plaats van hem als wees te laten staan, dus geplaatste instances blijven hangen. Aan de componentcode is niets veranderd.

### Figma-sync: line-height komt als procent in Figma

In code is line-height unitless (`1.5`), en tot nu toe kwam hij in Figma als vaste pixelwaarde mee. Op een andere viewport-mode, met een andere font-size, klopte die niet meer. Een unitless line-height wordt nu een procent: `1.5` wordt `150%`, `1.25` wordt `125%`. Dat schaalt net als in de browser mee met de font-size. Over alle 55 sets gaat het om 431 tekstlagen; verder verandert er niets.

Het is bewust geen variable. Figma leest een getal-variable op line-height als pixels, en een procent-variable bestaat niet. Het verschil tussen themes (1.5 in `start`, 1.4 in `wireframe`) volgt de tekst dus nog niet; daarvoor is een variable in pixels per theme en viewport nodig, zoals in #328.

### Figma-sync: typografie bindt, tekstlagen heten Tekst, maten volgen de CSS

Voortgekomen uit de eerste ronde van de setcontrole (Tekst en lijsten, Acties). Drie bevindingen die in bijna elke set terugkwamen zijn in de generator opgelost, zodat ze in de volgende groepen niet opnieuw opduiken.

**Font-family en font-weight binden nu aan hun variable.** Tot nu toe bond een tekstlaag alleen zijn kleur en `font-size`; de 115 typografie-variables bestonden wel, maar hingen aan niets. Over alle 55 sets zijn er 431 font-family- en 421 font-weight-bindingen bijgekomen. Daarvoor zet de variables-export in een font-family-variable nu één familienaam in plaats van de CSS-stack: `IBM Plex Sans`, niet `IBM Plex Sans, sans-serif`, want de stack bestaat in Figma niet als lettertype. Dat raakt vier variables (`text/font-family/default` en `/monospace`, `heading/font-family`, `form-control/font-family`), en niets anders in `variables.json`.

`line-height` bindt bewust niet. Het token is een verhouding, en Figma leest een getal op `lineHeight` als pixels. De pixelwaarde hangt van viewport en theme tegelijk af, en dat is issue #328.

StatusBadge bindt zijn gewicht niet: het is een `<strong>`, vet door de browser en niet door een token. Dat staat in het bindingsrapport.

**Elke tekstlaag heet Tekst.** Eerst heette een tekstlaag naar zijn klasse (`dsn-heading`) of naar de eerste 24 tekens van de inhoud (`Ga direct naar de hoofdi`). Na een herimport gaat tekst die een designer in een geplaatste instance had aangepast daardoor één keer verloren, want Figma zoekt die override terug via het laagpad. De setnamen veranderen niet: die kwamen voor Heading, Paragraph en de andere tekst-sets uit de laagnaam, en worden nu uit de CSS-klasse gehaald.

**Maten volgen de CSS.** SkipLink hugt nu in beide richtingen in plaats van vast op 241×40 te staan. Een absoluut gepositioneerde root krimpt om zijn inhoud, net als in de browser. De tekst van IconList, CheckboxOption, MenuLink en andere rijen staat op FILL, zodat hij afbreekt in plaats van de rij uit te groeien. Daarnaast twee correcties die daarbij boven kwamen: `inline-size` en `block-size` tellen nu mee als vaste maat (anders zouden Drawer en ModalDialog om hun inhoud krimpen), en een frame zonder inhoud hugt niet meer, want dat klapt in tot zijn padding. Dat laatste zet de hoogte van de zeven tekstvelden, de divider van MenuLink en de media van File op hun gemeten maat.

### MenuLink en MenuButton: de indicator verschijnt nu ook bij hover

De dikke lijn die de actieve pagina markeert (3px, aan de inline-start-kant of aan de onderkant in een horizontaal `Menu`) verschijnt nu ook bij hover en active, in de hover- en active-kleur. Dat geldt voor `MenuLink` en `MenuButton`, en dus ook voor `Menu` en de navigatie in `PageHeader`.

De indicator wordt niet meer per staat toegevoegd. Elk item heeft hem altijd, in de kleur transparent, en de padding compenseert zijn breedte. Alleen de kleur verandert per staat, dus de tekst verspringt niet en de lijn loopt mee met de bestaande `transition`. Een `box-shadow` viel af: die verdwijnt in forced-colors mode, en daarmee ook de current-indicator, precies waar hij het hardst nodig is.

Een transparante border wordt in forced-colors mode juist wél zichtbaar. Zonder extra regel had elk item daar een lijn gekregen. De indicator krijgt daarom systeemkleuren: `Canvas` in rust, `Highlight` bij hover en active, `CanvasText` voor de actieve pagina.

Nieuwe tokens in `menu-item.json`: `--dsn-menu-item-indicator-width`, `--dsn-menu-item-indicator-color`, `--dsn-menu-item-hover-indicator-color` en `--dsn-menu-item-active-indicator-color`. De inverse navbar en de Popover-reset in `PageHeader` zetten de hover- en active-kleur mee.

**Let op:** `--dsn-menu-link-current-indicator-width` is vervangen door `--dsn-menu-item-indicator-width`, omdat de breedte nu voor elk item geldt. Wie de oude custom property overschreef, moet de nieuwe gebruiken.

### Table: het actiemenu opent nu een Popover

De icon-only "Toon acties"-knop in de stories `WithActionsMenu` en `AllTogether` deed niets bij een klik. Hij opent nu een `Popover` met een `Menu` van drie acties: Bewerken, Dupliceren en Verwijderen. De popover krijgt als `aria-label` dezelfde rij-context als de knop ("Acties voor Laptop"), zodat duidelijk is op welke rij de acties slaan. De knop zelf is omgezet van losse markup naar de React `Button`, omdat `Popover` een `triggerRef` nodig heeft. De Table-docs tonen het patroon nu in HTML en React.

### Figma-plugin: de icoonkleur overleeft nu een tweede import

Een icoon in een variant stond na een herimport op `color/neutral/color-default`, de eigen kleur van het icooncomponent, in plaats van op de kleur uit de spec. Daarmee volgde het de theme-schakelaar niet meer. Vier verklaringen zijn hiervoor geprobeerd en alle vier bleken naast de oorzaak te zitten, dus deze ronde is omgedraaid: eerst meten in Figma, dan pas bouwen.

Die meting zit nu in de plugin, als `diagnoseColors`. Hij leest elke gebonden kleurlaag terug op de variant én op elke geplaatste instance ervan, en een tweede keer na een tick. Wat eruit kwam wees de oorzaak in één keer aan: alle 27 gebonden lagen ín de varianten van `link.json` droegen de kleur uit de spec, en op een geplaatste instance waren precies de twee icoonlagen fout terwijl de tekstlaag aan diezelfde variable goed bleef. Na 400ms was er niets veranderd.

Dat sluit de twee eerdere verklaringen definitief uit (het schrijven klopt, en er wordt na afloop niets opgeruimd) en wijst de derde aan. De kleur van een icoon is geen eigenschap van een laag maar een override op een **geneste instance**, en Figma zoekt die terug via het laagpad. `resetVariant` gooide bij elke import alle lagen van een variant weg, dus ook de icoon-instance, en `buildIcon` maakte een nieuwe met een nieuwe node-id. Op de variant klopte de kleur daarna nog steeds, maar een geplaatste instance moest zijn spiegel van die geneste laag opnieuw afleiden en verloor de override daarbij. Een tekstlaag heeft die tussenlaag niet en spiegelde gewoon mee, en dat is precies het verschil dat de meting liet zien.

De geneste instances blijven nu staan: `resetVariant` zet ze in een pool en `buildIcon` haalt ze daaruit op, zodat hun node-id intact blijft. Wat niet opgehaald wordt gaat na het bouwen alsnog weg. Een koppeling in `componentPropertyReferences` die al klopt wordt om dezelfde reden niet meer opnieuw geschreven: `mainComponent` zetten is voor Figma een verwisseling, en die wist de overrides op die instance.

Ook opgelost daarmee: overrides op geneste instances die een designer zelf heeft gelegd. Dat stond als een los punt in de README maar was dezelfde bug.

En een tweede, dat pas bij de verificatie bleek: een herimport van `button.json` liep niet meer vast. Met 81 varianten werden er 162 icoon-instances weggegooid en opnieuw gemaakt, en 405 keer een `componentPropertyReferences` geschreven waar Figma telkens een geneste instance op naliep. Beide vervallen nu grotendeels, want de instances worden hergebruikt en een koppeling die al klopt wordt overgeslagen. De hang was dus geen eigen bug maar dezelfde oorzaak in een andere vorm: bij Link kostte het de icoonkleur, bij Button het geduld.

En passant kwam vast te staan dat Button geen tegenvoorbeeld was. De specs van Button en Link zijn op elk punt dat deze code raakt identiek (één laagvorm, dezelfde vijf properties met dezelfde defaults, dezelfde iconen), en Button was simpelweg nooit een tweede keer geïmporteerd.

### Figma-plugin: voortgang in beeld, en een kortere intro

Een import van 81 varianten duurt seconden, en tot nu toe gebeurde er in die tijd niets in beeld: geen manier om te zien of de plugin werkte of vastzat. Er staat nu een indicator met een label van waar hij mee bezig is ("dsn-button: variant 34 van 81", "properties leggen", "aliassen leggen"). Hij verschijnt pas na 250ms, zodat een kleine import niet even opflitst.

Dat vroeg één aanpassing in de import zelf. De variantlus had bij een verse import geen enkel await-punt, en dan bereikt geen enkele melding de UI voordat alles al klaar is. Om de acht varianten wordt de sandbox nu even losgelaten. Dezelfde ingreep in de iconlus.

De introtekst boven het uploadvak is vervangen door een genummerde lijst van de drie stappen. De volgorde was de kern van die tekst, en een lijst zegt dat korter dan twee alinea's.

### `scripts/figma-mock.js`: een instance is een levende spiegel geworden

Dit was de vijfde bug in deze keten die alleen bestond in het gat tussen de mock en de echte Plugin API, en de reden dat hij zo lang stand hield: een instance was in de mock een diepe kopie, dus geen enkele test kon zien wat een designer op zijn pagina ziet. De smoke test plaatste wel een instance maar controleerde alleen of die aan zijn component bleef hangen.

De lagen van een geplaatste instance worden nu afgeleid uit die van het component op het moment dat je ernaar kijkt. Een laag die dezelfde bron houdt blijft staan met alles wat erop ligt, een bron die verdwenen is neemt zijn spiegel mee, en een nieuwe bron krijgt een verse spiegel. Een geneste instance wordt daarbij niet gekopieerd maar opnieuw opgebouwd uit zijn eigen component.

De volgorde is deze keer omgedraaid ten opzichte van de vorige vier: eerst is in Figma Desktop gemeten wat er gebeurde, en pas daarna is de mock naar die meting gevormd. Dat de mock nu hetzelfde patroon oplevert als Figma (twee icoonlagen fout, de tekstlaag goed, op één geplaatste instance) is de controle daarop. Zonder de fix is de smoke test rood.

## Version 3.5.0 (September 9, 2026)

Minor release. Additief aan de API: Drawer en ModalDialog krijgen een optionele `triggerRef`, en er komt een `focusTrap`-util bij. Verder alleen fixes. Er is niets verwijderd of hernoemd, en de gepubliceerde `figma-sync`-wijzigingen tellen niet mee omdat dat package private is.

### Documentatie bijgewerkt na de cascade-fixes

De regel die de DateInput-bug overtrad stond al in `docs/06-css-naming-conventions.md`, maar alleen in één vorm: een veld dat twee block-klassen draagt, zoals `class="dsn-text-input dsn-select"`. De vorm die ons brak stond er niet: een element met zijn eigen element-klasse plus de block-klasse van een ander component, zoals `class="dsn-button dsn-date-input__button"`. Die is toegevoegd, met de waarschuwing dat button.css in méér chunks zit dan alleen die van Button, en met wat er bij het verzwaren mee moet: regels uit `@media (forced-colors: active)` en `@media (prefers-reduced-motion)` verliezen anders, want een media query verhoogt de specificiteit niet.

`docs/03-components.md` beschreef bij `@dsn-depends-on` alleen de aanwezigheidskant ("de CSS moet geladen worden"). De volgordekant staat er nu naast: geladen zijn zegt nog niet wie wint.

`docs/04-development-workflow.md` sprak van twee contracttests. Het zijn er drie, en de nieuwe staat niet in `tests/` maar in `packages/components-html/scripts/`. De tabel noemt nu voor alle drie het volledige pad.

Verouderde tellingen rechtgezet: 2082 tests over 83 suites was 2121 over 85 (README, `docs/README.md`, `docs/03-components.md`, `docs/04-development-workflow.md`). En `docs/README.md` stond nog op 601 stories over 72 pagina's, terwijl dat bij 3.3.0 al gecorrigeerd was naar 637 over 88; dat bestand was toen overgeslagen.

Geen decision record voor deze ronde. De afweging zelf staat al in [DR-2026-09](decisions/DR-2026-09-css-afhankelijkheden-declareren-per-laag.md), die de compound selector expliciet als oplossing noemt. Wat hier bijkwam is handhaving van een bestaande beslissing, geen nieuwe.

### DateInput: de kalenderknop stond onder het veld in plaats van erin

De knop belandde linksonder het veld, buiten het invoervak. TimeInput heeft precies dezelfde opbouw en ging wél goed, en dat verschil wees de oorzaak aan.

De knop draagt twee componentklassen tegelijk: `dsn-button` en `dsn-date-input__button`. Beide selectors zetten `position`, button.css op `relative` als ankerpunt voor de DotBadge en date-input.css op `absolute`. Met één klasse elk hebben ze dezelfde specificiteit (0,1,0), dus beslist de bronvolgorde. En die volgorde is geen eigenschap van dit pakket: de bundler splitst CSS per component-chunk, en zowel Table als MenuLink neemt button.css mee. In de Storybook-bundel landen die chunks ná DateInput, waardoor `position: relative` won en de knop op zijn statische positie viel, dat wil zeggen op de plek waar hij zonder positionering zou staan: onder het blok-level invoerveld. TimeInput ontsnapte er alleen aan omdat zijn chunk toevallig als laatste laadt.

Dit is dus geen Safari-probleem. Gemeten in de gebouwde Storybook geeft Chromium exact hetzelfde resultaat als WebKit. Dat het bij een crossbrowser-check bovenkwam is toeval.

De regels zijn nu geschreven als `.dsn-button.dsn-date-input__button` en `.dsn-button.dsn-time-input__button`, zodat de uitkomst op specificiteit wordt beslist in plaats van op volgorde. Precies de afweging die date-input.css al maakte voor het invoerveld zelf (`.dsn-text-input.dsn-date-input`) en table.css voor de sorteericonen.

Bij het nalopen bleek `.dsn-menu-link__expand-button` hetzelfde te hebben: die zet `align-self: center`, en `.dsn-button` zet `align-self: flex-start`. Daar won button.css al, dus de uitklapknop van MenuLink stond niet gecentreerd. Ook verzwaard.

Er staat nu een test op deze klasse fouten: `packages/components-html/scripts/cascade-independence.test.ts`. Die leest de markup uit de repo, zoekt elementen die twee componentklassen dragen, en meldt elke override die dezelfde eigenschap met een ándere waarde zet zonder verzwaarde selector. Zes bestaande gevallen staan op een expliciete lijst met bekende schuld: bij die regels moeten de begeleidende regels uit `@media (forced-colors: active)` en `@media (prefers-reduced-motion)` mee verzwaard worden, want een media query verhoogt de specificiteit niet. Verzwaar je daar alleen de basisregel, dan breekt hoog contrast. Dat vraagt om een eigen ronde met eigen verificatie.

### ModalDialog: de inhoud viel in Safari samen tot een strookje

In Safari was van het `body`-deel van een dialoogvenster maar een paar regels zichtbaar, met een scrollbalk voor de rest. Chrome en Firefox lieten hetzelfde venster gewoon op inhoudshoogte zien. De oorzaak zit in één declaratie: `.dsn-modal-dialog__body` had `flex: 1`, en dat is de afkorting voor `flex-basis: 0`.

Het venster heeft geen vaste hoogte, alleen een `max-block-size`. De hoogte volgt dus uit de inhoud, en daarvoor moet de browser de intrinsieke hoogte van de kolom-flexcontainer bepalen. Safari rekent die uit met de opgegeven `flex-basis` van 0 in plaats van met de inhoudshoogte van de body. Het venster werd daarmee zo hoog als header plus footer, en de body hield alleen zijn eigen padding over. Chrome en Firefox gebruiken op die plek wél de inhoudshoogte, waardoor het verschil alleen in Safari zichtbaar was.

De body staat nu op `flex: 1 1 auto`. De basis is daarmee de inhoudshoogte, in alle browsers hetzelfde. Groeien en krimpen blijven gewoon aan: zodra de inhoud boven `max-block-size` uitkomt, krimpt de body en scrollt hij, precies zoals eerst. Dat krimpen mag ook echt, want `overflow-y: auto` zet de automatische minimumhoogte op 0.

De Drawer heeft dezelfde structuur maar geen last van dit gedrag: die staat op `block-size: 100svh` en heeft dus een vaste hoogte, en dan speelt de intrinsieke berekening geen rol. Daar blijft `flex: 1` staan.

Gemeten in WebKit naast Chromium, met een kort en een lang venster. Kort venster: body 86px in beide, geen scrollbalk. Lang venster: venster afgetopt op 638px, body 496px met scrollende inhoud, in beide gelijk. Vóór de wijziging was de body in WebKit 48px bij het korte venster. Let op dat Chromatic op Chrome draait, dus deze klasse van verschillen komt daar niet uit.

### Drawer en ModalDialog: toetsenbordfocus, titelvolgorde en status van de openknop

Uit de accessibility review kwamen drie punten op het zijpaneel (issue #303). Ze gelden alle drie ook voor het ModalDialog, dat dezelfde structuur heeft, dus beide componenten zijn samen aangepakt.

**De titel werd niet voorgelezen.** Bij openen zette de browser de focus op het eerste focusbare element, en dat is de sluitknop. VoiceOver in Safari las die knop wel voor, maar niet de titel uit `aria-labelledby`. En omdat de sluitknop ná de titel staat, kwam je de titel bij verder lezen ook niet meer tegen. De heading krijgt nu `tabindex="-1"` en bij openen de focus: de titel wordt als eerste voorgelezen, en de leesvolgorde loopt daarna gewoon door naar de sluitknop en de inhoud. Dat is het patroon uit de ARIA Authoring Practices, en het houdt DOM-volgorde en visuele volgorde gelijk. Het alternatief (de sluitknop vóór de titel in de DOM en alleen visueel erna) is niet gekozen, omdat dat precies de mismatch introduceert die we bij andere componenten juist willen vermijden. Is er geen heading, dan krijgt het `<dialog>` zelf de focus. De focusomtrek op de heading verschijnt alleen bij toetsenbordgebruik, via `:focus-visible`.

**De focus viel uit het venster.** Er zit nu een expliciete focus-trap op, volgens [de techniek van Hidde de Vries](https://hidde.blog/using-javascript-to-trap-focus-in-an-element/), in `components-react/src/utils/focusTrap.ts`. Die staat bovenop de native trap van `.showModal()`, want die native trap laat de focus in een `<iframe>` alsnog over de iframe-grens ontsnappen naar de omliggende pagina, bijvoorbeeld in Safari, in Storybook en in embeds. Tab vanaf het laatste element springt naar het eerste, Shift+Tab vanaf het eerste (of vanaf de heading, die niet in de tabvolgorde staat) naar het laatste. De non-modale Drawer krijgt bewust géén trap: daar hoort de gebruiker juist tussen paneel en achtergrondpagina te kunnen tabben.

Eén detail uit de implementatie is het onthouden waard: `getFocusableElements` loopt alle elementen langs en toetst ze met `matches`, in plaats van `querySelectorAll` met de hele selectorlijst in één keer. Browsers geven daar documentvolgorde bij terug, maar jsdom groepeert het resultaat per losse selector. Zonder die omweg zou de trap in tests ander gedrag vertonen dan in het echt, en juist bij een focus-trap is die volgorde het hele mechanisme.

**De openknop had geen status.** Nieuwe optionele `triggerRef` prop op beide componenten, hetzelfde patroon als Popover al gebruikt: geef de openknop mee en het component houdt `aria-expanded` daarop synchroon met de open-staat. Een screenreader leest de knop dan voor als "Zijpaneel, samengevouwen" of "Zijpaneel, uitgevouwen". Omdat die status daarmee al hoorbaar is, hoeft het woord "openen" niet meer in de knoptekst. Gerelateerd WCAG-succescriterium: [4.1.2 Naam, rol, waarde](https://nldesignsystem.nl/wcag/4.1.2/).

De menuknop van `PageHeader` is meteen op die nieuwe prop aangesloten, want die opent een `Drawer` en had als enige consument in deze repo dezelfde omissie.

### De Figma-plugin werkt bestaande component sets bij in plaats van ze te dupliceren

De variables-import en de iconimport waren al idempotent, de componentenimport niet: elke import maakte een nieuwe component set aan naast de oude. Zolang niemand met de library werkt is dat onschuldig, maar zodra er instances in designbestanden staan blijven die aan de oude set hangen. Dat was de belangrijkste blokkade om de gegenereerde library daadwerkelijk in gebruik te nemen.

De plugin zoekt nu op de pagina van het component een set met dezelfde naam en werkt die bij. Wat daarbij telt is de **node-id**: elke geplaatste instance hangt aan de node-id van zijn variant, en een nieuw component met dezelfde naam is voor Figma een ánder component. Een variant die al bestaat wordt daarom leeggemaakt en opnieuw gevuld in plaats van vervangen. Precies de afweging die de iconimport al maakte.

Hetzelfde geldt een laag hoger, voor de component properties. Figma bewaart de waarde die een instance aan een property geeft onder de **property-id**, dus `label` weggooien en opnieuw aanmaken zet elke instance terug op de standaardwaarde. Bestaande properties worden nu bijgewerkt met `editComponentProperty`.

Wat nooit vanzelf verdwijnt: een variant of een property die uit de spec is gevallen blijft staan, met een melding in de log. Automatisch verwijderen zou elke instance ervan detachen, en dat is een beslissing van een mens.

Wat wél verloren gaat: overrides die een designer op de geneste lagen van een instance heeft gelegd. De lagen binnen een variant worden opnieuw opgebouwd, en Figma zoekt die overrides terug via het laagpad. Het alternatief (de bestaande lagen één voor één bijwerken) vereist een betrouwbare identiteit per laag die een gemeten boom niet heeft. De instance blijft aan zijn component hangen, en dat is het verschil tussen een import die je kunt draaien en een die je niet kunt draaien.

De smoke test importeert nu **elk** component twee keer en draait alle bestaande controles op het resultaat van de tweede import. Een import die alleen op een leeg bestand klopt is voor een library die al in gebruik is niets waard. Daarbovenop staat er een eigen sectie voor het bijwerken zelf: een geplaatste instance die de import moet overleven, een variant die uit de spec is gevallen, en een variant die er nieuw bij komt. Twee canary-runs bevestigden dat die controles ook echt afgaan: het leegmaken van een variant uitschakelen levert 46 rode checks op, het hergebruik uitschakelen 60.

Twee bugs die pas in Figma zelf boven kwamen, allebei doordat de mock een andere vorm had dan de Plugin API:

- `componentPropertyDefinitions` is gesleuteld op `naam#nodeId:sessionId` en de definitie eronder draagt de naam **niet**. De reconciliatie las `definition.name`, kreeg overal `undefined`, en maakte elke property opnieuw aan. Figma weigert dat niet maar hernoemt naar "label 2", bij de volgende import naar "label 3".
- `applyFrame` zette de naam van het root-element op de wrapper (`dsn-link`). Op een verse import staat die wrapper op de pagina en is dat onschuldig, maar op de update-route hangt hij al ín de set, en een set leidt zijn variant-assen af uit de namen van zijn kinderen. Negen varianten die tegelijk `dsn-link` heten laat Figma niet staan.

De mock is op beide punten naar de echte vorm gebracht: definities zonder `name`-veld, een botsende propertynaam die hernoemd wordt in plaats van geweigerd, en een component set die een ongeldige of dubbele variantnaam bij zijn kinderen weigert. Met die mock gaan de twee bugs van 21 respectievelijk 1 rode check af. Dat is de les uit deze ronde: waar de mock en de Plugin API uit elkaar lopen is de mock waardeloos, want hij is dan streng op het verkeerde en blind voor het echte.

Een derde ronde in Figma bracht nog drie dingen boven:

- **De bestandskiezer vuurde niet twee keer.** `<input type="file">` geeft geen `change` als je hetzelfde bestand opnieuw kiest, want de waarde is niet veranderd. De plugin leek dan niet te reageren, en werkte pas na een ander component ertussen. Een bestaande UI-bug die nooit kon opvallen: vóór deze wijziging was dezelfde JSON opnieuw importeren zinloos. De kiezer wordt nu na elke keuze leeggemaakt.
- **Een teruggezette variant kwam onderaan.** Een variant die opnieuw wordt toegevoegd hangt achteraan in de kinderlijst. De varianten worden nu na afloop in specvolgorde gezet; wat niet meer in de spec staat schuift daarmee naar achteren.
- **Het icoon in een variant verliest zijn kleur, en dat is nog niet opgelost.** Na een tweede import staat het icoon op `color/neutral/color-default`, de eigen kleur van het icooncomponent, in plaats van op de kleur uit de spec. Twee verklaringen zijn geprobeerd en allebei in Figma weerlegd: het opnieuw zetten van de `INSTANCE_SWAP`-standaardwaarde, en de volgorde waarin de kleur en de properties geschreven worden.

  Wat er wél is veranderd: de kleur wordt nu als allerlaatste geschreven, ná het koppelen van de properties, en daarna teruggelezen. Een icoonlaag die zijn variable alsnog niet draagt gaat als waarschuwing de log in. Dat sluit de volgorde uit als oorzaak en levert de meting op om verder te zoeken. De standaardwaarde van een bestaande `INSTANCE_SWAP` blijft daarnaast staan, want wat Figma daar opslaat is niet per se de `key` die de plugin aanleverde, en die waarde is de keuze van de designer.

  De mock bootst de verwisseling nu na: haal de herhaling weg en de smoke test meldt `chevron-left.fills -> color/neutral/color-default (verwacht link/color)`, precies wat er in Figma te zien is. In Figma verandert de herhaling niets, dus het echte verschil zit in iets wat de mock nóg niet nadoet. Verder opgepakt in een eigen issue.

Bij het bouwen bleek nog een tweede staleness-probleem, dat op een verse import onzichtbaar is: `applyAutoLayout` zette padding, `itemSpacing` en de uitlijningen alleen wanneer de spec ze noemde. Op een nieuw frame is dat gelijk aan de standaardwaarde, maar op een hergebruikte variant bleef er een gap of een uitlijning uit de vorige import staan. Die velden krijgen nu altijd een expliciete waarde, net als de bindingen aan variables die op een hergebruikte variant eerst worden losgemaakt.

### De losse README's van Button en Icon zijn weg

Van de 75 componentmappen in `packages/components-react/src` hadden er precies twee een `README.md`: Button en Icon. Beide stammen uit de initial commit van februari, van vóór de Storybook-docsconventie. Daarnaast bestaan `Button.docs.md` en `Icon.docs.md` gewoon, dus die twee componenten waren dubbel gedocumenteerd. `package.json` publiceert alleen `dist` en `css.d.ts`, dus de README's bereikten geen enkele consument op npm.

Ze liepen ook uit de pas, op precies het punt waar het pijn doet. Beide toonden een icon-only knop met `aria-label`, wat de projectregel verbiedt (DR-2026-01). En `Icon/README.md` schreef consumenten voor om `vite-plugin-svgr` te installeren als vereiste, terwijl hetzelfde bestand 180 regels lager uitlegt dat de SVG's juist inline staan zodat dat niet nodig is. Die onderste sectie kwam er in augustus bij, de bovenste bleef staan.

Documentatie die niet staat waar mensen kijken, wordt niet bijgewerkt als de code verandert. De canonieke plek is `packages/storybook/src/{Component}.docs.md`, en dat blijft zo.

Wat uniek was, is verplaatst in plaats van verdwenen:

- De afweging achter inline SVG's is nu `docs/decisions/DR-2026-10-iconen-inline-in-de-registry.md`
- Het bundle-gevolg (51 iconen, geen tree-shaking per icoon) staat bij de best practices in `Icon.docs.md`

Bij het verplaatsen bleek het getal dat de README en de changelog-entry van augustus noemden, niet te kloppen: "circa 19 KB aan padgegevens, ruwweg 5-6 KB gzipped". Die 19 KB is de omvang van de losse `.svg`-bronbestanden op schijf (18.955 bytes voor `cat assets/icons/*.svg`), niet van wat er bij de consument in de bundle komt. Gemeten aan het gepubliceerde artifact is `dist/Icon/icon-registry.generated.mjs` 23.998 bytes, gzipped 3.128. Beide helften van de oude bewering zijn dus vervangen door de meting.

- De `generate:icons`-workflow stond al in `packages/components-react/README.md`

### ModalDialog en Drawer erven weer de documenttekstkleur

Een `<dialog>` erft zijn tekstkleur niet van zijn ouder: de UA-stylesheet zet `color: CanvasText` op het element zelf, en dat wint van overerving. `modal-dialog.css` en `drawer.css` zetten wel een kleur op hun heading, maar niet op de dialoog zelf.

Gemeten in Storybook op `dsn-mode-dark`: `.dsn-modal-dialog`, `.dsn-drawer` en al hun `__header`, `__body` en `__footer` kwamen uit op `rgb(0, 0, 0)`, terwijl `body` op `rgb(241, 241, 241)` stond. Er staat nergens in de repo een `color-scheme`-declaratie, dus die zwarte kleur is onvoorwaardelijk en volgt niet de dark mode van het besturingssysteem.

De zichtbare schade bleef beperkt tot alles wat zijn kleur erft: kale tekstnodes, inline elementen en componenten zonder eigen `--dsn-*-color`. Componenten die hun kleur wel uit een token halen, zoals `dsn-paragraph` en de headings, kleurden gewoon goed. Dat maakte de bug makkelijk te missen in de bestaande stories.

Beide componenten zetten nu `color: inherit`, precies zoals `popover.css` dat al deed. Na de wijziging meten dialoog, drawer en hun secties `rgb(241, 241, 241)` in dark mode en `rgb(27, 27, 27)` in light mode, gelijk aan `body`.

### De Kitchen Sink-pagina blokkeert Chromatic niet langer

Chromatic maakt geen snapshots van stories groter dan 25.000.000 pixels oppervlak. De Kitchen Sink meet 1.200 x 25.335, oftewel 30.400.200, en liet de build daarom stranden met `Encountered 1 build error` nadat alle 637 snapshots al gemaakt waren. Voor het eerst zichtbaar in build 499 van 4 september.

De pagina blijft zoals hij is. Alleen zijn snapshot staat uit via `chromatic: { disableSnapshot: true }`. Dat kost geen dekking: elk component dat op de pagina staat heeft zijn eigen stories en die worden wel gesnapshot. Wat de Kitchen Sink uniek toont is de compositie, en dat is precies het stuk dat niet in één beeld past.

### Componenten laden nu de CSS van de klassen die ze renderen

Zes componenten zetten klassen van een ánder component in hun markup zonder dat iets die CSS meelaadde. De sorteerknop van Table draagt `dsn-button`, ButtonLink draagt `dsn-button`, MenuLink heeft een uitklapknop, File rendert `dsn-link` en `dsn-link-button`, en HeadingGroup rendert `dsn-heading` en `dsn-pre-heading`. In elk van die gevallen importeerde de component-CSS alleen zichzelf.

Zolang alle component-CSS in één bundel zat viel dat niet op, want dan was `button.css` er toch wel. Zodra de bundler per component een CSS-chunk maakt, laadt die chunk alleen wat de modulegraaf aanwijst. Gemeten op de gepubliceerde Storybook: op de Table-pagina bestond geen enkele `.dsn-button`-regel, waardoor `dsn-button--icon-only` het label niet verborg en de tekst "Sorteer op Naam" naast het icoon kwam te staan. ButtonLink rendeerde met `background-color: rgba(0, 0, 0, 0)` en `padding: 0px`, dus als kale linktekst. Dat laatste raakte ook consumenten van het npm-package, niet alleen Storybook.

De HTML/CSS-laag declareert die afhankelijkheid nu met `@dsn-depends-on`, hetzelfde mechanisme dat de vier formuliervelden hierboven al gebruiken. De React-CSS haalt de gedeclareerde afhankelijkheden op vóór zijn eigen import, zodat de eigen regels bij gelijke specificiteit blijven winnen. Bij SearchInput, Select, DateInput en TimeInput stond die afhankelijkheid als `import '../TextInput/TextInput.css'` in het `.tsx`-bestand; die is verplaatst naar het CSS-bestand, waar de andere componenten hem nu ook hebben.

`tests/css-dependencies.test.ts` bewaakt dit vanaf nu. De test faalt zodra een React-component een `dsn-*` klasse rendert waarvan de CSS niet bereikbaar is via zijn imports, en zodra een `@dsn-depends-on` uit de HTML/CSS-laag niet wordt opgehaald door de bijbehorende React-CSS.

### Sorteericonen in Table tonen weer één staat tegelijk

De drie sorteericonen in een kolomkop dragen naast `dsn-table__sort-icon--*` ook `dsn-icon`, en `icon.css` zet daarop `display: inline-block`. Dat is dezelfde specificiteit (0,1,0) als de kale `.dsn-table__sort-icon--*` die ze op `display: none` zet, dus besliste de bronvolgorde. In de gepubliceerde Storybook laadde het Icon-chunk ná het Table-chunk en verschenen alle drie de iconen tegelijk: het neutrale, het oplopende en het aflopende.

De selectors zijn verzwaard met `.dsn-icon`, zodat verbergen (0,2,0) en tonen (0,3,0) wordt. De uitkomst hangt daarmee af van specificiteit in plaats van laadvolgorde. Geen wijziging in de markup: de klassen blijven hetzelfde.

Hiermee vervalt ook de aanleiding voor issue #376. De sorteerknop had geen reset omdat `button.css` ontbrak, niet omdat `dsn-button` er geen levert. Een eigen reset op `.dsn-table__sort-button` zou `dsn-button` gaan dupliceren.

### De achtergrond van het voorbeeldvlak op docs-pagina's wisselt weer mee met dark mode

`PreviewFrame` in Storybook zette `className="dsn-body"` op een kale `div`, maar niets importeerde `body.css`. Op elke docs-pagina bleef het vlak daardoor doorzichtig en veranderde er niets bij het omschakelen naar dark mode. De frame gebruikt nu het `Body`-component, dat zijn eigen CSS meebrengt.

### Tekst valt niet langer achter het icoon in SearchInput, Select, DateInput en TimeInput

Vier formuliervelden dragen twee block-klassen tegelijk (`class="dsn-text-input dsn-search-input"`) en maken ruimte voor hun icoon door de `padding-inline` van `dsn-text-input` te overschrijven. Die override stond op gelijke specificiteit en won dus alleen zolang `text-input.css` eerder in het document geladen werd. Dat is geen garantie: de bundler splitst CSS per component-chunk, en in de gepubliceerde Storybook belandde het TextInput-chunk ná het SearchInput-chunk. Resultaat: `padding-inline-start: 12px` in plaats van de berekende 46px, en getypte tekst die dwars over het vergrootglas liep.

De overrides zijn nu compound selectors: `.dsn-text-input.dsn-search-input`, `.dsn-text-input.dsn-select`, `.dsn-text-input.dsn-date-input` en `.dsn-text-input.dsn-time-input`. Die winnen op specificiteit en zijn daarmee onafhankelijk van laadvolgorde. Bij Select gold hetzelfde probleem voor de toestandsselectors `:read-only`, `:disabled` en `[aria-invalid='true']`, die zijn op dezelfde manier meegenomen.

Geen wijziging in de markup, de tokens of de React-API. `@dsn-depends-on: text-input` blijft staan: dat regelt nog steeds de volgorde binnen de gebundelde `index.css` van `components-html`.

---

## Version 3.4.0 (September 2, 2026)

Deze release maakt het omschakelen van thema, mode en dichtheid tijdens runtime werkend. Dat was het al bijna: de scoped token-CSS bestond, werd meegepubliceerd, en de klassen ervoor stonden in de build. Alleen ontbraken de Start-varianten volledig, konden zes van de bestanden niet geïmporteerd worden, en beschreef de handleiding een klasse die nergens bestaat. Elk van die drie gaten was op zichzelf genoeg om de functie onbruikbaar te maken.

Zes nieuwe exportpaden, nul verwijderde. `css/dark-scoped` blijft bestaan en wijst nu eindelijk naar een bestand dat er ook is. Geen breaking changes.

### De dark mode van het Start-thema wordt nu ook gebouwd

`@dsn-starter-kit/design-tokens` exporteerde `./css/dark-scoped` naar `dist/css/variables-dark-scoped.css`, maar dat bestand zat niet in de tarball. Geverifieerd tegen npm: het ontbrak in 3.2.0 én 3.3.0, dus `import '@dsn-starter-kit/design-tokens/css/dark-scoped'` faalde met een module-not-found. Gevonden bij de release-verificatie van v3.3.0.

De oorzaak zat een laag dieper. `createBackwardCompatibilityAliases()` kopieert dat bestand uit `dist/css/scoped/start-dark.css`, achter een `fs.existsSync`-guard, en die bron werd nooit gebouwd: `scopedConfigs` bevatte alleen de density-configs en de twee wireframe-varianten. De guard sloeg stil over, waarna de build het bestand alsnog in zijn eindsamenvatting opsomde.

`scopedConfigs` bevat nu ook `start-light-scoped` en `start-dark-scoped`. De comment erboven suggereerde dat alleen wireframe zou werken omdat het "simple value aliases" gebruikt, maar dat is niet zo: beide thema's hebben vergelijkbare referenties en de Start-configs bouwen zonder klacht.

De light-variant is geen overbodige symmetrie. De basis-CSS zet Start light op `:root`, dus voor het schakelen van de body volstaat dat. Maar bij geneste containers, het side-by-side vergelijken van thema's waar de docs het over hebben, erft een Start-container binnen een Wireframe-ouder de Wireframe-tokens en is er niets dat ze terugzet. `scoped/start-light.css` is precies die reset.

**Zes scoped bestanden zijn nu ook bereikbaar.** Ze werden al meegepubliceerd binnen `dist`, maar zonder entry in de `exports`-map kon niemand ze importeren: `css/scoped/start-light`, `css/scoped/start-dark`, `css/scoped/wireframe-light`, `css/scoped/wireframe-dark`, `css/scoped/density-default` en `css/scoped/density-information-dense`. `css/dark-scoped` blijft bestaan als alias naar dezelfde inhoud als `css/scoped/start-dark`.

Geverifieerd in Chrome tegen de gebouwde bestanden, met computed styles in een schoon document. Baseline zonder klassen geeft `#fcfcfc`; `dsn-theme-start dsn-mode-dark` geeft `#111111`, exact de `bg-document` uit `themes/start/colors-dark.json`; wireframe light en dark geven wit en zwart. En de geneste gevallen kloppen: een Start-container binnen een Wireframe-body valt terug op de Start-waarden terwijl de ouder wireframe blijft.

### De theming-documentatie beschreef een klasse die niet bestaat

`docs/00-getting-started.md` schreef `dsn-theme-start--dark` voor om dark mode aan te zetten. Die klasse komt in geen enkel CSS-bestand voor; de conventie die de token-build en de Storybook-loader daadwerkelijk gebruiken is `dsn-theme-{theme}` naast `dsn-mode-{mode}`, met `dsn-density-{default,dense}` voor dichtheid. Wie de docs volgde kreeg dus nooit dark mode.

Sectie 4 beschrijft nu beide routes: schakelen tijdens runtime via de scoped bestanden plus die klassen, en vastzetten tijdens build-time door in plaats daarvan `css/dark` te importeren.

### De contracttest controleert nu ook of het doelbestand bestaat

`tests/package-exports.test.ts` controleerde of een exportpad binnen `files` viel, maar niet of er ook echt een bestand staat. Daardoor ontsnapte `./css/dark-scoped`: het pad viel keurig binnen `dist`, alleen bestond het bestand niet. De test kijkt nu ook op schijf, en slaat `dist`-paden over wanneer er nog geen build is gedraaid. In CI draait `pnpm build` vóór `pnpm test`, dus daar telt de check altijd mee.

---

## Version 3.3.0 (September 2, 2026)

Deze release repareert de `exports`-maps van de gepubliceerde packages. Drie problemen die allemaal onzichtbaar zijn binnen de monorepo, omdat Storybook en vitest de bronbestanden gebruiken en niet het gepubliceerde artifact: CSS- en SCSS-exports zonder `types`, `"sideEffects": false` waarmee webpack de stylesheets weggooide, en de `manifest`-export van `components-html` die niet naar zijn eigen declaraties wees.

Het zwaarste daarvan is de tweede: consumenten die met webpack of Next.js een productiebuild maakten konden hun styling verliezen zonder ook maar één waarschuwing.

Verder animeren de overlays nu ook bij het sluiten, klapt het zoekpaneel van PageHeader open en dicht, en dekt `pnpm type-check` eindelijk ook `packages/storybook`.

Geen breaking changes. Dezelfde exportpaden, dezelfde klassen, dezelfde markup en dezelfde React-API. Wie de lokale workaround `declare module '@dsn-starter-kit/design-tokens/css'` had staan, kan die nu weghalen.

### CSS-exports krijgen types, en stylesheets worden niet meer weggesnoeid

Twee losse problemen in de `exports`-maps van de gepubliceerde packages, allebei alleen zichtbaar bij een consument buiten de monorepo.

**1. Geen types op de CSS- en SCSS-exports.** Een entry stond als kale string in de map (`"./css": "./dist/css/variables.css"`). TypeScript kan een side-effect import als `import '@dsn-starter-kit/design-tokens/css'` dan niet oplossen en meldt TS2882, "Cannot find module or type declarations for side-effect import". Dat gebeurt zodra de consument `noUncheckedSideEffectImports` aanzet (TypeScript 5.6 en hoger); zonder die vlag zwijgt `tsc`, maar editors tonen de fout alsnog.

Alle 78 CSS- en SCSS-entries in `design-tokens`, `core`, `components-react` en `components-html` staan nu in conditie-vorm, met een `types`-conditie vóór `default`:

```json
"./css": {
  "types": "./css.d.ts",
  "default": "./dist/css/variables.css"
}
```

Elk van die vier packages heeft daarvoor één stub `css.d.ts` met `export {}` in de package-root, meegepubliceerd via `files`. Eén stub per package is genoeg: alle subpaden wijzen naar hetzelfde bestand. De stub staat bewust in de root en niet in `dist/`, zodat hij niet afhangt van buildvolgorde en `clean` hem niet weggooit. `components-html/manifest.d.ts` werkt al langer zo.

**2. `"sideEffects": false` sloopte de styling in webpack-builds.** CSS-imports zijn per definitie side effects, dus met dat veld op `false` mocht webpack `import '@dsn-starter-kit/components-react/css'` weggooien. Gemeten met webpack 5 in productiemodus tegen de gepakte tarballs: met `false` levert de build **nul bytes CSS** op, met `["**/*.css"]` de verwachte 181 kB. De styling verdween dus stil, zonder waarschuwing, bij de bundler die het grootste deel van de Next.js-wereld gebruikt.

`design-tokens`, `core` en `components-react` markeren hun stylesheets nu expliciet: `["**/*.css"]`, en bij `design-tokens` ook `**/*.scss`. `components-html` heeft geen `sideEffects`-veld en is daarmee al veilig.

Het tree-shaking-voordeel uit het publicatiecontract blijft intact, want alleen stylesheets zijn nu als side-effect gemarkeerd en JavaScript niet. Een Vite-build van een consument die alleen `Button` importeert levert voor en na exact dezelfde bundel op, tot op de byte en de contenthash.

Een nieuwe contracttest, `tests/package-exports.test.ts`, bewaakt allebei: elke export die naar een stylesheet wijst moet een `types`-conditie op de eerste plaats hebben, die stub moet bestaan en binnen `files` vallen, en `sideEffects` mag niet `false` zijn in een package dat CSS exporteert.

Geen wijziging aan de API of aan de bestandspaden zelf. Consumers die de lokale workaround `declare module '@dsn-starter-kit/design-tokens/css'` hadden staan, kunnen die na de volgende release weghalen.

### PageHeader: het zoekpaneel klapt open en dicht

Op small en compact viewport verscheen en verdween het zoekpaneel abrupt, waarbij de pagina-inhoud eronder in één klap opsprong. Het paneel animeert nu open en dicht, met dezelfde techniek als de overlays hierboven: de gesloten waarden op de basis-selector, de zichtbare waarden op `:not([hidden])`, en `display` met `allow-discrete` zodat het paneel zichtbaar blijft terwijl het dichtklapt.

De hoogte animeert via `grid-template-rows` van `0fr` naar `1fr`, met `overflow: hidden` op het paneel. `padding-block` animeert mee van `0` naar zijn token-waarde: padding krimpt niet onder zijn eigen hoogte, dus zonder die transitie bleef er een strook van 16px staan waar het paneel nul hoog hoort te zijn.

`display` staat uitsluitend op de open-staat. Zou het op de basis-selector staan, dan wint die van de UA-regel `[hidden] { display: none }`, omdat auteurs-CSS de UA-stylesheet verslaat ongeacht specificiteit, en dan zou het paneel altijd zichtbaar zijn.

Omdat het paneel nu een grid-container is, kreeg `__search-inner` een expliciete `inline-size: 100%`. Een grid-item met `margin-inline: auto` krijgt namelijk fit-content-breedte in plaats van de volle breedte; zonder die regel werd het zoekveld enkele pixels smaller. Geometrie gemeten tegen `main` op 375px en 1400px: paneel, binnenlaag, invoerveld en knop staan op exact dezelfde posities en breedtes, en op 1400px blijft de binnenlaag netjes op 1200px gecentreerd.

Geen wijziging in markup of API. Het `hidden`-attribuut blijft de enige schakelaar, dus de HTML/CSS-laag krijgt dezelfde animatie zonder JavaScript. `prefers-reduced-motion: reduce` schakelt alles uit.

### Drawer, ModalDialog en Popover animeren nu ook bij sluiten

De drie overlays hadden alle machinerie voor een sluitanimatie al staan: een `transition` met `allow-discrete` op `display` en `overlay`, zodat het element tijdens het uitanimeren in de top-layer blijft. Alleen stonden de _zichtbare_ waarden (`opacity: 1`, `transform` op de neutrale stand) op de basis-selector in plaats van op de open-staat. Bij het sluiten animeerde het element dus van zichtbaar naar zichtbaar, en verdween het abrupt zodra `display` omklapte.

De waarden staan nu volgens het gebruikelijke patroon: de gesloten waarden op de basis-selector, de zichtbare waarden op `[open]` (Drawer, ModalDialog) respectievelijk `:popover-open` (Popover). De bestaande `@starting-style`-regels voor de openingsanimatie blijven nodig en zijn ongewijzigd, want een element dat uit `display: none` komt heeft geen eerdere stijl om vanaf te animeren.

Bij de Drawer verschilt de uit-transform per zijde, dus die staat op de side-modifiers: `translateX(100%)` voor `--side-right` en `translateX(-100%)` voor `--side-left`. De `::backdrop` van beide `<dialog>`-componenten fade't mee uit; die had dezelfde omkering nodig.

De Popover kent daarnaast een CSS-only modus zonder het `popover`-attribuut, waarin `:popover-open` nooit matcht. Voor dat geval zet `.dsn-popover:not([popover])` de zichtbare waarden expliciet, zodat die modus blijft werken zoals gedocumenteerd.

Geverifieerd in Chrome via de Web Animations API: bij het sluiten ontstaan nu transities voor `opacity` en `transform` naast die voor `display` en `overlay`, en halverwege de transitie staat `display` nog op `flex` terwijl `opacity` interpoleert. `prefers-reduced-motion: reduce` schakelt de transitie onveranderd volledig uit, dus daar sluit het venster direct.

### CI controleert nu ook de types van Storybook

`packages/storybook` had geen `type-check`-script. De root-`type-check` is `pnpm -r type-check`, en `pnpm -r` slaat packages zonder dat script stilzwijgend over. Gevolg: de 95 TypeScript-bestanden in `packages/storybook/src` (alle stories en docs) werden door geen enkele CI-stap gecontroleerd.

Aangetoond door een bewuste typefout in een story te zetten: `pnpm lint`, `pnpm format:check`, `pnpm build` en `pnpm type-check` waren allemaal groen. De Storybook-build draait Vite, en die transpileert zonder te type-checken.

`packages/storybook/package.json` heeft nu `"type-check": "tsc --noEmit"`. Daarmee pikt de bestaande CI-stap hem vanzelf op; `.github/workflows/ci.yml` is ongewijzigd. Dezelfde typefout laat `pnpm type-check` nu falen.

De checklists in `CLAUDE.md`, `CONTRIBUTING.md` en de issue-templates noemden `pnpm --filter storybook exec tsc --noEmit` als dé TypeScript-controle, waardoor `components-react`, `core` en `components-web` er juist buiten vielen. Ze verwijzen nu allemaal naar `pnpm type-check`, dat alles dekt.

### components-html: de manifest-types zijn nu importeerbaar

`manifest.d.ts` werd sinds 3.2.0 meegepubliceerd, maar niemand kon erbij. De `exports`-map had `"./manifest": "./manifest.json"` zonder `types`-conditie, dus TypeScript resolveerde `@dsn-starter-kit/components-html/manifest` naar het JSON-bestand en leidde de types af uit het literal. `import type { Platform } from '@dsn-starter-kit/components-html/manifest'` faalde met TS2305, en `component.platforms` was `string[]` in plaats van `Platform[]`.

De entry is nu conditioneel: `{ "types": "./manifest.d.ts", "default": "./manifest.json" }`. TypeScript leest de declaraties, bundlers en Node laden onveranderd de JSON.

Alleen een `types`-conditie was niet genoeg. `manifest.d.ts` exporteerde uitsluitend interfaces, dus zodra TypeScript dat bestand als types gebruikte brak `import manifest from '.../manifest'` op een ontbrekende default export. Het bestand declareert nu ook `const manifest: Manifest` als default export, naast de bestaande `Platform`, `Category`, `Manifest`, `ComponentEntry` en `PropDefinition`.

Geverifieerd tegen een `npm pack`-tarball in een schoon consumer-project, onder zowel `moduleResolution: "nodenext"` als `"bundler"`: de default-import en de type-imports compileren, en Node laadt de JSON zowel via `import` als via `require`.

---

## Version 3.2.0 (August 31, 2026)

Deze release maakt de HTML/CSS-laag compleet. Tot en met 3.1.0 misten veertien formuliercontrols hun HTML/CSS-implementatie, terwijl het uitgangspunt van dit design system juist is dat die laag de bron van waarheid is en React er een wrapper omheen. Die uitzondering bestaat niet meer: alle 73 componenten hebben nu beide lagen.

Geen breaking changes. Vijftien nieuwe exportpaden en nul verwijderde; dezelfde klassen, dezelfde markup, dezelfde React-API. Wie `dist/components.css` in zijn geheel laadt hoeft niets te wijzigen.

### Formuliercontrols hebben nu ook een HTML/CSS-laag

Veertien formuliercontrols hadden hun CSS in `components-react` staan in plaats van in `components-html`. De HTML/CSS-laag miste ze dus, terwijl Storybook wel een HTML/CSS-codeblok toonde: wie die markup kopieerde kreeg een ongestyled resultaat. Die CSS is verplaatst.

Nieuw beschikbaar als exportpad van `@dsn-starter-kit/components-html`: `./checkbox`, `./checkbox-group`, `./checkbox-option`, `./date-input`, `./date-input-group`, `./form-field`, `./form-fieldset`, `./option-label`, `./radio`, `./radio-group`, `./radio-option`, `./search-input`, `./select` en `./time-input`. Ze zitten ook in `dist/components.css`, dus wie het hele bestand laadt hoeft niets te wijzigen.

Geen breaking changes. Dezelfde klassen, dezelfde markup, dezelfde React-API. `components-react` importeert de CSS nu uit `components-html`, precies zoals de andere componenten dat al deden, en levert hem onveranderd mee in `dist/index.css`.

`manifest.json` staat hiermee op `["html-css", "react"]` voor alle 73 componenten. De uitzondering "19 componenten zijn React-only" bestaat niet meer. Zie [DR-2026-08](./decisions/DR-2026-08-formuliercontrols-krijgen-een-html-css-laag.md) voor de afweging.

### components-html: volgorde in dist/components.css

`dist/components.css` plakte de component-CSS alfabetisch aan elkaar. Dat gaat mis zodra een component een ander component op gelijke specificiteit overrided: `.dsn-select` en `.dsn-search-input` doen dat met `.dsn-text-input`, en alfabetisch kwamen ze er juist vóór. Een component declareert zo'n afhankelijkheid nu met een `@dsn-depends-on: <component>` comment in zijn CSS, en het build-script sorteert daarop.

Datzelfde script zet package-`@import`s (de hero-tokens) nu bovenaan het bestand. Ze stonden middenin, waar `@import` niet geldig is.

`FormFieldLegend` importeert zijn CSS nu expliciet uit `form-field-label.css`. Het component rendert `dsn-form-field-label`, maar leunde erop dat een ander component die CSS wel zou meenemen.

### manifest.json heeft een JSON Schema, en wordt nu meegepubliceerd

`manifest.json` verwees in zijn `$schema`-regel naar `./manifest-schema.json`, maar dat bestand bestond niet. Editors en tooling vonden dus niets, en niets controleerde de structuur. Sinds alle 73 componenten hun `platforms`-veld uit dit bestand halen, is een typefout daarin een stille bug in plaats van een build-fout.

`manifest-schema.json` legt de structuur nu vast: de toegestane categorieën en platforms, het PascalCase-patroon voor `name`, het `dsn-`-patroon voor `cssBlock`, en welke velden per component en per prop verplicht zijn. Onbekende velden zijn niet toegestaan, zodat `platform` in plaats van `platforms` opvalt.

De build van `components-html` valideert het manifest voortaan vóór het de CSS bouwt (`scripts/validate-manifest.js`). De validator leest het schema zelf, dus schema en controle kunnen niet uit elkaar lopen; hij meldt alle overtredingen tegelijk, met het pad erbij.

Daarnaast: `manifest.json` en `manifest.d.ts` stonden niet in de `files`-lijst van `package.json` en werden dus niet meegepubliceerd, terwijl de `exports`-map wel een `./manifest`-pad aanbood. Dat pad was voor consumers dood. `manifest.json`, `manifest.d.ts` en `manifest-schema.json` zitten nu in `files`, en het schema is bereikbaar als `./manifest-schema`.

`manifest.d.ts` liep op twee punten achter op de data: `type` kan ook `'ReactNode'` zijn (`HeadingGroup.preHeading`, `PreHeading.children`) en `required` kan ook `false` zijn (`HeadingGroup.preHeading`). Beide zijn nu verruimd, in lijn met het schema.

---

## Version 3.1.0 (August 31, 2026)

Opruimrelease op 3.0.0. Die release maakte het npm-package bruikbaar buiten de monorepo; deze maakt hem ook zuinig, en haalt twee onjuistheden weg die bij het nalopen van de publicatie aan het licht kwamen.

Geen breaking changes. Bestaande code blijft werken zonder aanpassingen.

### Het belangrijkste: tree-shaking werkt nu

In 3.0.0 kostte één component importeren vrijwel evenveel als alle 73. Dat is opgelost. Gemeten met Vite 6, geminificeerd:

| Import               | 3.0.0     | 3.1.0         |
| -------------------- | --------- | ------------- |
| Alleen React         | 194,47 kB | 194,47 kB     |
| React + `Heading`    | 261,70 kB | **195,02 kB** |
| React + `Button`     | 261,70 kB | **214,05 kB** |
| React + alle exports | 263,24 kB | 263,24 kB     |

Wie het hele design system gebruikt merkt niets. Wie een handvol componenten gebruikt, bespaart tot 68 kB. Dit geldt voor ESM-consumenten; de CommonJS-bundel is ongewijzigd en niet groter dan voorheen.

### Eén verwijderd exportpad

`@dsn-starter-kit/components-html/form-field` bestaat niet meer. Dat pad wees sinds de initiële commit naar een bestand dat er niet is en faalde altijd met `MODULE_NOT_FOUND`, dus er kan geen werkende code op leunen. Het is daarom geen breaking change, maar wel het vermelden waard: staat het toevallig toch in je code, dan faalt het nu met `ERR_PACKAGE_PATH_NOT_EXPORTED` in plaats van met een ontbrekend bestand.

De `dsn-form-field`-CSS zit in `components-react` en komt mee via `@dsn-starter-kit/components-react/css`.

### components-html

#### Opgelost

- **De `./form-field` export wees naar een bestand dat nooit heeft bestaan** (zie issue [#320](https://github.com/jeffreylauwers/design-system-starter-kit/issues/320)): de `exports`-map bevatte `"./form-field": "./src/form-field/form-field.css"`, maar die map staat er sinds de initiële commit niet. `@dsn-starter-kit/components-html/form-field` faalde daardoor met `MODULE_NOT_FOUND` op een pad binnen het package, wat leest als een kapotte installatie in plaats van een component die deze laag niet heeft. De entry is verwijderd, samen met de twee regels in de README die hem noemden.
  - De `dsn-form-field`-CSS zit in `components-react`, en `manifest.json` legt dat ook zo vast: `FormField` heeft `"platforms": ["react"]`. De `exports`-map sprak het manifest dus tegen
  - Na deze wijziging komen manifest en `exports`-map exact overeen: van de 73 componenten in het manifest heeft elk component met `html-css` in zijn platforms een export, en geen enkel component zonder. Vóór de wijziging was `FormField` de enige mismatch
  - Dit lost issue #320 niet op: de vraag óf de 19 formuliercontrols een HTML/CSS-laag moeten krijgen staat nog open. Het haalt alleen de tegenstrijdigheid weg die er nu al zichtbaar naar buiten lekte

### Packaging

#### Opgelost

- **Tree-shaking werkte niet: één component importeren kostte evenveel als alle 73**: `components-react` declareerde geen `sideEffects`, en tsdown leverde de ESM-output als één gebundelde module. Bundlers konden daardoor niets weglaten. De ESM-build draait nu in `unbundle`-modus (één module per component) en alle vier de gebundelde packages declareren `"sideEffects": false`. Gemeten met Vite 6, geminificeerd:

  | Import               | Voor      | Na        |
  | -------------------- | --------- | --------- |
  | Alleen React         | 194,47 kB | 194,47 kB |
  | React + `Heading`    | 261,7 kB  | 195,02 kB |
  | React + `Button`     | 261,7 kB  | 214,05 kB |
  | React + alle exports | 263,24 kB | 263,24 kB |
  - `Heading` kost nu 0,55 kB in plaats van 68 kB. `Button` kost meer omdat het `Icon` importeert, en `Icon` de volledige iconenregistry meeneemt
  - Het aantal unieke `dsn-`klassen in een Button-only bundle daalde van 153 naar 8
  - **CommonJS blijft gebundeld.** In `unbundle`-modus laat tsdown per component een `require("./Button.cjs")` staan naar de weggestripte CSS-module, een bestand dat niet bestaat: 69 kapotte requires. De ESM-output heeft dat probleem niet. ESM en CJS worden daarom apart gebouwd; CJS-consumenten missen alleen het tree-shaking-voordeel
  - `sideEffects: false` klopt ook voor `components-web`: dat package registreert custom elements bewust niet op module-niveau, maar via `defineButton()` en verwanten

### Documentatie

#### Opgelost

- **De belofte van tree-shaking klopte niet in 3.0.0**: zowel `Icon.docs.md` als de README van `components-react` stelden dat alleen wat je importeert in je bundle komt, terwijl één component importeren vrijwel evenveel kostte als alle 73. Beide teksten zijn herschreven; de oorzaak zelf is opgelost in de Packaging-sectie hierboven
- **`components-react/README.md` documenteerde een importpad dat niet bestaat**: `import { Button } from '@dsn-starter-kit/components-react/Button'` stond er als "also supported", maar er is geen per-component subpath in de `exports`-map. Het pad faalt met `ERR_PACKAGE_PATH_NOT_EXPORTED`
- **De componenttellingen liepen uiteen**: README, `docs/README.md` en `docs/03-components.md` noemden 75 componenten en 1661 tests. Geteld: 73 React-componenten en 1665 tests. `docs/03-components.md` stelde daarbij dat de HTML/CSS-laag óók 75 componenten heeft, terwijl `components-html` er 54 bevat. Dat verschil is nu uitgelegd in plaats van weggepoetst: 5 componenten delegeren bewust naar een ander component, 14 definiëren hun CSS in `components-react` in plaats van in de HTML/CSS-laag
- **Verouderde Storybook-statistieken**: 637 stories over 88 pagina's was 601 stories over 72 pagina's

#### Toegevoegd

- **[DR-2026-07](decisions/DR-2026-07-css-los-van-de-javascript-bundel.md)**: waarom de gepubliceerde JavaScript geen CSS importeert. `css.inject: true` in de tsdown-config zou consumenten de losse CSS-import besparen, en precies daarmee server-side rendering opnieuw breken. Dat is een wijziging die iemand zonder context redelijk zou kunnen doorvoeren, en die de monorepo niet zou opmerken
- **`docs/04-development-workflow.md`**: hoe je een publish verifieert tegen de registry in plaats van tegen een lokale build, plus de twee regels waaraan de gepubliceerde packages moeten voldoen
- **`docs/00-getting-started.md`**: de reden achter de verplichte CSS-import, en een verwijzing naar de upgrade-gids voor 2.x

#### Gewijzigd

- **Build-documentatie noemt tsdown**: de README en `docs/04-development-workflow.md` beschreven nog een `tsc`-pipeline. Beide beschrijven nu de ESM- plus CommonJS-output, en dat `@tsdown/css` de `@import`-ketens naar `components-html` oplost

---

## Version 3.0.0 (August 31, 2026)

Grote release die alle wijzigingen sinds v2.0.0 bundelt en publiceert naar npm. Het zwaartepunt ligt bij de publicatie zelf: het npm-package was in de vorige release feitelijk onbruikbaar buiten deze monorepo, en dat is nu opgelost. Daarnaast een reeks toegankelijkheidscorrecties en de eerste Figma-integratie.

### Upgraden van 2.x naar 3.0.0

Vier breaking changes, waarvan er twee alleen de HTML/CSS-laag raken. Voor React-consumers zijn het er dus twee: de CSS-import en de verplaatste `IconName`-import.

#### 1. Importeer de CSS zelf (React)

De JavaScript bevat geen CSS-imports meer. Dat is precies wat het package laadbaar maakt voor Node, en dus voor server-side rendering. Voeg deze twee regels toe aan je entry point, in deze volgorde:

```tsx
import '@dsn-starter-kit/core/css';
import '@dsn-starter-kit/components-react/css';
```

Dit is de opzet die `docs/00-getting-started.md` altijd al voorschreef. Wie de documentatie volgde, hoeft niets te doen.

#### 2. `IconName` komt uit de hoofdingang (React)

```tsx
// voorheen
import type { IconName } from '@dsn-starter-kit/components-react/icon-registry.generated';
// nu
import type { IconName } from '@dsn-starter-kit/components-react';
```

Die subpath stelde een intern gegenereerd bestand beschikbaar en bestaat niet meer. Wie een pad in `dist/` hardcodeerde, past dat ook aan: `dist/index.js` heet nu `dist/index.mjs` (ESM) en `dist/index.cjs` (CommonJS).

#### 3. BreadcrumbNavigation: de huidige pagina is geen link meer (HTML/CSS)

Verplaats `aria-current="page"` naar de `<li>` en haal de `<a>` rond de huidige paginatitel weg. React-consumers hoeven niets te doen.

#### 4. FormField: koppel description, error en status zelf (HTML/CSS)

Wie de formuliermarkup met de hand schrijft, zet nu zelf de ID's op description, error en status, en het `aria-describedby` op de control. In React gebeurt dit automatisch.

Daarnaast een wijziging die geen code breekt maar wel je inhoud kan raken: een `FormFieldDescription` mag geen lijst en geen link meer bevatten. Beide vallen weg uit wat een screenreader voorleest. Zie de FormFieldDescription-sectie hieronder voor de alternatieven.

### BreadcrumbNavigation

#### Gewijzigd

- **Huidige pagina is geen link meer** (issue [#298](https://github.com/jeffreylauwers/design-system-starter-kit/issues/298)): het laatste item van de breadcrumb werd als `<a>` gerenderd en vervolgens met CSS ontdaan van underline en pointer-cursor. Dat is een link die eruitziet als tekst en bij activeren niets doet. Het item rendert nu als platte tekst binnen de `<li>`, en `aria-current="page"` staat op de `<li>` in plaats van op de link. Gerelateerd succescriterium: [WCAG 3.2.4 Consistent Identification](https://www.w3.org/WAI/WCAG22/quickref/#consistent-identification).
  - Breaking voor de HTML/CSS-laag: wie de markup met de hand schrijft, verplaatst `aria-current="page"` naar de `<li>` en haalt de `<a>` rond de huidige paginatitel weg
  - React-consumers hoeven niets te doen. `href` is optioneel geworden en wordt genegeerd zodra `current` is gezet, dus bestaande `<BreadcrumbNavigationItem href="/x" current>` blijft compileren en rendert vanzelf de nieuwe markup. Het weglaten van `href` is de nieuwe, schone vorm
  - De CSS werd hier eenvoudiger van: de ontlink-regel voor `.dsn-breadcrumb-navigation__item--current .dsn-breadcrumb-navigation__link` verviel, en daarmee ook de twee `:not(...)`-guards die hover en active van het huidige item moesten uitsluiten
  - Het huidige item levert geen tabstop meer op, wat toetsenbordgebruikers een navigatie-actie zonder effect bespaart

### DotBadge

#### Gewijzigd

- **Pulse-animatie stopt na 4,5 seconden** (issues [#301](https://github.com/jeffreylauwers/design-system-starter-kit/issues/301) en [#302](https://github.com/jeffreylauwers/design-system-starter-kit/issues/302)): de `pulse`-modifier draaide `infinite` en bleef dus onbeperkt bewegen naast de rest van de pagina. De animatie loopt nu 3 keer (3 × 1500ms = 4500ms) en stopt daarna vanzelf. Gerelateerd succescriterium: [WCAG 2.2.2 Pauzeren, stoppen, verbergen](https://www.w3.org/WAI/WCAG22/quickref/#pause-stop-hide).
  - 2.2.2 vraagt bij automatisch startende beweging die langer dan 5 seconden duurt om een pauzeer-, stop- of verbergmechanisme. Een stopknop naast een decoratieve stip zou meer in de weg zitten dan helpen, dus is gekozen voor de andere route die het criterium biedt: de animatie eindigt binnen 5 seconden vanzelf
  - Nieuw token `--dsn-dot-badge-pulse-iteration-count` (`3`). Wie de duur aanpast, past duration en iteration-count samen aan en houdt het product onder de 5 seconden
  - `animation-fill-mode: forwards` houdt het laatste keyframe vast, zodat de ring uitgefadet blijft in plaats van terug te springen naar een zichtbare cirkel
  - De dot zelf blijft na de animatie gewoon staan: alleen de beweging stopt, de statusinformatie niet
  - De Storybook-story "With pulse" heeft een knop gekregen om de animatie opnieuw af te spelen, omdat een eindige animatie anders niet te beoordelen is in de docs

### File

#### Gewijzigd

- **De aria-live regio kondigt nu ook een mislukte upload aan** (issue [#316](https://github.com/jeffreylauwers/design-system-starter-kit/issues/316)): de visueel verborgen `aria-live="polite"` regio werd alleen gevuld bij `status="uploaded"`. Ging een upload mis, dan verscheen de foutmelding uitsluitend visueel, in een gewone `<p>` die niet wordt aangekondigd. Screenreadergebruikers hoorden succes wel en falen niet. Gerelateerd succescriterium: [WCAG 4.1.3 Statusberichten](https://www.w3.org/WAI/WCAG22/quickref/#status-messages).
  - Bij `status="error"` komt nu `{fileName}: {errorMessage}` in de regio, of `{fileName} uploaden mislukt` wanneer er geen `errorMessage` is meegegeven
  - Nieuwe prop `errorLabel` om die tekst te overschrijven, in lijn met de bestaande `uploadedLabel`
  - De aankondiging bevat altijd de volledige bestandsnaam inclusief extensie. In een `FileList` met meerdere uploads is dat het enige dat de melding koppelt aan het juiste bestand
  - De tekst blijft staan zolang de error-state actief is, anders dan bij `uploaded` (2 seconden). Een fout gaat niet vanzelf over en vraagt actie van de gebruiker. Bij terugkeer naar `default` of `loading` maakt het component de regio leeg
  - `loading` kondigt bewust niets aan: de Spinner heeft al een visueel verborgen label en het startmoment is een gebruikersactie

#### Documentatie

- **De Accessibility-sectie beschrijft nu de volledige inhoud van de aria-live regio** (issue [#316](https://github.com/jeffreylauwers/design-system-starter-kit/issues/316)): nieuw kopje "De aria-live regio" met per state de exacte tekst, de onderbouwing van de woordkeuze, de levensduur van de melding en hoe je de teksten overschrijft. De htmlTemplate in de stories rendert de regio niet langer altijd leeg, maar toont per state dezelfde tekst als de React-laag, zodat de HTML/CSS-consument ziet wat hij zelf moet schrijven.

### FormField, FormFieldset, FormFieldStatus & ProgressBar

#### Opgelost

- **Description, error en status zijn nu gekoppeld via `aria-describedby`** (issue [#317](https://github.com/jeffreylauwers/design-system-starter-kit/issues/317)): `FormField` genereerde de ID's `{htmlFor}-description`, `{htmlFor}-error` en `{htmlFor}-status`, zette ze op de teksten, en gebruikte ze vervolgens nergens. De control kreeg geen `aria-describedby`, dus een screenreadergebruiker kreeg de hulptekst en de foutmelding niet te horen bij het veld. `FormFieldset` was er slechter aan toe: daar werden de ID's niet eens gegenereerd. Gerelateerde succescriteria: [WCAG 1.3.1 Info en relaties](https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships) en [WCAG 3.3.2 Labels of instructies](https://www.w3.org/WAI/WCAG22/quickref/#labels-or-instructions).
  - `FormField` kloont het child-element en zet `aria-describedby` in de volgorde description, error, status. Dat is dezelfde volgorde als de teksten visueel staan, zodat oog en screenreader dezelfde route lopen
  - Een `aria-describedby` die de consument zelf op de control heeft gezet blijft behouden en wordt achteraan toegevoegd; dubbele ID's worden verwijderd
  - Geef één element als child mee dat zijn props doorgeeft aan het DOM-element. Bij een fragment of meerdere children blijft de control ongewijzigd en zet je het attribuut zelf. Alle inputcomponenten in dit systeem spreiden `...props` door, dus die werken zonder aanpassing
  - `FormField` werkt nu ook zonder `htmlFor`: de ID's vallen dan terug op `useId()`. De koppeling van de tekst werkt dan wel, die van het label niet, dus `htmlFor` blijft de aanbevolen route
  - `FormFieldset` genereert de ID's en zet `aria-describedby` op het `<fieldset>` zelf. Bij een groep is dat de juiste plek: er is geen enkele control om de koppeling aan te hangen, en de beschrijving geldt voor de hele groep. Nieuwe optionele `id`-prop als basis voor de gegenereerde ID's
  - `ProgressBar` had dezelfde fout: de `description` stond als losse `<p>` zonder ID onder de balk. Die krijgt nu een ID en is via `aria-describedby` aan het `<progress>`-element gekoppeld
  - Geen breaking change: bestaande React-code blijft werken en krijgt de koppeling er vanzelf bij. Voor de HTML/CSS-laag wél iets te doen: wie de markup met de hand schrijft, zet nu zelf de ID's op description, error en status en het `aria-describedby` op de control

#### Toegevoegd

- **`live`-prop op `FormFieldStatus`, `statusLive` op `FormField` en `FormFieldset`** (issue [#317](https://github.com/jeffreylauwers/design-system-starter-kit/issues/317)): een status die tijdens interactie verandert, zoals een character counter, werd nergens aangekondigd. `aria-describedby` alleen is daarvoor niet genoeg: dat wordt voorgelezen bij het betreden van het veld, niet bij elke wijziging. Gerelateerd succescriterium: [WCAG 4.1.3 Statusberichten](https://www.w3.org/WAI/WCAG22/quickref/#status-messages).
  - Met `live` rendert `FormFieldStatus` `aria-live="polite"` en `aria-atomic="true"`, zodat de nieuwe tekst als geheel wordt aangekondigd in plaats van alleen het gewijzigde stuk
  - Bewust opt-in en standaard uit: een status die niet verandert zou als live region zowel via `aria-describedby` als via de live region worden voorgelezen
  - Nieuwe story "Live status" bij FormField met een werkende character counter, en "Live region" bij FormFieldStatus

#### Documentatie

- **De onterechte belofte over automatische koppeling is gecorrigeerd** (issue [#317](https://github.com/jeffreylauwers/design-system-starter-kit/issues/317)): op vijf plekken stond dat FormField de koppeling al automatisch regelde, terwijl dat niet gebeurde. Dat is de reden dat de fout lang onopgemerkt bleef: wie de docs las, had geen aanleiding om het na te meten.
  - Gecorrigeerd in `FormField.docs.md` (drie plekken), `DateInputGroup.docs.md` en `docs/03-components.md`
  - `FormField.docs.md` en `FormFieldset.docs.md` tonen nu de gerenderde HTML van het volledige voorbeeld, inclusief de ID's en het `aria-describedby`, zodat de belofte controleerbaar is in plaats van beweerd
  - De `htmlTemplate` van FormField, FormFieldset, FormFieldStatus en ProgressBar rendert de ID's en `aria-describedby`. De HTML/CSS-tab liet tot nu toe markup zien die de consument letterlijk overnam, inclusief de fout
  - De props- en testtellingen van FormField, FormFieldset, FormFieldDescription, FormFieldErrorMessage en FormFieldStatus in `docs/03-components.md` klopten niet meer en zijn bijgewerkt. Bij FormFieldset stond een niet-bestaande prop `hideLegend` en ontbrak `legendSuffix`

#### Testing

- **Tests dekken nu de hele koppelketen** (issue [#317](https://github.com/jeffreylauwers/design-system-starter-kit/issues/317)): de bestaande test controleerde alleen dát de description een ID kreeg, nooit dat er iets naar verwijst. Precies de helft van de keten, en de helft waar de fout niet in zat.
  - `FormField` heeft er 10 tests bij, waaronder de volgorde van de ID's, het behouden van een eigen `aria-describedby`, de fallback zonder `htmlFor` en het geval waarin het child geen enkel element is
  - `FormFieldset` had helemaal geen testbestand, terwijl `docs/03-components.md` "React (9 tests)" claimde. Nieuw bestand met 12 tests
  - Nieuwe tests bij `FormFieldStatus` (live region) en `ProgressBar` (koppeling van de description)
  - De assertions gebruiken `toHaveAccessibleDescription`, dat de `aria-describedby`-keten daadwerkelijk oplost. Een test die alleen het attribuut vergelijkt, zou een verwijzing naar een niet-bestaand ID goedkeuren

#### Documentatie

- **Notitie boven het codevoorbeeld noemde het verkeerde component**: er stond dat de HTML/CSS tab een `EmailInput` toont, terwijl zowel de story als de gegenereerde HTML een `TextInput` gebruiken. De notitie noemt nu `TextInput` en spreekt over "de tabs", want beide tabs tonen hetzelfde child. De ongebruikte statische `html`-fallback in `FormField.docs.mdx` (die nog een `input type="email"` bevatte) is meegetrokken

### FormFieldDescription

#### Gewijzigd

- **Geen lijsten en geen links meer in een description** (issue [#318](https://github.com/jeffreylauwers/design-system-starter-kit/issues/318)): de inhoud van een `aria-describedby`-koppeling wordt platgeslagen tot één tekst. Getest met VoiceOver in Safari blijkt een lijst binnen een description helemaal niet te worden voorgelezen: de items ontbreken volledig in wat de gebruiker hoort. De docs presenteerden een lijst juist als vanzelfsprekende optie, met een eigen story en voorbeelden in stories en templates. Gerelateerd succescriterium: [WCAG 1.3.1 Info en relaties](https://www.w3.org/WAI/WCAG22/quickref/#info-and-relationships).
  - Een description bevat vanaf nu alleen tekstknopen, eventueel opgedeeld met een `<br>`. Meerdere eisen krijgen zo elk een eigen regel en blijven scanbaar, terwijl de description één `<p>` met alleen tekst blijft en er dus niets uit de aankondiging valt. Voorwaarde: een spatie vóór én ná de `<br>`, anders plakken het einde van de ene regel en het begin van de volgende aan elkaar in de platgeslagen string. Elke regel is een volledige zin, zodat de tekst ook klopt als de regelovergangen wegvallen
  - De `<br>` doet hier presentatiewerk, iets wat je normaal aan CSS overlaat. Dat is een bewuste afweging: elke vorm die de regels wél als losse items markeert (een `<ul>`, geneste blokken) is precies wat wegvalt
  - Beide bevindingen zijn met VoiceOver in Safari getest, niet afgeleid uit de specificatie: de lijst die wegvalt, en de `<br>`-variant die wel goed wordt voorgelezen
  - Draait een formulierstap volledig om de eisen, dan mag de opsomming een echte `UnorderedList` zijn. Die staat dan boven het hele form field, buiten de `aria-describedby`-koppeling, waar hij zijn lijstsemantiek houdt
  - Ook nieuw: geen links in een description. Een link daarin wordt niet als link aangekondigd en is vanuit de aankondiging niet te activeren, dus de gebruiker hoort hooguit de linktekst. Zet de link buiten de description
  - De story **With list** is verwijderd, en er staat geen lijstvoorbeeld meer op de docs-pagina van FormFieldDescription. De uitleg staat er wel: in Doel, Best practices en Accessibility, zodat duidelijk is waarom
  - De twee stories **Within Form Field: Single file** en **Within Form Field: Multiple files** van `FileInput` zetten de eisen nu met een `<br>` op eigen regels. Hetzelfde geldt voor de templates **Form step: Simple details: With upload** en **Form step: All form types**
  - Het template **Form step: Upload** laat de andere vorm zien: die stap gaat alleen over uploaden, dus daar staan de bestandsvereisten als `UnorderedList` boven het form field, buiten de `aria-describedby`-koppeling. De lijst en het form field zijn losse Stack-kinderen, zonder extra wrapper
  - Dat template zet nu volledig in op meerdere bestanden: kop en verborgen label zijn "Bestanden toevoegen" en de lijst noemt drie eisen. De voorbeelden in `FileInput.docs.md` en de formulierpatronen zijn daarop gelijkgetrokken
  - De groottelimiet staat overal als "Elk bestand mag maximaal 10 MB zijn." De validatie in het template toetst per bestand, en de vaste foutmeldingstekst uit de formulierpatronen ("Het gekozen bestand is te groot. Het bestand mag maximaal 10 MB zijn.") gaat ook over één bestand. Een gezamenlijke limiet zou dus zowel de code als die foutmelding tegenspreken
  - Op diezelfde stap is het label visueel verborgen (`dsn-visually-hidden`), omdat de `<h2>` erboven dezelfde tekst draagt en die kop daar het zichtbare label is. Screenreaders krijgen het label via de `for`/`id`-koppeling. Let op bij hergebruik: verandert de kop, verander dan ook het verborgen label, anders lopen ze ongemerkt uit elkaar
  - `FileInput.docs.md` toont beide vormen in de sectie "In form field context"
  - `as="div"` blijft bestaan voor block-level inhoud, maar wordt niet langer aanbevolen als route om een lijst in een description te krijgen
  - Het HTML-voorbeeld in `FileInput.docs.md` gebruikte `dsn-form-field-label__suffix`; de CSS-klasse heet `dsn-form-field-label-suffix`
  - De letterlijke `<ul>` en `<p>` in de JSDoc van de `as`-prop werden door de Storybook ArgsTable als echte HTML gerenderd, wat een `validateDOMNesting`-waarschuwing gaf. Die staan nu in backticks

### IconList

#### Toegevoegd

- **IconList: lijst met iconen als marker** (issue [#106](https://github.com/jeffreylauwers/design-system-starter-kit/issues/106)): nieuw lijstcomponent waarbij een icoon de bullet of het cijfer vervangt. `IconList` rendert als `<ul>` of, met `as="ol"`, als geordende lijst; `IconListItem` neemt een verplichte `icon`-prop uit de iconenset.
  - De icoonkleur staat standaard op de accentkleur (gelijk aan de marker-kleur van UnorderedList) en is per lijst te overschrijven via de `iconColor`-prop of, in HTML/CSS, via `--dsn-icon-list-icon-color` als inline custom property
  - `role="list"` staat altijd op het lijstelement: `list-style-type: none` laat Safari/VoiceOver de lijstaankondiging weglaten, en de expliciete rol herstelt dat zonder iets te veranderen in andere browsers
  - Iconen zijn decoratief (`aria-hidden="true"`); de tekst van het item draagt de volledige betekenis
  - `icon-size` delegeert naar `{dsn.icon.size.md}` in plaats van de calc-formule te herhalen, zodat het icoon precies één regelhoogte groot blijft en meeschaalt met de fluid type scale
  - `icon-gap` gebruikt `{dsn.space.text.md}` (8px), de bestaande conventie voor ruimte tussen icoon en tekst, in plaats van de in het issue voorgestelde `{dsn.space.inline.sm}` (4px)
  - `max-inline-size` toegevoegd voor leesbaarheid, consistent met UnorderedList en OrderedList

### Icon

#### Opgelost

- **Het npm-package verwees naar SVG-bestanden die niet meegepubliceerd worden**: `icon-registry.generated.ts` importeerde elk icoon als `../../../components-html/assets/icons/{naam}.svg?react`. Dat pad wijst buiten het gepubliceerde package, en de `?react`-suffix vereist `vite-plugin-svgr`. Consumers die `@dsn-starter-kit/components-react` installeerden liepen daardoor bij het bouwen vast op `Module not found: Can't resolve '../../../components-html/assets/icons/x.svg'`. De generator zet de SVG-inhoud nu inline in de registry, als `React.createElement`-aanroepen.
  - `dist/` bevat geen enkele verwijzing meer naar een extern bestand: de enige import in de registry is `react`
  - Consumers hebben geen svgr of SVG-loader meer nodig. Geverifieerd met een schone Vite-build tegen `npm pack`-tarballs
  - De gerenderde markup is ongewijzigd: dezelfde root-attributen en paden, `ref` wordt nog steeds doorgegeven, en de Tabler-`class` blijft weg zodat `Icon` zelf de `dsn-icon`-klassen zet
  - `vite-plugin-svgr` en `src/svg.d.ts` zijn verwijderd; niets in de repo importeerde nog een `.svg`-bestand
  - De generator faalt nu hard op SVG-markup die hij niet kan verwerken (geneste elementen, `<title>`, tekst), zodat een afwijkend icoon opvalt tijdens de build in plaats van stil verkeerd te renderen
  - Nieuwe tests bewaken dit: alle 51 iconen worden gerenderd, `ref` wordt gecontroleerd, en de registry mag geen andere import bevatten dan `react`

#### Documentatie

- **`Icon/README.md` beloofde tree-shaking die er niet is**: `Icon` zoekt de naam op runtime op in `iconMap`, dus de volledige set van 51 iconen komt hoe dan ook in de bundle van de consumer (circa 19 KB aan padgegevens, ruwweg 5-6 KB gzipped). De README noemt nu het werkelijke gedrag, plus het alternatief voor wie maar een handvol iconen nodig heeft: de losse SVG's uit `@dsn-starter-kit/components-html/assets/icons/`

### Packaging: tsdown voor de publieke packages

#### Breaking changes

- **De JavaScript importeert geen CSS meer**: `@dsn-starter-kit/components-react` bevatte per component een `import './Button.css'`. Dat is precies wat het package onlaadbaar maakte voor Node, en dus voor server-side rendering. De CSS zit nu volledig in `dist/index.css` en de JS is er vrij van. Importeer de stijlen zelf, één keer in je entry point:

  ```tsx
  import '@dsn-starter-kit/core/css';
  import '@dsn-starter-kit/components-react/css';
  ```

  Dit is de opzet die `docs/00-getting-started.md` altijd al voorschreef, dus wie de documentatie volgde hoeft niets te doen. Wie leunde op de impliciete CSS-import per component, voegt de twee regels hierboven toe.

- **`@dsn-starter-kit/components-react/icon-registry.generated` bestaat niet meer**: die subpath stelde een intern gegenereerd bestand beschikbaar. `IconName` komt uit de hoofdingang:

  ```tsx
  // voorheen
  import type { IconName } from '@dsn-starter-kit/components-react/icon-registry.generated';
  // nu
  import type { IconName } from '@dsn-starter-kit/components-react';
  ```

- **Bestandsnamen in `dist` zijn gewijzigd**: `dist/index.js` is `dist/index.mjs` (ESM) en `dist/index.cjs` (CommonJS) geworden. Wie via de package-naam importeert merkt hier niets van; wie een pad in `dist/` hardcodeerde, past dat aan. Dat geldt ook voor het `<script>`-voorbeeld van de Web Components, dat nu naar `dist/index.mjs` wijst.

#### Opgelost

- **De packages waren niet laadbaar door Node**: `tsc` produceerde ESM-syntaxis, maar zonder `"type": "module"` en met directory-imports (`export * from './ActionGroup'`). Node weigerde het package daardoor in beide richtingen: `import` faalde op `Directory import ... is not supported resolving ES modules`, en `require` op dezelfde fout. Alleen bundlers konden ermee overweg. Server-side rendering, Jest en elk `require()` liepen vast.

  `core`, `components-react`, `components-web` en `design-tokens` worden nu gebouwd met [tsdown](https://tsdown.dev/) en leveren ESM plus CommonJS, met per formaat een eigen `.d.mts`/`.d.cts`. Geverifieerd tegen `npm pack`-tarballs: `import` en `require` werken allebei, en `renderToString` uit `react-dom/server` rendert de componenten in kaal Node zonder build-stap.

- **De types van `@dsn-starter-kit/design-tokens` beschreven een module die niet bestond**: de gegenereerde `tokens.d.ts` beloofde 1379 benoemde exports (`DsnTextFontFamilyDefault` en verwanten), terwijl `tokens.js` uitsluitend een geneste default export had. `import { DsnTextFontFamilyDefault } from '@dsn-starter-kit/design-tokens'` kwam dus door de type-check en was `undefined` op runtime, en `import tokens from '...'` werkte op runtime maar niet in TypeScript. Elke TypeScript-consument liep tegen één van de twee aan.

  De JS-output levert nu beide vormen echt: de geneste default export blijft ongewijzigd, en de benoemde constanten zijn toegevoegd. De `.d.ts` beschrijft voortaan allebei, inclusief een `DesignTokenGroup`-type voor de geneste structuur. Dit is additief: bestaand werkend gebruik verandert niet

#### Gewijzigd

- **`vite-plugin-svgr` is niet langer nodig**, en `scripts/build-css.js` in `components-react` is verdwenen: tsdown lost de `@import`-ketens naar `components-html` zelf op via Lightning CSS. De gebundelde CSS is gecontroleerd tegen de bron: alle 476 class-selectors en alle vendor-prefixes zijn aanwezig. Het enige dat verdween is een lege regel (`.dsn-menu-link__label` had een body met alleen een comment)
- **`"./package.json"` toegevoegd aan de exports** van alle publieke packages, zodat tooling het manifest kan uitlezen

### components-html

#### Opgelost

- **De meegeleverde assets waren niet bereikbaar via de `exports`-map**: `assets/` staat in `files` en wordt dus meegepubliceerd, maar er was geen `exports`-entry voor. Node en moderne bundlers weigerden `@dsn-starter-kit/components-html/assets/icons/edit.svg` daarom met `ERR_PACKAGE_PATH_NOT_EXPORTED`. Toegevoegd: `"./assets/*": "./assets/*"`

### Formulierpatronen: bestanden uploaden

#### Toegevoegd

- **Nieuw patroon "Bestanden uploaden"** (issue [#335](https://github.com/jeffreylauwers/design-system-starter-kit/issues/335)): `FileInput` en `File` kwamen nergens samen. `FileInput` was gedocumenteerd als kiesmoment, `File` als weergave, maar de flow die ze verbindt stond niet beschreven en was nergens te zien. Het template **Form step: Upload** bevatte alleen een `FileInput`: een bestand kiezen leverde geen zichtbaar resultaat op.
  - Nieuwe sectie in `docs/07-form-flow-patterns.md` (en de kopie in `packages/storybook/src/FormFlowPatterns.docs.md`) met de rolverdeling tussen `FileInput`, `File` en `FileList`, de vier statussen met wat er per status wordt aangekondigd, en het verwijderen van bestanden
  - Vastgelegd dat grootte en bestandstype bij het kiezen worden gecontroleerd en niet pas bij submit. Dat is de uitzondering op de regel "valideer bij submit", die geldt voor invoer die de gebruiker nog aan het typen is
  - Een geweigerd bestand verdwijnt niet uit de lijst maar blijft staan in de error-status, met de reden eronder en een verwijderknop

#### Gewijzigd

- **Template Form step: Upload doorloopt nu een echte uploadcyclus** (issue [#335](https://github.com/jeffreylauwers/design-system-starter-kit/issues/335)): gekozen bestanden verschijnen in een `FileList` en gaan per bestand door `loading` naar `uploaded`. De controle op grootte (10 MB) en extensie gebruikt de vaste foutmeldingsteksten uit de formulierpatronen. De pagina start in rust: er loopt niets tot de gebruiker een bestand kiest.
  - Daarmee is ook de tweede helft van issue [#316](https://github.com/jeffreylauwers/design-system-starter-kit/issues/316) afgerond: de `aria-live` aankondigingen van `File` zijn nu met een screenreader te beluisteren. Een live region kondigt alleen aan bij een wijziging van de inhoud, dus de losse component-stories konden dat per definitie niet
- **`FileInput.docs.md` verwijst niet langer naar `File` als alternatief** maar als tegenhanger: de twee horen in een uploadstap samen. `File.docs.md` verwijst terug naar het patroon en naar het template als plek om de aankondigingen te beluisteren

### Figma-integratie

#### Toegevoegd

- **Design tokens en componenten naar Figma** (PR [#319](https://github.com/jeffreylauwers/design-system-starter-kit/pull/319), [DR-2026-05](./decisions/DR-2026-05-figma-genereren-uit-code-via-plugin.md)): de tokens en de HTML/CSS-laag worden nu gegenereerd naar JSON die een eigen Figma-plugin inleest. Code blijft de bron van waarheid; alles wat naar Figma gaat staat als JSON in de repo en is dus reviewbaar in een PR.
  - Twee nieuwe private packages: `figma-sync` (rendert elke variant headless en leest de computed styles, zodat flexbox 1-op-1 op Figma auto layout mapt) en `figma-plugin` (schrijft naar Figma via de Plugin API, geen token nodig)
  - `design-tokens` heeft een `build:figma`-script dat `dist/figma/variables.json` schrijft: 1308 variables over drie collections, waarvan 783 als alias zodat de theme-schakelaar in Figma automatisch doorwerkt
  - Fluid typografie krijgt een mode per viewport (`default-mobile` 375px, `default-desktop` 1440px) in plaats van één vastgeprikte waarde; er wordt mobile-first gemeten zodat component en variable dezelfde waarde geven
  - Vijf componenten met een variant-matrix: Button, Alert, Card, Checkbox en Radio (54 varianten)
  - `pnpm test:figma-plugin` draait de import-logica tegen een mock van de Plugin API en dwingt de volgorde-eisen af die in Figma echt fouten geven
  - Alles wat niet naar een Figma-variable te vertalen is (box shadows, transitions, `ch`-eenheden) staat met reden in `dist/figma/variables-report.json`
  - De Figma-build staat bewust los van `build:tokens`: de token-CSS is het hoofdproduct en hoort niet om te vallen door een generator die er alleen maar naast draait

- **Iconset naar Figma** (issue [#322](https://github.com/jeffreylauwers/design-system-starter-kit/issues/322)): de 51 Tabler-iconen uit `components-html/assets/icons/` worden nu als Figma-componenten gegenereerd. Tot nu toe bakte de componentgenerator de SVG in elke variant in: een Button met een chevron had 81 eigen kopieën van dat icoon, een designer kon het niet wisselen en een iconwijziging landde niet in bestaande instanties. Dit is bovendien de voorwaarde voor instance swap properties (issue [#323](https://github.com/jeffreylauwers/design-system-starter-kit/issues/323)).
  - Nieuwe generator `figma-sync/src/build-icons.js` en het script `pnpm build:figma-icons`, met `figma-sync/dist/icons.json` als uitvoer (`$schema: dsn-figma-icons/1`)
  - Bewust géén meting in een browser zoals bij de componenten: de bron is een SVG-bestand met een vaste `viewBox`, dus er valt niets te meten. Wel een normalisatie van de `<svg>`-tag, want 31 van de 51 bestanden dragen een `width` en 20 niet
  - 51 losse componenten op een eigen pagina `dsn/Icons`, geen component set met een `icon`-as: een instance swap property kiest uit componenten, en een set van 51 varianten levert in die keuzelijst één regel op waarna je alsnog via de variant-dropdown moet zoeken
  - De namen komen uit de bestandsnamen en worden tegen `icon-registry.generated.ts` aan gehouden; loopt de een uit de pas met de ander, dan komt dat als waarschuwing in de build. Een nieuw icoon in de assets-map komt er zonder handmatige stap bij
  - De vectoren krijgen `dsn/Primitives → color/neutral/color-default`, zodat de iconen de theme-schakelaar volgen. Dat is een gekozen standaard en geen gemeten binding: een losstaand icooncomponent heeft geen tekstouder om zijn kleur van te erven, dus de verificatie uit [DR-2026-06](./decisions/DR-2026-06-figma-bindingen-meten-plus-cssom.md) heeft hier niets om tegen af te zetten. Een instance mag de kleur overschrijven, zoals `currentColor` in de browser
  - **Idempotent op node-id.** Een tweede import werkt een bestaand icooncomponent bij door zijn vectoren te vervangen, niet door het component opnieuw aan te maken. Een nieuw component met dezelfde naam is voor Figma een ánder component, en dan raakt elke geplaatste instance los. De smoke test controleert de node-ids expliciet
  - Het frame dat `createNodeFromSvg` oplevert gaat eraf: in de iconset ís het component het icoon, dus een wrapperlaag ertussen voegt niets toe
  - Een icoon dat uit de assets-map verdwijnt blijft in Figma staan, met een melding. Automatisch verwijderen zou elke instance ervan detachen, en dat is een beslissing van een mens
  - De iconimport opent de pagina `dsn/Icons` niet: een component-import zet zijn set op `figma.currentPage`, dus dat zou een Button tussen de iconen laten belanden
  - De plugin verwerkt meerdere tegelijk gesleepte bestanden nu in de volgorde variables → iconen → componenten, en één voor één. Zonder die wachtrij hing het van de bestandsgrootte af of de afhankelijkheden op tijd bestonden

- **Component properties: icon-slots, instance swap en text** (issue [#323](https://github.com/jeffreylauwers/design-system-starter-kit/issues/323)): de generator leverde geometrie, styling en auto layout, maar geen component properties. Een designer moest die na élke import opnieuw met de hand aanmaken, en omdat elke import een nieuwe component set oplevert ging dat werk elke keer verloren. Dat maakte het in de praktijk het duurste onderdeel van de hele keten.
  - Een matrix declareert nu `componentProperties`, met een `slot` die naar een `data-figma-slot` in de gerenderde markup wijst. Die markering staat er omdat de plugin de laag anders op klassenaam zou moeten raden, en dan hangt een property stilletjes aan de verkeerde laag zodra de CSS-klasse verandert
  - Button krijgt vijf properties: `label` (text), `showIconStart` / `iconStart` en `showIconEnd` / `iconEnd` (boolean + instance swap). De namen volgen de React-props; omdat `iconStart` in code hét icoon ís, is dat hier de instance swap en heet de boolean `showIconStart`
  - Beide icoonslots worden in élke variant gerenderd en staan standaard uit. Een Figma-property kan alleen een laag aan- of uitzetten die er is, en een property op de set die in een variant geen laag heeft doet daar niets
  - **Iconen zijn nu instances van de icooncomponenten uit [#322](https://github.com/jeffreylauwers/design-system-starter-kit/issues/322)**, in élke component set en niet alleen in de slots. Een Button had 81 losse kopieën van dezelfde chevron; die volgen nu allemaal het icooncomponent. De gemeten kleur blijft er als override overheen liggen, dus een icoon in een `strong` Button is nog steeds wit
  - Alles wat niet gelegd kan worden gaat als fout de log in, met de reden: slot ontbreekt, laag is geen instance, icoon staat niet op `dsn/Icons`, of Figma weigerde de property. De smoke test heeft daar een eigen sectie voor, inclusief een import zonder iconset die moet melden in plaats van stil door te lopen
  - Nieuwe richtlijn in de README van `figma-sync`: een eigenschap die gemeten tokens verandert (kleur, padding, maat) wordt een variant-as, een eigenschap die alleen bepaalt of en welke laag er staat wordt een component property. Daarom is `iconOnly` bij Button géén property: die heeft eigen `padding-inline`-tokens en zou als boolean de padding van de tekstvariant houden
  - Onzekerheid die in Figma zelf bevestigd moet worden: of de standaardwaarde van een `INSTANCE_SWAP` de `key` of de node-id van het component is, verschilt per API-versie. De plugin probeert beide en meldt het als geen van beide wordt geaccepteerd

- **Elk icooncomponent krijgt dezelfde laagstructuur `Group > Shape`** (issue [#323](https://github.com/jeffreylauwers/design-system-starter-kit/issues/323)): een instance swap naar een ander icoon leverde een verkeerd gekleurd icoon op, zichtbaar als een donker glyph met een wit kadertje eromheen. Figma zoekt de overrides op een instance terug via het **laagpad**, en het aantal vectorlagen per icoon liep uiteen van 1 (`chevron-right`) tot 4 (`archive`, `alert-triangle`). Na een swap landde de kleuroverride daardoor op een andere laag dan bedoeld.
  - De 24x24-hulppath van Tabler (`<path stroke="none" d="M0 0h24v24H0z" fill="none"/>`, in 31 van de 51 bestanden) gaat er in de generator uit. Hij tekent niets en zet alleen de afmeting vast, die hier al uit de expliciete `width`/`height` komt
  - De plugin zet de lijnen met `outlineStroke()` om naar vlakken. Zonder die stap zit de kleur bij een lijn-icoon op `strokes` en bij een vlak-icoon op `fills`, en dan landt een override op `fills` na een swap tussen die twee nergens
  - Daarna `figma.flatten()` naar één laag `Shape`, in een `Group`. Eén override-doel per icoon, en dezelfde vorm die met de hand ook wordt aangehouden, zodat een swap tussen een gegenereerd en een handgemaakt icoon net zo goed werkt
  - Gevolg van het omzetten naar vlakken: de lijndikte schaalt mee in plaats van vast te blijven als een instance kleiner wordt. Voor een icoon is dat het gewenste gedrag, een chevron van 21px hoort dunnere lijnen te hebben dan een van 24px
  - De smoke test controleert nu de laagstructuur van alle 51 iconen en dat geen enkel icoon zijn kleur nog op een stroke draagt. Dat is de controle die deze bug had gevangen
  - De iconpagina wordt tijdens het bouwen geopend en daarna weer teruggezet. `createNodeFromSvg` zet zijn frame op de **huidige** pagina en `outlineStroke()` blijkt zijn resultaat daar ook neer te kunnen zetten; bouwen terwijl een andere pagina open staat gaf `flatten` en `group` nodes en ouder op verschillende pagina's, en Figma weigert dat met "Grouped nodes must be in the same page as the parent"
  - De mock modelleert die twee plaatsingen nu expliciet, zodat een cross-page fout in de smoke test valt in plaats van pas in Figma. Nieuwe controle: geen losse lagen op de iconpagina

#### Opgelost

- **Alert wees in Figma naar een niet-bestaand icoon** (issue [#323](https://github.com/jeffreylauwers/design-system-starter-kit/issues/323)): de matrix noemde het icoon van de `negative`-variant `alert-circle`, terwijl `Alert.tsx` `exclamation-circle` gebruikt en `alert-circle` helemaal niet in de assets-map bestaat. Code en Figma gebruikten dus verschillende termen voor dezelfde laag. Kwam aan het licht doordat de icoonlagen nu instances van echte icooncomponenten worden en de naam dus moet kloppen om er een te vinden.

#### Gewijzigd

- **Componentlagen volgen de theme-schakelaar** (issue [#321](https://github.com/jeffreylauwers/design-system-starter-kit/issues/321), [DR-2026-06](./decisions/DR-2026-06-figma-bindingen-meten-plus-cssom.md)): de variables en de component sets stonden los van elkaar. Een gegenereerde Button had een fill van `#1b59a4` in plaats van een verwijzing naar `dsn/Components → button/strong/background-color`, dus schakelen naar `start-dark` veranderde er niets aan. De lagen worden nu aan variables gebonden: 1661 bindingen over de vijf componenten.
  - Gebonden velden: `fills`, `strokes`, `strokeWeight`, de vier hoekradii, de vier paddings, `itemSpacing`, `minWidth`, `minHeight` en `fontSize`
  - De naam van het token komt uit de authored CSS (de generator speelt de cascade na en leest de `var()`-keten van de winnende declaratie), de waarde blijft gemeten. Het token moet die gemeten waarde reproduceren voordat er gebonden wordt, dus een misrekening in de specificiteit kan wel een binding missen maar geen verkeerde binding leggen
  - Wat een vaste waarde houdt staat per component in `dist/{component}.json` onder `bindings.unbound`, met reden en aantal: `border-radius: 50%` bij Radio, tokens die geen Figma-variable zijn, kleuren die in elke mode transparant zijn, en padding op een frame zonder auto layout
  - Ook een transparante kleur wordt gebonden. `dsn.color.transparent` is een token als elk ander: de laag toont in Figma welk token de achtergrond stuurt in plaats van een lege Fill. Voor strokes gebeurt dat niet, want een frame zonder rand heeft wel een standaard `strokeWeight` en zou dus een lijn krijgen die de CSS niet heeft
  - Het root-element wordt niet meer in een frame gezet maar **is** het component. Dat scheelt een lege wrapperlaag per variant, en de eigenschappen en bindingen komen op de component-node zelf
  - De component set heet naar de CSS-klasse van de root (`dsn-button`) in plaats van naar de matrixnaam (`Button`); dat is de naam waarop een designer in de code zoekt
  - Iconen krijgen hun naam uit een nieuw `data-icon`-attribuut op de `<svg>` in de matrix, dus `chevron-right` en `alert-triangle` in plaats van `icon`

- **`min-block-size` en `min-inline-size` komen mee naar Figma** (issue [#321](https://github.com/jeffreylauwers/design-system-starter-kit/issues/321)): een frame staat in Figma op HUG en rekent zijn maat opnieuw uit content plus padding, waarbij de gemeten hoogte wordt weggegooid. Een Button van de standaardgrootte werd daardoor 42px in plaats van de 48px die de CSS afdwingt, en zakte dus onder het aanraakdoel van [WCAG 2.5.5](https://www.w3.org/WAI/WCAG22/quickref/#target-size-minimum).
  - `minWidth` en `minHeight` staan nu in de node spec en worden aan hun token gebonden, dus `button/min-block-size` en de override `button/size/small/min-block-size` (40px) werken allebei door
  - Ze bestaan in Figma alleen op een auto-layout frame; elders komen ze in het bindingsreport in plaats van stil te verdwijnen

- **Button-matrix compleet: alle negen varianten** (issue [#321](https://github.com/jeffreylauwers/design-system-starter-kit/issues/321)): de matrix dekte alleen `strong`, `default` en `subtle`, terwijl de `ButtonVariant`-union er negen kent. De zes sentiment-varianten (`strong-negative`, `strong-positive`, `default-negative`, `default-positive`, `subtle-negative`, `subtle-positive`) ontbraken dus in Figma. De set gaat van 27 naar 81 varianten.
  - De volgorde in de as volgt de union in `Button.tsx`, niet die in de CSS: zo staan de drie sentimenten van dezelfde nadruk bij elkaar in de Figma-dropdown
  - Alle negen hebben complete tokens voor default, hover en active, dus alle 1215 bindingen op Button landen
  - Nog niet in de matrix: `loading`, `fullWidth` en `iconOnly`, en de toestanden `active` en `focus-visible`. Die eerste drie zijn booleans die de set zouden verdubbelen en horen thuis als component property (issue [#323](https://github.com/jeffreylauwers/design-system-starter-kit/issues/323))
  - De plugin weigert een component-import in een bestand zonder de benodigde variable-collections. Doorgaan zou een set opleveren die er goed uitziet maar de theme-schakelaar niet volgt, en dat zie je aan een laag niet
  - De smoke test leest per veld de naam van de variable terug uit de gebouwde boom, niet alleen het aantal; de mock weigert nu ook een binding op een onbekend veld, met het verkeerde variable-type, of padding op een frame zonder auto layout

### Storybook

#### Opgelost

- **Token-CSS wordt geladen vanaf het juiste basispad** (PR [#343](https://github.com/jeffreylauwers/design-system-starter-kit/pull/343)): het script in `preview-head.html` gebruikte het absolute pad `/design-tokens/dist/css`. Dat negeert de Vite `base`, die op GitHub Pages op `/design-system-starter-kit/` staat. Op de gedeployde Storybook gaf elke fetch daardoor een 404 met "Token config load error", en volgden docs-only pagina's zoals Introduction de theme-, mode- en density-keuze niet meer: de body kreeg wel `dsn-mode-dark`, maar de tokens bleven op `start-light-default` staan. Lokaal viel het niet op, omdat `base` daar `/` is en het absolute pad toevallig klopte.
  - Het pad wordt nu afgeleid met `new URL(..., document.baseURI)`, zodat het zowel op `/` als op een subpad klopt. `preview-head.html` is platte HTML/JS en kent geen Vite-variabelen, dus dit is de aangewezen route
  - Hetzelfde pad stond op drie plekken met elk een eigen laadimplementatie (`preview-head.html`, `preview.ts` en `TokenControls.tsx`). Alleen de eerste was fout, maar ze konden verder uit elkaar lopen. De loader in `preview-head.html` is nu de enige bron van waarheid en biedt een API op `window.__DSN_TOKENS__`, getypeerd in `packages/storybook/src/token-loader.ts`
  - Bijvangst: `TokenControls` las de huidige configuratie met `split('-')` en maakte van `information-dense` de waarde `information`, waardoor de density-select leeg bleef. `fromConfigName()` lost dat op

#### Gewijzigd

- **96 redundante story `name`-annotaties verwijderd** (PR [#344](https://github.com/jeffreylauwers/design-system-starter-kit/pull/344)): de eslint-regel `storybook/no-redundant-story-name` gaf 96 warnings, verdeeld over 60 story-bestanden. Storybook leidt de naam in de sidebar zelf af uit de export-naam, dus `export const RTL` met `name: 'RTL'` leverde twee keer dezelfde naam op. `pnpm lint` gaat hiermee van 96 warnings naar 0.
  - De 347 namen die wel afwijken van de afgeleide naam zijn ongemoeid gelaten
  - Geverifieerd tegen de gebouwde storybook-index: alle 96 stories dragen daarin nog exact dezelfde naam, dus de sidebar en de Chromatic-snapshotnamen veranderen niet
  - `CLAUDE.md` is meegenomen: de eis "story namen altijd Engels" gold op de `name`-waarde en geldt nu op de export-naam, met de instructie om `name` alleen te gebruiken wanneer die afwijkt van de afgeleide naam

### CI

#### Gewijzigd

- **GitHub Actions bijgewerkt naar Node 24-compatibele versies** (issue [#314](https://github.com/jeffreylauwers/design-system-starter-kit/issues/314), PR [#340](https://github.com/jeffreylauwers/design-system-starter-kit/pull/340)): de acties in `ci.yml`, `deploy-storybook.yml` en `publish.yml` draaiden op runtimes die GitHub uitfaseert.
- **`chromaui/action` van v11 naar v18** (PR [#342](https://github.com/jeffreylauwers/design-system-starter-kit/pull/342)).

---

## Version 2.0.0 (July 12, 2026)

Grote release die alle wijzigingen sinds v1.0.2 bundelt en publiceert naar npm. Bevat één breaking change in de HTML/CSS-laag (ActionGroup-markup). React-consumers zijn niet geraakt, afgezien van een gewijzigde DOM-structuur.

### Breaking changes

- **ActionGroup: `role="group"` vervangen door `<ul>`/`<li>` + `aria-label`** (issue [#295](https://github.com/jeffreylauwers/design-system-starter-kit/issues/295)): bestaande markup met `<div class="dsn-action-group" role="group">` moet migreren naar `<ul class="dsn-action-group" aria-label="...">`, met elke actie gewrapt in `<li class="dsn-action-group__item">`. Nieuwe `aria-label` (React-prop / HTML-attribuut) met default `"Acties"`. Achtergrond en CSS-details staan in de ActionGroup-sectie hieronder.

### Alert & Note: variant hoorbaar voor screenreaders

#### Gewijzigd

- **Visueel verborgen variant-label** (PR [#312](https://github.com/jeffreylauwers/design-system-starter-kit/pull/312), issue [#297](https://github.com/jeffreylauwers/design-system-starter-kit/issues/297)): Alert en Note benoemen de variant nu ook voor screenreadergebruikers via een `<span class="dsn-visually-hidden">` vóór de heading (of als losse span vóór de content bij een Note zonder heading). Defaults per variant: `Informatie: ` / `Succes: ` / `Foutmelding: ` / `Let op: `; Note-variant `neutral` heeft bewust geen label.
  - Nieuwe prop `variantLabel` op beide componenten: eigen tekst (bijv. andere taal) of `''` om het label te onderdrukken wanneer de heading de variant al benoemt
  - Bewust echte verborgen tekst in plaats van `aria-label` op de svg: wordt meevertaald door vertaaltools, werkt in braille en blijft beschikbaar als het icoon wordt onderdrukt via `iconStart={null}`; het icoon blijft decoratief (`aria-hidden`)
  - Let op: geen API-breaking change, maar de voorgelezen output van elke bestaande Alert en niet-neutrale Note verandert (het label komt erbij)
  - Het foutmelding-summary patroon (FormFlowPatterns, `docs/07-form-flow-patterns.md`, FormStepExtendedPage-template) gebruikt `variantLabel=""` omdat de heading "Er is een foutmelding" de variant daar al benoemt

### TableOfContents: nieuw component

#### Toegevoegd

- **TableOfContents** (PR [#305](https://github.com/jeffreylauwers/design-system-starter-kit/pull/305)): inhoudsopgave met ankerlinks naar de H2-secties van een pagina (HTML/CSS + React).
  - `appearance="framed"` (default): accent-1 achtergrond + linkerborder, heading als `heading-3`, voor gebruik inline in de content-flow
  - `appearance="plain"`: geen kader, heading als `heading-5`, voor gebruik in een losstaande kolom naast de hoofdinhoud
  - Vervangt het `Note as="nav"` patroon voor inhoudsopgaven; de docs, stories en tests van `Note` verwijzen nu naar `TableOfContents`
  - Nieuw token-bestand `tokens/components/table-of-contents.json` (accent-1 gebaseerd)
- Twee nieuwe Detailpage-templates in `WithSidebarPage.stories.tsx`: **With Sidebar + Table of Contents** en **Full Width + Sidebar + Table of Contents**. De inhoudsopgave wordt twee keer gerenderd (framed inline, plain in de rechterkolom) en per breakpoint (80em) via CSS `display: none` getoond, zonder dubbele content voor schermlezers.

#### Opgelost

- **TableOfContents verfijning** (PR [#306](https://github.com/jeffreylauwers/design-system-starter-kit/pull/306)): `heading-gap` token toegevoegd voor de ruimte tussen heading en lijst; Plain-appearance ankerlinks tonen geen onderstreping in rust en wel op hover (omgekeerd t.o.v. de standaard Link), met eigen `plain-*` tokens

### Storybook: codeblokken in lijn met echte component-markup

#### Opgelost

- **HTML/CSS-codeblokken kloppen nu met de daadwerkelijke render** (PR [#310](https://github.com/jeffreylauwers/design-system-starter-kit/pull/310)): audit over alle 70 componenten waarbij de `htmlTemplate`-output automatisch is vergeleken met de echte React-render. 28 templates gecorrigeerd, onder andere:
  - Alert/Note: `<strong>` vervangen door `<h2>`/`<h3>` (volgt de `headingLevel`-prop), heading-klasse `dsn-heading--heading-3`, icoon kreeg `dsn-icon--xl`
  - Niet-bestaande klassen gecorrigeerd: `dsn-button--size-medium` naar `dsn-button--size-default` (Drawer, ModalDialog, Popover), `dsn-heading--level-1` naar `dsn-heading--heading-1` (Hero)
  - Ontbrekende markup toegevoegd: `type="button"` (ActionGroup), `dsn-link--size-default` (Link), `dsn-page-body__inner` (PageBody, PageLayout), LinkButton-markup voor de verwijder-knop in File, volledige small/large-layout-structuur in PageHeader
  - Losse icoon-comments vervangen door echte `<svg class="dsn-icon">` elementen met de icoonnaam als comment
- **Codeblokken bewegen live mee met Controls**: templates volgen nu de story-args (o.a. Select-opties en lijst-items geserialiseerd uit `children`, Hero-variant, MenuLink-href). Zes componenten zonder `htmlTemplate` kregen er een: CheckboxGroup, DateInputGroup, PreHeading, RadioGroup, SummaryList, UnorderedList

### Documentatie

#### Toegevoegd

- Accessibility-richtlijn over focusvolgorde bij verschillende schermweergaves in de ActionGroup-docs (issue [#296](https://github.com/jeffreylauwers/design-system-starter-kit/issues/296), PR [#309](https://github.com/jeffreylauwers/design-system-starter-kit/pull/309))
- Accessibility-richtlijn over focusvolgorde en CSS `order` in de Grid-docs (PR [#307](https://github.com/jeffreylauwers/design-system-starter-kit/pull/307))
- Formulierpatronen-richtlijnen: `docs/07-form-flow-patterns.md` (PR [#292](https://github.com/jeffreylauwers/design-system-starter-kit/pull/292))
- Consumer-gerichte getting started gids (PR [#291](https://github.com/jeffreylauwers/design-system-starter-kit/pull/291))

#### Gewijzigd

- Alle WCAG-verwijzingen bijgewerkt van 2.1 naar 2.2 (PR [#304](https://github.com/jeffreylauwers/design-system-starter-kit/pull/304))
- Token descriptions thema-onafhankelijk gemaakt en volledig Nederlands (PR [#290](https://github.com/jeffreylauwers/design-system-starter-kit/pull/290))

### ActionGroup — accessibiliteit

#### Opgelost

- **`role="group"` vervangen door `<ul>`/`<li>` + `aria-label`** (issue [#295](https://github.com/jeffreylauwers/design-system-starter-kit/issues/295)): screenreadertests met VoiceOver en NVDA lieten zien dat `role="group"` op een `<div>` inconsistent gedrag gaf — het aantal acties en de naam van de groep werden niet betrouwbaar aangekondigd, en de toegankelijke naam van de eerste knop werd soms overgeslagen. ActionGroup rendert nu als `<ul aria-label="...">` met elke actie in een `<li class="dsn-action-group__item">`.
  - Nieuwe `aria-label`-prop (React) / attribuut (HTML) met default `"Acties"`, zodat de groep altijd een zinnige toegankelijke naam heeft, ook zonder expliciete keuze. Geef een specifieker label mee waar dat de context verduidelijkt (bijv. `"Formulierknoppen"`, `"Dialoogacties"`).
  - **Breaking change voor eigen HTML-implementaties**: bestaande markup met `<div class="dsn-action-group" role="group">` moet migreren naar `<ul class="dsn-action-group" aria-label="...">` met elke actie gewrapt in `<li class="dsn-action-group__item">`. Consumenten van het React-component zijn niet geraakt behalve een DOM-structuurwijziging (geen prop-wijziging).
  - CSS: `.dsn-action-group` reset nu `list-style`, `margin` en `padding`; de eerdere `align-self`-reset voor directe `dsn-link`/`dsn-link-button` children is verwijderd omdat die children niet meer direct in de flex-container zitten.

### Hero — dark mode contrast

#### Opgelost

- **Hero `image` en `image-blend` varianten in dark mode**: tekst, knoppen en blend-kleur gebruikten de donkere `accent-1-inverse` kleurschaal, waardoor zwarte tekst op de foto-achtergrond verscheen. Een foto-achtergrond vereist altijd lichte kleuren ongeacht de kleurmodus.

  **Oplossing**: de token-build genereert nu per thema een scoped CSS-bestand (`{theme}-light-hero-image.css`) dat alle light-mode kleurwaarden declareert op `.dsn-theme-{theme} .dsn-hero--image`. Daarmee overschrijft het element lokaal de dark-mode `:root`-variabelen, terwijl de rest van de pagina dark mode blijft. In light mode zijn de declaraties identiek aan `:root` (geen effect).
  - Start dark mode: witte tekst, donkerblauwe blend-overlay (`#1b59a4`), lichte strong-button
  - Wireframe dark mode: witte tekst, zwarte blend-overlay (eigen Wireframe-kleuren)

- **`build-css.js`** in `@dsn-starter-kit/components-react`: CSS `@import` met packagenamen (bijv. `@dsn-starter-kit/design-tokens/css/scoped/...`) werden niet herkend en behandeld als relatief pad. `resolvePackageImport()` toegevoegd die via de directory-boom `node_modules` opspoort en `package.json` exports raadpleegt voor het juiste bestandspad.

#### Changed (token/build)

- Nieuw token-build output: `createHeroImageForceLightConfigs()` in `packages/design-tokens/src/config/config.js` genereert per thema een scoped CSS-bestand (`dist/css/scoped/{theme}-light-hero-image.css`). Filtert op `dsn-color-*` en `dsn-hero-*` tokens — generieke component-tokens (`dsn-heading-*`, `dsn-button-*`) zijn uitgesloten omdat de hero die zelf beheert.
- Nieuwe package exports in `@dsn-starter-kit/design-tokens`: `./css/scoped/start-hero-image-light` en `./css/scoped/wireframe-hero-image-light`

### Grid token

#### Gewijzigd

- **Grid `margin` token hernoemd naar `padding-inline`** (PR #286): `dsn.grid.margin` → `dsn.grid.padding-inline`; CSS custom property `--dsn-grid-margin` → `--dsn-grid-padding-inline`. Alle template stories bijgewerkt. De `dsn-full-bleed` klasse gebruikt nu `calc(-1 * var(--dsn-grid-padding-inline))`.

### Accessibility — Forced Colors Mode

#### Opgelost

- **BreakoutSection**: transparante `border-block-start` en `border-block-end` toegevoegd (`--dsn-breakout-section-border-block-width`, 1px) — sectieafbakening zichtbaar in forced-colors / High Contrast mode. Nieuw token-bestand `tokens/components/breakout-section.json`
- **Hero**: transparante `border-block-start` en `border-block-end` toegevoegd (`--dsn-hero-border-block-width`, 1px) — sectieafbakening zichtbaar in forced-colors / High Contrast mode
- **Details**: chevron-icoon kleurt nu `LinkText` in forced-colors mode via `@media (forced-colors: active)`
- **DotBadge**: transparante border (1px) toegevoegd zodat de stip zichtbaar blijft in forced-colors mode; pulse-animatie uitgeschakeld in forced-colors mode (opacity-animatie op systeemkleuren is onbetrouwbaar)
- **File**: bestandsicoon (`.dsn-file__media > .dsn-icon`) en status-icoon (`.dsn-file__status-icon`) kleuren nu `CanvasText` in forced-colors mode
- **Select**: chevron-icoon kleurt nu `ButtonText` in forced-colors mode
- **SearchInput**: vergrootglasicoon kleurt nu `ButtonText` in forced-colors mode
- **PageHeader**: default variant (large viewport) krijgt `border-block-end: var(--dsn-border-width-thick) solid transparent` in forced-colors mode — de navbar-achtergrond die normaal de scheiding verzorgt is niet zichtbaar in high contrast
- **Spinner**: track verborgen (`stroke: transparent`), arc kleurt `CanvasText` via `forced-color-adjust: none` in forced-colors mode
- **Radio**: checked state toont inner circle correct in forced-colors mode via `forced-color-adjust: none` op `.dsn-radio__control`; gebruikt `Highlight`/`HighlightText`/`GrayText` system colors
- **ProgressBar**: `appearance: auto` + `revert` op custom styles in forced-colors mode zodat de browser native progress-stijl met system colors toepast

#### Gewijzigd

- **ProgressBar**: `--dsn-progress-bar-color-fill` gewijzigd van `{dsn.color.accent-1.color-default}` naar `{dsn.color.accent-1-inverse.bg-default}` voor hogere contrastverhouding

### Bugfixes

#### Opgelost

- **ActionGroup**: Links en LinkButtons centreren nu verticaal met naaststaande Buttons in horizontale richting — `align-self: flex-start` van `.dsn-link` en `.dsn-link-button` wordt gereset via scoped selector op `.dsn-action-group:not(.dsn-action-group--vertical)`

---

## Version 1.0.2 (May 30, 2026)

### Componenten en stories

#### Toegevoegd

- **PreHeading component** (PR #280): `<span class="dsn-pre-heading">` met `display: block` voor stap-indicatoren en categorielabels boven een heading. Semantisch onderdeel van de bovenliggende heading (geen eigen ARIA-rol). Tokens: `tokens/components/pre-heading.json`
- **HeadingGroup component** (PR #280): combineert Heading en PreHeading in één component via de `preHeading` prop. Voegt `dsn-heading-group` toe voor flex-kolom stapeling
- **OKLCH kleurenpalet generator** (PR #271–#277): interactieve tool in Storybook waarmee een volledig kleurenpalet op basis van OKLCH gegenereerd kan worden, inclusief contrast-berekening, hover-preview, documentatiesectie en CSS/JSON-export
- **Framework-agnostisch component manifest** (PR #269): `packages/components-html` bevat nu een `component-manifest.json` met metadata over alle HTML/CSS-componenten (BEM-klassen, exportpaden, token-verwijzingen)

#### Gewijzigd

- **ProgressBar**: `hideValue` prop toegevoegd om het zichtbare percentage-getal te verbergen (decoratief gebruik) (PR #282)
- **FormStep stories**: progress stories toegevoegd aan FormStep (PR #282); modal stories verplaatst van Simple Details naar Example story categorie

#### Opgelost

- **PreHeading / HeadingGroup stories**: tekst gewijzigd van 'Stap X' naar 'Stap X van 4' voor een realistischer voorbeeld (PR #281)
- **Alert, Note, Popover**: onjuiste HTML/CSS-voorbeelden gecorrigeerd in de Storybook-docs (PR #270)

---

## Version 1.0.1 (May 16, 2026)

### npm publishing

#### Toegevoegd

- **npm publish workflow** (`.github/workflows/publish.yml`): publiceert alle 5 packages automatisch naar npm bij een versie-tag (`v*`) of via een handmatige workflow dispatch
- **CSS build stap** in `@dsn-starter-kit/components-react`: `scripts/build-css.js` resolvet alle `@import`-ketens en schrijft zelfstandige CSS-bestanden naar `dist/` zodat componentstijlen correct worden meegeleverd bij npm-installatie
- **`./css` export** aan `@dsn-starter-kit/components-react` toegevoegd: consumers kunnen `@dsn-starter-kit/components-react/css` importeren voor een gebundeld CSS-bestand met alle componentstijlen
- **`publishConfig: { access: "public" }`** aan alle 5 publishable packages toegevoegd (vereist voor scoped packages op npm)
- **`CONTRIBUTING.md`** toegevoegd met bijdragecriteria en PR-checklist (PR #262)

#### Gewijzigd

- **Scope hernoemd** van `@dsn/` naar `@dsn-starter-kit/` — de `@dsn` scope was al in gebruik op npm; alle package-namen, imports en workflow-filters zijn bijgewerkt

## Version 1.0.0 (May 15, 2026)

### Versies van de packages gelijkgetrokken

#### Gewijzigd

- Alle `@dsn/*`-packages van `0.1.0` naar `1.0.0`, omdat ze stabiel en klaar voor productie zijn
- De versiegeschiedenis in de changelog (2.3.0–5.37.0) volgde de voortgang van het hele project; de package.json-bestanden zijn nooit mee opgehoogd. Deze commit trekt ze gelijk.
- De `package.json` in de root stond al op `1.0.0`; alle workspace-packages komen nu overeen
- De scripts `version:patch`, `version:minor` en `version:major` toegevoegd aan de `package.json` in de root, om voortaan alle publiceerbare packages samen op te hogen

---

## Version 5.37.0 (May 8, 2026)

### Storybook upgrade

#### Gewijzigd

- **Storybook** geüpgraded van v7.6.21 naar **v10.3.6** (PR #249)
  - Vite v4 → v6 en `vite-plugin-svgr` v4 → v5
  - Imports bijgewerkt naar `@storybook/addon-docs/blocks` (vervangt `@storybook/blocks`)
  - Storybook-configuratie (`main.ts`, `preview.ts`) gemigreerd naar v10-API

---

## Version 5.36.0 (May 8, 2026)

### ActionGroup

#### Gewijzigd

- **`ActionGroup`**: voegt `role="group"` toe als standaard ARIA-rol zodat screenreaders de groep als semantische eenheid aankondigen; de rol is overschrijfbaar via de `role` prop

---

## Version 5.35.0 (May 2, 2026)

### File + FileList

#### Toegevoegd

- **`File` component**: toont bestandsmeta (naam, type, grootte) met contextafhankelijke acties
  - Vier upload-states: `default`, `loading`, `uploaded`, `error`
  - `uploaded` keert automatisch na 2 seconden terug naar `default`; statuswijziging aangekondigd via `aria-live="polite"`
  - Interactieve variant (stretched-link techniek) wanneer `href` aanwezig is en `onDelete` ontbreekt
  - Bestandsnaam gestyled als `dsn-link` (blauw, onderstreept, bold) wanneer `href` aanwezig
  - Media-vlak: vast 3rem×3rem vierkant met bestandsicoon of afbeeldingspreview (`object-fit: cover`)
  - Verwijder-actie in LinkButton-stijl (`dsn-link dsn-link-button`)
  - Hover/active/focus op de gehele component in de interactieve variant — zelfde patroon als Card
  - Fade-in animatie (`dsn-file-action-in`) op Spinner, check-icoon en verwijder-knop; respecteert `prefers-reduced-motion`
  - `ctaVariant`: `view` (opent in nieuw tabblad) of `download` (triggert download met `download`-attribuut)
  - `mediaType`: `document` (`file-description.svg`) of `image` (`photo.svg`)
  - `previewSrc`: vervangt het icoon door een afbeeldingspreview
- **`FileList` component**: `<ul role="list">` wrapper voor meerdere `File` items — behoudt lijstsemantiek bij CSS-resets
- **`tokens/components/file.json`**: 25 component tokens (`background-color`, `border-*`, `box-shadow*`, `padding-*`, `gap`, `media.*`, `name.*`, `meta.*`, `status-icon.*`)

---

## Version 5.34.0 (May 1, 2026)

### Semantische design tokens: none-waarden en z-index

#### Toegevoegd

- **`dsn.border.radius.square`** (`0px`): expliciete nul-waarde voor vierkante hoeken; gebruikt door Alert, Checkbox en form-control border-radius
- **`dsn.border.width.none`** (`0px`): expliciete nul-waarde voor border-width; gebruikt door CheckboxGroup en RadioGroup fieldset-reset
- **`dsn.space.none`** (`0px`): expliciete nul-waarde voor spacing; gebruikt door CheckboxGroup, RadioGroup, FormField, NumberBadge en BreadcrumbNavigation
- **`dsn.box-shadow.none`** (`none`): expliciete nul-waarde voor box-shadow; semantische aanvulling voor themes die elevatie willen uitzetten
- **`dsn.z-index.300`** (`300`): PageHeader sticky/auto-hide
- **`dsn.z-index.350`** (`350`): Popover, tooltips, dropdowns — boven sticky headers
- **`dsn.z-index.400`** (`400`): Backdrop achter modals en drawers
- **`dsn.z-index.500`** (`500`): ModalDialog, Drawer
- **`dsn.z-index.600`** (`600`): SkipLink — altijd bovenaan (toegankelijkheid)

#### Gewijzigd

- 10 component tokens bijgewerkt van hardcoded `"0px"` naar semantische token-referenties (`{dsn.border.radius.square}`, `{dsn.border.width.none}`, `{dsn.space.none}`)
- 6 component tokens bijgewerkt van hardcoded z-index waarden naar `{dsn.z-index.*}` referenties: PageHeader, Popover, Backdrop, ModalDialog, Drawer, SkipLink
- Popover z-index gecorrigeerd van 300 naar 350 — garandeert nu daadwerkelijk positionering boven sticky headers
- `dsn.form-control.border-radius` in beide themes bijgewerkt naar `{dsn.border.radius.square}`
- Alle nieuwe tokens toegevoegd aan `wireframe/base.json` (thema-agnostische waarden identiek aan `start/base.json`)
- DesignTokens.mdx in Storybook bijgewerkt met nieuwe rijen in Border Width, Border Radius, Spacing, Box Shadows en nieuw Z-Index onderdeel

---

## Version 5.33.0 (May 1, 2026)

### Spinner + ProgressBar

#### Toegevoegd

- **Spinner** (issue #220, PR #222): cirkelvormige laadindicator voor onbepaalde wachttijden
  - SVG arc-animatie met track en boog; `role="status"` op de container
  - `label` prop altijd vereist; `hideLabel` verbergt visueel via `dsn-visually-hidden`
  - Twee groottes: `default` (24px, label rechts) en `large` (48px, label onder)
  - `prefers-reduced-motion`: rotatie vervangen door subtiel pulseren
  - 7 component tokens: `size`, `size-large`, `stroke-width`, `color`, `track-color`, `duration`, `gap-size`
- **ProgressBar** (issue #221, PR #224): horizontale voortgangsbalk voor bepaalde wachttijden
  - Natief `<progress>`-element met impliciete `role="progressbar"`; `<label>` via `for`/`id`
  - Percentage automatisch berekend via `Math.round((value / max) * 100)`, zichtbaar boven de balk
  - Optionele `description` prop voor tekst onder de balk
  - `max` prop voor stapsgewijze processen (bijv. `value=3 max=7` → 43%)
  - Cross-browser CSS: `::-webkit-progress-bar/value` + `::-moz-progress-bar`; pill-vorm + fill-animatie
  - `prefers-reduced-motion`: fill-overgang uitgeschakeld
  - 6 component tokens: `color.track`, `color.fill`, `block-size`, `border-radius`, `gap.header`, `gap.footer`

---

## Version 5.32.0 (April 30, 2026)

### Design Tokens: overzichtspagina uitgebreid met ontbrekende semantische tokens

#### Toegevoegd

- **Content Sizing** tokens gedocumenteerd in Storybook Design Tokens overzicht:
  - `--dsn-page-max-inline-size` (75rem): maximale inhoudsbreedte voor page-level componenten
  - `--dsn-text-max-inline-size` (65ch): maximale regellengte voor leesbare bodytekst
- **Form Control Sizing** tokens gedocumenteerd: `--dsn-form-control-max-inline-size` (25rem) en zes breedte-presets `xs`–`full` (10ch–100%)
- **Breakpoints** gedocumenteerd als referentie-sectie: `sm` (36em), `md` (44em), `lg` (64em), `xl` (74em), met toelichting dat ze niet bruikbaar zijn in CSS `@media`-regels
- `docs/02-design-tokens-reference.md` bijgewerkt met Content Sizing, Form Control Sizing en Breakpoints secties

---

## Version 5.31.0 (April 30, 2026)

### Form flow templates + focus ring fixes + aria-label hernamingen

#### Toegevoegd

- **FormIntroductionPage template** (issue #198, PR #218): introductietemplate voor meerstappenformulieren
  - Toont formuliertitel (H1), uitgebreide introductietekst (meerdere paragrafen), en een enkel CTA-formulier met RadioGroup en knop
  - Gecentreerd via `colStartLg={3} colEndLg={11}` op large viewport
  - Story staat in de `Templates/Form flow` groep
- **`dsn.text.max-inline-size` token** (65ch): gedeeld semantic token voor maximale regellengte; toegepast op `dsn-unordered-list` en `dsn-ordered-list` (gelijkgesteld aan `dsn-paragraph`), nieuw token in `base.json` van beide thema's (PR #218)

#### Gewijzigd

- **FormStepPage story hernoemd** naar "Form step: Example" en verplaatst naar `Templates/Form flow` groep (PR #217)

#### Opgelost

- **PageHeader aria-labels** hernoemd voor consistente navigatie-landmark namen (PR #215):
  - `'Hoofdmenu'` → `'Hoofd-navigatie'`
  - `'Servicemenu'` → `'Service-navigatie'`
- **Focus ring consistentie** voor logo-links en inline-flex componenten (PR #216):
  - `box-shadow` toegevoegd aan globale `:focus-visible` in `reset.css` voor witte inverse-outline op donkere achtergronden
  - `display: inline-block` toegevoegd aan logo-link in PageFooter zodat de focus ring als één rechthoek omhult
  - `align-self: flex-start` toegevoegd aan `.dsn-link` en `.dsn-button` zodat ze niet uitstrekken tot volledige breedte als direct kind van een Stack

---

## Version 5.30.0 (April 26, 2026)

### FormStepPage template + GridItem colStart/colEnd + PageHeader hideMenuButton/hideSearchButton

#### Toegevoegd

- **FormStepPage template** (issue #191, PR #193): paginatemplate voor meerstappenformulieren
  - `PageHeader` toont alleen het logo via `hideMenuButton` en `hideSearchButton` props
  - Formulierinhoud gecentreerd via `colStartLg={3} colEndLg={11}` op large viewport (kolommen 3–10)
  - Inhoudsstructuur: H1 formuliertitel, "Vorige stap" link, H2 staptitel + paragraaf, form met `FormField`, `FormFieldset` (RadioGroup), optioneel veld, `ActionGroup direction="vertical"`
  - 3 Storybook-bestanden: `.stories.tsx`, `.docs.mdx`, `.docs.md`
- **GridItem `colStart`/`colEnd` props** (issue #190, PR #193): positioneringscontrole via `grid-column-start` en `grid-column-end`
  - Props: `colStart`, `colStartSm`, `colStartMd`, `colStartLg`, `colEnd`, `colEndSm`, `colEndMd`, `colEndLg` (waarden 1–13)
  - CSS-klassen: `dsn-col-start-{1-13}`, `dsn-col-end-{1-13}`, responsieve varianten `dsn-col-start-{sm|md|lg}-{1-13}` en `dsn-col-end-{sm|md|lg}-{1-13}`
  - Nieuwe TypeScript type `GridColPosition` (1–13) naast bestaand `GridColSpan` (1–12)
- **PageHeader `hideMenuButton` en `hideSearchButton` props**: verbergen de hamburger-/zoekknop op zowel small als large viewport; standaard `false` voor volledige backwards-compatibility

#### Gewijzigd

- **PageHeader compact layout**: `gap` tussen logo en primaire navigatielinks vergroot voor betere uitlijning

#### Opgelost

- **Detailpage template**: Level 2a, 3a en 4a stories toegevoegd met breadcrumb-navigatie

---

## Version 5.29.0 (April 23, 2026)

### Hero component + HomePage & WithSidebar templates + Menu gap

#### Toegevoegd

- **Hero** component: prominente introductiesectie die de volledige paginabreedte beslaat via het BreakoutSection-patroon (`margin-inline: calc(50% - 50vw)`)
  - 4 varianten: `default`, `inverse`, `image`, `image-blend`
  - `align` prop: `start` (default) of `center` voor horizontale uitlijning van de inhoud
  - `backgroundImage` prop: CSS custom property `--dsn-hero-bg-image` voor afbeeldingsvarianten
  - `--dsn-hero-block-size` (70svh) + `--dsn-hero-min-block-size` (400px) voor instelbare hoogte
  - 8 design tokens in `tokens/components/hero.json`
- **HomePage template** (issue #184): paginatemplate met Hero direct onder de PageHeader gevolgd door responsieve grid-inhoud
  - 4 stories: _Default_, _Full Width_, _Inverse_ (image-blend + inverse PageHeader), _Compact + Inverse + Full Width_
- **WithSidebar template** (issue #186, PR #187): paginatemplate met vaste zijkolom voor subnavigatie
  - `dsn-sidebar-layout` CSS in `page-body.css`: flexbox twee-koloms splitsing, sidebar verborgen op < 64em, zichtbaar op >= 64em
  - Sidebar breedte via `--dsn-sidebar-layout-sidebar-inline-size` (default `20rem`)
  - Sidebar current-staat: `background-color: transparent`, border-inline-start indicator behouden
  - `margin-block: var(--dsn-space-block-3xl)` op de sidebar
  - 3 stories: _Default_ (met sidebar), _Full Width_, _geen sub-items_ (sidebar weggelaten)

#### Gewijzigd

- **Menu `gap.vertical` token**: `{dsn.space.block.xs}` (2px) → `{dsn.space.block.md}` (8px) voor meer ademruimte tussen menu-items in verticale oriëntatie

---

## Version 5.28.0 (April 20, 2026)

### BreakoutSection component (issue #173, PR #181)

#### Toegevoegd

- **BreakoutSection** component: laat een sectie "uitslaan" buiten een beperkte paginabreedte om de volledige viewportbreedte te beslaan (PR #181)
- CSS-formule `margin-inline: calc(50% - 50vw)` werkt ongeacht viewportbreedte
- `margin-block: var(--dsn-space-block-4xl)` voor verticale ruimte boven en onder
- `as` prop: `div` | `section` | `article` | `aside` (default `section`)
- `overflow-x: clip` toegevoegd aan `.dsn-page-body` om horizontale scrolbalk te voorkomen
- Template stories uitgebreid: BasePage en GridPage elk met twee extra varianten (_with BreakoutSection_ en _Full Width + BreakoutSection_)
- 8 tests, 3 Storybook bestanden

---

## Version 5.27.0 (April 20, 2026)

### PageBody inner container + dsn.page.max-inline-size token (issues #170, #172)

#### Toegevoegd

- **`dsn-page-body__inner`** wrapper in PageBody: centraliseert `max-inline-size` en `padding-inline` op één plek (PR #170)
- **`dsn.page.max-inline-size`** token: overschrijfbaar CSS custom property `--dsn-page-max-inline-size` op `PageLayout`-niveau voor eenvoudige full-width layout via `--dsn-page-max-inline-size: none`
- `--dsn-page-max-inline-size` doorpropageerd naar `PageHeader` en `PageFooter` inner containers (ee5d903)

#### Toegevoegd

- **BasePage template** (issue #168, PR #168): eerste volledig uitgewerkte paginatemplate met `PageLayout`, `PageHeader`, `PageBody`, `PageFooter`, navigatie, zoekbalk en sticky footer
- **GridPage template** (issue #169, PR #169): paginatemplate met `Grid` + `GridItem` compositie en meerdere kolom-layouts
- Beide templates: _Default_, _Inverse_ (BasePage) en _Full Width_ varianten

---

## Version 5.26.0 (April 17, 2026)

### PageFooter component (issue #161, PR #162)

#### Toegevoegd

- **PageFooter** component: paginavoettekst met `accent-1` achtergrond, dikke `border-block-start` (4px) en een responsive 4-koloms grid (PR #162)
- `<footer>` element met impliciet `role="contentinfo"` landmark
- 4 slots: `logoSlot` (slot 1), `secondarySlot` (slot 2, optioneel), `contentSlot` (slot 3), `linksSlot` (slot 4)
- Op mobiel: slots verticaal gestapeld met `row-gap` via `--dsn-page-footer-slot-gap`; leeg `secondarySlot` verborgen via `:empty { display: none }`
- Op ≥ 64em: vier gelijke kolommen naast elkaar via `dsn-col-12 dsn-col-lg-3`
- `colorScheme="inverse"` modifier: schakelt naar `accent-1-inverse` achtergrond; tekst-, link- en logokleuren via CSS custom property overrides; `--dsn-logo-color-label` mee omgedraaid voor correct doorkijkje-effect
- 7 design tokens in `tokens/components/page-footer.json`: `background-color`, `border-block-start-width`, `border-block-start-color`, `padding-block`, `padding-inline`, `slot-gap`, `logo.max-block-size`
- 11 tests, 3 Storybook bestanden

---

## Version 5.25.0 (April 14, 2026)

### Popover component (issue #155, PR #156)

#### Toegevoegd

- **Popover** component: lichtgewicht, contextgebonden overlay verankerd aan een triggerelement (PR #156)
- Gebaseerd op de HTML Popover API (`popover="auto"`) voor ingebakken light-dismiss en top-layer gedrag
- Compound component patroon: `PopoverHeader`, `PopoverHeading`, `PopoverBody`, `PopoverFooter`
- `placement` prop: `'bottom'` (default), `'top'`, `'end'`, `'start'`: RTL-bewust
- JavaScript-positionering via `getBoundingClientRect` + `offsetWidth`/`offsetHeight` met viewport-clamping (8px marge)
- `max-inline-size: min(var(--dsn-popover-max-width), calc(100vw - 1rem))`: nooit breder dan het viewport op smalle schermen
- `aria-labelledby` automatisch via `PopoverHeading` + React Context; `aria-label` via `label` prop voor headerloze popovers
- `aria-expanded` synchroon bijgehouden op het triggerelement via `triggerRef` prop
- Open/sluitanimatie via `@starting-style`, `opacity`, `transform: scale` en `allow-discrete`
- Fallback light-dismiss via `pointerdown` op `document` (iframe-grenzen, oudere browsers)
- 14 design tokens (`--dsn-popover-*`) in `tokens/components/popover.json`
- 10 Storybook stories incl. plaatsing-overzicht en RTL-variant
- 37 tests

---

## Version 5.24.0 (April 10, 2026)

### PageHeader: inverse kleurvariant (issue #151)

#### Toegevoegd

- **`colorScheme` prop** op `PageHeader`: `'default'` (standaard) | `'inverse'`: activeert de `dsn-page-header--inverse` modifier
- **Inverse kleurvariant** (`colorScheme="inverse"`): accent-1-inverse achtergronden op navbar en compact balk voor prominente branding
  - Navbar (large default layout): `accent-1-inverse.bg-default`
  - Compact balk (large compact layout): `accent-1-inverse.bg-default`
  - Zoekpaneel: `accent-1-inverse.bg-document` (iets donkerder voor visuele scheiding)
  - Small viewport header-balk: `accent-1-inverse.bg-default`
  - Masthead blijft ongewijzigd op `neutral.bg-document`
- **Logo-kleuren passen zich automatisch aan** via CSS custom property overrides op `.dsn-page-header--inverse`: `--dsn-logo-color-primary` en `--dsn-logo-color-label` omgedraaid voor donkere achtergrond; reset in masthead-context
- **Menu-items en buttons zichtbaar** op inverse achtergrond via context-gebonden token-overrides: `--dsn-menu-item-color`, `--dsn-menu-link-current-*` en `--dsn-button-subtle-color` → wit (`accent-1-inverse.color-default`) op alle inverse vlakken
- Orthogonaal modifier: combineerbaar met alle andere props: `layout="compact" colorScheme="inverse"` werkt correct
- 2 nieuwe Storybook stories: `Inverse color scheme` en `Inverse compact layout`

---

## Version 5.23.0 (April 9, 2026)

### PageHeader: compact layout (issue #147, PR #147)

#### Toegevoegd

- **`layout` prop** op `PageHeader`: `'default'` (standaard) | `'compact'`: activeert de `dsn-page-header--compact` modifier
- **Compact layout** (large viewport ≥ 64em): één enkele rij via CSS-grid `1fr auto 1fr`:
  - Logo (inline-start, eerste kolom)
  - Primaire navigatie (optisch gecentreerd, middelste kolom)
  - Servicemenu + icon-only zoekknop (inline-end, derde kolom)
- `primaryNavigationLarge` / `secondaryNavigationLarge` worden ook in de compacte balk gebruikt (Drawer ontvangt altijd de verticale variant)
- Zoekpaneel (`dsn-page-header__search-panel`) ook beschikbaar in compact layout, getriggerd via icon-only zoekknop
- CSS-klassen: `dsn-page-header--compact`, `dsn-page-header__compact-layout`, `dsn-page-header__compact-inner`, `dsn-page-header__compact-primary-nav`, `dsn-page-header__compact-secondary`
- 3 nieuwe design tokens: `compact.background-color` (`{dsn.color.neutral.bg-document}`), `compact.padding-block` (`{dsn.space.block.xl}`), `compact.padding-inline` (`{dsn.space.inline.xl}`)
- 3 nieuwe Storybook stories: `Compact layout`, `RTL compact layout` en `AllStates`

---

## Version 5.22.0 (April 9, 2026)

### SkipLink component (issue #148, PR #149)

#### Toegevoegd

- **SkipLink** component: toegankelijkheidskoppeling als eerste focusbaar element op de pagina (PR #149)
- Standaard verborgen via `clip-path: inset(50%)`; zichtbaar bij `:focus-visible` in de hoek van het viewport
- Voldoet aan WCAG 2.1 succescriterium 2.4.1 (Bypass Blocks, Level A)
- `href` prop (verplicht), `children` prop (default: `"Ga direct naar de hoofdinhoud"`), `React.forwardRef<HTMLAnchorElement>`
- 6 design tokens: `z-index: 600`, padding-block/inline, border-radius, offset-block/inline-start
- Z-index 500 toegevoegd aan `modal-dialog.json` en `drawer.json`
- `backdrop.json` comment bijgewerkt met volledige z-index schaal: backdrop (400) → modal-dialog/drawer (500) → skip-link (600)
- 10 React tests

---

## Version 5.21.1 (April 6, 2026)

### Fix: PageHeader large viewport verfijningen (PR #146)

#### Opgelost

- **Zoekknop padding** in de masthead (large viewport): `SearchInput` wrapper krijgt `flex: 1` + `max-inline-size: none` zodat de Zoeken-knop zijn natuurlijke breedte en padding behoudt: zelfde patroon als het mobile zoekpaneel
- **Token gecorrigeerd**: `--dsn-page-header-padding-inline` van `{dsn.space.row.md}` naar `{dsn.space.inline.xl}`: nu consistent met masthead en navbar padding
- **Docs gecorrigeerd**: `--dsn-page-header-search-panel-background-color` was gedocumenteerd als `{dsn.color.neutral.bg-subtle}`, is `{dsn.color.accent-1.bg-default}`

#### Gewijzigd

- **Navbar MenuLink-hoogte en padding**: `min-block-size: 4rem` en `padding-inline: var(--dsn-space-inline-xl)` via token-overschrijving op `.dsn-page-header__navbar`; de `calc()`-compensatie voor de current-indicator werkt automatisch mee
- **Storybook controls opgeschoond**: circulaire `DocsPage`-import verwijderd (loste crash op), `argTypes` geherstructureerd in drie categorieën: **Gedrag** / **Slots** / **Events**

---

## Version 5.21.0 (April 6, 2026)

### PageHeader large viewport layout (PR #142)

#### Toegevoegd

- **Large viewport layout** (≥ 64em) voor `PageHeader`: tweebandig ontwerp boven `64em` via `display: none` switch:
  - **Masthead** (`dsn-page-header__masthead`): neutrale achtergrond met logo (inline-start), servicemenu en inline zoekveld (inline-end)
  - **Navigatiebalk** (`dsn-page-header__navbar`): accent-1 achtergrond met primaire navigatie
- `primaryNavigationLarge` prop: aparte navigatie-inhoud voor de navigatiebalk op large viewport; valt terug op `primaryNavigation` wanneer weggelaten
- `secondaryNavigationLarge` prop: aparte servicemenu-inhoud voor de masthead; valt terug op `secondaryNavigation` wanneer weggelaten
- `searchSlot` prop: inline zoekveld (SearchInput + zoekknop) in de masthead rechts van het servicemenu
- CSS-klassen: `dsn-page-header__large-layout`, `dsn-page-header__small-layout`, `dsn-page-header__masthead`, `dsn-page-header__masthead-inner`, `dsn-page-header__secondary-nav`, `dsn-page-header__searchbox`, `dsn-page-header__navbar`
- 6 nieuwe design tokens: `masthead-background-color`, `masthead-padding-block`, `masthead-padding-inline`, `navbar-background-color`, `navbar-padding-inline`, `secondary-nav-gap`
- 38 React tests

---

## Version 5.20.0 (April 5, 2026)

### Logo component (issue #126)

#### Toegevoegd

- **Logo** component: theme-aware inline SVG logo met twee kleurlagen gekoppeld aan design tokens (PR #139)
- `--dsn-logo-color-primary` token → `{dsn.color.accent-1-inverse.bg-default}` (merkkleur per actief thema)
- `--dsn-logo-color-label` token → `{dsn.color.neutral.bg-document}` (documentachtergrond, doorkijkje-effect)
- Standalone gebruik: `role="img"` + `<title>` + `aria-labelledby`; decoratief gebruik: `aria-hidden={true}`
- `useId()` voor unieke title-ids bij meerdere instanties op één pagina
- `title` prop (default: `"Starter Kit"`) en volledige spread van `React.SVGProps<SVGSVGElement>`
- 14 React tests
- Referentie-SVG (`logo_starter-kit.svg`) verplaatst van project root naar `packages/components-html/src/logo/`

---

## Version 5.19.1 (April 6, 2026)

### Fix: gelijke hoogte voor input fields en buttons (issue #141, PR #143)

#### Opgelost

- `dsn.form-control.padding-block-start/end` verlaagd van `{dsn.space.block.lg}` (12px) naar `{dsn.space.block.md}` (8px): `min-block-size` (48px) bepaalt nu de hoogte van alle form controls, gelijk aan de button
- Cascadeert automatisch naar **TextInput**, **TextArea**, **Select**, **SearchInput**, **DateInput** en **TimeInput**
- Tijdelijke token-override in `page-header.css` (`.dsn-page-header__search-inner .dsn-text-input`) verwijderd

#### Gewijzigd

- `dsn.date-input.button-inset-inline-end` en `dsn.time-input.button-inset-inline-end`: van `{dsn.space.inline.md}` (8px) naar `{dsn.space.inline.sm}` (4px): icoonknop staat compacter tegen de border

---

## Version 5.19.0 (April 4, 2026)

### Menu component (issue #129, PR #136)

#### Toegevoegd

- **Menu** component: containercomponent voor `MenuLink`- en `MenuButton`-items
- Rendert een `<ul>` met `list-style: none`; verantwoordelijkheid voor de `<nav>`-wrapper ligt bij de ouder
- `orientation` prop: `vertical` (standaard, `flex-direction: column`) of `horizontal` (`flex-direction: row`)
- Horizontale current-indicator via `border-block-end` (i.p.v. `border-inline-start` in verticale oriëntatie): context-override in `menu-link.css`
- 2 design tokens: `dsn.menu.gap.vertical` (`{dsn.space.block.xs}`, 2px) en `dsn.menu.gap.horizontal` (`{dsn.space.inline.sm}`, 4px)
- 9 React tests

#### Gewijzigd

- `dsn.menu-item.min-block-size` → `{dsn.pointer-target.min-block-size}` (48px): MenuLink en MenuButton voldoen nu altijd aan WCAG touch target

---

## Version 5.18.0 (April 4, 2026)

### MenuButton component + gedeelde menu-item tokens

#### Toegevoegd

- **MenuButton** component: navigatieknop voor JavaScript-acties (uitloggen, modal openen, etc.); semantisch een `<button>`, visueel identiek aan MenuLink
- `iconStart`, `iconEnd`, `dotBadge` props; `dotBadge` zweeft rechtsboven de tekst via `position: relative` op de label-span
- 13 React tests

#### Gewijzigd

- **Tokens gerefactored:** gedeelde visuele stijl van MenuLink en MenuButton samengebracht in nieuw bestand `tokens/components/menu-item.json` (`dsn.menu-item.*` namespace)
- `tokens/components/menu-link.json` bevat nu alleen nog MenuLink-specifieke tokens (`current.*` en `level-indent`)
- `tokens/components/menu-button.json` verwijderd: vervangen door de gedeelde `menu-item.json`
- Kleurverwijzingen van MenuLink en MenuButton gewijzigd van `action-1` naar `action-2`: consistent met `Link`

---

### MenuLink component

#### Toegevoegd

- **MenuLink** component: navigatielink met niveau-hiërarchie, actieve pagina-staat en uitklapbare subnavigatie
- `level` prop (1–4): toenemende `padding-inline-start` inspringing via `margin-inline-start` op de link
- `current` prop: `aria-current="page"` + visuele `border-inline-start` indicator (3px, `action-2` kleur)
- `subItems` + `expanded` + `onExpandToggle`: uitklapknop naast de link met `aria-expanded` en roterende chevron
- `iconStart`, `iconEnd`, `numberBadge` props
- Storybook stories: Default, Current, Met icoon start/end, Met NumberBadge, Met uitklapknop, Niveauhiërarchie, Volledig navigatiemenu, Alle staten, RTL, RTL long text
- 27 React tests

---

## Version 5.17.0 (April 3, 2026)

### NumberBadge component (issue #130)

#### Toegevoegd

- **NumberBadge** component: compact inline pill-badge voor het tonen van getallen (bijv. ongelezen berichten, openstaande taken) binnen een Button of Menu-item (PR #131)
- 5 varianten: `negative` (default), `positive`, `warning`, `info`, `neutral`
- `maxCount` prop: kapt het getal af met `{maxCount}+` bij overschrijding: werkt op zowel `number` als numerieke string children
- Altijd `aria-hidden="true"`: toegankelijke context via `dsn-visually-hidden` in de parent
- `min-inline-size: calc(1lh + 2 * padding-block)`: badge blijft cirkelrond bij 1–2 cijfers, schaalt mee met de fluid type scale
- Inverse kleuren: volle signaalachtergrond met witte tekst (`*-inverse-bg-default` + `*-inverse-color-default`)
- Transparante border voor Windows High Contrast mode ondersteuning
- 12 React tests, 19 design tokens

---

## Version 5.16.0 (March 27, 2026)

### Drawer component (issue #115)

#### Toegevoegd

- **Drawer** component: zijpaneel gebaseerd op het native `<dialog>` element (PR #124)
- Compound component patroon: `Drawer`, `DrawerHeader`, `DrawerHeading`, `DrawerBody`, `DrawerFooter`
- `modal` prop (default `true`): `.showModal()` voor modaal gebruik (focus-trap, backdrop, `aria-modal`), `.show()` voor niet-modaal gebruik waarbij de achtergrond interactief blijft
- `side` prop (`'right'` | `'left'`, default `'right'`): positioneert het paneel aan de gewenste zijde van het scherm
- `aria-labelledby` automatisch gekoppeld aan `DrawerHeading` via `React.useId()`: geen handmatige ID nodig
- Modal variant: Escape sluit via native `cancel`-event; niet-modaal variant: handmatige `keydown`-listener op Escape
- Slide-in animatie via `@starting-style` en `translateX` (rechts: van `100%`; links: van `-100%`)
- `::backdrop` met opacity-transitie voor de modal variant
- Scroll-affordance schaduw in body (Lea Verou verticale techniek)
- Border alleen aan de binnenzijde: `border-inline-start` voor rechts, `border-inline-end` voor links; geen border-radius
- `max-width` begrensd (25rem); `min-gap` garandeert dat de achtergrondpagina altijd zichtbaar blijft (3rem)
- `level` prop (1–6, default `2`) op `DrawerHeading`: visueel uiterlijk altijd gelijk
- 19 componenttokens: achtergrond, rand, schaduw, max-breedte, min-gap, heading-typografie, paddings
- 20 React tests
- `new-component-issue` skill uitgebreid: `index.ts` barrel file per componentdirectory toegevoegd aan React acceptatiecriteria

---

## Version 5.15.0 (March 26, 2026)

### ModalDialog component (issue #114)

#### Toegevoegd

- **ModalDialog** component: modaal dialoogvenster gebaseerd op het native `<dialog>` element (PR #120)
- Compound component patroon: `ModalDialog`, `ModalDialogHeader`, `ModalDialogHeading`, `ModalDialogBody`, `ModalDialogFooter`
- `.showModal()` intern afgehandeld via `isOpen` prop: garandeert native focus-trap, `aria-modal` semantiek en `inert`-attribuut op de achtergrond
- `aria-labelledby` automatisch gekoppeld aan `ModalDialogHeading` via `React.useId()`: geen handmatige ID nodig
- Escape-toets sluit via native `cancel`-event; sluitknop altijd aanwezig in header
- Scroll-affordance schaduw in body (Lea Verou verticale techniek)
- Open/sluitanimatie via `@starting-style`, `opacity`, `transform` en `allow-discrete`: schakelbaar via `prefers-reduced-motion`
- `display: flex` alleen op `[open]` staat: UA `display: none` blijft van kracht wanneer gesloten; `flex-direction: column` op basis-selector voorkomt layout-glitch tijdens sluitanimatie
- `level` prop (1–6, default `2`) op `ModalDialogHeading`: visueel uiterlijk altijd gelijk
- 18 componenttokens: achtergrond, rand, schaduw, max-breedte, heading-typografie, paddings
- 16 React tests

---

## Version 5.14.2 (March 25, 2026)

### Storybook: PreviewFrame font-size override opgelost (sb-unstyled)

#### Opgelost

- **PreviewFrame**: `sb-unstyled` class toegevoegd aan de wrapper div. Storybook's docs-pagina CSS bevat een regel `.css-qa4clq :where(div:not(.sb-anchor, .sb-unstyled, .sb-unstyled div))` die `font-size: 16px` instelde op alle `div`-elementen in de docs-pagina. Doordat deze selector dezelfde specificiteit had als `.dsn-body` en later geladen werd, overschreef die de token-waarde `var(--dsn-text-font-size-md)`. Componenten als Card en Details lieten daardoor een verkeerde font-size zien in het visuele voorbeeld op Docs-pagina's: ondanks dat losse stories wél correct werkten. De `sb-unstyled` class sluit de wrapper én al zijn kind-divs expliciet uit van die Storybook-reset.

---

## Version 5.14.1 (March 25, 2026)

### Storybook: dsn-body op PreviewFrame visuele voorbeelden (PR #119)

#### Opgelost

- **PreviewFrame**: `dsn-body` class toegevoegd aan de wrapper div zodat typography tokens (`font-size`, `font-family`, `line-height`, `font-weight`) correct worden geërvd in het visuele voorbeeldblok op Docs-pagina's. Voorheen weken de stijlen af van de afzonderlijke story-canvassen, omdat Storybook's eigen docs-CSS de typografie kon overschrijven.
- Redundante inline `background`-style verwijderd: `dsn-body` dekt de achtergrondkleur nu zelf af via `--dsn-color-neutral-bg-document`.

---

## Version 5.14.0 (March 25, 2026)

### Backdrop component (issue #113)

#### Toegevoegd

- **Backdrop** component: vaste, volledig-scherm overlay die de achtergrondinhoud verhult achter een Modal Dialog of Drawer (PR #114)
- `<div class="dsn-backdrop" aria-hidden="true">`: altijd decoratief, geen ARIA-rol
- `dsn-backdrop--no-blur` modifier: schakelt `backdrop-filter: blur()` uit voor omgevingen zonder support
- Component tokens: `--dsn-backdrop-background-color`, `--dsn-backdrop-opacity` (50%), `--dsn-backdrop-blur` (4px), `--dsn-backdrop-z-index` (400)
- Kleurtoken `backdrop.background-color` in zowel `colors-light.json` als `colors-dark.json`: altijd donker ongeacht light/dark mode (zelfde patroon als box-shadow kleurtokens)
- Semi-transparantie via `color-mix(in srgb, ...)` met expliciete fallback voor browsers zonder support
- React `blur` prop (boolean, default `true`): togglet `dsn-backdrop--no-blur` modifier
- 8 React tests

---

## Version 5.13.2 (March 23, 2026)

### Storybook story-structuur: consistentie (PR #111)

#### Gewijzigd

- Vaste sectie-comments toegevoegd aan alle 45 story-bestanden: `// DEFAULT`, `// VARIANTEN`, `// OVERZICHTSSTORIES`, `// TEKST VARIANTEN`, `// RTL`
- `AllStates` → `AllVariants` bij Alert, Note en StatusBadge: deze componenten tonen visuele kleurvarianten, geen interactieve states
- Lege `// HIGH CONTRAST` secties verwijderd uit alle bestanden (niet meer in gebruik)
- Lege `// LARGE TEXT` secties verwijderd (Select, NumberInput, PasswordInput, DateInput, TimeInput, DateInputGroup)
- Nederlandse story-namen vertaald naar Engels (BreadcrumbNavigation, Table)
- ShortText/LongText stories toegevoegd aan CheckboxGroup, RadioGroup, Details, FormField en FormFieldset
- RTL story toegevoegd aan Table
- Card story-namen vertaald naar Engelse namen
- `/new-component-issue` command bijgewerkt met story-structuurrichtlijnen

---

## Version 5.13.1 (March 23, 2026)

### Wireframe font-stack correctie (PR #110)

#### Opgelost

- **Wireframe font-stack**: Comic Sans MS is nu het primaire font (standaard beschikbaar op de meeste desktops); Comic Neue (via Google Fonts) dient als fallback voor omgevingen zonder Comic Sans (bijv. Android). Voorheen stond de volgorde omgekeerd.

---

## Version 5.13.0 (March 23, 2026)

### Card component (issue #107)

#### Toegevoegd

- **Card** component: configureerbare container voor gestructureerde content met stretched-link techniek (PR #108)
- Sub-componenten: `Card`, `CardHeader`, `CardBody`, `CardHeading`, `CardFooter`, `CardGroup`
- `<article class="dsn-card">` root: semantisch zelfstandig inhoudsblok, navigeerbaar via schermlezer-sneltoets
- `dsn-card__image-placeholder`: automatische placeholder bij `CardHeader` zonder children (`aspect-ratio: 16 / 9`, `aria-hidden="true"`)
- Stretched-link techniek: `dsn-card-heading__link::before` met `position: absolute; inset: 0; z-index: 1` dekt de volledige card
- `CardHeading` ontvangt `href` automatisch via React context van parent `Card`
- `CardGroup` als `<ul role="list">` (standaard) of `<div>` via `as` prop: gelijke hoogte via `display: flex` op list-items + `flex: 1` op `dsn-card`
- Hover/focus-stijlen via CSS `:has(.dsn-card-heading__link:hover/focus-visible)`: focus-ring rondom de gehele card (zelfde tokens als Button en Link)
- CSS `transition` op `background-color` en `box-shadow`: vloeiende hover-overgang (tokens `--dsn-transition-duration-normal` + `--dsn-transition-easing-default`)
- Componenttokens: `--dsn-card-background`, `--dsn-card-background-hover`, `--dsn-card-border-*`, `--dsn-card-box-shadow`, `--dsn-card-box-shadow-hover`, `--dsn-card-body-padding-*`, `--dsn-card-footer-padding-*`, `--dsn-card-image-placeholder-*`, `--dsn-card-heading-*`, `--dsn-card-group-*`
- 43 nieuwe React tests

#### Opgelost

- **Afbeelding border-radius onderkant**: border-radius-selector gecorrigeerd naar `.dsn-card__header > .dsn-image .dsn-image__img` zodat alleen de bovenhoeken afgerond zijn en de onderkant recht blijft
- **Focus state**: was hardcoded kleur; nu via `--dsn-focus-outline-*` tokens, consistent met Button en Link
- **CardGroup gelijke hoogte**: `display: flex` toegevoegd aan list-items zodat cards in een rij altijd dezelfde hoogte hebben

---

## Version 5.12.0 (March 21, 2026)

### Image component (issue #96)

#### Toegevoegd

- **Image** component: performante, toegankelijke wrapper rond het native `<img>` element (PR #105)
- `<figure class="dsn-image">` + `<img class="dsn-image__img">` + optionele `<figcaption class="dsn-image__caption">`
- Verplichte `width` en `height` props: browser reserveert ruimte vooraf en voorkomt CLS (Cumulative Layout Shift)
- Standaard `loading="lazy"` + `decoding="async"`: afbeeldingen buiten de viewport laden pas wanneer nodig
- `priority` prop: `loading="eager"` + `fetchpriority="high"` voor de primaire LCP-afbeelding; gebruik maximaal één keer per pagina
- `ratio` prop: vaste beeldverhoudingen via CSS `aspect-ratio`: `16:9`, `4:3`, `1:1`
- `objectFit` prop: `cover` (default, bijsnijden) of `contain` (volledig zichtbaar)
- `caption` prop: optioneel bijschrift als `<figcaption>`
- `srcSet` / `sizes` pass-through: voor responsive afbeeldingen met meerdere resoluties
- `alt=""` activeert automatisch `aria-hidden="true"` op de `<figure>` voor decoratieve afbeeldingen
- Componenttokens: `--dsn-image-border-radius`, `--dsn-image-caption-color`, `--dsn-image-caption-font-size`, `--dsn-image-caption-line-height`, `--dsn-image-caption-margin-block-start`
- 27 nieuwe React tests

---

## Version 5.11.1 (March 21, 2026)

### Heading, Radio en FormField: verbeteringen en fixes

#### Gewijzigd

- **Heading text-wrap: balance**: `text-wrap: balance` toegevoegd aan de Heading-basisklasse, waardoor regeleinden bij meerdere korte regels evenwichtiger worden verdeeld (PR #103)

#### Opgelost

- **Radio inner circle bij checked + focus**: visueel ontbrekende inner circle toegevoegd aan de Radio-component bij de gecombineerde `checked` + `focus-visible` toestand (PR #101)

#### Removed

- **FormField "With CheckboxGroup" story**: verwijderd uit Storybook; de story representeerde een niet-aanbevolen compositie-patroon (PR #102)

---

## Version 5.11.0 (March 20, 2026)

### DotBadge component (issue #39)

#### Toegevoegd

- **DotBadge** component: kleine gekleurde stip die bij een Button of Link de aandacht trekt bij een statuswijziging, zonder label of getal (PR #94)
- Vijf varianten: `negative` (default), `positive`, `warning`, `info`, `neutral`
- `dsn-dot-badge--pulse` modifier: herhalend ring-effect via `::before` pseudo-element + `@keyframes`, respecteert `prefers-reduced-motion: reduce`
- Altijd `aria-hidden="true"`: context via `dsn-visually-hidden` in de parent Button of Link
- Absoluut gepositioneerd via logische properties (`inset-block-start`, `inset-inline-end`) voor RTL-correctheid
- Componenttokens: `--dsn-dot-badge-size` (8px), `--dsn-dot-badge-inset-block-start` (0.25rem), `--dsn-dot-badge-inset-inline-end` (0.25rem), `--dsn-dot-badge-pulse-duration` (1500ms), `--dsn-dot-badge-pulse-easing`
- Storybook stories: Default, AllVariants, WithPulse, WithButton, WithLink
- 14 nieuwe React tests

#### Added (tokens)

- **Transition tokens** toegevoegd aan wireframe-thema (`tokens/themes/wireframe/base.json`): `dsn.transition.duration.*` en `dsn.transition.easing.*` waren aanwezig in start-thema maar ontbraken in wireframe, waardoor component-token referenties faalden bij de build

---

## Version 5.10.1 (March 20, 2026)

### ActionGroup: fixes en story

#### Opgelost

- **ActionGroup row-gap**: `--dsn-action-group-row-gap` verhoogd van `--dsn-space-row-sm` (4px) naar `--dsn-space-row-lg` (12px) voor meer verticale lucht tussen gewrapte rijen (commit f4a41e5)

#### Toegevoegd

- **WithLinkButton story**: nieuwe Storybook story die een `Button strong` combineert met twee `LinkButton` componenten: "Volgende stap", "Opslaan en later verder" en "Stoppen met formulier" (commit 593e580)

---

## Version 5.10.0 (March 20, 2026)

### ActionGroup component (issue #40)

#### Toegevoegd

- **ActionGroup** component: lay-outprimitief dat gerelateerde Buttons en Links groepeert en de onderlinge spacing en richting verzorgt (PR #93)
- Horizontale richting (default): `display: flex; flex-direction: row; flex-wrap: wrap; align-items: center`: wraps automatisch bij te weinig ruimte
- Verticale richting via `dsn-action-group--vertical` modifier / `direction="vertical"` prop: `flex-direction: column; align-items: flex-start`
- Componenttokens: `--dsn-action-group-column-gap` (`--dsn-space-inline-lg`, 12px) en `--dsn-action-group-row-gap` (`--dsn-space-row-sm`, 4px)
- Storybook stories: Default, With Link, Vertical, Wrapping, Single action, Short text, Long text, RTL
- 10 nieuwe React tests

---

## Version 5.9.1 (March 20, 2026)

### BreadcrumbNavigation fix (PR #92)

#### Opgelost

- **BreadcrumbNavigation items**: `min-block-size` verwijderd van `.dsn-breadcrumb-navigation__item`; items hadden onbedoeld een minimale hoogte waardoor de verticale uitlijning afweek van reguliere links

---

## Version 5.9.0 (March 19, 2026)

### BreadcrumbNavigation component (issue #81)

#### Toegevoegd

- **BreadcrumbNavigation** component: toont de hiërarchische locatie van de gebruiker en biedt navigatie naar bovenliggende pagina's
- `BreadcrumbNavigationItem` sub-component met `href`, `current` en `children` props
- `variant="compact"`: container query collapst naar enkel het ouder-item met terug-pijl bij smalle container (`max-width: 32rem`); back-icon zit binnen de `<a>` zodat kleur en hover automatisch mee-erven
- `aria-current="page"` automatisch op het huidige pagina-item
- RTL-ondersteuning: scheidingstekens en terug-pijl worden omgedraaid via `transform: scaleX(-1)` bij `[dir="rtl"]`
- Design tokens (`tokens/components/breadcrumb-navigation.json`): font-size, line-height en icoongrootten volgen `sm` tokens: consistent met Link size small
- Storybook stories: Default, Compact, Two items, Many items, RTL
- 25 nieuwe React tests

---

## Version 5.8.1 (March 19, 2026)

### Token-architectuur: hardcoded waarden vervangen door token-referenties

#### Focus outline in reset.css (PR #89, issue #87)

- `reset.css` `:focus-visible` gebruikt nu `var(--dsn-focus-outline-width)`, `var(--dsn-focus-outline-style)`, `var(--dsn-focus-outline-color)` en `var(--dsn-focus-outline-offset)` in plaats van hardcoded `2px solid currentColor` / `outline-offset: 2px`
- De tokens definiëren `dashed`, `0px offset` en de juiste outline-kleur: de reset volgt nu dezelfde bron van waarheid als de componenten zelf
- `colors-dark.json` bevat al een expliciete `focus`-sectie met eigen dark mode waarden (`outline-color: #f4f4f4`, inverse `#0b0c0c`): geen wijzigingen nodig

#### Scroll-affordance schaduw in table.css (PR #90, issue #86)

- `--_bg` in `.dsn-table-wrapper` gebruikt nu `var(--dsn-color-neutral-bg-document)` zonder hardcoded `#fcfcfc` fallback
- `--_shadow` gebruikt nu `var(--dsn-color-shadow-scroll)` in plaats van hardcoded `rgba(0, 0, 0, 0.15)`: dark mode krijgt automatisch `rgba(255, 255, 255, 0.12)` (lichte schaduw op donkere achtergrond)
- `dsn.color.shadow.scroll` bestond al in beide thema's; alleen de CSS-referentie ontbrak

---

## Version 5.8.0 (March 15, 2026)

### Motion tokens: transition duration & easing (PR #85)

- **10 nieuwe design tokens**: 5 duration (`instant/fast/normal/slow/slower`) en 5 easing (`default/enter/exit/move/linear`) in `base.json` van het Start-thema
- **Centrale `prefers-reduced-motion` media query**: toegevoegd via `build.js` post-processing aan alle 8 volledige CSS-configuraties; alle duration tokens worden `0ms`; geen component-level media queries nodig
- **5 component CSS-bestanden bijgewerkt**: hardcoded `0.2s ease` vervangen door `var(--dsn-transition-duration-normal)` en `var(--dsn-transition-easing-default)` in `button.css`, `link.css`, `text-input.css`, `text-area.css`, `details.css`
- **Storybook Design Tokens pagina uitgebreid**: Motion-sectie toegevoegd onderaan met `## Motion`, `### Transition Duration` en `### Transition Easing` tabellen
- **`TokenTable` nieuwe `previewType` waarden**: `transition-duration` (animated sweep bar) en `transition-easing` (dot op track) tonen live animatie-previews in de documentatie
- **Navigatie-index** toegevoegd aan de Design Tokens pagina: genummerde `OrderedList` met `TocLink` componenten (gebruikt `scrollIntoView` i.p.v. URL-navigatie zodat de Storybook sidebar intact blijft)
- **Preview kleuren** geüniformeerd: spacing, border-radius en motion previews gebruiken allemaal `--dsn-color-accent-1-inverse-bg-default`

---

## Version 5.7.0 (March 13, 2026)

### Body component: document-level cascade basisstijlen (PR #84, issue #83)

- **Body component** (`dsn-body`): stelt zes document-level CSS properties in via globale design tokens: `background-color`, `color`, `font-family`, `font-size`, `line-height`, `font-weight`
- Geen component tokens: `dsn-body` verwijst rechtstreeks naar globale semantische tokens (`--dsn-color-neutral-bg-document`, `--dsn-color-neutral-color-document`, `--dsn-text-font-family-default`, `--dsn-text-font-size-md`, `--dsn-text-line-height-md`, `--dsn-text-font-weight-default`)
- React `<Body>` component rendert als `<div class="dsn-body">`: zelfde patroon als alle andere componenten
- Storybook global decorator: `dsn-body` toegevoegd aan `document.body.className` zodat alle story-previews en 'Voorbeeld'-secties automatisch de juiste omgevingsstijlen erven
- Storybook story onder `Foundations/Body` met volledige documentatie (drie bestanden)
- **6 nieuwe tests**: totaal 1008 tests, 49 test suites

---

## Version 5.6.0 (March 12, 2026)

### Details component: uitvouwbare inhoudsaanwijzer (PR #82, issue #80)

- **Details component** (`dsn-details`): Uitvouwbare sectie op basis van native `<details>`/`<summary>` HTML-elementen
- CSS-only chevron-rotatie via `details[open] .dsn-details__icon`: geen JavaScript nodig
- `summary` prop: tekst van het klikbare summarylabel
- `defaultOpen` prop: startwaarde voor open/dicht (default: `false`)
- `onToggle` callback: ontvangt `(open: boolean)` bij elke toggle
- Summarylabel volgt Link-stijlen (`action-2` kleurenserie): hover underline, focus met geel/zwart ring
- Contentborder gecentreerd op icoon via `calc(icon-size / 2 - border-width / 2)`: robuust bij fluid icon-size of gewijzigde border-width token
- `width: fit-content` op summary: klikgebied beperkt tot tekst + icoon
- Focus state consistent met Link component: `background-color`, `box-shadow` (dubbele ring), `box-decoration-break: clone`
- **19 nieuwe tests**: totaal 1002 tests, 48 test suites

---

## Version 5.5.0 (March 9, 2026)

### Table-uitbreidingen: selecteerbare rijen, acties en fixes (PR #78, issue #79 + bugfixes)

- **Selecteerbare rijen**: `aria-selected="true"` op `<tr>` toont een achtergrondmarkering via `dsn-table tbody tr[aria-selected='true']`; gebruik in combinatie met een Checkbox in de eerste kolom en een visueel verborgen label
- **Checkbox-uitlijning in cellen**: `vertical-align: middle` op `.dsn-table td .dsn-checkbox` en `.dsn-table th .dsn-checkbox`: corrigeert de baseline-offset van inline-flex elementen in tabelcellen
- **Actiekolom (verwijder)**: `dsn-button--subtle-negative dsn-button--size-small` met icoon en `dsn-button__label` met rij-context via `dsn-visually-hidden`
- **Actiekolom (actiemenu)**: `dsn-button--subtle dsn-button--size-small dsn-button--icon-only` met `dots-vertical` icoon en `dsn-button__label` met rij-context via `dsn-visually-hidden`
- **Numerieke kolomkop rechts uitgelijnd**: `dsn-table__header-content` in een `dsn-table__cell--numeric` kolomkop krijgt `justify-content: flex-end` zodat kolomtitel en sorteerknopje uitlijnen met de data eronder
- **Specificiteitsfix numerieke cellen**: `.dsn-table .dsn-table__cell--numeric` (specificiteit 0,2,0) overschrijft de body-cell text-align regel (specificiteit 0,1,2) correct
- **Tokenfix wireframe thema**: `dsn.color.shadow.scroll` toegevoegd aan wireframe `colors-light.json` en `colors-dark.json` zodat de scroll-affordance schaduw van scrollbare tabellen ook in het wireframe thema werkt
- **21 nieuwe tests**: totaal 983 tests, 47 test suites

---

## Version 5.4.0 (March 7, 2026)

### Table component: toegankelijke datatable (PR #77, issue #76)

- **Table component** (`dsn-table`): Toegankelijke datatable voor tweedimensionale tabeldata met kolomkoppen, optionele rijkoppen, voettekst en sorteerfunctionaliteit
- `caption` prop verplicht: zichtbaar bijschrift dat ook als toegankelijke naam dient voor schermlezers
- `scrollable` prop: wikkelt de tabel in een `<div role="region" aria-labelledby="..." tabindex="0">` voor horizontale scrollbaarheid en toetsenbordtoegang
- `<tfoot>` via children: automatisch vetgedrukt en met sterkere bovenborder via CSS
- **Sorteericonen**: drie SVG-iconen per sorteerbare kolomkop, CSS toont het juiste icoon op basis van `aria-sort` waarde op `<th>` (`none`, `ascending`, `descending`)
- **Scroll-affordance schaduw**: Lea Verou techniek met `background-attachment: local/scroll` om scrollbaarheid visueel te tonen
- **React component**: `React.forwardRef<HTMLTableElement>` met `useId()` voor automatische caption-ID; spreidt alle native tabel-attributen door via `...props`
- 21 component tokens in `tokens/components/table.json`
- Storybook: Default, WithFooter, Sortable, Scrollable, SelectableRows, WithLink, WithDeleteAction, WithActionsMenu, AllTogether

---

## Version 5.3.0 (March 6, 2026)

### Container layout component (PR #75, issue #74)

- **Container component** (`dsn-container`): Visueel kader voor het groeperen van gerelateerde content
- `elevated` variant via `--dsn-container-elevated-box-shadow` → `box-shadow.sm` (kaarten, panelen, demo-wrappers)
- `as` prop: `div` (default), `section`, `article`, `aside`: semantiek losgekoppeld van stijl
- 9 component tokens: `background-color`, `border-color`, `border-radius`, `border-width`, `box-shadow`, `color`, `padding-block`, `padding-inline`, `elevated.box-shadow`
- React `forwardRef` met `as`-prop casting via `React.Ref<HTMLDivElement>`
- Storybook: Default, Elevated, ElevatedWithContent, AllStates stories
- Stack en Grid stories: placeholder `Box` component vervangen door `Container` als inhoud-items
- HTML/CSS export toegevoegd aan `components-html/package.json`

---

## Version 5.2.0 (March 6, 2026)

### Elevatie box-shadow tokens: sm, md, lg (PR #73, issue #72)

- **Drie semantische schaduw-niveaus**: `sm` (cards), `md` (dropdowns/tooltips), `lg` (modals)
- Elke shadow bestaat uit 3 lagen: directe schaduw + ambient schaduw + spread-only outline (highlight)
- **Kleurtokens** in `colors-light.json` / `colors-dark.json`: `dsn.color.shadow.{direct,ambient,highlight}`
- **Shorthand tokens** in `base.json`: `dsn.box-shadow.{sm,md,lg}` als string met embedded SD-referenties
- SD v3 aanpak: `outputReferences: true` resolvet embedded `{dsn.color.shadow.*}` naar `var(--dsn-color-shadow-*)` in CSS-output
- Light mode: `highlight: transparent` (no-op); Dark mode: `highlight: color-mix(in srgb, white 8%, transparent)`
- Dark mode: `direct` 60%, `ambient` 40% (zwart): schaduwen bewust minder prominent
- Wireframe thema: `box-shadow.sm/md/lg: none` (alles flat)
- Storybook `TokenTable`: `previewType="shadow"` toont kaartje met shadow, reageert op theme/mode wisseling

---

## Version 5.1.0 (March 5, 2026)

### Grid en GridItem layout componenten met 12 kolommen (PR #71, issue #21)

- **Grid component** (`dsn-grid`): 12-koloms CSS Grid container met `padding-inline` voor outer margin en `column-gap` voor gutter
- **GridItem component**: directe child met `colSpan` (1–12), responsive `colSpanSm/Md/Lg` props en `fullBleed` prop
- `dsn-col-{1-12}` CSS utility klassen met `grid-column: span N`
- Responsive varianten: `dsn-col-sm/md/lg-{n}` met respectievelijk 36em/44em/64em breakpoints
- `dsn-full-bleed` CSS klasse: breekt visueel uit tot container-rand via `margin-inline: calc(-1 * var(--dsn-grid-margin))`
- `:where(.dsn-grid) > *` default rule (zero specificity) zodat items standaard volle breedte beslaan
- **Nieuwe design tokens**: `--dsn-grid-gutter` (16px default; 8px in information-dense), `--dsn-grid-margin` (24px), `--dsn-grid-max-width` (74rem)
- **Breakpoint-referentietokens**: `--dsn-breakpoint-sm/md/lg/xl`: beschikbaar als CSS custom property voor JS/tooling; niet te gebruiken in CSS `@media` regels
- `config.js`: source volgorde aangepast (components vóór project-types) zodat project-type overrides altijd winnen
- 66 nieuwe tests: totaal 962 tests

---

## Version 5.0.0 (March 5, 2026)

### Stack layout component met space-row varianten (PR #70, issue #17)

- **Stack component** (`dsn-stack`): verticale stapeling met consistente ruimte via `flexbox + gap`
- 9 space-varianten: `sm` (4px), `md` (8px), `lg` (12px), `xl` (16px), `2xl` (20px), `3xl` (24px), `4xl` (32px), `5xl` (64px), `6xl` (160px)
- Intern `--dsn-stack-space` CSS custom property met fallback naar `--dsn-space-row-md`
- Default `md` voegt geen modifier-klasse toe aan de DOM (consistent met andere componenten)
- Nieuwe Storybook-categorie **Layout Components** toegevoegd: staat tussen Foundations en Components in sidebar
- `storyOrder` key: `'layout components'` (met spatie, lowercase): spaties worden niet vervangen door koppeltekens door `storybook-multilevel-sort`

---

## Version 4.9.0 (March 5, 2026)

### Component-level tokens: kleur-tokens Alert en Note gepubliceerd (PR #68, issue #67)

- **Alert:** 16 nieuwe component-level kleur-tokens toegevoegd aan `alert.json`: 4 varianten (info, negative, positive, warning) × 4 eigenschappen (background-color, border-color, color, icon-color)
- **Note:** 20 nieuwe component-level kleur-tokens toegevoegd aan `note.json`: 5 varianten (info, negative, neutral, positive, warning) × 4 eigenschappen (background-color, border-inline-start-color, color, icon-color)
- `alert.css` en `note.css`: intermediate lokale CSS properties verwijzen nu naar de gepubliceerde JSON token variabelen in plaats van rechtstreeks naar semantische tokens
- `Alert.docs.md` en `Note.docs.md`: twee tabellen (layout + kleur) samengevoegd tot één uniforme tokentabel conform StatusBadge patroon; disclaimer "lokale CSS custom properties" verwijderd
- Variant kleur-tokens zijn nu overschrijfbaar per thema via CSS custom properties

---

## Version 4.8.0 (March 4, 2026)

### Component-level tokens: Button, FormFieldStatus, Alert, Note, StatusBadge (PR #66, issue #65)

**Toegevoegde tokens Button**

- `dsn.button.border-radius` → `{dsn.border.radius.md}`
- `dsn.button.border-width` → `{dsn.border.width.thin}`
- `dsn.button.font-family` → `{dsn.text.font-family.default}`
- `dsn.button.font-weight` → `{dsn.text.font-weight.bold}`
- `dsn.button.line-height` → `{dsn.text.line-height.md}`
- `dsn.button.min-block-size` → `{dsn.pointer-target.min-block-size}`
- `dsn.button.min-inline-size` → `{dsn.pointer-target.min-inline-size}`
- `dsn.button.size.small.min-block-size` → `2.5rem` (kleinere touch target voor small variant)
- `button.css`: 7 semantische tokens + 1 hardcoded waarde vervangen door component-level tokens

**Toegevoegde tokens FormFieldStatus**

- `dsn.form-field-status.gap` → `{dsn.space.text.sm}`
- `dsn.form-field-status.icon-size` → `{dsn.icon.size.md}`
- `dsn.form-field-status.positive-color` → `{dsn.color.positive.color-default}`
- `dsn.form-field-status.warning-color` → `{dsn.color.warning.color-default}`

**Toegevoegde icon-size tokens (Alert, Note, StatusBadge)**

- `dsn.alert.icon-size` → `{dsn.icon.size.xl}` (ook breedte eerste grid-kolom)
- `dsn.note.icon-size` → `{dsn.icon.size.xl}` (ook breedte eerste grid-kolom)
- `dsn.status-badge.icon-size` → `{dsn.icon.size.sm}`

**Docs**

- `Button.docs.md`: 7 verouderde semantische token-rijen vervangen door 8 component-level token-rijen
- `Button.docs.md`: 9 verouderde `--dsn-button-link-*` tokens verwijderd (link-variant bestaat niet meer; vervangen door LinkButton component)
- `FormFieldStatus.docs.md`, `Alert.docs.md`, `Note.docs.md`, `StatusBadge.docs.md`: tokentabellen bijgewerkt

---

**Session 8 werk (PR's #43–#64)**

### LinkButton en ButtonLink componenten (PR #43, issue #41 / PR #44, issue #42)

**LinkButton**

- **LinkButton component**: semantisch `<button>`, visueel als een Link: voor JS-acties met lage attentiewaarde
- CSS: erft `dsn-link` en `dsn-link-button` klassen
- `disabled`: native `<button disabled>` + CSS `.dsn-link.dsn-link-button:disabled`
- `font: inherit` bewust weggelaten uit `dsn-link-button`: `dsn-link` zet dit al; herhalen overschrijft `font-size` van size-klassen
- Storybook: Default, Disabled, All states, alle size-varianten, Long text, RTL

**ButtonLink**

- **ButtonLink component**: semantisch `<a>`, visueel als een Button: voor navigatieacties met hoge attentiewaarde
- CSS: `dsn-button dsn-button--{variant} dsn-button--size-{size} dsn-button-link`
- `disabled`: `aria-disabled="true"` + `tabIndex={-1}` + `pointer-events: none` (`:disabled` pseudo-class werkt niet op `<a>`)
- `external`: auto `target="_blank"` + `rel="noopener noreferrer"` + zichtbare "(opent nieuw tabblad)" tekst
- `children` altijd gewrapt in `<span class="dsn-button__label">`: zelfde patroon als Button
- Storybook: Default, alle varianten, Disabled, External, Long text, RTL

### Storybook: TypeScript-fixes (PR's #51, #52, #53)

- `#51`: Ambient module declaration toegevoegd voor `*.mdx` imports (TypeScript kende het type niet)
- `#52`: Subpath export geconfigureerd voor `icon-registry.generated` in `components-react`
- `#53`: `TS7053` opgelost voor `globalThis` string-index in `preview.ts`

### Token key ordering (PR #57, issue #56 / PR #64, issue #63)

- `#56`: Consistente sleutelvolgorde doorgevoerd in alle token JSON bestanden: depth-first, alphabetisch, states → variants → sub-componenten
- `#63`: Follow-up: tokenvolgorde ook doorgevoerd in alle `.docs.md` tabellen in Storybook

---

## Version 4.7.0 (March 3, 2026)

### Note component + Alert/Note polish

**Note component (PR #48)**

- **Note component**: Visueel uitgelicht bericht voor aanvullende of belangrijke informatie; passieve tegenhanger van Alert (geen `role="alert"`, geen live region)
- 5 varianten: `neutral` (default), `info`, `positive`, `negative`, `warning`: elk met eigen signaalkleur en icoon
- CSS grid layout identiek aan Alert: icoon + heading in rij 1, content in rij 2
- `border-inline-start` (niet rondom zoals Alert) als visuele markering
- `dsn-note--no-heading` modifier: icoon overspant beide rijen (`grid-row: 1 / span 2`)
- `as` prop: `div` (default), `aside`, `nav`, `section`: semantiek losgekoppeld van stijl
- Automatische `aria-labelledby` voor landmark-elementen (`nav`, `aside`, `section`) met heading via `useId()`
- `iconStart` prop: `undefined` = voorkeurspicoon per variant, `null` = geen icoon, `ReactNode` = aangepast icoon
- Storybook: Default, Info, Positive, Negative, Warning, All states, Without heading, With list, As nav, Long text, RTL, RTL long text

**Paragraph refactoring**

- `dsn-paragraph--default` alias volledig verwijderd: geen backward compatibility meer nodig
- Default-stijlen zitten nu direct op `.dsn-paragraph` base class
- `class="dsn-paragraph"` is voldoende; geen modifier class voor de standaard variant
- React component: `dsn-paragraph--${variant}` alleen toegevoegd voor `lead` en `small-print`
- Web Component: zelfde logica in `_updateClasses()`
- Tests bijgewerkt in beide packages

**Alert & Note design polish**

- `padding-block` token: `space.block.lg` → `space.block.xl` (meer ademruimte)
- `row-gap` token: `space.row.xs` → `space.row.md` (heading heeft geen margin-block-end meer)
- `Icon size="xl"` toegevoegd: ontbrak bij handmatig opgegeven `iconStart` via argTypes mapping
- `<Paragraph>` in alle stories: geen kale tekst-strings meer als `children`
- `children` argType: `control: false` (React node, niet stuurbaar via tekstveld)
- Semantische heading tags in HTML-templates: `<strong>` vervangen door `<h2>` (Alert) en `<h3>` (Note)
- `htmlTemplate` dynamisch op `headingLevel`: HTML-tab past mee als Controls panel wijzigt

---

## Version 4.6.0 (March 2, 2026)

### Componenten StatusBadge en Alert

**StatusBadge component (PR #46)**

- **StatusBadge component**: Compact label dat een status communiceert met een signaalkleur
- 5 varianten: `neutral`, `info`, `positive`, `negative`, `warning`
- Optioneel `iconStart` prop voor een icoon vóór het label
- Storybook: Default, alle varianten, All states, With icon, RTL

**Alert component (PR #47)**

- **Alert component**: Belangrijk bericht dat de gebruiker informeert over de huidige activiteit of toestand
- 4 varianten: `info` (default), `positive`, `negative`, `warning`
- CSS grid layout: icoon + heading naast elkaar in rij 1, content in rij 2 (`grid-template-columns: icon-size 1fr`)
- `role="alert"` voor live region: schermlezer kondigt wijzigingen automatisch aan
- Voorkeurspicoon per variant; overschrijfbaar via `iconStart` prop (`null` = geen icoon)
- `heading` (verplicht) + optionele `children` voor body content
- `headingLevel` prop voor semantisch heading-niveau (default `h2`, visueel als `heading-3`)
- Volledige border rondom (niet alleen inline-start)
- `@import` fix: React CSS haalt stijlen op via `components-html`
- Storybook: Default, Positive, Negative, Warning, All states, With list (validation), No icon, Long text, RTL, RTL long text

---

## Version 4.5.0 (February 24, 2026)

### Storybook: Dynamic Code Tabs & PreviewFrame

**PreviewFrame component**

- **PreviewFrame UI component**: Visueel kader rondom story previews op docs pagina's
- Token-based achtergrond via `--dsn-color-neutral-bg-document` (reageert op dark mode en themaswitch)
- Subtiele border (`--dsn-color-neutral-border-subtle`), border-radius bovenaan, geen onderkant border (verbindt met CodeTabs)
- Locatie: `packages/storybook/src/components/PreviewFrame.tsx`

**CodeTabs component**

- **CodeTabs UI component**: Twee tabs (React en HTML/CSS) met syntax highlighting onder elke story preview
- Beide tabs zijn volledig **dynamisch**: code werkt bij als de gebruiker props aanpast via het Controls panel
- **React tab**: `Source of={story}` subscribet op `STORY_ARGS_UPDATED` en toont live de gegenereerde React code
- **HTML/CSS tab**: `Source of={story} transform={...}` leest `parameters.dsn.htmlTemplate` en genereert HTML op basis van live args; valt terug op statische `html` prop als er geen template is
- Active tab styling via `--dsn-link-color`; tab bar verbindt visueel met PreviewFrame erboven
- Locatie: `packages/storybook/src/components/CodeTabs.tsx`
- Barrel export via `packages/storybook/src/components/index.ts`

**`htmlTemplate` patroon in story files**

- **27 story files** bijgewerkt met `parameters.dsn.htmlTemplate`: functie `(args: any) => string` die HTML genereert op basis van de huidige story args
- Wrapper componenten zonder `htmlTemplate` (CheckboxGroup, RadioGroup, DateInputGroup) gebruiken de statische `html` prop uit `.docs.mdx`
- Pattern:

```tsx
parameters: {
  docs: { page: DocsPage },
  dsn: {
    htmlTemplate: (args: any) => {
      const cls = ['dsn-button', `dsn-button--${args.variant ?? 'strong'}`].join(' ');
      return `<button class="${cls}">${args.children}</button>`;
    },
  },
},
```

**MDX structuur bijgewerkt (alle 32 component docs)**

```mdx
import { PreviewFrame, CodeTabs } from './components';

<PreviewFrame>
  <Story of={ComponentStories.Default} />
</PreviewFrame>

<CodeTabs
  of={ComponentStories.Default}
  html={`<div class="dsn-component">...</div>`}
/>
```

**Bekende beperking (issue #28)**

- DateInputGroup HTML/CSS tab toont momenteel dezelfde code als de React tab: regressie van de `parameters.docs.source.code` workaround. Fix: `react` prop toevoegen aan CodeTabs (zie issue #28).

---

## Version 4.4.0 (February 19, 2025)

### Nieuwe componenten: Select, DateInput, DateInputGroup + fix voor FormFieldset

**Select**

- **Select-component**: keuzelijst met een eigen icoon `chevron-down` aan het eind van de regel
- De wrapper `dsn-select-wrapper` regelt de breedtevarianten (hetzelfde patroon als SearchInput)
- De native pijl van de browser is verborgen via `appearance: none`
- Het icoon verdwijnt bij `disabled`
- Props: `invalid`, `width` en alle native attributen van `<select>`
- Storybook-documentatie met de stories Default, Invalid, Disabled, Width Variants en WithFormField

**DateInput**

- **DateInput-component**: datumveld (`type="date"`) met een interactieve kalenderknop aan het eind van de regel
- Hetzelfde patroon als TimeInput: `<Button variant="subtle" size="small" iconOnly>` met het icoon `calendar-event`
- Vaste breedte (geen prop `width`): een datumveld heeft een voorspelbare breedte
- `showPicker()` wordt aangeroepen via een interne ref, samengevoegd met `handleRef`
- Het native kalendericoon van de browser is verborgen via `::-webkit-calendar-picker-indicator { display: none }`
- De knop verdwijnt bij `disabled` of `readOnly`
- Props: `invalid` en alle native attributen van een datumveld
- Storybook-documentatie met de stories Default, WithValue, Invalid, Disabled, ReadOnly en WithFormField

**DateInputGroup**

- **DateInputGroup-component**: drie losse NumberInputs voor dag, maand en jaar
- Toegankelijker dan de native datumkiezer: werkt in alle browsers hetzelfde en staat gedeeltelijke invoer toe
- Velden voor dag en maand: breedte `xs`; veld voor het jaar: breedte `sm`
- Labels boven elk veld, met `dsn-date-input-group__label`
- De prop `id` maakt automatisch `{id}-dag`, `{id}-maand` en `{id}-jaar`, voor een toegankelijke koppeling met de labels
- `onChange` geeft altijd het hele object `{ day, month, year }` terug
- De prop `invalid` geldt voor alle drie de NumberInputs
- Zet het in een `FormFieldset` voor een volledig formulierveld met legend en foutmelding
- Storybook-documentatie met de stories Default, Controlled, Invalid, Disabled en WithFormFieldset

**Fix voor FormFieldset**

- **Rode rand links bij een ongeldige invoer**: `FormFieldset` toont nu een rode rand links als de prop `error` is gezet, net als `FormField`

**Aantallen**

- **32 componenten in totaal** (7 content + 25 formulier)
- **733 tests** in 38 test suites: alle groen

---

## Version 4.3.0 (February 17, 2025)

### Fixes in CI/CD en een interactieve verkenner voor design tokens

**Fixes in de tests voor CI/CD**

- **Tests van FormField herschreven**: bijgewerkt naar de nieuwe architectuur: `FormField` rendert altijd div/label, alle testgevallen voor `isGroup` zijn weg
- **Tests van CheckboxGroup herschreven**: bijgewerkt naar het herziene component: rendert een div-container (geen fieldset), de tests voor de props `legend`/`hideLegend` zijn weg
- **Tests van RadioGroup herschreven**: bijgewerkt naar het herziene component: rendert een div-container (geen fieldset), de tests voor de props `legend`/`hideLegend` zijn weg
- **Alle 613 tests groen** in 35 test suites (minder dan de 628 van eerst, omdat de tests voor de verwijderde API weg zijn)

**Verduidelijking van de architectuur (vastgelegd in de tests)**

De componentarchitectuur was in v4.2.0 herzien, maar de tests waren niet bijgewerkt:

| Component       | Oude API (verwijderd)        | Nieuwe API                                            |
| --------------- | ---------------------------- | ----------------------------------------------------- |
| `FormField`     | props `isGroup`, `hideLabel` | Altijd div/label; gebruik `FormFieldset` voor groepen |
| `CheckboxGroup` | props `legend`, `hideLegend` | Alleen een eenvoudige div-container                   |
| `RadioGroup`    | props `legend`, `hideLegend` | Alleen een eenvoudige div-container                   |

**Interactieve verkenner voor design tokens**

- **TokenControls-component** toegevoegd aan de documentatiepagina Design Tokens
- **Drie keuzelijsten** om tokens live te verkennen: thema, modus en projecttype
- **Thema's**: Start, Wireframe (gelijk aan de token-bestanden die er echt zijn)
- **Modi**: licht, donker
- **Projecttypes**: Default, Information Dense (uit de map `project-types/`)
- **Live bijwerken**: een configuratie kiezen laadt het bijbehorende CSS-bestand en ververst alle TokenTable-waarden op de pagina
- Alle 8 configuraties beschikbaar: 2 thema's × 2 modi × 2 projecttypes

**Documentatie**

- Voorbeelden van het combineren van componenten in de README bijgewerkt naar de nieuwe API van `FormFieldset`
- Aantal tests bijgewerkt naar 613

---

## Version 4.2.0 (February 16, 2025)

### Publicatie op GitHub Pages en verbeteringen aan Storybook

**GitHub Pages**

- **Storybook automatisch publiceren**: een GitHub Actions-workflow zet Storybook bij elke push naar main op GitHub Pages
- **URL van Storybook**: [https://jeffreylauwers.github.io/design-system-starter-kit/](https://jeffreylauwers.github.io/design-system-starter-kit/)
- **Basispad**: het basispad van Vite wordt ingesteld via de omgevingsvariabele `STORYBOOK_BASE_PATH`
- **Relatieve paden naar assets**: de design tokens gebruiken relatieve paden (`./design-tokens/dist/css`), zodat ze op GitHub Pages werken

**Introductiepagina**

- **Welkomstpagina toegevoegd**: een uitgebreide introductiepagina als startpagina van Storybook
- **Volgorde in de navigatie**: Introduction staat als eerste in de zijbalk, vóór Foundations en Components
- **Design tokens vooraf laden**: de standaard tokens (start-light-default) worden direct bij het starten van Storybook geladen
- **Snel aan de slag**: installatie-instructies, voorbeelden en een overzicht van de componenten

**Containers voor formuliervelden**

- **FormFieldLegend-component**: legend-element voor de fieldset/legend-structuur, hergebruikt de CSS van FormFieldLabel
- **FormFieldset-component**: container voor groepscontrols (groepen checkboxes en radio's)
- **Ongeldige toestand van FormField**: rode rand links als de prop error is gezet
- **Design tokens voor de ongeldige toestand**: form-field.json uitgebreid met de rand voor ongeldige invoer

**Uitbreiding van FormFieldStatus**

- **Drie varianten**: default (subtiele info), positive (succes, met check-icoon), warning (let op, met alert-triangle-icoon)
- **Iconen**: iconen bij de varianten positive en warning
- **Prop showIcon**: om de iconen bij positive en warning uit te zetten

**Bugfixes en verbeteringen**

- **ESLint-fouten opgelost**: ongeëscapete aanhalingstekens in JSX vervangen door HTML-entities (&ldquo;/&rdquo;/&rsquo;)
- **Prettier**: alle 81 bestanden consistent opgemaakt
- **TypeScript-exports**: het type FormFieldStatusVariant wordt goed geëxporteerd
- **Index-bestanden van componenten**: ontbrekende index.ts toegevoegd voor FormFieldLegend en FormFieldset

**Aantal componenten**

- **21 formuliercomponenten**: FormFieldLegend en FormFieldset toegevoegd
- **25 componenten in totaal**: 7 contentcomponenten + 18 formuliercomponenten (prioriteit 1-4 af)

---

## Version 4.1.0 (February 14, 2026)

### Verbeteringen aan de build-pipeline en het modulesysteem

**Build-pipeline**

- **Vaste volgorde in de build**: het build-script in de root draait nu in een vaste volgorde van afhankelijkheden: `tokens → core → components → storybook`
- **Losse build-commando's**: nieuwe scripts `build:tokens`, `build:core`, `build:components`, `build:storybook`
- **Iconen automatisch genereren**: het genereren van de icon-registry zit nu in de build-stap van `components-react`
- **Afhankelijkheden gegarandeerd**: geen race conditions meer; afhankelijkheden worden altijd eerst gebouwd

**Modulesysteem en imports**

- **Barrel exports**: het nieuwe `/packages/components-react/src/index.ts` exporteert alle componenten, zodat je makkelijk importeert
- **Overzichtelijke imports**: `import { Button, TextInput } from '@dsn/components-react'` werkt nu
- **Package-exports**: de package.json van `components-html` heeft losse exports voor de afzonderlijke CSS-bestanden
- **Vitest-config**: alias `@dsn/components-html` toegevoegd, zodat CSS-modules goed worden opgelost

**Importpatronen:**

```tsx
// ✅ New: Barrel export (recommended)
import { Button, TextInput, Heading } from '@dsn/components-react';

// ✅ Still supported: Individual imports
import { Button } from '@dsn/components-react/Button';
```

**CSS-modules oplossen:**

```tsx
// React components now use relative imports for CSS
import './Button.css';
// → @import '../../../components-html/src/button/button.css';

// This ensures compatibility with PostCSS/Vite CSS bundling
```

**Opbouw van het package:**

- **Exports van components-html**: 14 losse exports van CSS-bestanden (`./button`, `./icon`, `./text-input`, enz.)
- **Indeling van de barrel export**: componenten gegroepeerd per categorie (Typography, Form Inputs, Form Options, Form Field)

**Documentatie**

- README.md bijgewerkt met een schema van de build-pipeline en voorbeelden van imports
- De docs over de ontwikkelworkflow uitgebreid met een sectie over importpatronen
- De docs over componenten bijgewerkt met het gebruik van de barrel export
- READMEs van de packages gemaakt of bijgewerkt, met documentatie van de exports

**Tests**

- **Alle 628 tests groen** in 35 test suites
- Gewijzigde importpaden van CSS gecontroleerd in de testomgeving
- Build-pipeline van begin tot eind getest

---

## Version 4.0.0 (February 13, 2026)

### Formuliercomponenten: volledige release

- **TextInput-component**: klaar (HTML/CSS, React), met maatvarianten (default, large) en toestanden (disabled, invalid, read-only)
- **TextArea-component**: klaar (HTML/CSS, React), met maatvarianten en toestanden
- **NumberInput-component**: klaar (HTML/CSS, React), met de props min/max/step en maatvarianten
- **PasswordInput-component**: klaar (HTML/CSS, React), bouwt voort op TextInput met type="password"
- **EmailInput-component**: klaar (HTML/CSS, React), bouwt voort op TextInput met type="email"
- **TelephoneInput-component**: klaar (HTML/CSS, React), bouwt voort op TextInput met type="tel"
- **SearchInput-component**: klaar (HTML/CSS, React), met een zoekicoon links
- **TimeInput-component**: klaar (HTML/CSS, React), met type="time" voor de native tijdkiezer
- **Checkbox-component**: klaar (HTML/CSS, React), met de toestanden checked, indeterminate en disabled
- **Radio-component**: klaar (HTML/CSS, React), met de toestanden checked en disabled
- **CheckboxOption-component**: klaar (HTML/CSS, React), combineert Checkbox en Label, met toegankelijke aanraakdoelen
- **RadioOption-component**: klaar (HTML/CSS, React), combineert Radio en Label, met toegankelijke aanraakdoelen
- **CheckboxGroup-component**: klaar (HTML/CSS, React), div-container voor CheckboxOption-items; combineer met FormFieldset voor een toegankelijke groepering
- **RadioGroup-component**: klaar (HTML/CSS, React), div-container voor RadioOption-items; combineer met FormFieldset voor een toegankelijke groepering
- **FormField-component**: klaar (HTML/CSS, React), div/label-container voor velden met één waarde (TextInput, TextArea, enz.)
- **FormFieldset-component**: klaar (HTML/CSS, React), fieldset/legend-container voor groepscontrols (CheckboxGroup, RadioGroup)
- **FormFieldLabel-component**: klaar (HTML/CSS, React), met aanduiding voor verplicht en ondersteuning voor een suffix
- **FormFieldDescription-component**: klaar (HTML/CSS, React), voor hulptekst
- **FormFieldErrorMessage-component**: klaar (HTML/CSS, React), voor foutmeldingen bij validatie
- **FormFieldStatus-component**: klaar (HTML/CSS, React), voor statusmeldingen

### Formuliercomponenten: technische verbeteringen

- **Fluid maat van checkbox en radio**: de maat schaalt mee met de typografie via `calc(var(--dsn-text-font-size-md) * var(--dsn-text-line-height-md))`
- **Iconen van de checkbox**: `check.svg` voor checked, `minus.svg` voor indeterminate
- **Radio bij checked en disabled**: de binnenste cirkel is wit, voor genoeg contrast met de disabled achtergrond
- **Toegankelijke aanraakdoelen**: CheckboxOption en RadioOption gebruiken `padding-block` in plaats van `min-block-size`, om aan WCAG 2.5.5 te voldoen
- **Tokens van de legend opgeschoond**: de legend-tokens van CheckboxGroup en RadioGroup verwijzen naar de tokens van FormFieldLabel (DRY)
- **Tokens voor de ongeldige toestand van formuliervelden**: `form-field.json` gemaakt, met een rode rand links voor ongeldige velden
- **19 token-bestanden voor formuliercomponenten**: design tokens voor alle formuliercomponenten

### Tests

- React-tests Checkbox (7 tests), React-tests Radio (7 tests)
- React-tests CheckboxOption (13 tests), React-tests RadioOption (13 tests)
- React-tests CheckboxGroup (8 tests), React-tests RadioGroup (9 tests)
- React-tests FormField (11 tests), React-tests TextInput (9 tests), React-tests TextArea (9 tests)
- **396 tests** in 24 test suites

---

## Version 3.9.0 (February 9, 2026)

### Uitbreidingen van Button en Link

- **Laadtoestand van Button**: een geanimeerd laadicoon vervangt `iconStart` als `loading` true is, met `loader.svg` uit de iconset
- **CSS voor de laadtoestand van Button**: de spinner via het pseudo-element `::after` is vervangen door een echt `<Icon name="loader">`-element en de keyframe-animatie `dsn-button-spin`
- **Prop external van Link**: de prop of het attribuut `external` zet `target="_blank"`, `rel="noopener noreferrer"` en een zichtbare hint "(opent in nieuw tabblad)"
- **Link external: geen icoon**: volgt het patroon van GOV.UK: geen icoon voor externe links, maar een hint in gewone tekst

### Iconensysteem en kwaliteit van de CSS

- **Meer iconen**: 45 Tabler-iconen (waren er 20); de Icon-stories in Storybook worden nu dynamisch gegenereerd uit `iconMap`
- **Fix in de Icon-stories**: een hardcoded lijst met iconen is vervangen door een dynamische export van `Object.keys(iconMap)`
- **Antipatronen in de CSS opgelost**: `transition: all` vervangen door specifieke eigenschappen in Button en Link
- **Ontdubbeling van focus-visible**: 9 identieke `:focus-visible`-blokken samengevoegd tot één gedeelde regel (button.css van 420 naar 351 regels)
- **Schalen van de laadspinner**: `rem` vervangen door `em`, zodat de spinner meeschaalt met de grootte van de button

### Utilities en toegankelijkheid

- **Hardcoded waarden in utilities opgelost**: de utilities voor gap, font-weight en container gebruiken nu design tokens
- **Utility sr-only**: beschikbaar in de utilities van `@dsn/core`, om inhoud visueel te verbergen en toch toegankelijk te houden voor schermlezers

### Tests

- React-tests Button (25 tests, 2 nieuw), React-tests Link (32 tests, 7 nieuw)
- **317 tests** in 15 test suites

---

## Version 3.8.0 (February 7, 2026)

### Lijstcomponenten

- **UnorderedList-component**: klaar (HTML/CSS, React, Web Component), met bullets in de accentkleur
- **OrderedList-component**: klaar (HTML/CSS, React, Web Component), met ondersteuning voor de prop `start`
- **Tokens van UnorderedList**: `unordered-list.json` met font-family, font-weight, color, font-size, line-height, padding, margin, gap, marker-color
- **Tokens van OrderedList**: `ordered-list.json` met font-family, font-weight, color, font-size, line-height, padding, margin, gap, marker-color
- **Stories ListCombinations**: gemengde lijsten met de componenten Heading, Paragraph en Link

### Storybook-documentatie herzien

- **Storybook-documentatie herzien**: alle docs van componenten in het Nederlands herschreven, met een consistente opbouw
- **Opbouw van de docs-pagina**: Doel, Voorbeeld (live story + Controls), Use when, Don't use when, Best practices, Design tokens
- **MDX-bestanden bijgewerkt**: `ArgsTable` (verouderd) vervangen door `Controls` uit `@storybook/blocks`
- **Patroon met gesplitste import**: de Markdown wordt gesplitst op de marker `<!-- VOORBEELD -->`; de intro staat vóór het live voorbeeld, de rest erna
- **Volgorde in de zijbalk opgelost**: plugin `storybook-multilevel-sort` geïnstalleerd; de docs staan nu per component bovenaan
- **main.ts van Storybook**: `configureSort()` met `typeOrder: ['docs', 'story']`, zodat de docs vooraan staan

### Tests

- React-tests UnorderedList (7 tests), Web Component-tests UnorderedList (7 tests)
- React-tests OrderedList (8 tests), Web Component-tests OrderedList (11 tests)
- **308 tests** in 15 test suites

---

## Version 3.7.0 (February 6, 2026)

### Link-component

- **Link-component**: klaar (HTML/CSS, React, Web Component), met ondersteuning voor iconen en 3 maatvarianten
- **Maatvarianten van Link**: `small`, `default`, `large`, met per maat tokens voor font-size, gap en icon-size
- **Gedrag van Link binnen tekst**: zonder expliciete maat erft de link het font van de ouder (`font: inherit`), zodat hij naadloos in een alinea past
- **Tokens van Link**: `link.json` met color, text-decoration, gap, icon-size, de toestanden hover/active/disabled en de maatvarianten
- **Storybook-stories van Link**: Default, WithIconStart, WithIconEnd, WithBothIcons, Disabled, CurrentPage, InlineWithText, Sizes, SizesWithIcons, InlineWithParagraphVariants

### Verbeteringen aan iconen en focus

- **Schaal van icoongroottes bijgewerkt**: gelijk voor Button en Link: small → `icon.size.sm`, default → `icon.size.md`, large → `icon.size.lg`
- **Dubbele outline als focusindicator**: een `box-shadow` toegevoegd als inverse outline achter de hoofdoutline, zodat de focus op elke achtergrond zichtbaar is
- **Token voor de inverse focus-outline**: `dsn.focus.inverse.outline-color` toegevoegd voor de tweede outline via box-shadow

### Wireframe-thema

- **Wireframe-thema herzien**: font Comic Sans, puur zwart-witte neutrale kleuren, alle kleurschalen verwijzen naar neutral, gele (#ffdd00) achtergrond bij focus
- **min-block-size van de kleine Button**: van het pointer-target-token naar een hardcoded `2.5rem`
- **text-underline-offset van Link**: op `4px` gezet, voor betere leesbaarheid

### Tests

- React-tests Link (25 tests), Web Component-tests Link (38 tests)
- **275 tests** in 11 test suites

---

## Version 3.6.0 (February 5, 2026)

### Van thema wisselen tijdens het gebruik

- **Van thema wisselen in Storybook**: volledige ondersteuning voor het wisselen van thema, modus en density, op zowel de stories als de docs-pagina's
- **CSS dynamisch laden**: tokens worden tijdens het gebruik geladen via fetch(), niet statisch gebundeld
- **Fix in de CSS-cascade**: de dynamische tokens gebruiken de selector `:root:root` voor een hogere specificiteit
- **MutationObserver**: houdt de stijlen van de dynamische tokens aan het eind van `<head>`, zodat ze in de cascade voorgaan
- **Web Components registreren**: geen bijwerkingen meer door automatisch registreren; de helper `defineAllComponents()` toegevoegd
- **Verbeteringen aan TokenTable**: de live berekende CSS-waarden worden goed bijgewerkt als het thema verandert
- **preview-head.html van Storybook**: nieuw bestand dat de tokens op het niveau van het iframe laadt
- **Ongeldige verwijzing naar een icoon opgelost**: `external-link` vervangen door `arrow-right` in de Button-stories

---

## Version 3.5.0 (February 5, 2026)

### Token-architectuur met drie assen

- **Token-architectuur met drie assen**: configuratiemodel thema × modus × projecttype
- **As thema**: de thema's `start` (standaard) en `wireframe`, die elk ALLE tokens definiëren
- **As modus**: de modi `light` en `dark`, die ALLEEN de kleur-tokens raken
- **As projecttype**: typografie `default` (fluid clamp) en `information-dense` (vast)
- Nieuwe mappenstructuur: `themes/{name}/base.json`, `colors-light.json`, `colors-dark.json`
- Nieuwe mappenstructuur: `project-types/{name}/typography.json`
- 8 volledige configuraties gegenereerd (2 thema's × 2 modi × 2 projecttypes)
- Dynamisch buildsysteem met een configuratiematrix
- Toolbar-knoppen in Storybook om van thema, modus en density te wisselen
- Het component TokenTable toont de live berekende CSS-waarden
- Aliassen voor achterwaartse compatibiliteit behouden (`variables.css` → `start-light-default.css`)
- Wireframe-thema: systeemfonts, grijstinten, minimale afronding
- De oude map core/ en themes/light.json en themes/dark.json verwijderd

---

## Version 3.4.0 (January 30, 2026)

### Iconen in Button

- De props `iconStart` en `iconEnd` van Button (React): beide kunnen tegelijk worden gebruikt
- Named slots `icon-start` en `icon-end` in de Button-Web Component
- Icon-size-tokens per maat van de button (bijgewerkt in v3.7.0: small → `dsn.icon.size.sm`, default → `dsn.icon.size.md`, large → `dsn.icon.size.lg`)
- Icon-only-padding-tokens per maat van de button: vervangen de hardcoded `--dsn-space-inline-*`
- CSS voor de icoongrootte binnen een button (`.dsn-button--size-* > .dsn-icon`)
- Nieuwe Storybook-stories: WithIconStart, WithIconEnd, WithIconStartAndEnd, IconSizes
- React-tests Button (23 tests, 4 nieuw)
- Web Component-tests Button (53 tests, 3 nieuw)

---

## Version 3.3.0 (January 29, 2026)

### Heading-component

- Heading-component met 6 weergaven: heading-1 tot en met heading-6
- Losse props `level` (semantisch h1–h6) en `appearance` (visuele stijl)
- Component-tokens van Heading met een volledige set per niveau (font-family, font-weight, color, font-size, line-height, margin-block-end)
- Token-namespace `dsn.heading.level-{1-6}.*`: voorkomt een botsing met de core-tokens `dsn.heading.*`
- Elk niveau verwijst naar de semantische heading-tokens (`dsn.heading.font-family`, `dsn.heading.font-weight`, `dsn.heading.color`), maar is los te overschrijven
- De font-size-schaal is één niveau omlaag geschoven: heading-1 = 3xl, heading-2 = 2xl, ... heading-6 = sm
- HTML/CSS-component Heading (`@dsn/components-html`)
- React-component Heading met forwardRef (`@dsn/components-react`)
- Web Component Heading (`<dsn-heading>`) met Shadow DOM en dynamisch wisselend element
- React-tests Heading (13 tests)
- Web Component-tests Heading (24 tests)
- Storybook-stories Heading (Default, Heading1, Heading2, Heading3, AppearanceOverride, AllLevels)

---

## Version 3.2.0 (January 29, 2026)

### Tokens van Paragraph herzien

- De token-architectuur van Paragraph herzien naar een patroon met basis en varianten
- Gedeelde eigenschappen (font-family, font-weight, color, max-inline-size) op de basisklasse `.dsn-paragraph`
- De modifiers van de varianten definiëren alleen de verschillen (font-size, line-height, margin-block-end)
- Het font IBM Plex Sans wordt geladen via een import van Google Fonts in reset.css
- De font-family van de body verwijst nu naar `var(--dsn-text-font-family-default)`, met een systeemfont als fallback

---

## Version 3.1.0 (January 29, 2026)

### Paragraph-component

- Paragraph-component met 3 varianten: default, lead, small-print
- Component-tokens van Paragraph (font-size, line-height, font-weight, color, margin, max-inline-size)
- HTML/CSS-component Paragraph (`@dsn/components-html`)
- React-component Paragraph (`@dsn/components-react`)
- Web Component Paragraph (`<dsn-paragraph>`) met Shadow DOM
- Web Component-tests Paragraph
- React-tests Paragraph
- Storybook-stories Paragraph (Default, Lead, SmallPrint, AllVariants)

---

## Version 3.0.0 (January 29, 2026)

### Storybook en documentatie

- Knop voor de donkere modus in Storybook via `@storybook/addon-themes`
- Eigen Style Dictionary-format `css/variables-scoped` voor donkere CSS onder een class
- Referentiepagina voor design tokens (Foundations/Design Tokens) met visuele previews
- `@storybook/addon-a11y` om in elke story de toegankelijkheid te testen
- De achtergrondkleur van stories volgt het thema via `dsn.color.neutral.bg-document`
- Hulpcomponent TokenTable voor de documentatie van tokens

---

## Version 2.9.0 (January 29, 2026)

### Iconensysteem

- Fluid icoongroottes: `calc(font-size × line-height)` met verwijzingen naar CSS-variabelen
- Web Component Icon (`<dsn-icon>`) met Shadow DOM en inline SVG
- HTML/CSS-component Icon toegevoegd aan `@dsn/components-html`
- Gedeelde CSS voor iconen: `components-html/src/icon/icon.css` als enige bron van waarheid
- Registry met icoonpaden voor de Web Components, automatisch gegenereerd uit de SVG-bestanden
- `build-css.js` uitgebreid om de stijlen en padgegevens van de iconen te genereren
- Web Component-tests Icon (48 tests voor alle iconen, maten en toegankelijkheid)
- Storybook: stories met Button + Icon (With icon, Icon only)
- De build van `@dsn/components-html` neemt nu de CSS van de iconen mee
- SVG-assets meegeleverd in het gepubliceerde package `@dsn/components-html`

---

## Version 2.8.0 (January 29, 2026)

### Ontwikkelinfrastructuur

- TypeScript-controle in alle packages (`pnpm type-check`)
- CI-workflow uitgebreid met een stap voor de type-check
- Moderne `exports`-velden in alle package.json-bestanden
- Pre-commit hooks met Husky + lint-staged (ESLint + Prettier)
- Web Component-tests voor DsnButton (50 tests)
- ESLint negeert automatisch gegenereerde bestanden (`*.generated.*`)
- Watch-modus van de design tokens opgelost (`node --watch-path`)
- Betere foutafhandeling in het script dat iconen genereert
- De TypeScript-declaraties van de design tokens exporteren nu getypeerde constanten (520+)
- READMEs toegevoegd voor alle packages
- tsconfig.json voor Storybook gemaakt
- tsconfig.json van components-web herzien, zodat hij de root uitbreidt
- `.gitignore` bijgewerkt voor gegenereerde bestanden

---

## Version 2.7.0 (January 28, 2026)

### Tokens voor formuliercontrols

- Tokens voor formuliercontrols toegevoegd voor de componenten input, select, textarea, checkbox en radio
- Tokens verdeeld over core-bestanden (geen kleur) en themabestanden (kleur)
- Core-tokens: borders.json, spacing.json, typography.json, sizing.json
- Thema-tokens: light.json, dark.json (alleen kleur-tokens)
- Token voor de kleur van koppen toegevoegd aan de thema's
- Alle toestanden van formuliercontrols gedekt: default, hover, focus, active, disabled, invalid, read-only

---

## Version 2.6.0 (January 28, 2026)

### Basis voor Web Components

- React-component Button gecontroleerd: gebruikt al de juiste classnamen
- Web-component Button gemaakt (custom element `<dsn-button>`)
- Package voor Web Components (@dsn/components-web) opgezet met TypeScript
- Demopagina voor de Web-component Button gemaakt
- Consistente API voor de implementaties in HTML, React en Web Components

---

## Version 2.5.0 (January 28, 2026)

### Token-architectuur van componenten

- Token-architectuur van componenten volledig uitgewerkt en gedocumenteerd
- Component-tokens van Button gemaakt (90+ tokens)
- CSS van Button herzien zodat die component-tokens gebruikt
- Build-pipeline voor lichte en donkere thema's werkt
- Colors.json toegevoegd voor universele kleur-tokens (transparent)
- Mobile-first CSS-werkwijze gedocumenteerd
- Betere indeling van de token-bestanden (mappen core/ en components/)

---

## Version 2.4.0 (January 27, 2026)

### Standaarden voor componenten

- Workflow voor component-tokens gedocumenteerd en vastgelegd
- Naamgeving van componentvarianten vastgesteld (strong, default, subtle + sentimenten)
- Naamgeving van maten vastgesteld (small, default, large)
- Aanpak met expliciete CSS-classes gedocumenteerd

---

## Version 2.3.0 (January 22, 2026)

### Basis klaar

- Fase 1-5 KLAAR: repository, tokens, core, en de componenten Icon en Button
- 376 semantische tokens worden goed gegenereerd
- Build-pipeline gecontroleerd en werkend

---

**Gemaakt door Jeffrey Lauwers**
