# Design System Starter Kit: Claude Instructions

Dit bestand wordt automatisch gelezen aan het begin van elke Claude-sessie.
Het bevat de projectregels, architectuurpatronen en navigatiekaart naar de volledige documentatie.

---

## Documentatie: waar staat wat?

| Vraag                                                       | Lees dit                                                                   |
| ----------------------------------------------------------- | -------------------------------------------------------------------------- |
| Hoe is het project opgebouwd?                               | `docs/01-architecture.md`                                                  |
| Welke tokens bestaan er en wat zijn de waarden?             | `docs/02-design-tokens-reference.md`                                       |
| Welke componenten bestaan er en wat zijn de specs?          | `docs/03-components.md`                                                    |
| Hoe werkt het development workflow / git / CI?              | `docs/04-development-workflow.md`                                          |
| Hoe faseer ik iets uit, hoe schrijf ik een breaking change? | `docs/04-development-workflow.md`, sectie "Uitfaseren en breaking changes" |
| Hoe werken CSS-klassen en token-namen?                      | `docs/06-css-naming-conventions.md`                                        |
| Hoe werkt Storybook?                                        | `docs/05-storybook-configuration.md`                                       |
| Wat is er recent veranderd?                                 | `docs/changelog.md`                                                        |
| Hoe werken formulierflows en -patronen?                     | `docs/07-form-flow-patterns.md`                                            |
| Hoe komen tokens en componenten in Figma?                   | `packages/figma-sync/README.md`                                            |
| Waarom is een architectuurkeuze zo gemaakt?                 | `docs/decisions/`                                                          |

**Voor een nieuw component:** lees altijd `docs/06-css-naming-conventions.md` en `docs/03-components.md` eerst.

**Bij een formulierflow-opdracht (URL, prompt of schets):** lees altijd `docs/07-form-flow-patterns.md` eerst.

---

## Twee-lagen implementatiepatroon: ALTIJD

Elk component in dit design system heeft **altijd twee lagen**. Geen uitzonderingen.

| Laag         | Wat                                       | Voorbeeld                                     |
| ------------ | ----------------------------------------- | --------------------------------------------- |
| **HTML/CSS** | De kern: layout en stijllogica            | `<div class="dsn-stack dsn-stack--space-md">` |
| **React**    | De wrapper: genereert de HTML/CSS klassen | `<Stack space="md">`                          |

- De CSS-klassen zijn de bron van waarheid
- React is gemak bovenop de HTML/CSS-laag
- Bij elk nieuw component: **beide** lagen uitwerken en documenteren
- Geen webcomponenten: `components-web` is uitgefaseerd en krijgt geen nieuwe componenten (zie [DR-2026-23](docs/decisions/DR-2026-23-geen-webcomponenten-laag.md))
- Storybook-docs tonen altijd zowel de HTML/CSS-variant als de React-variant

---

## Kritieke regels: nooit overtreden

### 1. Button accessible naming: NOOIT `aria-label`

Gebruik **altijd** een `dsn-button__label` span. `dsn-button--icon-only` verbergt hem visueel maar houdt hem beschikbaar voor screenreaders.

```html
<!-- ✅ Standaard icon-only button -->
<button
  type="button"
  class="dsn-button dsn-button--subtle dsn-button--size-small dsn-button--icon-only"
>
  <svg class="dsn-icon" aria-hidden="true"><!-- icon --></svg>
  <span class="dsn-button__label">Instellingen</span>
</button>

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
<button aria-label="Instellingen">...</button>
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

Tokens zijn gelaagd: `base.json` (gedeelde primitieven) → component-token JSON → CSS custom property → component CSS. Pas altijd aan op de **hoogste laag die de waarde definieert**, zodat de delegatieketen intact blijft.

```json
// ❌ Omzeilen van de delegatieketen in text-input.json
"padding-block-start": { "$value": "{dsn.space.block.md}" }

