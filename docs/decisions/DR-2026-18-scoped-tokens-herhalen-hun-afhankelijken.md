# DR-2026-18: Scoped token-bestanden herhalen elke token die van hun as afhangt

**ID:** DR-2026-18
**Datum:** November 2026
**Status:** Accepted
**Herzien:** November 2026, regel 4: een declaratie die op beide assen verschilt (zie [Herziening](#herziening-een-thema-met-een-eigen-fluid-schaal))
**Auteurs:** Jeffrey Lauwers

---

## Context

Er zijn twee manieren om een ander thema, een andere mode of een andere dichtheid te kiezen:

1. **Build-time:** één volledige config op `:root`, bijvoorbeeld `css/dark` (Start dark).
2. **Runtime met klassen:** `css` (Start light op `:root`) plus de bestanden uit `css/scoped/`, met `dsn-theme-{start|wireframe}`, `dsn-mode-dark` en `dsn-density-dense` op een container. Dit is de route uit `docs/00-getting-started.md`.

De tweede route werkte alleen voor de primitieven. Een custom property wordt opgelost op het element waar hij gedeclareerd staat. Een componenttoken als

```css
:root {
  --dsn-button-default-color: var(--dsn-color-action-1-color-default);
}
```

krijgt op `:root` de light-waarde. Een container met `dsn-theme-start dsn-mode-dark` erft die als kant-en-klare kleur. Het scoped bestand overschrijft `--dsn-color-action-1-color-default` wel, maar niets rekent de componenttoken opnieuw uit. Het gevolg: donkere knoptekst op een donkere achtergrond.

Het scoped bestand voor dark bevatte alleen de 337 tokens uit `colors-dark.json`. De dichtheidsbestanden bevatten alleen de font-size- en space-maten. De themabestanden bevatten alleen kleuren, dus `dsn-theme-wireframe` veranderde geen lettertype, radius of lijndikte. Een aparte config voor de thema-basis bestond wel, maar werd nooit gebouwd.

Gemeten in Chromium met `tests/scoped-tokens.test.ts`, die per scenario elke custom property vergelijkt met de volledige config van dezelfde combinatie:

| Scenario               | Afwijkende tokens | Zichtbaar                                          |
| ---------------------- | ----------------- | -------------------------------------------------- |
| Start dark             | 324 van 1485      | knoptekst `oklch(0.4 …)` in plaats van `0.72`      |
| Wireframe light        | 571 van 1484      | lettertype, radii en lijnen blijven Start          |
| dense                  | 272 van 1485      | koppen, marges en paddings blijven fluid           |
| Wireframe dark + dense | 796 van 1484      | alle drie de problemen tegelijk                    |
| default binnen dense   | 51 van 1485       | `dsn-density-default` bestond niet, alleen `:root` |

Binnen de monorepo viel dit niet op. Storybook laadt de volledige config van de gekozen combinatie op `:root:root`, en gebruikt de scoped bestanden niet.

---

## Opties overwogen

### Optie 1: Componenttokens op het component declareren in plaats van op `:root`

`.dsn-button { --dsn-button-default-color: var(--dsn-color-action-1-color-default); }`. Dan lost elke knop zijn token zelf op, onder elke scope.

**Voordeel:** Werkt voor elke scope zonder dat de build iets hoeft te weten.
**Nadeel:** Breekt het overschrijven van componenttokens op `:root`, en dat is juist hoe een project een component aanpast: de declaratie op het component wint altijd. Daarnaast verandert de token-output van elk component.

### Optie 2: De volledige config onder elke klasse herhalen

Elk scoped bestand is de complete config van zijn combinatie, onder de klasse in plaats van `:root`.

**Voordeel:** Eenvoudig, en per bestand gegarandeerd compleet.
**Nadeel:** De assen overschrijven elkaar. Het dark-bestand zet dan ook alle space-maten terug naar default, dus `dsn-theme-start dsn-mode-dark dsn-density-dense` op één element is niet meer dense (de dark-selector is specifieker). Per bestand 215 kB in plaats van een fractie daarvan.

### Optie 3: Per as de tokens die verschillen, plus alles wat ernaar verwijst (gekozen)

De build vergelijkt de volledige configs. Wat op een as verschilt, en elke token die daar rechtstreeks of via andere tokens met `var()` naar verwijst, komt in het scoped bestand van die as. De declaraties komen letterlijk uit de volledige config.

**Voordeel:** De klassenroute geeft exact dezelfde waarden als de volledige config, en de assen blijven los combineerbaar. Een nieuw componenttoken komt vanzelf mee.
**Nadeel:** Grotere bestanden (zie consequenties). Een token waarvan de declaratie op beide assen verschilt vraagt extra regels (zie regel 4).

---

## Beslissing

**Elk scoped bestand herhaalt de tokens die op zijn as verschillen en alle tokens die daarvan afhangen, met de declaratie uit de volledige config.** De logica staat in `packages/theme-engine/src/scoped.ts` (tot #528 in `packages/design-tokens/src/config/scoped.js`, dat de declaraties nu inleest en de bestanden schrijft) en draait na de volledige configs. De CSS-export van de theme configurator gebruikt dezelfde regels.

Vijf regels die hieruit volgen:

1. **De vier thema x mode-bestanden bevatten dezelfde set tokens** (nu 906), ook tokens die in hun eigen combinatie toevallig gelijk zijn aan `:root`. Zo zet elke container alles terug wat een andere container veranderde, hoe ze ook genest zijn.
2. **De declaratie komt uit `dist/css/{thema}-{mode}-{density}.css`, niet opnieuw uit Style Dictionary.** Dan is de verwijzingsvorm (`var()` of een uitgerekende `clamp()`) dezelfde als op `:root`, en kan de klassenroute niet stil afwijken van de build-time route.
3. **Een declaratie die per waarde van de andere as verschilt, krijgt specificiteit 0.** Dat zijn er nu twee: `--dsn-form-control-padding-block-start` en `-end` wijzen in Start naar `space-block-md` en in Wireframe naar `space-block-lg`, net als in Figma (zie [DR-2026-14](DR-2026-14-density-collection-draagt-de-theme-as.md)). In het dichtheidsbestand staan ze onder `:where(.dsn-density-dense)` met de declaratie van `:root`, zodat de themaklasse op hetzelfde element wint, plus een regel `:where(.dsn-theme-wireframe) :where(.dsn-density-dense)` voor een dichtheidsklasse binnen een Wireframe-container. Zo maakt de importvolgorde niet uit.
4. **Op één element wint het themabestand.** Verschilt een declaratie in een themabestand per dichtheid, dan krijgt hij daar een regel per dichtheid, met de specificiteit van de themaklasse. Zo kan een declaratie ook op beide assen tegelijk verschillen, zoals bij een thema met een eigen fluid schaal. Zie de [herziening](#herziening-een-thema-met-een-eigen-fluid-schaal). Oorspronkelijk stopte de build in dat geval.
5. **`density-default` krijgt de klasse `.dsn-density-default` naast `:root`.** De documentatie noemde die klasse al, maar hij bestond niet, waardoor je binnen een dense container niet terug kon naar default.

---

## Consequenties

- **Groter:** een themabestand gaat van 25 kB naar 68 kB (gzip 2,3 naar 6,1 kB), een dichtheidsbestand van 4 kB naar 23 kB (gzip 0,6 naar 2,7 kB). De volledige config is 216 kB (gzip 20,7 kB).
- **Drie tokens vallen weg uit de themabestanden:** `--dsn-color-transparent`, `--dsn-focus-background-color` en `--dsn-form-control-read-only-border-color` zijn in alle vier de combinaties gelijk en hoeven niet gescoopt te worden.
- **De output op `:root` is ongewijzigd.** Alleen `dist/css/scoped/{thema}-{mode}.css`, `density-*.css` en de alias `variables-dark-scoped.css` veranderen. De hero-image-bestanden blijven zoals ze waren.
- **Een browsertest bewaakt het:** `tests/scoped-tokens.test.ts` draait in Chromium (Playwright) en vergelijkt veertien scenario's, in twee importvolgordes, met de volledige config van dezelfde combinatie. De CI-job die `pnpm test` draait installeert daarvoor Chromium.
- **Een thema met een eigen fluid schaal bouwt** (sinds de herziening, regel 4). Zie de herziening voor wat dat kost.
- **Bekende grenzen:**
  - Light binnen dark kan niet: `.dsn-mode-dark .dsn-theme-start` geldt voor elke Start-container onder een dark ouder, en er is geen `dsn-mode-light`-selector die dat terugzet. Dat was al zo.
  - Staan er twee verschillende thema's genest boven een dichtheidsklasse op een dieper element, dan volgt de padding van formuliervelden het Wireframe-thema, ook als het binnenste thema Start is. Zet de dichtheidsklasse op hetzelfde element als de themaklasse, of erboven.
  - Andersom, voor een thema met een eigen fluid schaal: staan er boven een themaklasse een dense container, daarin een default container en daarin weer een dense container, dan krijgt het element met de themaklasse de maten van default. Eén container erboven, `dsn-density-default` binnen een dense container, en een dichtheidsklasse op hetzelfde element als de themaklasse kloppen wel.

---

## Herziening: een thema met een eigen fluid schaal

**Datum:** November 2026

### Context

De theme configurator (epic #520) exporteert sinds #526 een `base.json` met eigen lettergroottes, ruimte en viewport. Vervangt zo'n export Start terwijl Wireframe de schaal van Start houdt, dan stopte de build bij de scoped bestanden, met de oorspronkelijke regel 4. Gemeten met een modulaire schaal in Start: 49 tokens, alle lettergroottes van `sm` tot en met `4xl` en alle fluid ruimte.

De oorzaak zit in de vorm van de declaratie. Een fluid maat is in default een uitgerekende `clamp()` met de min- en max-waarden van het thema ([DR-2026-13](DR-2026-13-fluid-schaal-met-min-max-per-maat.md)), en in information-dense een `var()` naar de min-waarde:

| Config                          | `--dsn-text-font-size-md`                            |
| ------------------------------- | ---------------------------------------------------- |
| `start-light-default`           | `clamp(0.9375rem, 0.89063rem + 0.23438vw, 1.125rem)` |
| `wireframe-light-default`       | `clamp(1rem, 0.91667rem + 0.37037vw, 1.25rem)`       |
| `*-information-dense` (allebei) | `var(--dsn-text-font-size-min-md)`                   |

In default verschilt hij per thema, en per thema verschilt hij per dichtheid. Met de oorspronkelijke regels stond hij in beide bestanden met specificiteit 0, en won op één element geen van beide.

### Opties overwogen

**A: Op één element wint het themabestand, met een regel per dichtheid (gekozen).** Het dichtheidsbestand houdt specificiteit 0 voor wat per thema verschilt, zoals bij de padding van formuliervelden (regel 3). Het themabestand krijgt voor wat per dichtheid verschilt een regel per dichtheid, met de specificiteit van de themaklasse.
**Voordeel:** gewone selectors, de declaraties blijven letterlijk uit de volledige config, en de volgorde van de assen is overal dezelfde. **Nadeel:** het themabestand moet zelf zien welke dichtheid er geldt, en een selector kan niet naar de dichtstbijzijnde container kijken (zie de bekende grenzen).

**B: Andersom, het dichtheidsbestand wint.** Dan moet het dichtheidsbestand per combinatie van thema en mode een regel hebben, ook voor geneste thema's en voor dark via een ouder.
**Nadeel:** vier combinaties in plaats van twee dichtheden, en het botst met regel 3, waar het thema al wint.

**C: `@scope` met een grens**, bijvoorbeeld `@scope (.dsn-density-dense) to (.dsn-density-default)`. Dat kijkt wel naar de dichtstbijzijnde container, op elke diepte.
**Nadeel:** Firefox ondersteunt het pas sinds versie 146 (december 2025). Een browser zonder `@scope` slaat het hele blok over, en dan klopt een themacontainer binnen dense niet meer. Voor de basis van elk thema is dat te vroeg.

**D: De vorm van de declaratie gelijk maken**, met een hulptoken per thema (`--dsn-text-font-size-md: var(--dsn-text-font-size-fluid-md)`) of met een schakelaar die erft. Dan verschilt elke declaratie maar op één as.
**Nadeel:** verandert de output op `:root` en de token-API, of vraagt een truc met lege custom properties die weinig mensen herkennen. En de declaraties komen dan niet meer letterlijk uit de volledige config (regel 2).

### Beslissing

**Op één element wint het themabestand.** Een declaratie die in een themabestand per dichtheid verschilt, staat in de hoofdregel met de waarde van default, plus drie regels met dezelfde specificiteit als de themaklasse. De laatste die past wint:

```css
.dsn-theme-start {
  --dsn-text-font-size-md: clamp(…);
}

/* 1. binnen een dense container */
:where(.dsn-density-dense) .dsn-theme-start {
  --dsn-text-font-size-md: var(--dsn-text-font-size-min-md);
}

/* 2. default binnen een dense container, of op hetzelfde element */
:where(.dsn-density-dense) :where(.dsn-density-default) .dsn-theme-start,
.dsn-theme-start:where(.dsn-density-default) {
  --dsn-text-font-size-md: clamp(…);
}

/* 3. dense op hetzelfde element */
.dsn-theme-start:where(.dsn-density-dense) {
  --dsn-text-font-size-md: var(--dsn-text-font-size-min-md);
}
```

Een selectorlijst, zoals die van dark, komt in `:is()`. Dat geeft dezelfde specificiteit, en `.dsn-mode-dark` mag dan boven of onder de dichtheidscontainer staan.

Dit geldt ook voor een token die alleen per dichtheid verschilt maar in het themabestand staat omdat hij naar een thema-token verwijst, zoals `--dsn-grid-gutter` (in default `var(--dsn-space-column-xl)`, in information-dense een vaste waarde). Met de oude regel stond die onder `:where(.dsn-theme-start)`, en dan klopte default binnen een dense container niet.

In het dichtheidsbestand verandert niets: wat per thema verschilt staat onder `:where()`, met een regel per thema voor een dichtheidsklasse binnen een themacontainer. Op hetzelfde element wint het themabestand, met dezelfde declaratie.

### Consequenties

- **Zonder eigen schaal verandert er niets.** Start en Wireframe delen hun schaal, dus geen enkel themabestand heeft een token die per dichtheid verschilt. De output van de build is byte voor byte gelijk.
- **Met een eigen schaal worden de bestanden groter.** Gemeten met een modulaire schaal, een andere groeifactor voor de ruimte en een ander viewportbereik in Start: een themabestand gaat van 906 naar 1239 tokens, van 68 kB naar 98 kB (gzip 6,1 naar 9,4 kB). 51 tokens krijgen de drie regels per dichtheid. `density-default` gaat van 23 naar 27 kB, `density-information-dense` blijft gelijk.
- **De browsertest bouwt een tijdelijk thema.** `tests/scoped-tokens.test.ts` draait elk scenario nu ook op een build met een eigen schaal in Start (in een tijdelijke map, met `applyBaseSettings` uit `@dsn-starter-kit/theme-engine`), in beide importvolgordes. Er zijn zes scenario's bij met een dichtheidscontainer boven een themaklasse.
- **De theme configurator waarschuwt niet meer** bij een export met een eigen schaal.

---

## Gerelateerd

- [DR-2026-13](DR-2026-13-fluid-schaal-met-min-max-per-maat.md): de fluid schaal, waarom een maat in default een uitgerekende `clamp()` is
- [DR-2026-14](DR-2026-14-density-collection-draagt-de-theme-as.md): dezelfde form-control-padding, in Figma
- [Aan de slag](../00-getting-started.md#4-themas), sectie "Thema's"
