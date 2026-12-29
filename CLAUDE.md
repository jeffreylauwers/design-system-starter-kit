# Design System Starter Kit: Claude Instructions

Dit bestand wordt automatisch gelezen aan het begin van elke Claude-sessie. Het bevat de regels die voor elke taak gelden. De details per soort werk staan in `docs/`.

---

## Lees eerst, dan pas beginnen

Doe je iets uit de linkerkolom, lees dan **eerst** het document rechts. De regels daar zijn net zo bindend als die hier.

| Je gaat...                                                               | Lees eerst                                                                                    |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| Een nieuw component bouwen                                               | `docs/06-css-naming-conventions.md` en `docs/03-components.md`                                |
| CSS, klassen of token-namen schrijven                                    | `docs/06-css-naming-conventions.md`                                                           |
| Een token of themakleur wijzigen                                         | `docs/04-development-workflow.md`, sectie "Tokens wijzigen"                                   |
| Een story, `.docs.md` of `.docs.mdx` schrijven of wijzigen               | `docs/05-storybook-configuration.md`, sectie "Opbouw van de documentatie"                     |
| Een pagina, template of navigatie bouwen, of cards plaatsen              | `docs/08-page-patterns.md`                                                                    |
| Een formulier of formulierflow bouwen (URL, prompt of schets)            | `docs/07-form-flow-patterns.md`                                                               |
| Iets uitfaseren, een breaking change maken of een release doen           | `docs/04-development-workflow.md`, secties "Uitfaseren en breaking changes" en "Versiebeheer" |
| Een package toevoegen, of een fout van `pnpm type-check` of CI uitzoeken | `docs/04-development-workflow.md`, sectie "Codekwaliteit"                                     |
| Iets aan Figma of de Figma-matrices wijzigen                             | `packages/figma-sync/README.md`                                                               |
| Een architectuurkeuze maken of terugdraaien                              | `docs/decisions/`                                                                             |

Naslag: projectopbouw in `docs/01-architecture.md`, uitleg over tokens in `docs/02-design-tokens-reference.md`.

---

## Twee-lagen implementatiepatroon: ALTIJD

Elk component heeft **altijd twee lagen**, zonder uitzonderingen. Werk ze bij een nieuw component allebei uit en documenteer ze allebei; Storybook-docs tonen altijd beide varianten.

| Laag         | Wat                                       | Voorbeeld                                     |
| ------------ | ----------------------------------------- | --------------------------------------------- |
| **HTML/CSS** | De kern en de bron van waarheid           | `<div class="dsn-stack dsn-stack--space-md">` |
| **React**    | De wrapper: genereert de HTML/CSS klassen | `<Stack space="md">`                          |

Geen webcomponenten: `components-web` is uitgefaseerd en krijgt geen nieuwe componenten (zie [DR-2026-23](docs/decisions/DR-2026-23-geen-webcomponenten-laag.md)).

---

## Kritieke regels: nooit overtreden

### 1. Button accessible naming: NOOIT `aria-label`

Gebruik **altijd** een `dsn-button__label` span. `dsn-button--icon-only` verbergt hem visueel maar houdt hem beschikbaar voor screenreaders. Herhaalt de button zich per rij, zet de rij-context dan in een `dsn-visually-hidden` span binnen het label.

```html
<!-- ✅ Icon-only met rij-context (tabelacties) -->
<button
  type="button"
  class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only"
>
  <svg class="dsn-icon" aria-hidden="true"><!-- dots-vertical --></svg>
  <span class="dsn-button__label">
    Toon acties
    <span class="dsn-visually-hidden"> voor product: Laptop Pro</span>
  </span>
</button>

<!-- ❌ NOOIT -->
<button aria-label="Toon acties">...</button>
```

### 2. Tokens: nooit hardcoded waarden in CSS

```css
/* ❌ */
color: #1b59a4;
padding: 8px;
transition: 0.2s ease;

/* ✅ */
color: var(--dsn-color-accent-1-color-default);
padding: var(--dsn-space-block-md);
transition: var(--dsn-transition-duration-normal)
  var(--dsn-transition-easing-default);
```