// ✅ Aanpassen op de juiste laag: in base.json onder form-control
"padding-block-start": { "$value": "{dsn.space.block.md}" }
// text-input.json blijft delegeren naar {dsn.form-control.padding-block-start}
```

**Kleurgroepen van Start komen uit `themes/start/theme.config.json`.** De `$value` van `dsn.color.{groep}` en `dsn.color.{groep}-inverse` in `colors-light.json` en `colors-dark.json` wordt gegenereerd door `@dsn-starter-kit/theme-engine`. Pas de basiskleur of verwijzing in de config aan en draai `pnpm --filter @dsn-starter-kit/design-tokens generate:colors`; een handmatige wijziging in die groepen verdwijnt bij de volgende build, en CI faalt als de JSON achterloopt. `$description`, en tokens buiten de kleurgroepen (shadow, transparent, focus, form-control, heading, backdrop), bewerk je wel gewoon in de JSON.

**Werkwijze bij een token-wijziging:**

1. Zoek via `Grep` welk token de waarde _uiteindelijk_ definieert (vaak in `base.json` of een theme-bestand)
2. Pas dáár de waarde aan
3. Controleer of de delegatieketen in component-JSONs ongewijzigd blijft

### 5. TypeScript moet volledig schoon zijn

Nieuwe code mag geen nieuwe fouten of warnings introduceren. Eén commando dekt alles:

```bash
pnpm type-check    # core, components-react, components-web, theme-engine, theme-configurator, codemods, storybook
```

Dit is `pnpm -r type-check`: elk package met een `type-check`-script draait zijn eigen `tsc --noEmit`. Draai altijd eerst `pnpm build`, zie "Kwaliteitscontrole voor PR".

**Bij een nieuw package met TypeScript-bronbestanden: geef het een `type-check`-script.** `pnpm -r` slaat packages zonder dat script stilzwijgend over, zonder waarschuwing. Zo bleef `packages/storybook` lange tijd volledig ongecontroleerd in CI.

Onder dat ene commando zitten wel verschillende tsconfigs, en dat verschil blijft belangrijk. Alle checks erven dezelfde strenge instellingen uit de root `tsconfig.json` (`strict`, `noImplicitReturns`), maar ze kijken naar andere bestanden. De storybook-tsconfig include't alleen `packages/storybook/src` en `.storybook`, en lost `@dsn-starter-kit/components-react` op via de `types`-entry in de package.json, dus via de gebouwde `dist/*.d.ts`. De Vite-alias naar `../components-react/src` in `.storybook/main.ts` geldt alleen tijdens de build, niet voor `tsc`.

Gevolg: de storybook-check ziet de broncode van componenten nooit, hij controleert de stories tegen de gebouwde `dist`. Bouw dus opnieuw voordat je hem vertrouwt na een wijziging in componentcode.

### 6. Navigatie: homepage krijgt altijd een 'Home' item als eerste, met `current`

Wanneer een URL een homepage is (domein zonder pad, of pad eindigt op `/`), **voeg dan 'Home' toe als eerste navigatie-item** en markeer dit als `current`. Niet een willekeurig ander item als current markeren.

```tsx
// ✅ Homepage: Home als eerste item, current
<MenuLink href="/" level={1} current>Home</MenuLink>
<MenuLink href="/over" level={1}>Over</MenuLink>

// ❌ Homepage maar 'Contact' current — misleidend
<MenuLink href="/over" level={1}>Over</MenuLink>
<MenuLink href="/contact" level={1} current>Contact</MenuLink>
```

Dit geldt ook als de originele website zelf geen 'Home' in de navigatie heeft — de gedeelde URL is de homepage, dus voeg het toe.

### 7. Cards: CardGroup vs Grid — kies bewust en gebruik mobile-first colSpan

**Wanneer CardGroup:**

- Gelijkwaardige cards waarbij het aantal variabel kan zijn
- Auto-responsive gewenst: cards wrappen automatisch zodra ze niet meer passen op `--dsn-card-group-item-min-width` (280px)
- Geen noodzaak voor expliciete kolomcontrole

**Wanneer Grid + GridItem:**

- Expliciete kolomverdeling vereist (bijv. 8+4 layout naast andere content)
- Cards moeten uitlijnen met niet-card-inhoud in hetzelfde grid

**Kritieke regel bij Grid + cards: altijd mobile-first, begin met `colSpan={12}`**

```tsx
// ✅ Mobile-first: 1-kolom → 2-kolom sm → 3-kolom md
<GridItem colSpan={12} colSpanSm={6} colSpanMd={4}>

// ✅ Mobile-first: 1-kolom → 2-kolom md
<GridItem colSpan={12} colSpanMd={6}>

// ❌ Desktop-first: cards worden te smal op mobile
<GridItem colSpan={4}>
<GridItem colSpan={4} colSpanSm={6} colSpanMd={4}>
```

`colSpan={12}` als basis garandeert dat cards op kleine viewports dezelfde volledige breedte pakken als gestackte CardGroup-cards. Daarnaast: Cards in GridItems altijd `style={{ height: '100%' }}` geven zodat ze de volledige GridItem-hoogte vullen (CardGroup regelt dit automatisch via flex).

### 8. Inverse context: alle tekst-componenten meenemen

Wanneer een container-component (Hero, PageHeader, PageFooter) kleur-overrides definieert voor een inverse/donkere achtergrond, moeten **alle** tekst-componenten met een eigen `--dsn-*-color` custom property worden meegenomen — inclusief `PreHeading`. De override-lijst in de CSS moet compleet zijn:

```css
/* ✅ Compleet: alle tekst-componenten overschreven */
--dsn-pre-heading-color: var(--dsn-hero-color-inverse);
--dsn-heading-level-1-color: var(--dsn-hero-color-inverse);
/* ... en zo ook level-2 t/m level-6 */
--dsn-paragraph-color: var(--dsn-hero-color-inverse);

