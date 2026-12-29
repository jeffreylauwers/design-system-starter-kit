# Architectuur

**Laatst bijgewerkt:** 23 december 2026

Dit document beschrijft de architectuur van de Design System Starter Kit: het tokensysteem, het configuratiemodel en de indeling van de repository.

---

## Inhoud

1. [Projectoverzicht](#projectoverzicht)
2. [Indeling van de repository](#indeling-van-de-repository)
3. [Token-architectuur](#token-architectuur)
4. [Configuratiemodel met drie assen](#configuratiemodel-met-drie-assen)
5. [Thema's](#themas)
6. [Naamgeving van tokens](#naamgeving-van-tokens)

---

## Projectoverzicht

### Gegevens van de repository

- **Naam:** `design-system-starter-kit`
- **Package-scope:** `@dsn-starter-kit/*` (per organisatie aan te passen bij een fork)
- **Package manager:** PNPM (met workspaces)
- **Licentie:** MIT
- **Doel:** een design system starter kit voor organisaties, klaar voor productie

### Uitgangspunten

- **Schaalbaar:** vanaf de eerste dag gebouwd om te groeien
- **Themeerbaar:** meerdere thema's en lichte en donkere modus
- **Toegankelijk:** vanaf het begin volgens WCAG
- **Los van een framework:** tokens werken overal
- **Prettig voor ontwikkelaars:** duidelijke namen, goede developer experience
- **Mobile-first:** responsive, vanaf het kleinste scherm opgebouwd

---

## Indeling van de repository

```
design-system-starter-kit/
├── .github/
│   └── workflows/
│       ├── ci.yml                # Lint, type-check, test, build
│       └── release.yml
├── .husky/
│   └── pre-commit               # Draait lint-staged
├── packages/
│   ├── design-tokens/           # @dsn-starter-kit/design-tokens
│   │   └── src/
│   │       ├── config/
│   │       │   ├── build.js     # Build-script voor alle configuraties
│   │       │   ├── build-figma.js # Schrijft dist/figma/variables.json
│   │       │   ├── figma.js     # Token -> Figma variable conversie
│   │       │   ├── generate-colors.js # Kleurgroepen uit theme.config.json
│   │       │   └── config.js    # Configuratiematrix
│   │       └── tokens/
│   │           ├── themes/
│   │           │   ├── start/
│   │           │   │   ├── base.json          # Typografie, ruimte, maten, randen, focus
│   │           │   │   ├── theme.config.json  # Basiskleur per kleurgroep (bron)
│   │           │   │   ├── colors-light.json  # Kleuren lichte modus (kleurgroepen gegenereerd)
│   │           │   │   └── colors-dark.json   # Kleuren donkere modus (kleurgroepen gegenereerd)
│   │           │   └── wireframe/
│   │           │       ├── base.json          # Systeemfonts, minimale randen
│   │           │       ├── colors-light.json  # Grijstinten
│   │           │       └── colors-dark.json   # Omgekeerde grijstinten
│   │           ├── project-types/
│   │           │   ├── default/
│   │           │   │   └── typography.json    # Fluid clamp()-lettergroottes
│   │           │   └── information-dense/
│   │           │       └── typography.json    # Vaste lettergroottes
│   │           └── components/
│   │               ├── alert.json
│   │               ├── button.json
│   │               ├── checkbox.json
│   │               ├── checkbox-group.json
│   │               ├── checkbox-option.json
│   │               ├── code-block.json
│   │               ├── color-swatch.json
│   │               ├── date-input.json
│   │               ├── date-input-group.json
│   │               ├── form-field.json
│   │               ├── form-field-description.json
│   │               ├── form-field-error-message.json
│   │               ├── form-field-label.json
│   │               ├── form-field-label-suffix.json
│   │               ├── form-field-status.json
│   │               ├── heading.json
│   │               ├── link.json
│   │               ├── note.json
│   │               ├── option-label.json
│   │               ├── ordered-list.json
│   │               ├── paragraph.json
│   │               ├── password-input.json
│   │               ├── radio.json
│   │               ├── radio-group.json
│   │               ├── radio-option.json
│   │               ├── search-input.json
│   │               ├── select.json
│   │               ├── status-badge.json
│   │               ├── text-area.json
│   │               ├── text-input.json
│   │               ├── time-input.json
│   │               └── unordered-list.json
│   ├── core/                    # @dsn-starter-kit/core
│   ├── components-html/         # @dsn-starter-kit/components-html
│   │   ├── manifest.json        # Componentmanifest los van een framework (AI + tooling), gegenereerd
│   │   ├── manifest.d.ts        # TypeScript-types voor manifest.json
│   │   ├── manifest-schema.json # JSON Schema voor manifest.json (editors + controle in de build)
│   │   └── src/{component}/{component}.manifest.json # Bron: één manifest-entry per component
│   ├── components-react/        # @dsn-starter-kit/components-react
│   │   └── scripts/
│   │       └── generate-icons.js # Genereert de icon-registry
│   ├── components-web/          # @dsn-starter-kit/components-web (uitgefaseerd)
│   ├── figma-sync/              # Genereert Figma node specs uit de HTML/CSS-laag
│   │   └── src/                 # Volledige indeling: "Opbouw van de code" in de README
│   │       ├── extract.js       # Headless render per variant
│   │       ├── dom-walker.js    # Draait in de browser, leest computed styles
│   │       ├── convert.js       # Computed DOM -> Figma node spec
│   │       ├── to-figma.js      # Stelt de spec van de component set samen
│   │       ├── browser-tokens.js # Cascade nabootsen: welk token leverde de waarde
│   │       ├── variable-index.js # CSS custom property -> Figma variable
│   │       ├── bindings.js      # Figma-veld kiezen, waarde verifiëren, report
│   │       └── matrices/        # Variant-matrix per component
│   ├── figma-plugin/            # Schrijft de gegenereerde JSON naar Figma
│   │   ├── manifest.json        # Plugin-manifest (importeren in Figma Desktop)
│   │   ├── scripts/             # Mock van de Plugin API, smoke test, kleurmeting
│   │   └── src/                 # Volledige indeling: "Opbouw van de code" in de README
│   │       ├── contract.js      # Wat de JSON betekent, gedeeld met de generators
│   │       └── components.js    # Import van een component set (volgorde van de stappen)
│   ├── theme-engine/            # Kleurgroepen in OKLCH, contrastregels, fluid-schaal (privé, geen build)
│   ├── codemods/                # Codemods voor breaking changes in klassen, tokens, importpaden (privé, geen build)
│   ├── theme-configurator/      # Themaconfigurator (Vite + React), op GitHub Pages
│   └── storybook/               # Documentatiesite
│       ├── .storybook/
│       │   ├── main.ts          # Storybook-config + multilevel-sort
│       │   ├── preview.ts       # Decorator, toolbar-knoppen, storySort
│       │   ├── preview-head.html # Script dat tokens dynamisch laadt
│       │   └── preview-body.css # Stijlen van het preview-iframe
│       └── src/
│           ├── {Component}.stories.tsx  # Stories per component
│           ├── {Component}.docs.mdx     # MDX-docspagina (gekoppeld aan de stories)
│           └── {Component}.docs.md      # Nederlandse documentatie
├── docs/
│   ├── README.md                # Deze documentatie-index
│   ├── 01-architecture.md       # Dit bestand
│   ├── 02-design-tokens-reference.md
│   ├── 03-components.md
│   ├── 04-development-workflow.md
│   ├── 05-storybook-configuration.md
│   ├── decisions/               # Beslisdocumenten (DR-YYYY-NN)
│   └── changelog.md
├── eslint.config.mjs            # ESLint flat config (negeert *.generated.*)
├── tsconfig.json                # TypeScript-config in de root
├── vitest.config.ts             # Testconfiguratie
├── package.json
├── pnpm-workspace.yaml
└── LICENSE (MIT)
```

---

## Token-architectuur

### Drie niveaus

#### 1. Primitief niveau (LEEG)

**Besluit:** Vooralsnog geen laag met primitieve tokens. De waarden staan direct in de semantische tokens.

**Reden:** Er wordt gestart vanuit de semantische laag. Heeft een organisatie specifieke huisstijl-opties dan kunnen deze een plek krijgen als primitive token. En dan kan een semantische token hiernaar verwijzen.

#### 2. Semantisch niveau (`dsn.*`)

**Doel:** betekenisvolle tokens, los van een merk

**Prefix:** `dsn` (Design System Name)

**Voorbeelden:** `dsn.color.neutral.*`, `dsn.space.block.*`, `dsn.text.font-size.*`

#### 3. Componentniveau (`dsn.button.*`, enz.)

**Doel:** tokens per component

**Verwijst naar:** alleen semantische tokens

**Voorbeelden:** `dsn.button.strong.background-color`, `dsn.button.size.small.font-size`

### Token-hiërarchie

```
Component CSS → Component Tokens → Semantic Tokens → Values
```

**Waarom component-tokens:**

- De stijl van een component staat op één plek
- Eenvoudig te themen (pas tokens aan, niet de CSS)
- Ondersteuning voor meerdere merken
- In lijn met de standaarden voor design tokens
- Een schaalbare architectuur

---

## Configuratiemodel met drie assen

### Overzicht

Tokens zijn geordend in een **configuratiemodel met drie assen**, dat flexibele thema's mogelijk maakt:

| As              | Waarden                        | Raakt                                                  |
| --------------- | ------------------------------ | ------------------------------------------------------ |
| **Thema**       | `start`, `wireframe`, ...      | Alle tokens (typografie, ruimte, randen, focus, kleur) |
| **Modus**       | `light`, `dark`                | Alleen kleur-tokens                                    |
| **Projecttype** | `default`, `information-dense` | Welke schalen fluid zijn: lettergroottes en ruimte     |

Dat geeft een matrix van configuraties: **thema × modus × projecttype**. Met twee thema's zijn dat er acht:

```
start-light-default
start-light-information-dense
start-dark-default
start-dark-information-dense
wireframe-light-default
wireframe-light-information-dense
wireframe-dark-default
wireframe-dark-information-dense
```

### Waarom drie assen?

- **Thema**: bepaalt de visuele identiteit. Verschillende klanten of producten kunnen een eigen thema hebben en toch dezelfde componentbibliotheek delen.
- **Modus**: lichte en donkere kleurschema's. Gebruikers wisselen van modus zonder van thema te wisselen.
- **Projecttype**: density. `default` laat lettergroottes en ruimte meegroeien met de viewport (360px → 1440px), `information-dense` (dashboards, datatabellen) houdt beide vast. De minimum- en maximumwaarden per maat staan in het thema; het projecttype bepaalt alleen welke maten ze fluid gebruiken. Zie de sectie over de fluid-schaal in `02-design-tokens-reference.md`.

### Verdeling over de token-bestanden

| Categorie                                     | Locatie                                | As                           |
| --------------------------------------------- | -------------------------------------- | ---------------------------- |
| Typografie (font-family, weight, line-height) | `themes/{name}/base.json`              | Thema                        |
| Ruimte (min/max per maat)                     | `themes/{name}/base.json`              | Thema                        |
| Fluid ruimte                                  | `project-types/default/space.json`     | Projecttype                  |
| Maten                                         | `themes/{name}/base.json`              | Thema                        |
| Randen                                        | `themes/{name}/base.json`              | Thema                        |
| Focus                                         | `themes/{name}/base.json`              | Thema                        |
| Kleuren                                       | `themes/{name}/colors-{mode}.json`     | Thema + modus                |
| Lettergroottes (min/max per maat)             | `themes/{name}/base.json`              | Thema                        |
| Lettergroottes (fluid of vast)                | `project-types/{name}/typography.json` | Projecttype                  |
| Component-tokens                              | `components/*.json`                    | n.v.t. (verwijst naar boven) |

### Buildsysteem

Het buildsysteem genereert alle configuraties automatisch:

```javascript
// config.js
// Every folder in src/tokens/themes/, Start first (see themes.js)
const themes = discoverThemes('src/tokens/themes'); // ['start', 'wireframe']
const modes = ['light', 'dark'];
const projectTypes = ['default', 'information-dense'];

// Generates one full configuration per combination
for (const theme of themes) {
  for (const mode of modes) {
    for (const projectType of projectTypes) {
      buildConfig(`${theme}-${mode}-${projectType}`, {
        sources: [
          `themes/${theme}/base.json`,
          `themes/${theme}/colors-${mode}.json`,
          `project-types/${projectType}/typography.json`,
          'components/*.json',
        ],
      });
    }
  }
}
```

**Uitvoer:**

- `dist/css/{theme}-{mode}-{projectType}.css` (8 bestanden)
- `dist/scss/_{theme}-{mode}-{projectType}.scss` (8 bestanden)
- `dist/js/{theme}-{mode}-{projectType}.js` (8 bestanden)
- `dist/js/{theme}-{mode}-{projectType}.d.ts` (8 bestanden)
- `dist/json/{theme}-{mode}-{projectType}.json` (8 bestanden)
- Plus aliassen voor achterwaartse compatibiliteit

### Achterwaartse compatibiliteit

Voor bestaande gebruikers blijven deze aliassen bestaan:

| Alias                            | Verwijst naar               |
| -------------------------------- | --------------------------- |
| `dist/css/variables.css`         | `start-light-default.css`   |
| `dist/css/variables-dark.css`    | `start-dark-default.css`    |
| `dist/scss/_variables.scss`      | `_start-light-default.scss` |
| `dist/scss/_variables-dark.scss` | `_start-dark-default.scss`  |
| `dist/js/tokens.js`              | `start-light-default.js`    |
| `dist/js/tokens-dark.js`         | `start-dark-default.js`     |

---

## Thema's

### Beschikbare thema's

#### Start (standaard)

Het volledige standaardthema, met merkkleuren en een verzorgde stijl.

- **Font**: Fira Sans / Fira Mono
- **Afronding**: 4px (sm), 8px (md), 16px (lg)
- **Kleuren**: volledig merkpalet met blauw, groen, rood en oranje
- **Focus**: gele achtergrond met gestippelde outline (in de stijl van GOV.UK)

#### Wireframe

Een minimaal thema voor prototypes en ontwikkeling.

- **Font**: Comic Sans MS (zodat duidelijk is dat het een wireframe is)
- **Afronding**: 2px (sm), 4px (md), 8px (lg): minimaler
- **Randdikte**: 2px (thin), 4px (medium), 8px (thick): dikker dan Start
- **Kleuren**: puur zwart en wit: alle kleurschalen (accent, action, info, positive, negative, warning) verwijzen naar neutral
- **Lichte modus**: achtergronden #FFFFFF, tekst en randen #000000
- **Donkere modus**: achtergronden #000000, tekst en randen #FFFFFF
- **Focus**: gele (#ffdd00) achtergrond met een doorgetrokken zwarte of witte outline

### Een nieuw thema toevoegen

1. Maak een nieuwe map onder `src/tokens/themes/`:

   ```
   src/tokens/themes/my-theme/
   ├── base.json
   ├── colors-light.json
   └── colors-dark.json
   ```

2. Kopieer een bestaand thema als startpunt:

   ```bash
   cp -r src/tokens/themes/start src/tokens/themes/my-theme
   ```

3. Zet de weergavenaam als `name` in `theme.config.json`. Zonder naam gebruikt de build de mapnaam.

4. Pas de tokenwaarden in de bestanden van het nieuwe thema aan.

5. Bouw:
   ```bash
   pnpm --filter @dsn-starter-kit/design-tokens build
   ```

Registreren is niet nodig: de build vindt de map, en de volledige configuraties, scoped bestanden, exports (een wildcard voor `./css/scoped/*`) en de themaknop in Storybook volgen vanzelf. Zie "Een nieuw thema toevoegen" in [`packages/design-tokens/README.md`](../packages/design-tokens/README.md), ook voor het vervangen van Start en de grens die Figma aan het aantal thema's stelt.

### Een nieuw projecttype toevoegen

1. Maak een nieuwe map onder `src/tokens/project-types/`:

   ```
   src/tokens/project-types/my-density/
   └── typography.json
   ```

2. Definieer alle lettergroottes (sm, md, lg, xl, 2xl, 3xl, 4xl). Verwijs naar de min- en max-tokens van het thema: `fluid({min}, {max})` groeit mee met de viewport, één enkele verwijzing blijft vast.

   ```json
   {
     "dsn": {
       "text": {
         "font-size": {
           "sm": {
             "$value": "fluid({dsn.text.font-size.min.sm}, {dsn.text.font-size.max.sm})"
           },
           "md": { "$value": "{dsn.text.font-size.min.md}" }
         }
       }
     }
   }
   ```

   Ruimte werkt op dezelfde manier (zie `project-types/default/space.json`). Zonder bestand voor ruimte valt die terug op de vaste minimumwaarden van het thema.

3. Werk `src/config/config.js` bij: zet de naam in `projectTypes`, de bronbestanden in `projectTypeSources` en een class in `densitySelectors`:

   ```js
   const projectTypes = ['default', 'information-dense', 'my-density'];
   ```

4. Bouw.

### Van thema wisselen tijdens het gebruik

Moet een applicatie tijdens het gebruik van thema wisselen, gebruik dan fetch plus het injecteren van een style-element, voor een betrouwbare CSS-cascade:

```ts
let currentStyleElement: HTMLStyleElement | null = null;

async function loadTheme(theme: string, mode: string, projectType: string) {
  const configName = `${theme}-${mode}-${projectType}`;
  const url = `/path/to/design-tokens/dist/css/${configName}.css`;

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Failed to load: ${url}`);
    const cssText = await response.text();

    // Remove existing dynamic style
    if (currentStyleElement?.parentNode) {
      currentStyleElement.remove();
    }

    // Create new style element with higher specificity
    currentStyleElement = document.createElement('style');
    currentStyleElement.setAttribute('data-dsn-tokens', configName);
    // Use :root:root for higher specificity to override bundled CSS
    currentStyleElement.textContent = cssText.replace(':root', ':root:root');

    // Append to end of head for cascade priority
    document.head.appendChild(currentStyleElement);

    // Dispatch event for components that need to react
    window.dispatchEvent(
      new CustomEvent('dsn-theme-changed', {
        detail: { theme, mode, projectType, configName },
      })
    );
  } catch (error) {
    console.error('Theme load error:', error);
  }
}

// Examples:
loadTheme('start', 'dark', 'default'); // Dark mode
loadTheme('wireframe', 'light', 'default'); // Wireframe theme
loadTheme('start', 'light', 'information-dense'); // Dense typography
```

#### Waarom fetch plus een style-element?

Met `<link>`-tags tijdens het gebruik van thema wisselen kan problemen in de cascade geven als de applicatie ook token-CSS meebundelt via build tools (Vite, webpack). De gebundelde CSS kan na de dynamische `<link>` laden, waardoor de verkeerde waarden winnen.

**Oplossing:**

1. Haal het CSS-bestand met **fetch()** op als tekst
2. **Voeg het in als `<style>`**-element aan het eind van `<head>`
3. **Gebruik de selector `:root:root`** voor een hogere specificiteit
4. **MutationObserver** (optioneel) om te zorgen dat de style als laatste blijft staan als andere scripts stijlen toevoegen

Dit patroon gebruikt de Storybook-configuratie (`preview-head.html`), en het maakt het wisselen van thema betrouwbaar.

---

## Naamgeving van tokens

### Patroon

```
{prefix}.{category}.{concept}.{property}.{state}.{variant}
```

### Volgorde

1. Nestingdiepte (algemeen → specifiek)
2. Toestanden (active, checked, disabled, focus, focus-visible, hover, visited)
3. Varianten (inverse, maten)
4. Alfabetisch binnen hetzelfde niveau

### Voorbeelden

```
dsn.color.neutral.bg-default
dsn.color.neutral.bg-hover
dsn.color.neutral.bg-active
dsn.button.strong.background-color
dsn.button.strong.hover.background-color
dsn.button.size.small.font-size
```

---

## Gerelateerde documentatie

- **[Design tokens-referentie](./02-design-tokens-reference.md)**: alle tokenwaarden en schalen
- **[Componenten](./03-components.md)**: overzicht van alle componenten en hun bronbestanden
- **[Ontwikkelworkflow](./04-development-workflow.md)**: workflow voor token-wijzigingen
