# @dsn-starter-kit/theme-engine

De berekeningen achter de thema's: kleurgroepen in OKLCH met de contrastregels van WCAG 2, het genereren van de kleur-tokens van een thema uit zijn `theme.config.json`, en de fonts, typeschaal en ruimteschaal van de `base.json` van een thema.

Privé package. Het wordt niet gepubliceerd; het wordt gebruikt door:

- `@dsn-starter-kit/design-tokens`: `generate:colors` schrijft `colors-light.json` en `colors-dark.json` van elk thema dat een `theme.config.json` heeft
- `@dsn-starter-kit/theme-configurator`: de interactieve configurator, ook voor de export als zip en CSS

## Geen build-stap

Het package levert zijn TypeScript-broncode (`exports` wijst naar `src/index.ts`). Vite en Vitest lezen die zoals hij is, en Node draait hem direct via type stripping. Twee regels houden dat werkend:

- Relatieve imports hebben de extensie `.ts`
- Alleen syntax die type stripping kan weghalen: geen `enum`, `namespace` of parameter properties. `erasableSyntaxOnly` in `tsconfig.json` dwingt dat af

## Kleurgroepen

`buildColorGroup()` maakt van één basiskleur 15 tokens plus 15 inverse tokens, voor de lichte of de donkere modus, langs drie sporen:

| Spoor         | Tokens                                                  | Regel                                                 |
| ------------- | ------------------------------------------------------- | ----------------------------------------------------- |
| Achtergronden | `bg-document` … `bg-active`                             | Vaste lichtheid per stap, nauwelijks getint           |
| Randen        | `border-subtle` … `border-active`                       | `border-default`, `-hover`, `-active` halen 3:1       |
| Tekst         | `color-subtle` … `color-document`                       | Elke tekstkleur haalt 4.5:1 op zijn eigen achtergrond |
| Inverse       | dezelfde stappen, donker in de lichte modus en andersom | Tekst haalt 4.5:1 op alle zes inverse achtergronden   |

De lichtheid wordt bijgesteld tot aan een regel is voldaan, op de waarde zoals gegenereerd en op de waarde afgerond op de precisie van de `oklch()`-export. `src/palette.test.ts` controleert elke regel op 30 basiskleuren, beide modi en drie intensiteiten.

## Fluid-schaal

`fluid.ts` bevat de berekening achter `fluid({min}, {max})` (DR-2026-13): `toPx`, `splitTopLevel`, `fluidClamp` en `readFluidViewport`. De transform `dsn/fluid` in `config.js` van design-tokens en de themaconfigurator gebruiken hem allebei, zodat een preview precies de clamp() toont die de build schrijft.

## Fonts

`fonts.ts` somt de fonts op waaruit een thema kan kiezen: 19 open source fonts (allemaal SIL Open Font License 1.1), in drie categorieën (`sans-serif`, `serif`, `monospace`). Per font: de Fontsource-id (`@fontsource/{id}`), de familienaam, de gewichten die het echt heeft, of het cursief heeft, en de vastgezette versie van het Fontsource-package. Fira Sans en Fira Mono, de fonts van Start, staan erin.

- `fontFamilyValue(font)` schrijft de font stack voor een token: `Fira Sans, sans-serif`, of `'Source Sans 3', sans-serif` voor een naam die zonder aanhalingstekens geen geldige CSS-identifier is
- `nearestWeight(font, weight)` geeft het dichtstbijzijnde gewicht dat het font heeft
- `fontsourceUrl(font, weight)` geeft het stylesheet op jsDelivr, in de vastgezette versie

Een font toevoegen: controleer de licentie en gewichten op Fontsource (`https://api.fontsource.org/v1/fonts/{id}`) en zet de nieuwste versie van `@fontsource/{id}` vast.

## Typografie en ruimte

`typography.ts` en `space.ts` beschrijven de fluid-schaal van een thema (DR-2026-13) in px, zoals mensen erover denken; `base.ts` maakt daar de rem-waarden van `base.json` van.

- **Typeschaal:** `manual` (min en max per maat, `sm` tot `4xl`) of `modular` (basis en ratio bij de kleinste en bij de grootste viewport; md is de basis, elke stap is de vorige keer de ratio). `fontSizes(scale)` geeft de px per maat, afgerond op wat `base.json` krijgt. `SCALE_RATIOS` bevat de gangbare ratio's.
- **Regelhoogtes** per maat. `BODY_FONT_SIZES` (`sm`, `md`) zijn lopende tekst.
- **Ruimte:** een basiseenheid in px, een factor per soort en maat, en één groeifactor: min is basis × factor, max is min × groei. Maten tot en met 2px groeien niet. `spaceSizes(space, concept)` geeft de px.
- **Viewport:** de kleinste en de grootste viewport van de fluid-schaal, hele px, min kleiner dan max.