/* ❌ Onvolledig: PreHeading mist → donkere tekst op donkere achtergrond */
--dsn-heading-level-1-color: var(--dsn-hero-color-inverse);
--dsn-paragraph-color: var(--dsn-hero-color-inverse);
```

Controleer bij elke nieuwe inverse container of `--dsn-pre-heading-color` is opgenomen. Kunnen er ook links of lijsten in de container staan, neem dan ook hun kleuren mee: `--dsn-link-color` (met `-hover-color`, `-active-color` en `-text-decoration-color`), en `--dsn-unordered-list-color` en `--dsn-ordered-list-color` (met hun `-marker-color`).

### 9. Paginastructuur: gebruik dsn-page-body\_\_inner, geen inline max-inline-size

Content op een pagina zit altijd binnen `PageBody`, die automatisch `dsn-page-body__inner` rendert met de juiste `max-inline-size` en `padding-inline`. **Voeg geen extra wrapper divs toe met hardcoded `max-inline-size: 960px`.**

```tsx
// ✅ Content is al geconstrained door dsn-page-body__inner
<PageBody>
  <main>
    <section style={{ paddingBlock: 'var(--dsn-space-block-6xl)' }}>
      <Heading>...</Heading>
    </section>
  </main>
</PageBody>

// ❌ Onnodige re-constraint — dsn-page-body__inner doet dit al
<PageBody>
  <main>
    <div style={{ maxInlineSize: '960px', marginInline: 'auto', paddingInline: '...' }}>
      <Heading>...</Heading>
    </div>
  </main>
</PageBody>
```

Content **binnen** een `BreakoutSection` of `Hero` (die uitbreken uit de inner wrapper) moet wél opnieuw geconstrained worden — gebruik dan `className="dsn-page-body__inner"`.

### 10. Formuliervelden: `autocomplete` voor gegevens van de gebruiker zelf

Elk veld dat naar gegevens van de gebruiker zelf vraagt (naam, adres, e-mail, telefoon, geboortedatum) krijgt een `autocomplete`-waarde (WCAG 1.3.5). Heeft een veld geen passende waarde in de HTML-standaard (huisnummer, toevoeging, tussenvoegsel, BSN, IBAN), laat het attribuut dan weg in plaats van een waarde te kiezen die er een beetje op lijkt.

```tsx
// ✅
<TextInput id="postcode" inlineSize="xs" autoComplete="postal-code" />
<NumberInput id="huisnummer" inlineSize="xs" />
<DateInputGroup id="geboortedatum" autoComplete="bday" value={value} onChange={setValue} />

