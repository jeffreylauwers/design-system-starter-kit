# @dsn-starter-kit/components-html

Pure HTML/CSS-componenten voor het design system: geen JavaScript nodig.

Gebruik deze componenten in statische HTML-pagina's, templates die op de server worden gerenderd, of elk project zonder JavaScript-framework.

## Kenmerken

- Pure CSS, geen afhankelijkheden van JavaScript
- BEM-naamgeving voor classes
- Gebruikt design tokens via CSS custom properties
- Werkt met elke templatetaal en met statische HTML

## Installatie

```bash
pnpm add @dsn-starter-kit/components-html @dsn-starter-kit/core @dsn-starter-kit/design-tokens
```

## Gebruik

### In HTML

Laad de CSS en zet BEM-classes op gewone HTML-elementen:

```html
<link
  rel="stylesheet"
  href="node_modules/@dsn-starter-kit/design-tokens/dist/css/variables.css"
/>
<link
  rel="stylesheet"
  href="node_modules/@dsn-starter-kit/core/dist/core.css"
/>
<link
  rel="stylesheet"
  href="node_modules/@dsn-starter-kit/components-html/dist/components.css"
/>

<button class="dsn-button dsn-button--strong dsn-button--size-default">
  Opslaan
</button>

<button class="dsn-button dsn-button--default dsn-button--size-small">
  Annuleren
</button>

<button class="dsn-button dsn-button--strong-negative dsn-button--size-default">
  Verwijderen
</button>
```

### In projecten met JavaScript/TypeScript

Het package exporteert de CSS-bestanden van de componenten los:

```tsx
// Import all components
import '@dsn-starter-kit/components-html';

// Or import individual components
import '@dsn-starter-kit/components-html/button';
import '@dsn-starter-kit/components-html/alert';
import '@dsn-starter-kit/components-html/modal-dialog';
```

**Beschikbare exports:**

- `./action-group`: stijlen van ActionGroup
- `./alert`: stijlen van Alert
- `./backdrop`: stijlen van Backdrop
- `./body`: stijlen van Body
- `./breadcrumb-navigation`: stijlen van BreadcrumbNavigation
- `./breakout-section`: stijlen van BreakoutSection
- `./button`: stijlen van Button
- `./button-link`: stijlen van ButtonLink
- `./card`: stijlen van Card
- `./checkbox`: stijlen van Checkbox
- `./checkbox-group`: stijlen van CheckboxGroup
- `./checkbox-option`: stijlen van CheckboxOption
- `./container`: stijlen van Container
- `./data-list`: stijlen van DataList
- `./date-input`: stijlen van DateInput
- `./date-input-group`: stijlen van DateInputGroup
- `./details`: stijlen van Details
- `./dot-badge`: stijlen van DotBadge
- `./drawer`: stijlen van Drawer
- `./file`: stijlen van File
- `./file-input`: stijlen van FileInput
- `./form-field`: stijlen van FormField
- `./form-field-description`: stijlen van FormFieldDescription
- `./form-field-error-message`: stijlen van FormFieldErrorMessage
- `./form-field-label`: stijlen van FormFieldLabel
- `./form-field-status`: stijlen van FormFieldStatus
- `./form-fieldset`: stijlen van FormFieldset
- `./grid`: stijlen van Grid
- `./heading`: stijlen van Heading
- `./heading-group`: stijlen van HeadingGroup
- `./hero`: stijlen van Hero
- `./icon`: stijlen van Icon
- `./image`: stijlen van Image
- `./link`: stijlen van Link
- `./link-button`: stijlen van LinkButton
- `./logo`: stijlen van Logo
- `./menu`: stijlen van Menu
- `./menu-button`: stijlen van MenuButton
- `./menu-link`: stijlen van MenuLink
- `./modal-dialog`: stijlen van ModalDialog
- `./note`: stijlen van Note
- `./number-badge`: stijlen van NumberBadge
- `./option-label`: stijlen van OptionLabel
- `./ordered-list`: stijlen van OrderedList
- `./page-body`: stijlen van PageBody
- `./page-footer`: stijlen van PageFooter
- `./page-header`: stijlen van PageHeader
- `./page-layout`: stijlen van PageLayout
- `./paragraph`: stijlen van Paragraph
- `./popover`: stijlen van Popover
- `./popover-menu`: stijlen van PopoverMenu
- `./pre-heading`: stijlen van PreHeading
- `./progress-bar`: stijlen van ProgressBar
- `./radio`: stijlen van Radio
- `./radio-group`: stijlen van RadioGroup
- `./radio-option`: stijlen van RadioOption
- `./search-input`: stijlen van SearchInput
- `./select`: stijlen van Select
- `./skip-link`: stijlen van SkipLink
- `./spinner`: stijlen van Spinner
- `./stack`: stijlen van Stack
- `./status-badge`: stijlen van StatusBadge
- `./table`: stijlen van Table
- `./table-of-contents`: stijlen van TableOfContents
- `./text-area`: stijlen van TextArea
- `./text-input`: stijlen van TextInput
- `./time-input`: stijlen van TimeInput
- `./unordered-list`: stijlen van UnorderedList