`readBaseSettings(base)` leest dat allemaal uit een `base.json`. `applyBaseSettings(template, settings)` schrijft de gegeven delen terug en verandert alleen `$value`: lettergroottes in rem, en bij een handmatige schaal max als `calc(min * factor)` waar dat exact is, zoals Start het schrijft. Start inlezen en terugschrijven geeft byte voor byte de `base.json` van Start.

## Vorm, schaduw, focus en beweging

`shape.ts` en `interaction.ts` beschrijven de rest van een thema buiten de kleurgroepen, in px en ms.

- **Vorm:** afronding `sm`, `md` en `lg` (`radiiFromBase` geeft de helft, de basis en het dubbele; `RADIUS_PRESETS` heeft Hoekig 0, Subtiel 4, Zacht 8 (Start) en Rond 16), het afrondingstoken waar formuliercontrols naar wijzen, en de randdiktes thin ≤ medium ≤ thick. `square`, `round` en `none` liggen vast.
- **Schaduw:** intensiteit, afstand en vervaging voor sm, md en lg tegelijk, plus een optionele tintgroep. `shadowValue` houdt de drie lagen van Start (direct, ambient, highlight) en schaalt offset en vervaging; `shadowColors` mengt de tint met transparent (`color-mix(in srgb, …)`), 12/6% in licht en 60/40% met een witte highlight van 8% in donker, bij intensiteit 1. Intensiteit 0 geeft transparante kleuren, zoals Wireframe heeft. `shadowTintColor` neemt de lichte color-document van de tintgroep.
- **Focus:** achtergrond, tekst, outline en inverse ring per modus, stijl, breedte (minstens 2px) en offset. `checkFocus` controleert tekst 4.5:1 op de achtergrond, de outline 3:1 op de pagina (neutral bg-document) en de ring 3:1 op een inverse ondergrond (neutral-inverse bg-document); `focusSurfaces` geeft die ondergronden uit de config.
- **Beweging:** de duren fast, normal, slow en slower in ms, en de easings default, enter, exit en move als `cubic-bezier()` (x1 en x2 van 0 tot 1) of `linear`. `instant` en `linear` liggen vast.
- **Pointer target:** 48px (3rem) of meer.

`readThemeSettings(base, { light, dark })` leest dat allemaal, plus typografie en ruimte, uit de bestanden van een thema. `applyBaseSettings` schrijft het deel van base.json, `applyColorSettings` de schaduw- en focuskleuren van één modus. Start inlezen en terugschrijven geeft precies de bestanden van Start.

## Van token-bomen naar CSS

`mergeTokenTrees()` voegt token-JSON samen zoals Style Dictionary bronbestanden samenvoegt: per token wint een latere boom. `flattenTokens()` maakt van het resultaat CSS custom properties zoals de build ze met `outputReferences` schrijft: een verwijzing blijft een `var()`, een fluid token wordt een clamp(), en letterlijke waarden krijgen de CSS-transforms van de build: `transparent` wordt `rgba(0, 0, 0, 0)`, een hex-kleur kleine letters met zes cijfers, een `duration`- of `time`-token seconden (`1500ms` wordt `1.5s`). Elk token draagt zijn `$type` als `type`. Met de component-tokens en een projecttype erbij komt elk thema in de repository token voor token overeen met `dist/css`, 1487 per configuratie (getest in de themaconfigurator); alleen de volgorde verschilt.

## Scoped CSS

`scoped.ts` bevat de regels voor de bestanden in `dist/css/scoped/` (DR-2026-18): per thema × modus en per density de tokens die op die as verschillen, plus elk token dat daarnaar verwijst, met extra regels waar een declaratie op beide assen verschilt. `scopedFiles({ declarations, themes, modes, projectTypes })` geeft de bestanden zonder kop terug; `readDeclarations()` leest het `:root`-blok van een volledige configuratie. De token-build (`design-tokens/src/config/scoped.js`) leest `dist/css` en schrijft de bestanden; de themaconfigurator geeft hem voor zijn CSS-export de declaraties van een nieuw thema naast de thema's van de repository. `themeModeSelector()` en `densitySelectors` zijn de classes die beide gebruiken.

## Themaconfig

```json
{
  "name": "Start",
  "colors": {
    "intensity": 1,
    "groups": {
      "neutral": { "base": "oklch(0.464 0 0)" },
      "accent-1": { "base": "oklch(0.468 0.164 255.8)" },
      "action-1": { "alias": "accent-1" },
      "action-2": { "alias": "action-1" }
    }
  }
}
```