### 3. BEM naming: zie `docs/06-css-naming-conventions.md`

Kernregels:

- Prefix altijd `dsn-`
- Modifier altijd naast basis-klasse: `class="dsn-note dsn-note--info"`
- Grootte altijd via `--size-{naam}`: `dsn-button--size-small`
- Geen geneste element-namen: `dsn-alert__content__text` ❌
- HTML-toestanden via pseudo-klassen: `.dsn-button:disabled` ✅

### 4. Token-hiërarchie: altijd op de juiste laag aanpassen

Tokens zijn gelaagd: `base.json` (gedeelde primitieven) → component-token JSON → CSS custom property → component CSS. Zoek eerst welk token de waarde _uiteindelijk_ definieert en pas dáár aan, op de **hoogste laag die de waarde definieert**. De verwijzingen in de component-JSON blijven intact.

**Kleurgroepen van Start worden gegenereerd.** Wijzig de `$value` van `dsn.color.{groep}` en `dsn.color.{groep}-inverse` nooit in `colors-light.json` of `colors-dark.json`, maar pas `themes/start/theme.config.json` aan en draai `pnpm --filter @dsn-starter-kit/design-tokens generate:colors`.

### 5. TypeScript moet volledig schoon zijn

Nieuwe code introduceert geen fouten of warnings. Draai altijd eerst `pnpm build` en dan `pnpm type-check`: de build genereert bronbestanden, en de stories worden gecontroleerd tegen de gebouwde `dist`. Krijg je `TS2307` op een `*.generated`-module, draai dan de build. Een stub, `@ts-ignore` of lossere tsconfig maskeert echte fouten.

### 6. Navigatie: homepage krijgt altijd een 'Home' item als eerste, met `current`

Is de URL een homepage (domein zonder pad, of pad eindigt op `/`), dan is 'Home' het eerste navigatie-item en `current`, ook als de originele website geen 'Home' heeft. Zie `docs/08-page-patterns.md`.

### 7. Cards: kies bewust tussen CardGroup en Grid, met mobile-first colSpan

CardGroup voor gelijkwaardige cards in een variabel aantal, Grid als je de kolommen zelf moet bepalen. In een Grid begint elke card met `colSpan={12}` en krijgt hij `style={{ height: '100%' }}`. Zie `docs/08-page-patterns.md`.

### 8. Inverse context: alle tekst-componenten meenemen

Zet een container (Hero, PageHeader, PageFooter) kleuren om voor een donkere achtergrond, neem dan **alle** tekst-componenten met een eigen `--dsn-*-color` mee: PreHeading, heading level 1 t/m 6, paragraph, en links en lijsten als die erin kunnen staan. Zie `docs/06-css-naming-conventions.md`, sectie "Inverse context".

### 9. Paginastructuur: gebruik dsn-page-body\_\_inner, geen inline max-inline-size

`PageBody` begrenst de inhoud al via `dsn-page-body__inner`; voeg geen eigen wrapper met `max-inline-size` toe. Alleen binnen een `BreakoutSection` of `Hero` begrens je opnieuw, met `className="dsn-page-body__inner"`. Zie `docs/08-page-patterns.md`.

### 10. Formuliervelden: `autocomplete` voor gegevens van de gebruiker zelf

Elk veld dat naar gegevens van de gebruiker zelf vraagt krijgt een `autocomplete`-waarde (WCAG 1.3.5). Is er geen passende waarde (huisnummer, toevoeging, tussenvoegsel, BSN, IBAN) of gaat het over iemand anders, laat het attribuut dan weg. De tabel staat in `docs/07-form-flow-patterns.md`, sectie "Autocomplete".

### 11. Taal: documentatie in het Nederlands, code in het Engels

Wat een lezer van de documentatie of Storybook ziet, is Nederlands. Wat alleen een ontwikkelaar in de broncode ziet, is Engels.

