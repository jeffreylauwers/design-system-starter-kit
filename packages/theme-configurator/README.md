# Theme Configurator

Interactieve Thema Configurator voor het Design System Starter Kit. Het voorbeeld met echte componenten vult de pagina; in het zijpaneel Configureren stel je het thema in, in het zijpaneel Weergave kies je hoe het voorbeeld getoond wordt. Je stelt de kleuren in (een volledig semantisch kleurenpalet op basis van één basiskleur per kleurgroep), de typografie, de ruimte, de vorm, de schaduw, de focus, de beweging en het klikdoel (epic #520).

De configurator is zelf gebouwd met de componenten van de starter kit, in Start dark en information-dense. Alleen het voorbeeld toont het thema dat je instelt, in zijn eigen dichtheid.

## Indeling

- **PageHeader** (de HTML/CSS-laag van `dsn-page-header`): links de knop Configureren, in het midden de titel, rechts de knop Weergave. Onder `lg` staat de titel op twee regels, met "Configurator" in tekstgrootte md. De configurator opent met alleen het voorbeeld van de scène Kitchen Sink.
- **Configureren** (Drawer van links, niet-modaal): een menu met Kleur, Typografie, Ruimte, Vorm, Schaduw en Interactie, daaronder een ActionGroup met Exporteren, Importeren, Delen en "Zet terug naar Start-thema", en als LinkButton "Over de Thema Configurator". Tussen die drie secties zit dezelfde ruimte als in de Drawer van de PageHeader (`5xl`). Elk item behalve de reset opent een detailpagina in dezelfde Drawer, met de knop Terug in de header. Een detailpagina kan zelf weer een menu met pagina's hebben:
  - Kleur: Algemeen, een pagina per kleurgroep, de knop "Kleurgroep toevoegen", en de uitleg over vastzetten, bijsturen en de kleurafleiding
  - Typografie: Lettertypen, Lettergroottes, Regelhoogte en Viewport
  - Ruimte: de schaal, met een pagina per concept (Block, Inline, Text, Column, Row)
  - Interactie: Focus, Beweging en Klikdoel
  - Vorm en Schaduw zijn elk één pagina

  "Over de Thema Configurator" gaat over de hele configurator, uitgeschreven. Dieper schuift de pagina in vanaf rechts, terug vanaf links; bij verminderde beweging zonder animatie. De focus gaat naar de titel van de detailpagina en na Terug naar de knop die hem opende.

- **Weergave** (Drawer van rechts, niet-modaal): scène, modus, viewport en dichtheid van het voorbeeld.
- Vanaf `lg` (64em) staan beide zijpanelen naast het voorbeeld, dat ervoor opzij schuift. Daaronder staat er één tegelijk open, over het voorbeeld heen.
- Keuzes uit een paar opties zijn radiobuttons (`RadioChoice`: FormFieldset, RadioGroup en RadioOption).

## Features

- **Begint bij Start:** de basiskleuren en verwijzingen uit `packages/design-tokens/src/tokens/themes/start/theme.config.json`
- **10 kleurgroepen van Start** (neutral, accent-1–3, action-1–2, info, positive, negative, warning); een groep kan naar een andere verwijzen, zoals accent-2 naar accent-1
- **Huisstijlkleur vastzetten** op `color-default`, `border-default` en `inverse-bg-default`: exact in light mode, als één lichtere versie in dark mode. Per rol staan de gehaalde ratio, de eis en de APCA-waarde erbij; haalt de kleur een eis niet, dan stelt de configurator de dichtstbijzijnde kleur voor die wel voldoet
- **Schakeringen bijsturen** per groep: lichtheid (met gekoppelde lichtheid uit), chroma en tintverschuiving, met een grafiek per kanaal
- **Verwijzen**: een groep volgt een andere groep in zijn geheel, ook de inverse; de export schrijft verwijzingen
- **OKLCH-gebaseerde kleurafleiding** over drie tracks: backgrounds, borders, tekst/iconen
- **WCAG 2.x contrast enforcement**: L wordt automatisch bijgesteld als een contrasteis niet gehaald wordt
- **Inverse-sectie** voor emphasis-blokken en primaire knoppen
- **Live voorbeeld** met de templates uit Storybook als scènes, in deze volgorde: de Kitchen Sink, de homepages, de detailpagina's en de pagina's van de formulierflow. Het voorbeeld rendert de stories zelf, dus een wijziging in een template staat meteen ook in de configurator. Te zien in light of dark, op 360, 768 of 1280 pixels breed of passend, en in de dichtheid standaard of compact
- **Light/dark**: in het voorbeeld; het palet in het paneel volgt mee
- **Intensiteit**: schaalt de chroma-curve op of af voor alle groepen tegelijk, met een schuifregelaar
- **HEX / OKLCH weergave toggle**
- **Een swatch activeren kopieert de kleurwaarde**; een live region meldt het
- **Eigen kleurgroepen**: toevoegen, hernoemen, verwijderen (de groepen van Start blijven staan)
- **Sessie bewaard** in localStorage; "Zet terug naar Start-thema" begint opnieuw
- **Lettertypen per rol** (broodtekst, koppen, monospace) uit negentien open-source fonts, gegroepeerd in Sans-serif, Serif en Monospace, met alleen de gewichten die de font heeft; het voorbeeld laadt ze via Fontsource op jsDelivr
- **Lettergroottes**: handmatig (min en max per maat, standaard Start) of modulair (basis en ratio per viewport, met presets), met een tabel in px en een grafiek; regelhoogte per maat, met een hint als broodtekst onder 1,5 komt
- **Viewportbereik** van de fluid schaal; min moet kleiner zijn dan max
- **Ruimte**: basiseenheid, groeifactor en per concept een tabel met vermenigvuldigers, waarden en balkjes
- **Vorm**: radius-presets (Hoekig, Subtiel, Zacht, Rond) en een basisradius waaruit sm en lg volgen, per maat af te wijken; de radius van formuliervelden; lijndiktes thin, medium en thick
- **Schaduw**: intensiteit (0 is geen schaduw), afstand, vervaging en een tint uit een kleurgroep, voor sm, md en lg tegelijk; dark mode krijgt vanzelf een sterkere schaduw
- **Focus**: achtergrond, tekst, outline en inverse ring per modus, met de contrastparen erbij (tekst 4,5:1, outline en ring 3:1); stijl, dikte (minimaal 2px) en afstand van de outline
- **Beweging**: vier duren en vier easings (presets of een eigen `cubic-bezier()`), met een voorbeeld dat stilstaat bij verminderde beweging
- **Klikdoel**: minimaal 48px (3rem), alleen groter
- **Exporteren als zip** voor de starter kit: `theme.config.json`, `base.json`, `colors-light.json` en `colors-dark.json` op het sjabloon van Start, in de map `start/` (het thema vervangt Start) of in een eigen map (het thema komt ernaast), met een README met de stappen
- **Exporteren als CSS** voor een project dat de packages van npm gebruikt: light en dark onder `dsn-theme-{naam}`, met alle tokens die de build per thema schrijft
- **Delen**: het thema staat in de link (`#thema=…`); **inlezen**: een `theme.config.json` weer openen
- Bij andere fonts noemen de README, de CSS en het paneel de Fontsource-packages en imports

De rekenlogica (kleurgroepen, contrastregels, fontlijst, typografie, ruimte, fluid-schaal) staat in [`@dsn-starter-kit/theme-engine`](../theme-engine). Daar komen ook de Start-kleuren vandaan.

## Live

De tool is beschikbaar op:
**https://jeffreylauwers.github.io/design-system-starter-kit/theme-configurator/**

## Lokaal ontwikkelen

```bash
pnpm --filter @dsn-starter-kit/theme-configurator dev
```

De tool is beschikbaar op `http://localhost:5173`. De configurator gebruikt de gebouwde `dist` van `design-tokens`, `core` en `components-react`: draai eerst `pnpm build`, en opnieuw na een wijziging in die packages.

## Thema integreren

**In de starter kit (fork).** Geef het thema een naam en download de zip.

- _Vervangt Start_ (standaard): de zip heeft de map `start/`. Vervang daarmee de bestanden in `packages/design-tokens/src/tokens/themes/start/` en draai `pnpm build`. Start staat op `:root` en achter de standaardexports, dus het hele design system krijgt het thema. De naam komt als `name` in `theme.config.json` en staat zo in de themakeuze van Storybook.
- _Komt naast Start_: de zip heeft een map met de naam van het thema (`Gemeente Utrecht` wordt `gemeente-utrecht`). Zet die naast `start/` en draai `pnpm build`; de build vindt de map zelf (#523). De naam moet een geldige mapnaam opleveren, mag geen bestaand thema zijn en houdt het op 22 tekens, omdat Figma mode-namen boven 40 tekens weigert. In Figma passen drie thema's (DR-2026-14); de configurator zegt dat erbij.

Een eigen groep krijgt geen `$description`; vul die aan in de JSON.

**Via npm.** Download `{naam}.css` en importeer hem na `@dsn-starter-kit/design-tokens/css`. Zet `dsn-theme-{naam}` op `<body>` of een container, met `dsn-mode-dark` voor dark mode. Het bestand bevat precies wat de build in `css/scoped/{naam}-light.css` en `-dark.css` zou schrijven als het thema een map naast de thema's van de starter kit was: elke token die tussen de thema's verschilt plus alles wat ernaar verwijst, componenttokens inbegrepen (DR-2026-18), met een regel per dichtheid bij een eigen schaal. Daarbij de light-kleuren in een Hero met een afbeelding, en een `prefers-reduced-motion`-blok als het thema eigen duren heeft. De kop noemt de versie van `design-tokens` en de link naar de configurator: tokens die een latere versie toevoegt, houden de waarde van Start.

**Delen en inlezen.** De link in de adresbalk bevat de hele config, gecomprimeerd (deflate, base64url; een paar honderd tekens). Bij het openen gaat de link voor de bewaarde sessie. Een `theme.config.json` inlezen, uit de zip of uit een themamap, vervangt het thema; een bestand zonder de kleurgroepen van Start of met fouten meldt wat er mis is.

### Instellingen buiten de kleurgroepen in de export

- `theme.config.json` krijgt `typography`, `viewport`, `space`, `shape`, `shadow`, `focus`, `motion` en `pointerTarget` alleen als ze van Start afwijken. Een instelling die je terugzet op de waarde van Start verdwijnt weer uit de config.
- `base.json` is Start's bestand met die instellingen erin: alleen `$value` verandert. Bij een handmatige schaal staat max als `calc(min * factor)` waar dat precies kan, zoals Start; met de instellingen van Start is het bestand gelijk aan dat van Start.
- Schaduw- en focuskleuren staan in `colors-light.json` en `colors-dark.json`, de rest in `base.json`. Elke schaduw houdt de drie lagen van Start (direct, ambient, highlight), zodat `shadow.js` en de Figma effect styles hem lezen (DR-2026-15); de geometrie is in light en dark gelijk.
- De build leest deze sleutels niet uit `theme.config.json`: de waarden staan in de JSON. `tests/theme-colors.test.ts` controleert dat die twee gelijk lopen.
- **Fonts:** `@dsn-starter-kit/core` laadt Fira Sans (400, 700) en Fira Mono (400). Voor andere fonts of gewichten noemt de export de packages (`pnpm add @fontsource/inter`) en de imports per gewicht (`import '@fontsource/inter/400.css'`). Cursief laat de configurator, net als Start, aan de browser; importeer `{gewicht}-italic.css` als je echte cursieven wilt.
- **Na een kleurwijziging:** haalt een focuskleur zijn contrast niet meer (bijvoorbeeld door een andere neutrale groep), of verdwijnt de groep van de schaduwtint, dan zet de configurator dat deel terug op Start en meldt het (`sanitizeSettings`).
- **Verminderde beweging:** het voorbeeld zet na een gewijzigde duur het `prefers-reduced-motion`-blok van de build opnieuw, anders zou de override het winnen.
- **Eigen schaal:** een thema met eigen lettergroottes, ruimte of viewport bouwt ook naast Wireframe, dat de schaal van Start houdt. Een fluid token verschilt dan per thema én per dichtheid, en de themabestanden in `css/scoped/` krijgen er een regel per dichtheid voor (DR-2026-18, regel 4).

## Opbouw

| Map of bestand            | Wat                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/App.tsx`             | De layout: de PageHeader, het voorbeeld en de twee zijpanelen; vanaf `lg` (64em) schuift het voorbeeld opzij voor een open zijpaneel, daaronder staat er één tegelijk open                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/main.tsx`            | Laadt Start dark en de dichtheid information-dense voor de configurator zelf, en de CSS van core en componenten                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `src/ConfigureDrawer.tsx` | Het zijpaneel Configureren: het menu, de stapel detailpagina's, de animatie en de focus bij het navigeren. `src/navigation.tsx` heeft de pagina-ids, `useNavigation` en `PageMenu` (een Menu met MenuButtons naar een pagina)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/panel/`              | Het instelpaneel: kleurgroepen, typografie (`TypographyPanel`, `ScaleChart`), ruimte (`SpacePanel`), vorm (`ShapePanel`), schaduw (`ShadowPanel`), focus, beweging en klikdoel (`InteractionPanel`), `NumberField`, `RadioChoice`, exporteren, importeren, delen en uitleg                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `src/preview/`            | Het voorbeeld: de iframe (`PreviewFrame`), de instellingen in Weergave (`PreviewSettings`), de scènes (`templateScenes.ts`: de templates uit Storybook, elk geladen als hij gekozen wordt) en `usePreviewDocument` (tokens, overrides en fonts van een frame)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `src/candidates/`         | Kandidaat-componenten (ColorSwatch): definitieve `dsn-`-namen, beide lagen, nog geen systeemcomponent. Zie [het overzicht](src/candidates/README.md)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `src/model/`              | `start.ts`: het thema Start uit `design-tokens`, met de project types per dichtheid en de typografie en ruimte van `base.json`. `theme.ts`: `resolveTheme(config, mode, density)` en `changedTokens` (alle semantische tokens, of alleen wat afwijkt van Start), `baseSettings`, `withoutStartSettings` en `exportTheme(config)`. `export.ts`: de naam als mapnaam (`themeId`, `themeIdProblem`), de zip met README (`themeZip`) en de CSS-export (`themeCss`, met `fullTokens` en `scopedFiles` uit de theme-engine). `config.ts`: een config van buiten controleren, inlezen (`parseThemeConfig`) en in de link zetten (`hashFor`, `configFromHash`). `fonts.ts`: welke Fontsource-bestanden het voorbeeld laadt en de export noemt. `storage.ts`: de sessie |

### Waarom het voorbeeld een iframe is

Het voorbeeld rendert met React via een portal in een iframe met een eigen document. Daardoor:

- **Eigen `:root`:** de iframe laadt de volledige Start-configuratie voor de gekozen modus en dichtheid (`start-{mode}-{density}.css`), met daarna de afwijkingen uit `changedTokens`. Componenttokens zijn `var()`-verwijzingen naar semantische tokens, dus de componenten volgen vanzelf.
- **Eigen viewport:** de media queries van de componenten reageren op de breedte van de iframe. Een viewport breder dan de beschikbare ruimte wordt verkleind getoond.
- **Eigen fonts:** fonts die core niet laadt komen als `<link>` naar Fontsource op jsDelivr in de head van de iframe; het paneel houdt Fira Sans.
- **Niets lekt:** de configurator zelf blijft Start dark. `App.test.tsx` bewijst dat een wijziging alleen de iframe raakt.

De configurator zelf wisselt nooit van thema of mode, dus hij laadt gewoon de volledige dark-configuratie (`design-tokens/css/dark`) op `:root`. De dichtheid komt van `css/scoped/density-information-dense` met de klasse `dsn-density-dense` op de app. Ook het voorbeeld heeft met zijn eigen document geen klassen nodig: het laadt per modus en dichtheid de volledige configuratie.

### Tests

`src/model/theme.test.ts` controleert dat `resolveTheme` met de Start-config dezelfde waarden geeft als `dist/css/start-*-{default,information-dense}.css`, en dat de export dan byte voor byte gelijk is aan de bestanden van Start. `export-build.test.ts` bouwt de export met de Style Dictionary-config van `design-tokens`, ook met eigen fonts, schaal, viewport en ruimte, en controleert dat het voorbeeld precies de `clamp()` toont die de build schrijft, in beide dichtheden. `export.test.ts` controleert dat de zip met "vervangt Start" en de standaardinstellingen precies de bestanden van Start bevat, dat `fullTokens` voor elk thema in de repo alle tokens geeft die de build schrijft (componenttokens inbegrepen), en dat de CSS-export met de standaardinstellingen dezelfde tokens en waarden heeft als `dist/css/scoped/start-light.css`, `start-dark.css` en `start-light-hero-image.css`. `export-build.test.ts` bouwt een thema met eigen schaal als map naast de thema's van de repo, laat de build de scoped bestanden schrijven en vergelijkt die regel voor regel met de CSS-export. `config.test.ts` dekt de link en het inlezen. `App.test.tsx` controleert de layout, de zijpanelen (ook één tegelijk op een klein scherm), het navigeren naar een detailpagina en terug met de focus (ook drie niveaus diep, en na hernoemen en verwijderen van een kleurgroep), de landmarks, dat een wijziging alleen het voorbeeld raakt, de pagina's Typografie, Ruimte, Vorm, Schaduw en Interactie, en de export: de naamcontrole, de link en het inlezen. Elke kandidaat heeft eigen tests.

## Build

```bash
pnpm --filter @dsn-starter-kit/theme-configurator build
```

De output staat in `dist/` en wordt door de deploy-workflow meegenomen als `/theme-configurator/` op GitHub Pages. Op `/color-palette-generator/` zet hij `redirect/color-palette-generator.html`, die doorstuurt naar het nieuwe adres.

## Token-structuur

De configurator volgt exact dezelfde token-structuur als het bestaande `start`-thema:

```
dsn.color.[groep].[stap]        # bijv. dsn.color.accent-1.bg-default
dsn.color.[groep]-inverse.[stap] # bijv. dsn.color.accent-1-inverse.bg-default
```

Per kleurgroep zijn er 15 tokens (6 backgrounds + 4 borders + 5 colors) + 15 inverse tokens = 30 tokens per groep.