- `name` (optioneel): de weergavenaam, bijvoorbeeld in de themaknop van Storybook. De token-build schrijft hem naar `dist/json/themes.json`; zonder naam neemt de build de mapnaam
- `base`: elke CSS-kleur. De groep en zijn inverse groep worden daaruit gegenereerd
- `alias`: de groep verwijst token voor token naar een andere groep, inclusief de inverse groep. Het doel mag zelf ook een groep volgen, zolang de keten eindigt bij een groep met een eigen `base` en niet rondgaat. De export verwijst naar de directe groep: `action-2` naar `{dsn.color.action-1.*}`. `resolveAlias()` geeft de groep aan het eind van de keten, `aliasChain()` de hele keten
- `intensity`: schaalt de chroma van elke groep; 1 is de standaardcurve
- `lock` (optioneel, met `base`): de rollen waarop de basiskleur in de lichte modus precies wordt gezet: `color-default` (4.5:1 op bg-default), `border-default` (3:1 op bg-default) en `inverse-bg-default` (inverse tekst 4.5:1 op alle zes inverse achtergronden, zelf 3:1 op bg-default). Hover en active worden ervan afgeleid. In de donkere modus komt op alle vastgezette rollen één kleur: de basiskleur met dezelfde tint en chroma in OKLCH, zo weinig lichter gemaakt als nodig is voor de strengste eis van die rollen (4.5:1 met `color-default` erbij, anders 3:1, en met `inverse-bg-default` ook leesbare inverse tekst). Haalt de basiskleur dat al, dan blijft hij gelijk. `checkLock()` geeft de ratio's per rol, `suggestLockColor()` de dichtstbijzijnde donkerdere kleur die wel slaagt
- `curves` (optioneel): `lightness` (-0.1 tot 0.1, alleen met `linkedLightness: false`), `chroma` (0.3 tot 2, bovenop de intensiteit) en `hueShift` (-60 tot 60 graden bij de donkerste stap)
- `linkedLightness` (optioneel, standaard true): hetzelfde token heeft in elke groep dezelfde lichtheid
- `typography`, `viewport`, `space`, `shape`, `shadow`, `focus`, `motion`, `pointerTarget` (optioneel): zie hierboven. Zonder deze velden houden `base.json` en de kleurbestanden hun eigen waarden: de config van Start heeft alleen `name` en `colors`. De themaconfigurator schrijft ze, en de bijpassende `base.json`, als ze van Start afwijken. De token-build leest `base.json`; `tests/theme-colors.test.ts` controleert dat de twee overeenkomen

```json
{
  "typography": {
    "fonts": {
      "body": { "font": "inter", "weight": 400, "boldWeight": 600 },
      "heading": { "font": "lora", "weight": 700 },
      "monospace": { "font": "jetbrains-mono" }
    },
    "scale": {
      "type": "modular",
      "min": { "base": 16, "ratio": 1.2 },
      "max": { "base": 20, "ratio": 1.25 }
    },
    "lineHeights": {
      "sm": 1.5,
      "md": 1.5,
      "lg": 1.25,
      "xl": 1.25,
      "2xl": 1.25,
      "3xl": 1.25,
      "4xl": 1.1
    }
  },
  "viewport": { "min": 360, "max": 1440 }
}
```

Een thema met een eigen typeschaal, eigen ruimte of eigen viewport bouwt naast een thema dat de schaal van Start houdt. Zijn fluid tokens verschillen dan per thema en per density, en de themabestanden in `css/scoped/` krijgen daarvoor een regel per density (DR-2026-18, regel 4).

`validateThemeConfig()` weigert onbekende keys op het hoogste niveau, fonts buiten de lijst, gewichten die een font niet heeft, maten, ratio's, regelhoogtes, factoren, afrondingen, breedtes, duren en schaduwwaarden buiten hun bereik, een onbekende tintgroep, een ongeldige easing, en focuskleuren die hun contrast niet halen. Hij weigert ook een lock die de kleur niet kan halen, zodat geen enkele config een token met een contrastfout oplevert. `src/options.test.ts` loopt basiskleuren, curves, intensiteiten en elke mogelijke lock door om dat te bewijzen.

Elk kleurvlak heeft naast de ratio van WCAG 2 ook zijn APCA-waarde (`apca`, Lc), als extra informatie: `apcaContrast()` volgt de constanten van APCA-W3 0.0.98G-4g.

```ts
import {
  validateThemeConfig,
  generateColorTokens,
  applyColorTokens,
} from '@dsn-starter-kit/theme-engine';

validateThemeConfig(config); // [] or a list of problems
const values = generateColorTokens(config, 'light');
const json = applyColorTokens(colorsLightJson, values);
```

`applyColorTokens()` verandert alleen `$value`. De volgorde van de keys, `$type`, `$description` en elk token buiten de kleurgroepen blijven zoals ze zijn. Hij gooit een fout als de JSON en de config niet dezelfde groepen beschrijven.
