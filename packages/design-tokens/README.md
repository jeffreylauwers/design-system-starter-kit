# @dsn-starter-kit/design-tokens

Design tokens voor het design system: de enige bron van waarheid voor kleuren, typografie, ruimte, maten, randen, schaduwen en meer.

## Architectuur

Tokens zijn geordend in een **configuratiemodel met drie assen**:

| As              | Waarden                        | Raakt                                                  |
| --------------- | ------------------------------ | ------------------------------------------------------ |
| **Thema**       | `start`, `wireframe`, ...      | Alle tokens (typografie, ruimte, randen, focus, kleur) |
| **Modus**       | `light`, `dark`                | Alleen kleur-tokens                                    |
| **Projecttype** | `default`, `information-dense` | Welke schalen fluid zijn: lettergroottes en ruimte     |

Dat geeft een matrix van configuraties: **thema × modus × projecttype**.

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
- **Projecttype**: density. `default` laat lettergroottes en ruimte meegroeien met de viewport, `information-dense` (dashboards, datatabellen) houdt beide vast.

## Mappenstructuur

```
src/tokens/
├── themes/                       # Every folder here is a theme, found by the build
│   ├── start/                    # Default theme, on :root
│   │   ├── base.json             # Typography, min/max font sizes and spacing, sizing, borders, focus
│   │   ├── theme.config.json     # Display name and base color per color group, source of the color groups
│   │   ├── colors-light.json     # Light mode colors (color groups generated)
│   │   └── colors-dark.json      # Dark mode colors (color groups generated)
│   └── wireframe/                # Wireframe/prototype theme
│       ├── base.json             # System fonts, minimal borders
│       ├── colors-light.json     # Grayscale palette
│       └── colors-dark.json      # Inverted grayscale
├── project-types/
│   ├── default/
│   │   ├── typography.json       # fluid() font sizes
│   │   └── space.json            # fluid() spacing
│   └── information-dense/
│       ├── typography.json       # Fixed font sizes (the min values)
│       └── grid.json             # Compact grid gutter
└── components/
    └── form-control.json         # Component-level semantic tokens
```

## Soorten tokens

### In de basis van het thema (`themes/*/base.json`)

- **Viewport**: `dsn.viewport.min-inline-size` (360px) en `max-inline-size` (1440px), het bereik van de fluid-schaal
- **Typografie**: fonts, gewichten, regelhoogtes, en per lettergrootte een min- en max-waarde (`dsn.text.font-size.min.*` / `max.*`)
- **Ruimte**: vijf soorten (block, inline, text, column, row), elke maat met een min- en max-waarde (`dsn.space.*.min.*` / `max.*`). De maat zelf (`dsn.space.block.md`) verwijst naar de min-waarde, en is dus vast tenzij een projecttype hem fluid maakt
- **Maten**: icoongroottes (gekoppeld aan de typografie)
- **Randen**: afronding en dikte
- **Focus**: toegankelijke focusindicatoren
- **Formuliercontrols**: structurele tokens (ruimte, randen)

### In de kleuren van het thema (`themes/*/colors-*.json`)

- **Kleuren**: 10 semantische kleurgroepen met alle toestanden
  - Neutral, Accent 1-3, Action 1-2, Positive, Negative, Warning, Info
  - Elk met: bg, border, color × document, subtle, default, hover, active
  - Plus inverse varianten voor donkere achtergronden

### Gegenereerde kleurgroepen (`themes/*/theme.config.json`)

De kleurgroepen van Start worden niet met de hand geschreven. `theme.config.json` legt per groep één basiskleur vast, of een verwijzing naar een andere groep, en [`@dsn-starter-kit/theme-engine`](../theme-engine) leidt daaruit alle 30 tokens per groep en modus af, met de contrastregels van WCAG (tekst 4.5:1, randen 3:1, inverse tekst 4.5:1 op alle zes inverse achtergronden):

```json
{
  "colors": {
    "intensity": 1,
    "groups": {
      "neutral": {
        "base": "oklch(0.464 0 0)",
        "lock": ["color-default", "border-default", "inverse-bg-default"]
      },
      "accent-1": {
        "base": "oklch(0.468 0.164 255.8)",
        "lock": ["color-default", "border-default", "inverse-bg-default"]
      },
      "accent-2": { "alias": "accent-1" },
      "action-2": { "alias": "action-1" }
    }
  }
}
```