### Componenten die de CSS van een ander component nodig hebben

Sommige componenten zetten classes van een ander component in hun eigen markup. De
sorteerknop in een kolomkop van Table draagt `dsn-button`, een ButtonLink draagt
`dsn-button`, een LinkButton draagt `dsn-link`. Importeer je zo'n component los,
dan krijg je zijn eigen regels zonder de regels waarop hij voortbouwt, en dat
rendert als een button of link zonder opmaak.

Elk zo'n component declareert dat bovenaan zijn CSS:

```css
/* packages/components-html/src/table/table.css */
/* @dsn-depends-on: button */
```

| Component         | Importeer ook                |
| ----------------- | ---------------------------- |
| `./button-link`   | `./button`                   |
| `./date-input`    | `./text-input`               |
| `./file`          | `./link`, `./link-button`    |
| `./heading-group` | `./heading`, `./pre-heading` |
| `./link-button`   | `./link`                     |
| `./menu-link`     | `./button`                   |
| `./search-input`  | `./text-input`               |
| `./select`        | `./text-input`               |
| `./table`         | `./button`                   |
| `./time-input`    | `./text-input`               |

Importeer de afhankelijkheid eerst, zodat de eigen regels van het component bij
gelijke specificiteit nog steeds winnen:

```tsx
import '@dsn-starter-kit/components-html/button';
import '@dsn-starter-kit/components-html/table';
```

Dit geldt niet voor de export `.`: `dist/components.css` bevat alle componenten,
in een volgorde waarin elk component na zijn afhankelijkheden komt.

## Beschikbare componenten