// ❌ address-line2 is de tweede adresregel, niet het huisnummer
<NumberInput id="huisnummer" inlineSize="xs" autoComplete="address-line2" />
```

Gaat een stap over iemand anders (partner, kind, contactpersoon), gebruik dan géén persoonlijke waarden. De volledige tabel staat in `docs/07-form-flow-patterns.md`, sectie "Autocomplete".

### 11. Taal: documentatie in het Nederlands, code in het Engels

Wat een lezer van de documentatie of Storybook ziet, is Nederlands. Wat alleen een ontwikkelaar in de broncode ziet, is Engels.

| Nederlands                                                                                                            | Engels                                                                            |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `docs/**/*.md`, inclusief `changelog.md` en `docs/decisions/`                                                         | Comments in TS, TSX, JS en CSS (`//`, `/* */`, JSDoc)                             |
| READMEs van de packages                                                                                               | Namen van variabelen, functies, props, CSS-klassen en tokens                      |
| `.docs.md` en `.mdx` in Storybook                                                                                     | Export-namen van stories (zie "Story namen: altijd Engels" hieronder)             |
| `$description` in de token-JSON (Storybook toont dit als tabel)                                                       | Velden in `*.manifest.json` (`purpose`, `reason`, enz.)                           |
| Teksten die eindgebruikers zien: defaults als `aria-label="Acties"`, inhoud van stories, UI van de theme-configurator | Testnamen (`describe`, `it`), foutmeldingen en logs van scripts, commit-berichten |

Twijfel je, vraag dan: wordt deze tekst getoond in Storybook, in de docs of aan een eindgebruiker? Ja: Nederlands. Nee: Engels.

**Uitzondering: JSDoc op props in `components-react` is Nederlands.** react-docgen zet de JSDoc boven elke prop in een `*Props`-interface als beschrijving in de Controls-tabel van Storybook. Die tekst ziet een lezer van de docs, dus Nederlands. Alle andere JSDoc (op het component zelf, op hulptypes en hooks, de comments in `@example`) is Engels; de voorbeeldteksten in `@example` (labels, alt-teksten) blijven Nederlands.

Bestaande bestanden houden zich nog niet overal aan deze regel. Kom je in een bestand dat je toch al wijzigt tekst in de verkeerde taal tegen, vertaal die dan mee. Begin geen grote vertaalslag zonder opdracht: die gebeurt per package, in een aparte PR.

### 12. Headings in componenten: eigen element, geen `dsn-heading`

Een kop die bij een component hoort (Card, ModalDialog, Drawer, Popover, Alert, Note, TableOfContents, en elk nieuw component met een titel) is een element `dsn-{component}__heading` met tokens `dsn.{component}.heading.*`. Die tokens verwijzen naar `dsn.heading.font-family`, `font-weight` en `color` en naar de tekstschaal, niet naar `dsn.heading.level-N`. Het niveau bepaalt alleen het HTML-element.

```html
<!-- ✅ -->
<h2 class="dsn-alert__heading">Gelukt</h2>

<!-- ❌ Kopschaal van de pagina, en de inverse kleur van een Hero lekt naar binnen -->
<h2 class="dsn-heading dsn-heading--heading-3 dsn-alert__heading">Gelukt</h2>
```

`dsn-heading` is voor koppen in de inhoud. Zie [DR-2026-22](docs/decisions/DR-2026-22-headings-in-componenten-als-eigen-element.md) en "Headings in een component" in `docs/06-css-naming-conventions.md`.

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
- `packages/components-html/manifest.json`: **niet** met de hand bewerken. Het wordt gegenereerd uit de `*.manifest.json`-bestanden; draai `pnpm --filter @dsn-starter-kit/components-html build:manifest` en commit het resultaat. CI faalt als het achterloopt. Elk manifest-bestand heeft een `api`-blok met alle props, slots en states, en per onderdeel hoe het in Figma terugkomt (zie de README van `components-html`). `tests/manifest-react.test.ts` en `tests/manifest-figma.test.ts` vergelijken dat met React en met de Figma-matrix. Weet je niet waarom iets niet in Figma staat, zet dan `"open": true` op de binding in plaats van een reden te verzinnen; `pnpm --filter @dsn-starter-kit/components-html report:figma-open` toont alle open punten
- `packages/figma-sync/src/matrices/{component-name}.js`: Figma-matrix, met enum-assen via `axisValues` uit het manifest. Elk component krijgt er een, behalve wat in "Welke componenten wel en niet een matrix krijgen" in `packages/figma-sync/README.md` staat; valt een nieuw component daaronder, zet het daar met naam en reden bij. Controleer met `pnpm build:figma-components {component-name}` en kijk de gegenereerde `dist/{component-name}.json` na
- `packages/components-html/package.json`: nieuwe entry toevoegen aan de `exports` map (`"./component-name": "./src/component-name/component-name.css"`) — de build-script pikt CSS automatisch op, maar de exports map niet
- `packages/storybook/src/Introduction.mdx`: datum updaten + component in de lijst
- `docs/03-components.md`: specificatie toevoegen

