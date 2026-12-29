# Ontwikkelworkflow

**Laatst bijgewerkt:** 29 december 2026

Richtlijnen en werkwijzen voor het ontwikkelen van en bijdragen aan de Design System Starter Kit.

---

## Inhoud

1. [Scripts](#scripts)
2. [Versiebeheer](#versiebeheer)
3. [Uitfaseren en breaking changes](#uitfaseren-en-breaking-changes)
4. [Tokens wijzigen](#tokens-wijzigen)
5. [CSS-werkwijze](#css-werkwijze)
6. [Teststrategie](#teststrategie)
7. [Codekwaliteit](#codekwaliteit)

---

## Scripts

### Scripts in de root

```bash
# Build all packages (in correct dependency order)
pnpm build

# Build specific layers
pnpm build:tokens      # Design tokens only
pnpm build:core        # Core utilities
pnpm build:components  # All component packages
pnpm build:storybook   # Storybook static site

pnpm build:figma       # Whole Figma chain: tokens, variables, components, plugin
pnpm build:figma-variables   # dist/figma/variables.json
pnpm build:figma-icons       # dist/icons.json (the icon set)
pnpm build:figma-components  # Node specs per component
pnpm build:figma-plugin      # Plugin bundle
pnpm test:figma-plugin       # Smoke test against a mock of the Figma Plugin API
pnpm figma:snapshot          # Builds the Figma chain and records a baseline
pnpm figma:snapshot:compare  # Builds again and compares with that baseline

# Apply the codemods of a major to a consumer's code (see "Codemods")
pnpm codemod v7 ../my-app/src --dry

# Watch design tokens for changes
pnpm --filter @dsn-starter-kit/design-tokens watch

# Start Storybook in development mode
pnpm dev

# Run tests
# tests/scoped-tokens.test.ts runs in Chromium: once, `pnpm exec playwright install chromium`
pnpm test

# Run tests in watch mode
pnpm test:watch

# TypeScript type checking (all packages)
pnpm type-check

# Lint code (fails on errors and warnings)
pnpm lint

# Fix linting issues
pnpm lint:fix

# Format code
pnpm format

# Check if code is formatted
pnpm format:check

# Clean all build artifacts and node_modules
pnpm clean
```

### Build-pipeline

Het buildsysteem bouwt de packages in de juiste volgorde van afhankelijkheden:

```bash
# The root build command executes these in sequence:
pnpm build
  ↓
  1. pnpm build:tokens      # Design tokens (Style Dictionary)
  ↓
  2. pnpm build:core        # Core utilities and CSS
  ↓
  3. pnpm build:components  # HTML, React, and Web Components
     ├─ components-html (manifest validation + CSS concatenation)
     ├─ components-react (Icon generation + tsdown)
     └─ components-web (Shadow DOM CSS generation + tsdown)
  ↓
  4. pnpm build:storybook   # Static documentation site
```

**Belangrijkste kenmerken:**

- `components-html` stelt `manifest.json` samen uit de bestanden
  `src/*/*.manifest.json` per component en controleert alles tegen
  `manifest-schema.json` voordat er CSS wordt samengevoegd. Een typfout in het manifest
  laat de build dus falen. In CI controleert hij alleen, en faalt hij als de ingecheckte
  `manifest.json` achterloopt; lokaal schrijft hij het bestand opnieuw
- De icon-registry wordt automatisch gegenereerd voordat de React-componenten worden gecompileerd
- `components-react` verwijst naar de CSS uit `components-html`
- Afhankelijkheden worden eerst gebouwd (tokens → core → components)
- Workspace-packages gebruiken het protocol `workspace:*` voor betrouwbare koppelingen

**Bundelen:** `core`, `components-react`, `components-web` en `design-tokens` worden
gebouwd met [tsdown](https://tsdown.dev/) (rolldown + oxc). Elk levert ESM
(`dist/index.mjs`) en CommonJS (`dist/index.cjs`) met typedeclaraties per formaat,
zodat zowel `import` als `require` goed werkt. Bij `components-react` lost
`@tsdown/css` de `@import`-ketens naar `components-html` op en verzamelt het alle
componentstijlen in één `dist/index.css`, zodat het JavaScript geen CSS-imports
bevat. `components-html` bevat alleen CSS en assets en heeft geen bundler nodig.

`design-tokens` wordt eerst gegenereerd door Style Dictionary; daarna draait tsdown over de
gegenereerde ESM-modules om de CommonJS-variant toe te voegen.

### Werken met packages

```bash
# Build a specific package
pnpm --filter @dsn-starter-kit/design-tokens build

# Add dependency to a package
pnpm --filter @dsn-starter-kit/components-react add react

# Add dev dependency to root
pnpm add -Dw eslint

# Run script in all packages
pnpm -r build
```

---

## Versiebeheer

Alle publiceerbare packages (`@dsn-starter-kit/design-tokens`, `@dsn-starter-kit/core`, `@dsn-starter-kit/components-html`, `@dsn-starter-kit/components-react`, `@dsn-starter-kit/components-web`) krijgen samen een nieuwe versie. Ze delen één versienummer, zodat gebruikers altijd een set installeren die bij elkaar past.

### Wanneer welk versienummer

| Soort wijziging                                            | Ophogen | Voorbeelden                                                         |
| ---------------------------------------------------------- | ------- | ------------------------------------------------------------------- |
| Bugfix, alleen docs, interne refactor                      | `patch` | Een kapotte token-verwijzing herstellen, een CSS-regressie oplossen |
| Nieuw component, nieuwe prop, nieuw token, iets toegevoegd | `minor` | Een nieuw component, een nieuwe prop bij een bestaand component     |
| Breaking change in de API                                  | `major` | Een component hernoemen, een prop weghalen, een tokennaam wijzigen  |
| Iets uitfaseren, met het alternatief erbij                 | `minor` | Een nieuwe naam naast de oude, de oude gemarkeerd als uitgefaseerd  |

Een breaking change komt niet zomaar in een major: eerst wordt het oude in een minor uitgefaseerd. Zie [Uitfaseren en breaking changes](#uitfaseren-en-breaking-changes).

### Hoe je de versie ophoogt

```bash
# Bump all publishable packages together, then commit
pnpm version:patch   # 1.0.0 → 1.0.1
pnpm version:minor   # 1.0.0 → 1.1.0
pnpm version:major   # 1.0.0 → 2.0.0

# Then stage and commit the version bump
git add packages/*/package.json package.json
git commit -m "chore: bump to $(node -p "require('./package.json').version")"
git tag "v$(node -p "require('./package.json').version")"
```

De scripts gebruiken `--no-git-tag-version`, zodat je zelf bepaalt wat er wordt gecommit en getagd. `@dsn-starter-kit/storybook` is privé en doet niet mee; zijn versienummer heeft geen betekenis.

### Na het ophogen

1. Voeg in `docs/changelog.md` een entry toe onder het nieuwe versienummer. De inleiding wordt de tekst van de GitHub Release, zie [GitHub Release](#github-release)
2. Push de commit en de tag. Dat start automatisch de workflow die naar npm publiceert:

```bash
git push && git push --tags
```

### Publiceren naar npm

Packages worden automatisch gepubliceerd via GitHub Actions zodra er een versietag wordt gepusht. De workflow (`.github/workflows/publish.yml`) bouwt alle packages en draait `pnpm publish -r --provenance`. Versies die al op npm staan worden overgeslagen, dus een mislukte run kun je gewoon opnieuw draaien.

Je kunt ook zonder tag met de hand publiceren via GitHub → Actions → "Publish to npm" → Run workflow, met modus `publish`. Die publiceert de versies uit de `package.json`-bestanden en hoogt niets op.

#### GitHub Release

Een gepushte tag staat op GitHub alleen onder Tags, niet onder Releases. Na een geslaagde publicatie voor een tag maakt de job `github-release` in dezelfde workflow de Release aan. De tekst is de inleiding van de changelog-sectie `## Version x.y.z`: alles tussen die kop en de eerste subkop, gevolgd door een link naar de volledige sectie bij die tag. Schrijf die inleiding dus als samenvatting voor gebruikers: wat breekt, wat zichtbaar verandert, wat nieuw is.

De tekst komt uit `scripts/release-notes.mjs`. Wil je hem vóór het taggen zien, draai dan:

```bash
node scripts/release-notes.mjs 7.0.0
```

Heeft de changelog geen sectie voor de versie, dan faalt de job; de packages staan dan al op npm. Promoveer `## Unreleased` naar de nieuwe versie, merge, en draai de job opnieuw. Een Release die al bestaat blijft ongemoeid, dus opnieuw draaien is veilig en een met de hand geschreven Release wordt nooit overschreven. De handmatige run zonder tag maakt geen Release.

#### Authenticatie: Trusted Publishing

Er is geen npm-token. De workflow authenticeert met [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers) (OIDC): GitHub geeft voor de run een kortlevend ID-token uit, en npm ruilt dat in voor een publish-token als het package deze repository en workflow vertrouwt. Dat vertrouwen stel je per package in op npmjs.com:

1. Open het package op npmjs.com → Settings → Trusted publishing
2. Voeg een GitHub Actions-publisher toe: repository `jeffreylauwers/design-system-starter-kit`, workflow `publish.yml`, geen environment
3. Kies direct publiceren. Staged publishing houdt elke release per package vast tot iemand hem met 2FA goedkeurt

Doe dit voor alle vijf publieke packages: `design-tokens`, `core`, `components-html`, `components-web` en `components-react`.

`pnpm publish` pakt elk package zelf in, waarbij `workspace:*`-afhankelijkheden echte versienummers worden, en geeft de tarball aan `npm publish`. npm doet de OIDC-uitwisseling, en daarvoor is npm 11.5.1 of nieuwer nodig; Node 24 levert een nieuwere mee. Daar volgen twee dingen uit:

- **De naam van het workflowbestand hoort bij het vertrouwen.** Hernoem je `publish.yml`, dan stopt het publiceren tot elke trusted publisher is bijgewerkt.
- **`setup-node` heeft geen `registry-url`.** Daarmee zou het een `.npmrc` schrijven met `_authToken=${NODE_AUTH_TOKEN}` en een placeholder-token, dat het OIDC-token in de weg kan zitten. De standaard registry is toch al npmjs.org.

#### De instellingen controleren zonder te publiceren

`scripts/check-npm-trusted-publishing.mjs` controleert de npm-versie, controleert dat elk publiek package een `repository.url` heeft die naar deze repository wijst, en doet voor elk publiek package dezelfde OIDC-uitwisseling die npm bij het publiceren doet. Hij draait vóór elke publicatie, dus een ontbrekende trusted publisher houdt de release tegen voordat er iets is gepubliceerd. Om hem los te draaien start je de workflow met de hand met modus `verify-oidc`; die publiceert niets.

De controle werkt alleen binnen de workflow. npm kijkt naar het workflowbestand dat het ID-token aanvroeg, dus een kopie van de controle in een andere workflow faalt ook als alles goed is ingesteld.

Een package dat faalt verschijnt als error-annotatie op de run, met de HTTP-status die npm teruggaf. `401: OIDC token exchange error - unauthorized` betekent dat npm geen trusted publisher vond die bij deze repository en workflow past.

#### Een publiek package toevoegen

Geef het package een `repository`-veld zoals de andere publieke packages (`url` naar deze repository, `directory` naar de map van het package). Met trusted publishing voegt npm bij elke publicatie provenance toe, en de registry weigert een package waarvan `repository.url` ontbreekt of een andere repository noemt dan de provenance (`422 Unprocessable Entity`). De controle hierboven vangt dit vóór het publiceren, ook als je hem lokaal draait.

Voor zover we weten kun je een trusted publisher alleen toevoegen aan een package dat al op npm bestaat. De eerste versie van een nieuw publiek package moet dus één keer met de hand worden gepubliceerd, met je eigen account en 2FA: `pnpm pack` in de map van het package (een gewone `npm pack` zou de `workspace:*`-afhankelijkheden laten staan), daarna `npm publish <tarball> --access public`. Voeg daarna de trusted publisher toe; de controle hierboven faalt tot je dat hebt gedaan.

### Controleer tegen de registry, niet tegen een lokale build

`npm view <package> version` bewijst alleen dat er iets is geüpload. Het zegt niets
over of het artefact werkt. Installeer de gepubliceerde versie in een lege map
en laad hem echt:

```bash
mkdir /tmp/verify && cd /tmp/verify && npm init -y
npm install @dsn-starter-kit/components-react @dsn-starter-kit/core @dsn-starter-kit/design-tokens
node -e "import('@dsn-starter-kit/components-react').then(m => console.log(Object.keys(m).length))"
node -e "console.log(Object.keys(require('@dsn-starter-kit/components-react')).length)"
```

Dit doet ertoe omdat de monorepo problemen met het inpakken verbergt: Storybook en vitest
lossen allebei de bronbestanden op via Vite-aliassen en raken `dist/` nooit aan. Versie 2.0.0
werd gepubliceerd met een icon-registry die `.svg`-bestanden van buiten het package
importeerde, en met JavaScript dat Node helemaal niet kon laden. Geen van beide kwam
in CI naar boven; pas een installatie bij een gebruiker liet ze zien.

### Waar de gepubliceerde packages aan moeten voldoen

Twee regels houden de artefacten bruikbaar buiten deze repository. Beide zijn per
ongeluk makkelijk ongedaan te maken:

1. **Het JavaScript in `dist/` importeert nooit CSS.** `packages/components-react/tsdown.config.ts`
   zet `css.inject: false`. Zet je dat aan, dan komen de stijlen vanzelf mee, maar
   kan Node het package niet meer laden. Dat breekt server-side rendering,
   Jest en elke `require()`.
2. **Niets in `dist/` wijst naar een bestand buiten het package.** Daarom worden de
   SVG's van de iconen inline gegenereerd in plaats van geïmporteerd. Een test in `Icon.test.tsx` controleert
   dat de gegenereerde registry niets anders importeert dan `react`.

## Uitfaseren en breaking changes

Iets weghalen of hernoemen gaat in twee stappen: aankondigen in een minor, en minstens 8 weken later verwijderen in een major. Zo weet een afnemer vooraf wat verdwijnt, en kan hij migreren terwijl oud en nieuw allebei werken. Waarom het zo is, en welke alternatieven zijn overwogen, staat in [DR-2026-20](decisions/DR-2026-20-uitfaseren-in-een-minor-verwijderen-in-een-major.md).

### Stap 1: uitfaseren in een minor

De minor levert het alternatief mee, en het oude blijft werken. Markeer het oude op elke laag die een afnemer leest:

| Laag      | Hoe                                                                                                                          |
| --------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Manifest  | `"deprecated": { "since": "7.1.0", "removal": "8.0.0", "replacement": "..." }` op het component of op de prop in `api.props` |
| React     | `@deprecated` in de JSDoc van het component of de prop, met het alternatief                                                  |
| HTML/CSS  | Een comment boven de selector: `/* Deprecated since 7.1.0, removed in 8.0.0: use ... */`                                     |
| Tokens    | `"$deprecated": "..."` op de token, en een `$description` die begint met "Uitgefaseerd:"                                     |
| Docs      | Een waarschuwing in de `.docs.md`, bij het component, de prop of de variant, met het alternatief                             |
| Changelog | Een item met `(uitgefaseerd)` aan het eind van de kop, volgens het sjabloon hieronder                                        |

Het schema van de manifest eist `replacement`, en `since` moet een minor zijn (`x.y.0`) en `removal` een major (`x.0.0`). Comments en het veld `replacement` zijn Engels; `$description`, de docs en de changelog Nederlands.

Voeg het item ook toe aan de GitHub-milestone van de major die het verwijdert (`8.0.0`). Bestaat die nog niet, maak hem dan aan. Zet in de beschrijving van het item de datum vanaf wanneer het weg mag: de releasedatum van de minor plus 8 weken.

### Stap 2: verwijderen in de eerste major na 8 weken

Een item verdwijnt in de eerste major die minstens 8 weken na de aankondigende minor komt. Staat het nog korter, dan schuift het door naar de volgende major: verplaats het naar die milestone en pas `removal` in de manifest en "Verdwijnt in" in de changelog en de docs aan.

De major haalt alles weg wat in zijn milestone staat, en schrijft per item een changelog-item met `(breaking)`. De intro van de major (de tekst van de GitHub Release) noemt elk item. Een uitgefaseerd item dat je toch wilt houden: haal de markeringen weg en zeg dat in de changelog, in plaats van het een major te laten overleven.

### Majors bundelen

- **Hooguit één major per maand**, en alleen als er uitgefaseerde items klaarstaan die hun 8 weken hebben gehad. Een enkel item is geen reden voor een major: het wacht op de volgende.
- **Geen `next`-branch.** Alles gebeurt op `main`, met korte feature branches. Het bundelen gebeurt doordat het oude tot de major blijft staan.
- **Uitzonderingen**, breaking zonder voorafgaande minor: een afhankelijkheid met een eigen major die de API raakt (zoals React 19), of een fout die alleen met een andere API op te lossen is. Ook die volgen de bundeling en het sjabloon.

### Sjabloon voor een changelog-item

Elk item `(breaking)` en `(uitgefaseerd)` is een eigen `###`-kop, geen bullet onder een andere kop. Het heeft drie vaste onderdelen, en na **Migratie.** een voor/na-voorbeeld als codeblok, of een tabel oud/nieuw bij een hernoeming.

````markdown
### Button: `variant="link"` verdwijnt (uitgefaseerd)

**Wat verandert.** De variant `link` van Button is uitgefaseerd. Verdwijnt in 8.0.0.

**Waarom.** Een knop die eruitziet als een link is voor de gebruiker een link: hij verwacht dat er een pagina opent.

**Migratie.** Gebruik ButtonLink voor navigatie.

Voor:

```tsx
<Button variant="link" onClick={() => navigate('/meer')}>
  Lees meer
</Button>
```

Na:

```tsx
<ButtonLink href="/meer">Lees meer</ButtonLink>
```
````

In de major wordt de kop `(breaking)` en wordt de eerste zin "De variant `link` van Button bestaat niet meer." Raakt het item meer lagen, geef dan een voorbeeld per laag (HTML en React). Bestaat er een codemod, noem die dan onder **Migratie.**, zie hieronder.

`tests/release-notes.test.ts` controleert dit voor `## Unreleased` en elke release na 7.0.0, met `breakingItemProblems()` uit `scripts/release-notes.mjs`. Hij meldt een ontbrekend onderdeel, een **Migratie.** zonder codeblok of tabel, een `(uitgefaseerd)` zonder "Verdwijnt in x.0.0", en een bullet `- **Breaking:**`, `- **Verouderd:**` of `- **Uitgefaseerd:**` onder een andere kop.

### Codemods

Hernoemt een item een klasse, een modifier, een custom property, een exportpad of een bestandsnaam, dan krijgt het een codemod in `packages/codemods` ([DR-2026-21](decisions/DR-2026-21-codemods-voor-mechanische-hernoemingen.md)). Schrijf hem in de minor die uitfaseert, zodat afnemers kunnen migreren terwijl oud en nieuw allebei werken, en geef hem de naam van de major die het oude verwijdert: `v8/{wijziging}`. Niet nodig bij andere markup of compositie, bij verwijderen zonder opvolger, en (voorlopig) bij een React-prop.

Een codemod is een lijst regels oud/nieuw, met voor/na-tests per laag. Hoe je er een toevoegt, staat in de README van `packages/codemods`. In het changelog-item komt hij onder **Migratie.**, vóór het voor/na-voorbeeld:

```markdown
**Migratie.** Draai `pnpm codemod v8/{wijziging} src`, of pas het met de hand aan:
```

Afnemers draaien bij een major eerst alles voor die major, als voorbeeld:

```bash
pnpm codemod v7 ../my-app/src --dry   # report only
pnpm codemod v7 ../my-app/src         # write
```

---

## Tokens wijzigen

### Op de juiste laag aanpassen

Tokens zijn gelaagd: `base.json` (gedeelde primitieven) → component-token JSON → CSS custom property → component CSS. Pas altijd aan op de **hoogste laag die de waarde definieert**, zodat de delegatieketen intact blijft.

```json
// ❌ Omzeilen van de delegatieketen in text-input.json
"padding-block-start": { "$value": "{dsn.space.block.md}" }

// ✅ Aanpassen op de juiste laag: in base.json onder form-control
"padding-block-start": { "$value": "{dsn.space.block.md}" }
// text-input.json blijft delegeren naar {dsn.form-control.padding-block-start}
```

**Werkwijze bij een token-wijziging:**

1. Zoek via `Grep` welk token de waarde _uiteindelijk_ definieert (vaak in `base.json` of een theme-bestand)
2. Pas dáár de waarde aan
3. Controleer of de delegatieketen in component-JSONs ongewijzigd blijft

### Conventies voor token-JSON

Alle token-JSON-bestanden volgen dezelfde opbouw. Deze regels gelden voor primitieve, semantische en component-tokens.

#### Volgorde van de keys (in volgorde van prioriteit)

1. **Eerst nestingdiepte**: minder diep geneste tokens komen vóór dieper geneste
2. **Op hetzelfde niveau: eerst toestanden, dan varianten, dan subcomponenten**
   - Toestanden staan in deze vaste volgorde:
     1. `active`
     2. `checked`
     3. `disabled`
     4. `focus`
     5. `focus-visible`
     6. `hover`
     7. `invalid`
     8. `placeholder`
     9. `read-only`
     10. `visited`
   - Dan: varianten (bijv. `primary`, `secondary`, `subtle`)
   - Dan: subcomponenten (bijv. `icon`, `heading`, `panel`)
3. **Alfabetisch binnen elke groep**

#### Naamgeving

Gebruik altijd **kebab-case**, nooit camelCase:

```
✅ border-color, padding-inline-start, background-color
❌ borderColor, paddingInlineStart, backgroundColor
```

#### Voorbeeld: tokens van Button

```json
{
  "dsn": {
    "button": {
      "background-color": "#fff",
      "border-color": "#000",
      "border-width": "1px",
      "color": "#000",
      "padding-inline-start": "16px",
      "active": {
        "background-color": "#eee"
      },
      "hover": {
        "background-color": "#f5f5f5"
      },
      "focus-visible": {
        "outline-color": "#0000ff"
      },
      "primary": {
        "background-color": "#5115EF",
        "color": "#fff"
      },
      "secondary": {
        "background-color": "#006FB3",
        "color": "#fff"
      },
      "icon": {
        "size": "24px"
      }
    }
  }
}
```

**Waarom deze volgorde?**

- Basiseigenschappen beschrijven de standaardtoestand: die komen eerst
- Toestanden zijn variaties op de basis: die komen direct daarna
- Varianten zijn alternatieve versies (bijv. primary tegenover secondary): na de toestanden
- Subcomponenten zijn interne onderdelen (bijv. het icoon in een button): als laatste

Zo is elk token-bestand van boven naar beneden te lezen: eerst hoe iets er normaal uitziet, dan hoe het verandert, dan welke varianten er zijn.

---

### Themakleuren wijzigen

De kleurgroepen van Start (`dsn.color.{group}` en `dsn.color.{group}-inverse` in `themes/start/colors-*.json`) worden door `@dsn-starter-kit/theme-engine` gegenereerd uit `themes/start/theme.config.json`. Bewerk hun `$value` niet in de JSON: de volgende build overschrijft hem, en CI faalt op een JSON die niet bij de config past.

1. Pas de basiskleur of de verwijzing van de groep aan in `theme.config.json`
2. Genereer de JSON en commit beide bestanden:

   ```bash
   pnpm --filter @dsn-starter-kit/design-tokens generate:colors
   ```

3. Bekijk de Chromatic-diffs op de PR

Descriptions en tokens buiten de kleurgroepen (shadow, transparent, focus, form-control, heading, backdrop) bewerk je wel gewoon in de JSON. Hoe de engine een groep afleidt staat onder "Gegenereerde kleurgroepen" in de [README van design-tokens](../packages/design-tokens/README.md).

### Nieuwe semantische tokens toevoegen

1. **Werk het juiste JSON-bestand bij** in `tokens/themes/{theme}/`

   ```json
   // Example: Adding a new spacing token
   {
     "dsn": {
       "space": {
         "block": {
           "7xl": { "$value": "{dsn.space.base} * 10" }
         }
       }
     }
   }
   ```

2. **Draai de build**

   ```bash
   pnpm --filter @dsn-starter-kit/design-tokens build
   ```

3. **Controleer de uitvoer** in `dist/css/`

   ```bash
   cat packages/design-tokens/dist/css/start-light-default.css | grep "7xl"
   ```

4. **Test in componenten**: gebruik het nieuwe token in een component

5. **Werk de documentatie bij**: geef het token een `$description` en controleer of het op de pagina Design Tokens in Storybook staat (`tests/design-tokens-page.test.ts` bewaakt dat). Is het een nieuwe groep, zet die dan ook in de [design tokens-referentie](./02-design-tokens-reference.md)

### Component-tokens toevoegen

1. **Koppel aan semantische tokens**

   ```json
   // tokens/components/my-component.json
   {
     "dsn": {
       "my-component": {
         "background-color": { "$value": "{dsn.color.neutral.bg-default}" },
         "hover": {
           "background-color": { "$value": "{dsn.color.neutral.bg-hover}" }
         }
       }
     }
   }
   ```

2. **Draai de build**

   ```bash
   pnpm build:tokens
   ```

3. **Werk de CSS van het component bij** zodat die de nieuwe tokens gebruikt

   ```css
   .dsn-my-component {
     background-color: var(--dsn-my-component-background-color);
   }

   .dsn-my-component:hover {
     background-color: var(--dsn-my-component-hover-background-color);
   }
   ```

4. **Controleer de weergave** in Storybook

5. **Werk de documentatie bij**: geef elke token een `$description` en zet de marker `<!-- tokens: {component-name} -->` in de `.docs.md`. Een nieuw component komt ook in het overzicht van [Componenten](./03-components.md)

### Een nieuw thema toevoegen

Zie [Architectuur: een nieuw thema toevoegen](./01-architecture.md#een-nieuw-thema-toevoegen)

### Een nieuw projecttype toevoegen

Zie [Architectuur: een nieuw projecttype toevoegen](./01-architecture.md#een-nieuw-projecttype-toevoegen)

---

## Componenten importeren

### React-componenten (barrel export)

Het package `@dsn-starter-kit/components-react` heeft een barrel export, zodat je makkelijk importeert:

```tsx
// ✅ Recommended: Import multiple components from barrel export
import {
  Button,
  TextInput,
  Heading,
  FormField,
} from '@dsn-starter-kit/components-react';
```

**Voordelen:**

- Eén import-statement voor meerdere componenten
- Overzichtelijkere imports
- Tree-shaking werkt nog steeds (ongebruikte exports vallen weg)
- Betere autocomplete in de IDE

### HTML/CSS-componenten

CSS-componenten kun je los importeren:

```tsx
// In React components that use HTML/CSS styles
import './Button.css'; // Re-exports from @dsn-starter-kit/components-html

// The CSS file contains:
// @import '../../../components-html/src/button/button.css';
```

**Package-exports:**

Het package `@dsn-starter-kit/components-html` exporteert losse CSS-bestanden:

```json
{
  "exports": {
    "./button": "./src/button/button.css",
    "./icon": "./src/icon/icon.css"
    // ... other components
  }
}
```

### Design tokens

```tsx
// CSS
@import '@dsn-starter-kit/design-tokens/css';         // Light theme
@import '@dsn-starter-kit/design-tokens/css/dark';    // Dark theme

// JavaScript/TypeScript (typed exports)
import { DsnColorNeutralBgDocument } from '@dsn-starter-kit/design-tokens';
```

### Core-utilities

```tsx
// JavaScript utilities
import { classNames, bem, bemModifiers } from '@dsn-starter-kit/core';

// CSS utilities and reset
import '@dsn-starter-kit/core/css'; // Reset + utilities, no design tokens
```

---

## CSS-werkwijze

### Mobile-first

**Principe:** schrijf de CSS eerst voor mobiele apparaten en breid die daarna uit voor grotere schermen.

**✅ GOED: mobile-first**

```css
/* Base styles for mobile (no media query needed) */
.component {
  font-size: 1rem;
  padding: 0.5rem;
}

/* Enhance for tablets */
@media (min-width: 768px) {
  .component {
    font-size: 1.125rem;
    padding: 1rem;
  }
}
```

**❌ FOUT: desktop-first**

```css
/* Don't do this */
.component {
  font-size: 1.125rem;
  padding: 1rem;
}

@media (max-width: 767px) {
  .component {
    font-size: 1rem;
    padding: 0.5rem;
  }
}
```

### BEM-naamgeving

**Block Element Modifier**

```css
.dsn-button {
} /* Block */
.dsn-button__label {
} /* Element */
.dsn-button--strong {
} /* Modifier: variant */
.dsn-button--size-small {
} /* Modifier: size */
```

- Enkelvoudige koppeltekens scheiden woorden binnen een naam
- Dubbele underscore `__` voor elementen
- Dubbele koppeltekens `--` voor modifiers
- Prefix alle klassen met `dsn-`

Zie **[Naamgeving van CSS en tokens](./06-css-naming-conventions.md)** voor de volledige specificatie, het lokale alias-scoping-patroon en een overzicht van veelgemaakte fouten.

### Goede gewoonten in CSS

**Gebruik design tokens:**

```css
/* ✅ Good */
.component {
  color: var(--dsn-color-neutral-color-default);
  padding: var(--dsn-space-block-md);
}

/* ❌ Bad */
.component {
  color: #333;
  padding: 8px;
}
```

**Vermijd `transition: all`:**

```css
/* ✅ Good - specific properties */
.component {
  transition:
    background-color 0.2s ease,
    color 0.2s ease;
}

/* ❌ Bad - performance issues */
.component {
  transition: all 0.2s ease;
}
```

**Gebruik logical properties:**

```css
/* ✅ Good - logical properties */
.component {
  margin-block-end: 1rem;
  padding-inline-start: 0.5rem;
}

/* ❌ Bad - physical properties */
.component {
  margin-bottom: 1rem;
  padding-left: 0.5rem;
}
```

**Ondersteuning voor forced-colors (High Contrast mode):**

In Windows High Contrast mode / forced-colors mode worden `background-color`, `color`, SVG `fill` en `stroke` vervangen door system colors. Dit maakt iconen, badges en andere kleur-afhankelijke visuele elementen onzichtbaar of ononderscheidbaar. Voeg bij elk nieuw component een `@media (forced-colors: active)` block toe waar nodig.

**Wanneer en hoe:**

| Situatie                                                          | Oplossing                                                                                                               |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| Icoon (SVG via `color`) onzichtbaar of verkeerde kleur            | `forced-color-adjust: auto; color: LinkText` (interactief) of `ButtonText` (form control) of `CanvasText` (informatief) |
| Element enkel zichtbaar via `background-color` (dot, badge, stip) | `border: 1px solid transparent` — browser zet `transparent` om naar een system color                                    |
| Sectieafbakening via achtergrond (Hero, BreakoutSection)          | `border-block-start/end: Xpx solid transparent`                                                                         |
| Custom form control (radio, checkbox) met inner indicator         | `forced-color-adjust: none` + expliciete system colors: `Highlight`, `HighlightText`, `Field`, `ButtonText`, `GrayText` |
| Native element met `appearance: none` (progress, select)          | `appearance: auto` in forced-colors om native browser-stijl te herstellen                                               |
| SVG met `stroke` (Spinner)                                        | `forced-color-adjust: none` op de SVG + expliciete `stroke: CanvasText` / `stroke: transparent` per child               |
| Animatie die steunt op `opacity` of `background-color`            | `animation: none` in forced-colors — animaties op system colors zijn onbetrouwbaar                                      |

**System color keywords (meest gebruikt):**

| Keyword         | Gebruik                                             |
| --------------- | --------------------------------------------------- |
| `CanvasText`    | Standaard tekst- en informatieve icoonkleur         |
| `LinkText`      | Interactieve links en klikbare iconen               |
| `ButtonText`    | Tekst en iconen op form controls / buttons          |
| `Highlight`     | Achtergrond van geselecteerde/actieve form controls |
| `HighlightText` | Tekst op `Highlight`-achtergrond                    |
| `Field`         | Achtergrond van invoervelden                        |
| `GrayText`      | Disabled elementen                                  |

**Verificatie:** test in Chrome DevTools via Rendering → Emulate CSS media feature `forced-colors: active`.

---

## Teststrategie

### Dekking

- **Frameworks:** Vitest + React Testing Library
- **Gebieden:** React-componenten, Web Components, utilities, en contracttests

### Contracttests

Naast de tests per component bewaken contracttests wat in geen enkele
component-test zichtbaar wordt, bijvoorbeeld of de docs, het manifest en de tokens
bij de code passen. Ze staan in `tests/`; wat een test bewaakt, staat bovenin het
bestand. De drie hieronder gaan over CSS, en vragen soms een aanpassing in je
component. Ze bestaan omdat het misging bij een consument, of pas in een
productiebuild.

| Bestand                                                         | Bewaakt                                                                                      |
| --------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `tests/package-exports.test.ts`                                 | De vorm van de gepubliceerde packages: CSS-exports met types, en `sideEffects` correct gezet |
| `tests/css-dependencies.test.ts`                                | Dat een component de CSS laadt van elke klasse die hij rendert                               |
| `packages/components-html/scripts/cascade-independence.test.ts` | Dat een override wint op specificiteit en niet op bronvolgorde                               |

`css-dependencies.test.ts` faalt zodra een React-component een `dsn-*` klasse
rendert waarvan de CSS niet bereikbaar is via zijn imports, en zodra een
`@dsn-depends-on` uit de HTML/CSS-laag niet wordt opgehaald door de bijbehorende
React-CSS. Zie [Naamgeving van CSS en tokens](./06-css-naming-conventions.md) voor het
patroon dat hij afdwingt.

`cascade-independence.test.ts` pakt de andere helft van datzelfde probleem. Dat de
CSS geladen wordt zegt nog niets over wie wint: zodra een element twee
componentklassen draagt, beslist bij gelijke specificiteit de bronvolgorde, en die
ligt niet vast zodra de bundler per component-chunk splitst. De test leest de
markup uit `components-react`, `storybook` en `figma-sync`, en faalt zodra een
override dezelfde eigenschap met een ándere waarde zet zonder verzwaarde selector.
Gelijke waarden tellen niet mee, want dan kan de volgorde niets veranderen.

Vier bestaande gevallen staan op een expliciete lijst met bekende schuld, met een
tweede test die bewaakt dat die lijst niet veroudert. Ze zijn nog niet weggewerkt
omdat hun begeleidende regels mee moeten: `.dsn-details__icon` en
`.dsn-file__status-icon` worden overschreven vanuit `@media (forced-colors:
active)` en `@media (prefers-reduced-motion)`, en een media query verhoogt de
specificiteit niet.

### Tests draaien

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Run tests for specific component
pnpm test Button
```

### Component-tests schrijven

**Voorbeeld van een test voor een React-component:**

```tsx
import { render, screen } from '@testing-library/react';
import { Button } from '@dsn-starter-kit/components-react';
// or: import { Button } from './Button';

describe('Button', () => {
  it('renders with text', () => {
    render(<Button>Click me</Button>);
    expect(screen.getByRole('button')).toHaveTextContent('Click me');
  });

  it('applies variant class', () => {
    render(<Button variant="strong">Click me</Button>);
    expect(screen.getByRole('button')).toHaveClass('dsn-button--strong');
  });

  it('applies size class', () => {
    render(<Button size="large">Click me</Button>);
    expect(screen.getByRole('button')).toHaveClass('dsn-button--size-large');
  });
});
```

**Voorbeeld van een test voor een Web Component:**

```tsx
import { describe, it, expect, beforeAll } from 'vitest';
import { defineButton } from './Button';

describe('DsnButton', () => {
  beforeAll(() => {
    defineButton();
  });

  it('renders with text', () => {
    const button = document.createElement('dsn-button');
    button.textContent = 'Click me';
    document.body.appendChild(button);

    expect(button.shadowRoot?.textContent).toContain('Click me');

    button.remove();
  });
});
```

### Checklist voor tests

Na het toevoegen of wijzigen van een component:

- [ ] Het component rendert goed
- [ ] Alle props werken zoals verwacht
- [ ] Alle varianten en maten renderen goed
- [ ] De attributen voor toegankelijkheid zijn aanwezig
- [ ] Event handlers werken goed
- [ ] Randgevallen zijn gedekt
- [ ] De TypeScript-types kloppen
- [ ] Rendert het component klassen van een ánder component? Dan is die
      afhankelijkheid gedeclareerd met `@dsn-depends-on` en opgehaald in de
      React-CSS

---

## Codekwaliteit

### Pre-commit hooks

Het project gebruikt Husky en lint-staged om controles te draaien vóór een commit:

```json
{
  "*.{ts,tsx,js,jsx}": ["eslint --fix", "prettier --write"],
  "*.{css,scss,md,json}": ["prettier --write"]
}
```

### ESLint-configuratie

- **Configbestand:** `eslint.config.mjs` (flat config, ESLint 10)
- **Genegeerd:** `dist`, `build`, `*.generated.*`-bestanden
- **Regels:** `@eslint/js` recommended, `typescript-eslint` recommended, `@eslint-react/eslint-plugin` (recommended-typescript), `eslint-plugin-react-hooks` (inclusief de React Compiler-regels) en `eslint-plugin-storybook`
- **Drempel:** nul warnings. `pnpm lint` draait met `--max-warnings 0`, dus één warning maakt de run rood, lokaal en in CI

De drempel staat in het script en niet alleen in `ci.yml`, zodat `pnpm lint` lokaal en in CI hetzelfde resultaat geeft. De pre-commit hook blokkeert niet op warnings: tussentijds werk committen kan, CI is de poort.

Brengt een update van een ESLint-plugin nieuwe warnings mee, los ze dan op in de PR met die update, of zet de regel daar bewust uit in `eslint.config.mjs`, met de reden erbij.

### TypeScript

```bash
# Type-check all packages
pnpm type-check

# Type-check specific package
pnpm --filter @dsn-starter-kit/components-react type-check
```

Dit is `pnpm -r type-check`: elk package met een `type-check`-script draait zijn eigen `tsc --noEmit`. Draai altijd eerst `pnpm build`.

**Bij een nieuw package met TypeScript-bronbestanden: geef het een `type-check`-script.** `pnpm -r` slaat packages zonder dat script stilzwijgend over, zonder waarschuwing. Zo bleef `packages/storybook` lange tijd volledig ongecontroleerd in CI.

Onder dat ene commando zitten wel verschillende tsconfigs, en dat verschil blijft belangrijk. Alle checks erven dezelfde strenge instellingen uit de root `tsconfig.json` (`strict`, `noImplicitReturns`), maar ze kijken naar andere bestanden. De storybook-tsconfig include't alleen `packages/storybook/src` en `.storybook`, en lost `@dsn-starter-kit/components-react` op via de `types`-entry in de package.json, dus via de gebouwde `dist/*.d.ts`. De Vite-alias naar `../components-react/src` in `.storybook/main.ts` geldt alleen tijdens de build, niet voor `tsc`.

Gevolg: de storybook-check ziet de broncode van componenten nooit, hij controleert de stories tegen de gebouwde `dist`. Bouw dus opnieuw voordat je hem vertrouwt na een wijziging in componentcode.

#### Eerst bouwen, dan type-checken

**`pnpm build` staat vóór `pnpm type-check` en is niet optioneel.** `components-web` importeert acht `*.generated.ts`-bestanden die `scripts/build-css.js` tijdens de build aanmaakt, en die staan in `.gitignore`. Op een verse checkout faalt `pnpm type-check` zonder voorafgaande build met tien fouten, waarvan negen `TS2307` (`Cannot find module './button-styles.generated'`). Die hebben niets met je wijziging te maken.

Repareer ze dus niet met een stub-`.d.ts`, een `@ts-ignore` of een lossere tsconfig: draai de build. Zo'n "fix" maskeert vanaf dat moment ook échte typefouten.

Een build vangt daarnaast dingen die geen enkele type-check ziet: een kapotte `.docs.mdx` of een ontbrekende entry in de `exports`-map van `components-html` breekt pas daar.

### Prettier

```bash
# Format all files
pnpm format

# Check formatting
pnpm format:check
```

### CI/CD-pipeline

GitHub Actions-workflow (`.github/workflows/ci.yml`):

De eerste job, "Lint, Test & Build", draait in deze volgorde:

1. **Lint**: `pnpm lint`
2. **Format**: `pnpm format:check`
3. **Build**: `pnpm build`, alle packages. Staat vóór de type-check, omdat de build bronbestanden genereert die de type-check nodig heeft.
4. **Type-check**: `pnpm type-check`
5. **Test**: `pnpm test`. De job installeert eerst Playwright Chromium, omdat `tests/scoped-tokens.test.ts` de scoped tokens in een echte browser meet.

Is die job groen, dan volgen drie aparte jobs:

- **Figma**: bouwt de Figma-keten (`pnpm build:figma`, met Playwright Chromium) en draait `pnpm test:figma-plugin`.
- **Storybook-tests**: draait de test-runner over alle stories, met axe. Zie [Toegankelijkheid testen](./05-storybook-configuration.md#toegankelijkheid-testen).
- **Chromatic**: visuele tests.

Alle controles moeten slagen voordat er naar main wordt gemerged.

### Figma-plugin wijzigen: het snapshot-vangnet

De smoke test controleert gedrag dat iemand heeft bedacht. Wat hij niet ziet, is dat een refactor de uitkomst ergens anders een fractie verschuift. Daarvoor is er een golden master, alleen lokaal:

```bash
pnpm figma:snapshot          # before your change: baseline in .figma-snapshot/
pnpm figma:snapshot:compare  # after your change: names every file that differs
```

Vastgelegd worden de JSON van de generators (zonder `generatedAt`) en de eindstand van de mock na de smoke test, met elke laag, variable en property. Een refactor die het gedrag niet verandert, laat alles byte voor byte gelijk.

- **Leg de baseline vast op code waar je nog niets aan veranderd hebt.** Staan er al wijzigingen, zet ze dan eerst opzij met `git stash -u`.
- **Wil je de uitkomst bewust veranderen,** maak dan na je wijziging een nieuwe baseline.
- **Verschillen van een fractie van een pixel in tekstbreedtes** (bijv. `207.23` tegenover `207.84`) komen meestal van het netwerk: de matrices laden Fira Sans van Google Fonts, en zonder dat font meet Chromium met een fallback. Controleer dan of `main` zelf ook afwijkt.
- **Zonder netwerk** kun je de plugin alsnog vergelijken: draai de smoke test op beide versies tegen dezelfde JSON, met `FIGMA_SNAPSHOT=<bestand> pnpm test:figma-plugin`, en vergelijk de twee bestanden.

Het vangnet draait niet in CI. De baseline is een momentopname van jouw werkkopie, en de meting hangt af van het font en de browser op die machine.

---

## Goede gewoonten

### Componenten ontwikkelen

1. **Begin met tokens**: definieer de component-tokens voordat je CSS schrijft
2. **Mobile-first**: ontwerp eerst voor kleine schermen
3. **Toegankelijkheid**: gebruik semantische HTML en ARIA-attributen
4. **Test grondig**: schrijf tests voor alle props en toestanden
5. **Documenteer**: werk Storybook en de markdown-docs bij

### Tokens ontwikkelen

1. **Gebruik verwijzingen**: component-tokens verwijzen naar semantische tokens
2. **Consistente namen**: volg de naamgevingsconventie
3. **Documenteer waarden**: licht ingewikkelde berekeningen toe
4. **Test de thema's**: controleer tokens in alle combinaties van thema en modus

### Code review

Voordat je een PR indient:

- [ ] Alle tests slagen
- [ ] TypeScript compileert zonder fouten
- [ ] ESLint slaagt
- [ ] Prettier is toegepast
- [ ] Documentatie is bijgewerkt
- [ ] Storybook-stories zijn toegevoegd of bijgewerkt
- [ ] Geen fouten of waarschuwingen in de console
- [ ] Forced-colors mode gecontroleerd (Chrome DevTools → Rendering → `forced-colors: active`): iconen zichtbaar, kleur-afhankelijke elementen onderscheidbaar

---

## Gerelateerde documentatie

- **[Architectuur](./01-architecture.md)**: token-architectuur
- **[Design tokens-referentie](./02-design-tokens-reference.md)**: welke tokens er zijn, en wanneer je welke gebruikt
- **[Componenten](./03-components.md)**: overzicht van alle componenten en hun bronbestanden
- **[Storybook-configuratie](./05-storybook-configuration.md)**: opzet van de documentatie