| Component             | CSS-classes                                                      | Exportpad                    |
| --------------------- | ---------------------------------------------------------------- | ---------------------------- |
| ActionGroup           | `dsn-action-group`                                               | `./action-group`             |
| Alert                 | `dsn-alert`, `dsn-alert--{variant}`                              | `./alert`                    |
| Backdrop              | `dsn-backdrop`                                                   | `./backdrop`                 |
| Body                  | `dsn-body`                                                       | `./body`                     |
| BreadcrumbNavigation  | `dsn-breadcrumb-navigation`                                      | `./breadcrumb-navigation`    |
| BreakoutSection       | `dsn-breakout-section`                                           | `./breakout-section`         |
| Button                | `dsn-button`, `dsn-button--{variant}`, `dsn-button--size-{size}` | `./button`                   |
| ButtonLink            | `dsn-button`                                                     | `./button-link`              |
| Card                  | `dsn-card`                                                       | `./card`                     |
| Checkbox              | `dsn-checkbox`, `dsn-checkbox__control`                          | `./checkbox`                 |
| CheckboxGroup         | `dsn-checkbox-group`                                             | `./checkbox-group`           |
| CheckboxOption        | `dsn-checkbox-option`                                            | `./checkbox-option`          |
| Container             | `dsn-container`                                                  | `./container`                |
| DataList              | `dsn-data-list`                                                  | `./data-list`                |
| DateInput             | `dsn-text-input`, `dsn-date-input`                               | `./date-input`               |
| DateInputGroup        | `dsn-date-input-group`                                           | `./date-input-group`         |
| Details               | `dsn-details`                                                    | `./details`                  |
| DotBadge              | `dsn-dot-badge`, `dsn-dot-badge--{variant}`                      | `./dot-badge`                |
| Drawer                | `dsn-drawer`                                                     | `./drawer`                   |
| File                  | `dsn-file`                                                       | `./file`                     |
| FileInput             | `dsn-file-input`                                                 | `./file-input`               |
| FormField             | `dsn-form-field`                                                 | `./form-field`               |
| FormFieldDescription  | `dsn-form-field-description`                                     | `./form-field-description`   |
| FormFieldErrorMessage | `dsn-form-field-error-message`                                   | `./form-field-error-message` |
| FormFieldLabel        | `dsn-form-field-label`                                           | `./form-field-label`         |
| FormFieldStatus       | `dsn-form-field-status`, `dsn-form-field-status--{variant}`      | `./form-field-status`        |
| FormFieldset          | `fieldset.dsn-form-field`                                        | `./form-fieldset`            |
| Grid                  | `dsn-grid`                                                       | `./grid`                     |
| Heading               | `dsn-heading`, `dsn-heading--heading-{level}`                    | `./heading`                  |
| HeadingGroup          | `dsn-heading-group`                                              | `./heading-group`            |
| Hero                  | `dsn-hero`                                                       | `./hero`                     |
| Icon                  | `dsn-icon`, `dsn-icon--size-{size}`                              | `./icon`                     |
| IconList              | `dsn-icon-list`, `dsn-icon-list__item`, `dsn-icon-list__icon`    | `./icon-list`                |
| Image                 | `dsn-image`                                                      | `./image`                    |
| Link                  | `dsn-link`, `dsn-link--size-{size}`                              | `./link`                     |
| LinkButton            | `dsn-link`                                                       | `./link-button`              |
| Logo                  | `dsn-logo`                                                       | `./logo`                     |
| Menu                  | `dsn-menu`, `dsn-menu--horizontal`                               | `./menu`                     |
| MenuButton            | `dsn-menu-button`                                                | `./menu-button`              |
| MenuLink              | `dsn-menu-link`                                                  | `./menu-link`                |
| ModalDialog           | `dsn-modal-dialog`                                               | `./modal-dialog`             |
| Note                  | `dsn-note`, `dsn-note--{variant}`                                | `./note`                     |
| NumberBadge           | `dsn-number-badge`                                               | `./number-badge`             |
| OptionLabel           | `dsn-option-label`                                               | `./option-label`             |
| OrderedList           | `dsn-ordered-list`                                               | `./ordered-list`             |
| PageBody              | `dsn-page-body`                                                  | `./page-body`                |
| PageFooter            | `dsn-page-footer`                                                | `./page-footer`              |
| PageHeader            | `dsn-page-header`                                                | `./page-header`              |
| PageLayout            | `dsn-page-layout`                                                | `./page-layout`              |
| Paragraph             | `dsn-paragraph`, `dsn-paragraph--size-{size}`                    | `./paragraph`                |
| Popover               | `dsn-popover`                                                    | `./popover`                  |
| PopoverMenu           | `dsn-popover-menu`, `dsn-popover-menu--placement-{placement}`    | `./popover-menu`             |
| PreHeading            | `dsn-pre-heading`                                                | `./pre-heading`              |
| ProgressBar           | `dsn-progress-bar`                                               | `./progress-bar`             |
| Radio                 | `dsn-radio`, `dsn-radio__control`                                | `./radio`                    |
| RadioGroup            | `dsn-radio-group`                                                | `./radio-group`              |
| RadioOption           | `dsn-radio-option`                                               | `./radio-option`             |
| SearchInput           | `dsn-text-input`, `dsn-search-input`                             | `./search-input`             |
| Select                | `dsn-text-input`, `dsn-select`                                   | `./select`                   |
| SkipLink              | `dsn-skip-link`                                                  | `./skip-link`                |
| Spinner               | `dsn-spinner`                                                    | `./spinner`                  |
| Stack                 | `dsn-stack`, `dsn-stack--space-{size}`                           | `./stack`                    |
| StatusBadge           | `dsn-status-badge`, `dsn-status-badge--{variant}`                | `./status-badge`             |
| Table                 | `dsn-table`                                                      | `./table`                    |
| TableOfContents       | `dsn-table-of-contents`, `dsn-table-of-contents--plain`          | `./table-of-contents`        |
| TextArea              | `dsn-text-area`, `dsn-text-area--size-{size}`                    | `./text-area`                |
| TextInput             | `dsn-text-input`, `dsn-text-input--size-{size}`                  | `./text-input`               |
| TimeInput             | `dsn-text-input`, `dsn-time-input`                               | `./time-input`               |
| UnorderedList         | `dsn-unordered-list`                                             | `./unordered-list`           |

Sommige componenten bouwen voort op het block van een ander component en hebben
beide stylesheets nodig als je de exportpaden los importeert. `./select`,
`./search-input`, `./date-input` en `./time-input` hebben `./text-input` nodig, en
`./form-fieldset` heeft `./form-field` nodig. Importeer je `dist/components.css`,
dan krijg je alles in de juiste volgorde.

## Componentmanifest

`manifest.json` is een machineleesbaar overzicht van alle componenten: het BEM-block,
de categorie, het doel, welke implementaties er per platform zijn, en de
belangrijkste props. Het heeft geen build-stap nodig, dus tooling en AI-agents kunnen
het direct lezen.