| Nederlands                                                                                                            | Engels                                                                            |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `docs/**/*.md`, inclusief `changelog.md` en `docs/decisions/`                                                         | Comments in TS, TSX, JS en CSS (`//`, `/* */`, JSDoc)                             |
| READMEs van de packages                                                                                               | Namen van variabelen, functies, props, CSS-klassen en tokens                      |
| `.docs.md` en `.mdx` in Storybook                                                                                     | Export-namen van stories                                                          |
| `$description` in de token-JSON (Storybook toont dit als tabel)                                                       | Velden in `*.manifest.json` (`purpose`, `reason`, enz.)                           |
| Teksten die eindgebruikers zien: defaults als `aria-label="Acties"`, inhoud van stories, UI van de theme-configurator | Testnamen (`describe`, `it`), foutmeldingen en logs van scripts, commit-berichten |

Twijfel je, vraag dan: wordt deze tekst getoond in Storybook, in de docs of aan een eindgebruiker? Ja: Nederlands. Nee: Engels.

**Uitzondering: JSDoc op props in `components-react` is Nederlands.** react-docgen zet de JSDoc boven elke prop in een `*Props`-interface als beschrijving in de Controls-tabel van Storybook. Die tekst ziet een lezer van de docs, dus Nederlands. Alle andere JSDoc (op het component zelf, op hulptypes en hooks, de comments in `@example`) is Engels; de voorbeeldteksten in `@example` (labels, alt-teksten) blijven Nederlands.

Bestaande bestanden houden zich nog niet overal aan deze regel. Kom je in een bestand dat je toch al wijzigt tekst in de verkeerde taal tegen, vertaal die dan mee. Begin geen grote vertaalslag zonder opdracht: die gebeurt per package, in een aparte PR.

### 12. Headings in componenten: eigen element, geen `dsn-heading`

Een kop die bij een component hoort is een element `dsn-{component}__heading` met tokens `dsn.{component}.heading.*`. Het niveau bepaalt alleen het HTML-element. `dsn-heading` is voor koppen in de inhoud. Zie `docs/06-css-naming-conventions.md`, sectie "Headings in een component".

---

## Nieuw component bouwen: checklist

### Bestanden aanmaken

Elk nieuw component vereist exact deze bestanden:

```
packages/components-html/src/{component-name}/
  ├── {component-name}.css              # HTML/CSS implementatie
  └── {component-name}.manifest.json    # Manifest-entry (bron voor manifest.json)

packages/components-react/src/{ComponentName}/
  ├── {ComponentName}.tsx               # React wrapper
  ├── {ComponentName}.test.tsx          # Tests
  ├── {ComponentName}.css              # @import van components-html CSS
  └── index.ts                         # Exporteert component + prop types

packages/storybook/src/
  ├── {ComponentName}.stories.tsx       # Storybook stories
  ├── {ComponentName}.docs.mdx          # Storybook docs page (MDX)
  └── {ComponentName}.docs.md           # Docs content (Markdown)
```

### Exports en registraties

- `packages/components-react/src/index.ts`: export toevoegen
- `packages/components-html/package.json`: entry in de `exports` map (`"./component-name": "./src/component-name/component-name.css"`). De build pikt de CSS automatisch op, de exports map niet
- `{component-name}.manifest.json`: met een `api`-blok voor alle props, slots en states en hun Figma-binding (zie de README van `components-html`). Weet je niet waarom iets niet in Figma staat, zet dan `"open": true` in plaats van een reden te verzinnen
- `packages/components-html/manifest.json`: gegenereerd, **niet** met de hand bewerken. Draai `pnpm --filter @dsn-starter-kit/components-html build:manifest` en commit het resultaat
- `packages/figma-sync/src/matrices/{component-name}.js`: Figma-matrix, met enum-assen via `axisValues`. Controleer met `pnpm build:figma-components {component-name}` en kijk `dist/{component-name}.json` na. Uitzonderingen staan in `packages/figma-sync/README.md`, "Welke componenten wel en niet een matrix krijgen"; zet een nieuwe uitzondering daar met reden bij
- `packages/storybook/src/Introduction.mdx`: datum updaten en component in de lijst
- `docs/03-components.md`: component in de overzichtstabel van zijn categorie zetten. Geen props, tokens of voorbeelden: het document verwijst naar de bron