- `base` is elke CSS-kleur. Start gebruikt `oklch()` voor alle groepen, ook neutral (chroma 0): in hex verschuift de tint van de rode en oranje kleuren zichtbaar
- `alias` laat de groep token voor token naar een andere groep verwijzen, inclusief de inverse groep. Die groep mag zelf ook weer een groep volgen. In Start volgen accent-2, accent-3 en action-1 accent-1, en action-2 volgt action-1
- `intensity` schaalt de chroma van elke groep
- `lock` zet de basiskleur in de lichte modus precies op `color-default`, `border-default` en/of `inverse-bg-default`. In Start staan alle groepen met een eigen basiskleur op alle drie de rollen vast. Optioneel per groep sturen `curves` en `linkedLightness` de lichtheid, chroma en tint; Start gebruikt ze niet. Zie de [README van theme-engine](../theme-engine/README.md#themaconfig)

De vier signaalkleuren liggen in OKLCH zo gelijkmatig over de tintcirkel als hun betekenis toelaat: blauw 255,8° (accent-1 en info, dezelfde basiskleur maar losse groepen), rood 20° (negative), oker 75° (warning) en groen 155° (positive). Met alle drie de rollen vastgezet moet elke basiskleur 4,5:1 halen op `bg-default`; daardoor liggen ze allemaal rond lichtheid L 0,5, en is warning een donker oker in plaats van geel.

Wil je een kleur veranderen, pas dan `theme.config.json` aan en draai:

```bash
pnpm --filter @dsn-starter-kit/design-tokens generate:colors
```

Het script schrijft alleen `$value` in `dsn.color.{group}` en `dsn.color.{group}-inverse`. `$type`, `$description`, de volgorde van de keys en alle andere tokens in `colors-*.json` (shadow, transparent, focus, form-control, heading, backdrop) blijven zoals ze zijn; die bewerk je dus in de JSON zelf. De build draait het script ook; in CI controleert hij alleen (`validate:colors`) en faalt hij als de JSON niet bij de config past. De gegenereerde JSON is ingecheckt, zodat het gepubliceerde package niet van de engine afhangt.

Een thema zonder `theme.config.json`, zoals Wireframe, houdt met de hand geschreven kleuren.

### In het projecttype (`project-types/*/`)

Een projecttype bepaalt per maat of die meegroeit met de viewport. `fluid({min}, {max})` groeit van de min-waarde bij 360px naar de max-waarde bij 1440px; de transform `dsn/fluid` in `src/config/config.js` maakt daar een `clamp()` van. Een gewone verwijzing naar de min-waarde blijft vast.

```json
"md": { "$value": "fluid({dsn.text.font-size.min.md}, {dsn.text.font-size.max.md})" }
```

| Projecttype         | Lettergroottes | Ruimte     |
| ------------------- | -------------- | ---------- |
| `default`           | fluid          | fluid      |
| `information-dense` | vast (min)     | vast (min) |

## Installatie

```bash
pnpm add @dsn-starter-kit/design-tokens
```

## Gebruik

### CSS custom properties

```css
/* Full configuration (recommended) */
@import '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css';

/* Or use backward-compatible aliases */
@import '@dsn-starter-kit/design-tokens/css'; /* → start-light-default */
@import '@dsn-starter-kit/design-tokens/css/dark'; /* → start-dark-default */
```

### Beschikbare configuraties

| Configuratie                        | Beschrijving                                    |
| ----------------------------------- | ----------------------------------------------- |
| `start-light-default`               | Start, lichte modus, fluid tekst en ruimte      |
| `start-light-information-dense`     | Start, lichte modus, vaste tekst en ruimte      |
| `start-dark-default`                | Start, donkere modus, fluid tekst en ruimte     |
| `start-dark-information-dense`      | Start, donkere modus, vaste tekst en ruimte     |
| `wireframe-light-default`           | Wireframe, lichte modus, fluid tekst en ruimte  |
| `wireframe-light-information-dense` | Wireframe, lichte modus, vaste tekst en ruimte  |
| `wireframe-dark-default`            | Wireframe, donkere modus, fluid tekst en ruimte |
| `wireframe-dark-information-dense`  | Wireframe, donkere modus, vaste tekst en ruimte |

### SCSS

```scss
@import '@dsn-starter-kit/design-tokens/dist/scss/start-light-default';

/* Or backward-compatible */
@import '@dsn-starter-kit/design-tokens/scss';
```

### JavaScript / TypeScript

```ts
import tokens from '@dsn-starter-kit/design-tokens/dist/js/start-light-default';

// Or backward-compatible
import tokens from '@dsn-starter-kit/design-tokens';
```

### Van thema wisselen tijdens het gebruik

De eenvoudigste manier is met classes: importeer `css` plus de bestanden uit `css/scoped/` en zet `dsn-theme-{theme}`, `dsn-mode-dark` en `dsn-density-dense` op een container. Zie "Thema's" in [`docs/00-getting-started.md`](../../docs/00-getting-started.md).

Elk scoped bestand bevat de tokens die op zijn as verschillen, plus elk token dat daarnaar verwijst, ook de component-tokens, gekopieerd uit de volledige configuraties. De build leidt ze af in `src/config/scoped.js`, met de regels uit `@dsn-starter-kit/theme-engine` (`scoped.ts`), en `tests/scoped-tokens.test.ts` controleert in Chromium dat de classes dezelfde waarden geven als de volledige configuratie (zie DR-2026-18).

Je kunt ook het CSS-bestand van de volledige configuratie dynamisch verwisselen:

```ts
function loadTheme(theme: string, mode: string, projectType: string) {
  const configName = `${theme}-${mode}-${projectType}`;

  // Remove existing theme stylesheet
  document.querySelector('[data-dsn-theme]')?.remove();

  // Load new configuration
  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = `/path/to/design-tokens/dist/css/${configName}.css`;
  link.setAttribute('data-dsn-theme', configName);
  document.head.appendChild(link);
}

// Example: Switch to wireframe dark mode
loadTheme('wireframe', 'dark', 'default');
```

## Uitvoerformaten

De tokens worden gebouwd met [Style Dictionary](https://amzn.github.io/style-dictionary/) en geëxporteerd als:

| Formaat               | Padpatroon                                     |
| --------------------- | ---------------------------------------------- |
| CSS custom properties | `dist/css/{theme}-{mode}-{projectType}.css`    |
| SCSS-variabelen       | `dist/scss/_{theme}-{mode}-{projectType}.scss` |
| JavaScript-module     | `dist/js/{theme}-{mode}-{projectType}.js`      |
| TypeScript-definities | `dist/js/{theme}-{mode}-{projectType}.d.ts`    |
| JSON                  | `dist/json/{theme}-{mode}-{projectType}.json`  |

### Aliassen voor achterwaartse compatibiliteit

Voor bestaande gebruikers blijven deze aliassen bestaan:

| Alias                            | Verwijst naar               |
| -------------------------------- | --------------------------- |
| `dist/css/variables.css`         | `start-light-default.css`   |
| `dist/css/variables-dark.css`    | `start-dark-default.css`    |
| `dist/scss/_variables.scss`      | `_start-light-default.scss` |
| `dist/scss/_variables-dark.scss` | `_start-dark-default.scss`  |
| `dist/js/tokens.js`              | `start-light-default.js`    |
| `dist/js/tokens-dark.js`         | `start-dark-default.js`     |

## Een nieuw thema toevoegen

Een thema is een map. De build vindt elke map in `src/tokens/themes/`, dus je hoeft niets te registreren.

De snelste manier om er een te maken is de [themaconfigurator](https://jeffreylauwers.github.io/design-system-starter-kit/theme-configurator/): stel kleuren, typografie, ruimte, vorm, schaduw, focus en beweging in met een live preview, en download het thema als zip met deze map, of als één CSS-bestand voor een project dat de npm-packages gebruikt. De [README](../theme-configurator/README.md#thema-integreren) beschrijft de stappen. Met de hand:

1. Kopieer Start als startpunt:

   ```bash
   cp -r src/tokens/themes/start src/tokens/themes/my-theme
   ```

   Een themamap heeft `base.json`, `colors-light.json` en `colors-dark.json` nodig; `theme.config.json` is optioneel. De mapnaam is de id van het thema in classnamen (`dsn-theme-my-theme`), bestandsnamen en importpaden: kleine letters, cijfers en enkele koppeltekens, beginnend met een letter.

2. Geef het thema een weergavenaam in `theme.config.json`:

   ```json
   {
     "name": "My theme",
     "colors": { "intensity": 1, "groups": { "...": {} } }
   }
   ```

   Storybook toont hem in de themaknop van de toolbar. Zonder `name`, of zonder `theme.config.json` (zoals bij Wireframe), gebruikt de build de mapnaam: `my-theme` wordt "My theme".

3. Pas de tokens aan. Houd `theme.config.json` om de kleurgroepen uit basiskleuren te genereren (zie "Gegenereerde kleurgroepen"), of verwijder het om ze met de hand te schrijven. De themaconfigurator schrijft deze vier bestanden voor je, in `start/` of in een eigen map van het thema.

4. Bouw:

   ```bash
   pnpm build
   ```

Wat er uit de map volgt, zonder verdere wijzigingen:

- Vier volledige configuraties, `my-theme-{light|dark}-{default|information-dense}`, als CSS, SCSS, JS en JSON.
- `css/scoped/my-theme-light` en `css/scoped/my-theme-dark` voor de class `dsn-theme-my-theme`. De exports-map heeft een wildcard voor `./css/scoped/*`, dus `package.json` heeft geen nieuwe entries nodig.
- Lichte kleuren in een Hero met een afbeelding: `css/scoped/hero-image` bevat alle thema's, en `hero.css` importeert dat ene bestand. `css/scoped/{theme}-hero-image-light` bestaat nog per thema.
- `dist/json/themes.json` (export `@dsn-starter-kit/design-tokens/themes.json`) somt de thema's op met hun naam, Start voorop. De themaknop in de toolbar van Storybook en de themakeuze op de pagina Design Tokens lezen het.
- De tests voor de token-descriptions draaien over elke themamap.

### Figma

`pnpm build:figma` neemt het nieuwe thema ook mee, maar Figma Professional staat 10 modes per collection toe. `dsn/Density` krijgt drie modes per thema (één per density en viewport, zie [DR-2026-14](../../docs/decisions/DR-2026-14-density-collection-draagt-de-theme-as.md)), dus er passen drie thema's. Bij een vierde stopt de Figma-build en zegt hij waarom; CSS, SCSS en JavaScript bouwen gewoon. Een vierde thema in Figma vraagt een andere indeling van de collections, en dat is een beslissing op zich.

### Start vervangen

Start is het thema op `:root` en achter de standaard exports (`css`, `css/dark`, `scss`, de JavaScript-tokens), en het staat in elke lijst voorop. Wil je het systeem tot het jouwe maken, pas dan de bestanden in `src/tokens/themes/start/` en de `name` aan in plaats van de map te hernoemen. De build verwacht een map `start` en stopt met een melding als die ontbreekt.

Wireframe kan blijven als thema met lage detaillering. Haal je het weg, werk dan ook de tests bij die het met Start vergelijken: `tests/scoped-tokens.test.ts` en de smoke test van de Figma-plugin.

## Een nieuw projecttype toevoegen

1. Maak een nieuwe map onder `src/tokens/project-types/`:

   ```
   src/tokens/project-types/my-density/
   └── typography.json
   ```

2. Definieer alle lettergroottes (sm, md, lg, xl, 2xl, 3xl, 4xl). Verwijs naar de min- en max-tokens van het thema: `fluid({min}, {max})` groeit mee met de viewport, één enkele verwijzing blijft vast:

   ```json
   {
     "dsn": {
       "text": {
         "font-size": {
           "sm": { "$value": "fluid({dsn.text.font-size.min.sm}, {dsn.text.font-size.max.sm})" },
           "md": { "$value": "{dsn.text.font-size.min.md}" },
           ...
         }
       }
     }
   }
   ```

   Ruimte werkt op dezelfde manier (zie `project-types/default/space.json`). Zonder bestand voor ruimte blijft de ruimte op de vaste min-waarden van het thema.

3. Werk `src/config/config.js` bij: zet de naam in `projectTypes`, de bestanden in `projectTypeSources` en een class in `densitySelectors`:

   ```js
   const projectTypes = ['default', 'information-dense', 'my-density'];
   ```

4. Bouw.

## Thema's vergeleken

### Start

- **Font**: Fira Sans / Fira Mono
- **Afronding**: 4px (sm), 8px (md), 16px (lg)
- **Kleuren**: volledig merkpalet met blauw, groen, rood en oranje
- **Focus**: gele achtergrond met gestippelde outline (in de stijl van GOV.UK)

### Wireframe

- **Font**: systeemfonts (system-ui, -apple-system, enz.)
- **Afronding**: 2px (sm), 4px (md), 8px (lg): minimaler
- **Kleuren**: alleen grijstinten: alle semantische kleuren verwijzen naar neutral/accent-1
- **Focus**: blauwe outline (standaardstijl van de browser)

### Lettergroottes per projecttype

| Maat | Min (360px) | Max (1440px) | `default`        | `information-dense` |
| ---- | ----------- | ------------ | ---------------- | ------------------- |
| sm   | 14px        | 17.5px       | fluid, min → max | 14px                |
| md   | 16px        | 20px         | fluid, min → max | 16px                |
| lg   | 20px        | 25px         | fluid, min → max | 20px                |
| xl   | 24px        | 30px         | fluid, min → max | 24px                |
| 2xl  | 32px        | 40px         | fluid, min → max | 32px                |
| 3xl  | 40px        | 50px         | fluid, min → max | 40px                |
| 4xl  | 48px        | 60px         | fluid, min → max | 48px                |

Ruimte volgt hetzelfde patroon, met max = min × 1,25 (maten van 1px en 2px blijven vast). Zie de pagina Design Tokens in Storybook voor de volledige schaal, en `docs/02-design-tokens-reference.md` voor de uitleg.

## Bouwen

```bash
pnpm --filter @dsn-starter-kit/design-tokens build
```

## Storybook

Storybook heeft drie knoppen in de toolbar:

- **Theme**: wisselen tussen de thema's in `dist/json/themes.json` (Start en Wireframe, plus elke themamap die je toevoegt)
- **Mode**: wisselen tussen licht en donker
- **Density**: wisselen tussen Default (fluid) en Information Dense (vast)

Het component TokenTable toont de live berekende CSS-waarden, die meeveranderen als je deze instellingen wijzigt.

## Licentie

MIT