Dezelfde stappen staan in `.github/ISSUE_TEMPLATE/backlog-item.md`, `.claude/commands/new-component-issue.md` en `CONTRIBUTING.md`. Verandert er een stap, pas ze dan alle vier aan; `tests/new-component-checklist.test.ts` faalt als er ergens een stap ontbreekt. `/new-issue` leest het GitHub-template en heeft geen eigen kopie.

### Token-bestanden (indien nieuwe tokens nodig)

```
packages/design-tokens/src/tokens/components/{component-name}.json
packages/design-tokens/src/tokens/themes/start/colors-light.json  (indien kleur-tokens buiten de kleurgroepen)
packages/design-tokens/src/tokens/themes/start/colors-dark.json   (altijd simultaan)
packages/design-tokens/src/tokens/themes/start/base.json          (indien structurele tokens)
```

### Kwaliteitscontrole voor PR

Draai dit in dezelfde volgorde als de eerste CI-job ("Lint, Test & Build"):

```bash
pnpm lint                                        # 0 lint-fouten en 0 warnings
pnpm format:check                                # prettier
pnpm build                                       # vereist: genereert bronbestanden voor type-check
pnpm type-check                                  # alle packages, inclusief storybook
pnpm test                                        # alle tests groen
```

CI draait daarna nog drie jobs die deze commando's niet dekken: de Figma-smoketest, de Storybook-tests (elke axe-overtreding is een fout) en Chromatic. Een groene lokale run is dus nog geen groene CI. Raakt je wijziging een van deze gebieden, draai dan ook:

```bash
pnpm build:figma && pnpm test:figma-plugin       # bij tokens, iconen, componenten-CSS of Figma-matrices
```

De Storybook-tests draai je lokaal volgens `docs/05-storybook-configuration.md`, sectie "In CI: elke overtreding is een fout". Chromatic draait alleen in CI.

Voeg ook een entry toe aan `docs/changelog.md`, onder `## Unreleased`.

**`pnpm build` staat vóór `pnpm type-check` en is niet optioneel.** `components-web` importeert acht `*.generated.ts`-bestanden die `scripts/build-css.js` tijdens de build aanmaakt, en die staan in `.gitignore`. Op een verse checkout faalt `pnpm type-check` zonder voorafgaande build met tien fouten, waarvan negen `TS2307` (`Cannot find module './button-styles.generated'`). Die hebben niets met je wijziging te maken.

Repareer ze dus niet met een stub-`.d.ts`, een `@ts-ignore` of een lossere tsconfig: draai de build. Zo'n "fix" maskeert vanaf dat moment ook échte typefouten.

Een build vangt daarnaast dingen die geen enkele type-check ziet: een kapotte `.docs.mdx` of een ontbrekende entry in de `exports`-map van `components-html` breekt pas daar.

---

## Storybook-docs structuur

Elk component heeft een `.docs.md` met vaste secties in deze volgorde:

1. **Titel + korte beschrijving** (één zin)
2. **Doel**: wat doet het component en wanneer gebruik je het?
3. **Wel gebruiken als...**: bulletlijst. Formuleer elk item zo dat het de zin na het kopje afmaakt ("Je een ... wilt tonen", "De gebruiker ... moet ...")
4. **Niet gebruiken als...**: bulletlijst, zelfde zinsopbouw, met het alternatief na een dubbele punt
5. **Goed gebruik**: subsecties per onderwerp
6. **Design tokens**: een marker `<!-- tokens: {component-name} -->`, geen handgeschreven tabel. `DocsMarkdown` maakt er een tabel van met namen en descriptions uit de token-JSON (zie `docs/05-storybook-configuration.md`)
7. **Toegankelijkheid**: toegankelijkheidsaandachtspunten

Alle kopjes en teksten in een `.docs.md` zijn Nederlands. Bekijk `packages/storybook/src/Button.docs.md` als referentie voor toon en opmaak.

---

## Storybook stories: naamgeving en canonieke teksten