Dezelfde stappen staan in `.github/ISSUE_TEMPLATE/backlog-item.md`, `.claude/commands/new-component-issue.md` en `CONTRIBUTING.md`. Verandert er een stap, pas ze dan alle vier aan; `tests/new-component-checklist.test.ts` bewaakt dat.

### Token-bestanden (indien nieuwe tokens nodig)

```
packages/design-tokens/src/tokens/components/{component-name}.json
packages/design-tokens/src/tokens/themes/start/colors-light.json  (indien kleur-tokens buiten de kleurgroepen)
packages/design-tokens/src/tokens/themes/start/colors-dark.json   (altijd simultaan)
packages/design-tokens/src/tokens/themes/start/base.json          (indien structurele tokens)
```

### Kwaliteitscontrole voor PR

Draai dit in deze volgorde, gelijk aan de eerste CI-job:

```bash
pnpm lint            # 0 lint-fouten en 0 warnings
pnpm format:check    # prettier
pnpm build           # vereist vóór type-check, vangt ook kapotte .docs.mdx
pnpm type-check      # alle packages, inclusief storybook
pnpm test            # alle tests groen
```

Voeg daarna een entry toe aan `docs/changelog.md`, onder `## Unreleased`.

Een groene lokale run is nog geen groene CI: CI draait ook de Figma-smoketest, de Storybook-tests (elke axe-overtreding is een fout) en Chromatic. Raak je tokens, iconen, componenten-CSS of Figma-matrices, draai dan ook `pnpm build:figma && pnpm test:figma-plugin`. Raak je stories of componenten, draai dan de Storybook-tests volgens `docs/05-storybook-configuration.md`, sectie "In CI: elke overtreding is een fout".

---

## Storybook: de kern

- Een `.docs.md` heeft vaste secties in deze volgorde: titel, Doel, Wel gebruiken als..., Niet gebruiken als..., Goed gebruik, Toegankelijkheid, Design tokens. Design tokens is een marker `<!-- tokens: {component-name} -->`, geen handgeschreven tabel
- Export-namen van stories zijn Engels (`AllStates`, niet `AlleStates`). Zet alleen een `name` als die afwijkt van wat Storybook zelf afleidt
- Tekst in stories komt uit `packages/storybook/src/story-helpers.tsx` (`TEKST`, `WEINIG_TEKST`, `VEEL_TEKST` en de `_AR`-varianten), ook lange labels en bestandsnamen

---

## Git-workflow

Altijd een feature branch en een PR, nooit direct naar main. Voor elke commit: de kwaliteitscontrole hierboven.

```bash
git add [specifieke bestanden]        # nooit git add -A of git add .
git commit -m "feat(Component): ..."  # feat / fix / docs / chore / refactor / test
gh pr create
gh pr merge --merge                   # na CI-groen en review
```

---

## Huidige staat: changelog en issues

CLAUDE.md bevat de permanente projectregels. De actuele staat van het project staat in de repository zelf, zodat elke sessie hem kan lezen, ook in de cloud:

- **Wat er recent is veranderd en nog niet is uitgebracht:** `docs/changelog.md`, sectie `## Unreleased`
- **Welke componenten er zijn:** `packages/components-html/manifest.json` en `docs/03-components.md`
- **Waarom iets zo is:** `docs/decisions/`
- **Wat er openstaat:** de open issues op GitHub

Er is geen `MEMORY.md` in de repository. Een lokaal geheugen van Claude Code mag bestaan, maar hoort niet bij de Definition of Done van een issue: een cloudsessie kan het niet lezen. Wat blijvend is, hoort in een van de bestanden hierboven.