```ts
import manifest from '@dsn-starter-kit/components-html/manifest';
import type {
  Category,
  ComponentEntry,
  Platform,
} from '@dsn-starter-kit/components-html/manifest';

const formControls: ComponentEntry[] = manifest.components.filter(
  (component) => component.category === 'form-input'
);

function componentsFor(platform: Platform): string[] {
  return manifest.components
    .filter((component) => component.platforms.includes(platform))
    .map((component) => component.name);
}

const categories: Category[] = ['form-input', 'form-option', 'form-field'];
```

De default export is getypeerd als `Manifest`, dus `component.category` en
`component.platforms` zijn de smalle union types `Category` en `Platform` in plaats
van een gewone `string`. De types staan in `manifest.d.ts` en worden geëxporteerd
via hetzelfde pad `./manifest`: `Manifest`, `ComponentEntry`, `PropDefinition`,
`Category`, `Platform` en `Deprecation`. Zowel `moduleResolution: "nodenext"` als `"bundler"` lost
ze op.

`manifest-schema.json` beschrijft dezelfde structuur als JSON Schema, voor editors en
voor de controle in de build. Het is beschikbaar als
`@dsn-starter-kit/components-html/manifest-schema`, als je je eigen toevoegingen
ertegen wilt controleren.

### Eén bestand per component

`manifest.json` wordt gegenereerd. Elk component beschrijft zichzelf in
`src/<dir>/<name>.manifest.json`, naast zijn CSS: `src/button/button.manifest.json`.
`<name>` is de componentnaam in kebab-case. Een component zonder eigen map staat in
de map van zijn `cssBlock`, dus `EmailInput` is
`src/text-input/email-input.manifest.json`.

`scripts/build-manifest.js` controleert elk deel, sorteert de componenten op naam en
schrijft `manifest.json`. Dat bestand blijft ingecheckt, zodat gebruikers,
`figma-sync` en de tests het zonder build kunnen lezen. Heb je een deel gewijzigd,
genereer het dan opnieuw:

```bash
pnpm --filter @dsn-starter-kit/components-html build:manifest
```

De gewone build doet hetzelfde. In CI (`CI=true`) controleert hij alleen, en faalt
hij als de ingecheckte `manifest.json` afwijkt van wat de delen opleveren.

### Het `api`-blok

`primaryProps` is een samenvatting met een selectie. Elk component heeft daarnaast
een `api`-blok met zijn volledige publieke API: elke prop (behalve `className`), de
slots, de interactietoestanden, en hoe elk daarvan terugkomt in de gegenereerde
component set in Figma:

```json
"api": {
  "props": [
    {
      "name": "size",
      "values": ["small", "default", "large"],
      "default": "default",
      "figma": [{ "kind": "variant", "property": "size" }]
    },
    {
      "name": "loading",
      "type": "boolean",
      "default": false,
      "figma": [{ "kind": "none", "reason": "Heeft eigen tokens en open vragen (#323)." }]
    },
    { "name": "children", "type": "ReactNode", "slots": ["label"] }
  ],
  "slots": [
    {
      "name": "label",
      "element": "dsn-button__label",
      "figma": [{ "kind": "text", "property": "label" }]
    }
  ],
  "states": [
    {
      "name": "hover",
      "selector": ":hover",
      "figma": [{ "kind": "variant", "property": "state", "value": "hover" }]
    }
  ]
}
```

Een Figma-binding is een van deze:

| Soort                              | Betekenis                                                                                                       | Voorbeeld                                                      |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `variant`                          | De prop, slot of toestand heeft een eigen as in de component set                                                | `size` bij Button; een slot dat er wel of niet is              |
| `variant` met `unset`              | Een enum-prop zonder default; `unset` is de waarde op de as voor "niet gezet", als eerste op de as              | `auto` op de as `inlineSize` van TextInput                     |
| `variant` met `value`              | Eén waarde van een as die meerdere props of toestanden delen; één waarde blijft de basis                        | `checked` en `indeterminate` op `state`                        |
| `boolean`, `text`, `instance-swap` | Een component property                                                                                          | `label`, `showIconStart`, `iconStart`                          |
| ... met `instance`                 | Een component property van een geneste, zichtbaar gemaakte instance; de matrix heeft `instances: true` nodig    | het `label` van CheckboxOption, op OptionLabel                 |
| ... en `layer`                     | Meerdere instances van dat component met dezelfde property: de `data-figma-slot` van de bedoelde                | de menu- en zoekknop van PageHeader, allebei een Button        |
| `variant` met `values`             | De waarden op de as zoals Figma ze spelt: een andere schrijfwijze, een deel, labels voor false/true of wel/niet | `16-9` voor `16:9`; `with-border`, `no-border` voor `noBorder` |
| `slot`                             | Een Figma-slot (`data-figma-children` in de matrix)                                                             | de opties van CheckboxGroup                                    |
| `none` met `reason`                | Bewust niet in Figma                                                                                            | `loading` bij Button (#323)                                    |

Een prop die een hele as heeft, heeft de waarden van de as als zijn `values` (na de
waarde `unset`, als die er is); een booleaanse prop, of een prop waarvan de
aanwezigheid de as is (wel of geen ingevulde waarde), heeft een as
`false`/`true`. Een prop die een slot vult, neemt zijn binding van dat slot. Naast
`string`, `boolean`, `number` en `ReactNode` kan het `type` van een prop `function`
zijn (een callback zoals `onChange`) of `object` (de `value` van DateInputGroup).
Een prop die het component erft van de React-attributen van zijn element, zoals
`disabled`, `checked` of `children`, krijgt `"native": true`. Props die een
component van een ander component erft (`CheckboxOptionProps extends
CheckboxProps`) staan er zonder. De as `viewport` van een matrix is een keuze van
figma-sync, geen deel van de API, en heeft geen binding nodig.

Vier dingen controleren het `api`-blok:

- de validator: regels die het schema niet kan uitdrukken, zoals "`none` heeft een
  reden nodig" en "`primaryProps` mag `api.props` niet tegenspreken"
- `tests/manifest-react.test.ts`: `api.props` tegen de interface `{Name}Props` in
  `components-react`, inclusief wat die van andere componenten erft (namen,
  waarden in de volgorde van de union, optioneel of niet, defaults)
- `tests/manifest-figma.test.ts`: de bindings tegen de assen, component properties
  en Figma-slots van de matrix in `figma-sync`
- `tests/manifest-web.test.ts`: voor componenten met `web-components` in
  `platforms` de props tegen de `observedAttributes` van de web component
  (kebab-case, of het `attribute` van de prop), enum-waarden tegen zijn types, en
  zijn named `<slot>`s tegen `api.slots`

Elke binding kan `"open": true` krijgen met een `reason`: er is iets aan nog niet
bekend, bijvoorbeeld waarom een prop niet in Figma staat. Zo staat er een vraag
voor later in plaats van een gegokt antwoord. Toon ze allemaal, als Markdown-tabel:

```bash
pnpm --filter @dsn-starter-kit/components-html report:figma-open
```

Elk component heeft een `api`-blok; het schema eist dat. Een component zonder
Figma-set (Body, Icon, de layoutcomponenten, ButtonLink en dergelijke) koppelt elk
onderdeel aan `none`, met de reden waarom het geen set heeft.

### Uitgefaseerd: `deprecated`

Een component, of een prop in `api.props`, die nog werkt maar in de volgende major
verdwijnt, krijgt een veld `deprecated`:

```json
"deprecated": {
  "since": "7.1.0",
  "removal": "8.0.0",
  "replacement": "Use ButtonLink for navigation.",
  "reason": "A button that looks like a link is a link to the user."
}
```

`since` is de minor die het aankondigde (`x.y.0`), `removal` de major die het
verwijdert (`x.0.0`). `replacement` is verplicht: een uitfasering zonder
migratiepad kan niet. Tooling leest het veld uit de manifest, het type heet
`Deprecation`. De werkwijze staat in `docs/04-development-workflow.md`, sectie
"Uitfaseren en breaking changes", en in DR-2026-20.

## Assets

SVG-iconen staan in `assets/icons/`, voor gebruik als inline SVG:

```
assets/icons/
├── check.svg
├── chevron-down.svg
├── home.svg
├── ... (20 icons in total)
```

## Bouwen

```bash
pnpm --filter @dsn-starter-kit/components-html build
```

De build controleert elk deel `*.manifest.json` en de samengestelde
`manifest.json` tegen `manifest-schema.json` voordat er CSS wordt samengevoegd. Een
ongeldige categorie, een onbekend platform of een verkeerd gespeld veld laat de
build dus falen in plaats van mee te gaan. Draai die controle los, zonder iets te
schrijven, met:

```bash
pnpm --filter @dsn-starter-kit/components-html validate:manifest
```

De comments `@dsn-depends-on` bepalen de volgorde in `dist/components.css`: een
component wordt uitgeschreven na alles wat het declareert. Gebruik hier een comment
en geen `@import`. Een `@import` zou in de gebundelde CSS blijven staan met een
relatief pad dat vanuit `dist/` nergens naar wijst, en de bundler van een package dat
het gebruikt zou hetzelfde bestand een tweede keer invoegen, na de regels die het
moesten overschrijven.

## Licentie

MIT