### Story namen: altijd Engels, en geen redundante `name`

Storybook leidt de naam in de sidebar af uit de **export-naam**: `WithImagePreview` wordt "With Image Preview". De Engelse eis geldt dus op de export-naam:

| Patroon             | ✅ Correct                      | ❌ Niet doen                         |
| ------------------- | ------------------------------- | ------------------------------------ |
| Overzicht           | `export const AllStates`        | `export const AlleStates`            |
| Lange tekst         | `export const LongText`         | `export const LangeTekst`            |
| Korte tekst         | `export const ShortText`        | `export const KorteTekst`            |
| Met iets            | `export const WithImagePreview` | `export const MetAfbeeldingspreview` |
| Interactief variant | `export const Interactive`      | `export const Interactief`           |
| RTL                 | `export const RTL`              | `export const Rtl`                   |
| Bestandslijst       | `export const FileList`         | `export const Bestandslijst`         |

Voeg een expliciete `name` **alleen** toe wanneer die afwijkt van de afgeleide naam, bijvoorbeeld bij sentence case of leestekens die niet uit een export-naam te halen zijn. Een `name` die gelijk is aan de afgeleide naam is redundant, en de eslint-regel `storybook/no-redundant-story-name` klaagt erover.

```tsx
// ✅ Geen name nodig: Storybook maakt hier zelf 'RTL' van
export const RTL: Story = {
  decorators: [rtlDecorator],
};

// ✅ name wijkt af van de afgeleide naam ('With List Validation')
export const WithListValidation: Story = {
  name: 'With list (validation)',
};

// ❌ Redundant: dit is precies wat Storybook zelf al afleidt
export const LongText: Story = {
  name: 'Long Text',
};
```

### Canonieke teksten uit `story-helpers.tsx`

Voor lange tekst in stories, gebruik altijd de gedeelde constanten uit `packages/storybook/src/story-helpers.tsx`. Importeer ze nooit opnieuw als losse string.

```tsx
import {
  VEEL_TEKST,
  WEINIG_TEKST,
  TEKST,
  VEEL_TEKST_AR,
} from './story-helpers';

// ✅ Lange bestandsnaam
args: {
  fileName: `${VEEL_TEKST}.pdf`;
}

// ✅ Lange labeltekst
args: {
  label: VEEL_TEKST;
}

// ❌ Nooit een eigen lange string verzinnen
args: {
  fileName: 'dit-is-een-heel-lange-naam-die-afgekapt-moet-worden.pdf';
}
```

| Constante       | Waarde (samenvatting)                                              |
| --------------- | ------------------------------------------------------------------ |
| `TEKST`         | `'Tekst'`                                                          |
| `WEINIG_TEKST`  | `'A'`                                                              |
| `VEEL_TEKST`    | Nederlandstalige zin over meerdere regels (voor long-text stories) |
| `VEEL_TEKST_AR` | Arabische variant van `VEEL_TEKST` (voor RTL stories)              |

---

## Git-workflow

```bash
git checkout -b feature/naam          # altijd een feature branch
# ... implementatie ...
# alle commando's uit "Kwaliteitscontrole voor PR", en een entry in docs/changelog.md
git add [specifieke bestanden]        # nooit git add -A of git add .
git commit -m "feat(Component): ..."  # conventional commits
gh pr create                          # PR aanmaken
gh pr merge --merge                   # na CI-groen en review
```

Commit-prefixes: `feat` / `fix` / `docs` / `chore` / `refactor` / `test`

---

## Huidige staat: changelog en issues

CLAUDE.md bevat de permanente projectregels. De actuele staat van het project staat in de repository zelf, zodat elke sessie hem kan lezen, ook in de cloud:

- **Wat er recent is veranderd en nog niet is uitgebracht:** `docs/changelog.md`, sectie `## Unreleased`
- **Welke componenten er zijn:** `packages/components-html/manifest.json` en `docs/03-components.md`
- **Waarom iets zo is:** `docs/decisions/`
- **Wat er openstaat:** de open issues op GitHub

Er is geen `MEMORY.md` in de repository. Een lokaal geheugen van Claude Code mag bestaan, maar hoort niet bij de Definition of Done van een issue: een cloudsessie kan het niet lezen. Wat blijvend is, hoort in een van de bestanden hierboven.
