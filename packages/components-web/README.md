# @dsn-starter-kit/components-web

Web Components voor het design system: custom elements met Shadow DOM, los van een framework.

> **Uitgefaseerd:** `@dsn-starter-kit/components-web` is sinds 7.3.0 uitgefaseerd en verdwijnt in 8.0.0. Gebruik de HTML/CSS-componenten uit [`components-html`](../components-html/README.md), of `components-react`. Waarom staat in [DR-2026-23](../../docs/decisions/DR-2026-23-geen-webcomponenten-laag.md).

## Kenmerken

- Standaard Web Components (Custom Elements v1)
- Afgeschermd met Shadow DOM
- Deelt de CSS met de HTML/CSS-componenten (via een build-script)
- Werkt in elk framework en in gewone HTML
- Getypeerd met TypeScript
- Tree-shakeable: registreer alleen de componenten die je nodig hebt

## Installatie

```bash
pnpm add @dsn-starter-kit/components-web
```

## Gebruik

Je registreert de componenten zelf voordat je ze gebruikt. Zo bepaal je zelf de grootte van de bundel en de tagnamen.

### Alle componenten registreren

Voor een snelle start registreer je alle componenten in één keer:

```ts
import { defineAllComponents } from '@dsn-starter-kit/components-web';

defineAllComponents();
```

Gebruik ze daarna in HTML:

```html
<dsn-button variant="strong">Opslaan</dsn-button>
<dsn-icon name="check" size="lg"></dsn-icon>
<dsn-heading level="1">Welkom</dsn-heading>
```

### Losse componenten registreren (aanbevolen)

Voor de kleinste bundel registreer je alleen de componenten die je nodig hebt:

```ts
import { defineButton, defineIcon } from '@dsn-starter-kit/components-web';

defineButton();
defineIcon();
```

### Eigen tagnamen

Registreer componenten met je eigen tagnamen om conflicten te voorkomen:

```ts
import { defineButton } from '@dsn-starter-kit/components-web';

defineButton('my-button');
```

```html
<my-button variant="strong">Opslaan</my-button>
```

### JavaScript-API

De eigenschappen van een component zijn ook vanuit code te bereiken:

```ts
const button = document.querySelector('dsn-button');

// Properties
button.variant = 'strong';
button.size = 'large';
button.loading = true;
button.disabled = true;
button.fullWidth = true;
button.iconOnly = true;
```

### Knop met alleen een icoon

Zet het icoon in het slot `icon-start` en de tekst gewoon in de knop. `icon-only` verbergt de tekst visueel, maar een schermlezer leest hem voor als naam van de knop:

```html
<dsn-button variant="subtle" icon-only>
  <svg slot="icon-start" aria-hidden="true"><!-- icoon --></svg>
  Sluiten
</dsn-button>
```

Gebruik geen `aria-label` op de knop: dat blijft op `<dsn-button>` staan en bereikt de `<button>` in de Shadow DOM niet. Een icoon zonder `slot` blijft zichtbaar, maar dan wordt de tekst ernaast ook niet verborgen.

## Beschikbare componenten

| Component | Standaard tag     | Define-functie      | Belangrijkste attributen                                                    |
| --------- | ----------------- | ------------------- | --------------------------------------------------------------------------- |
| Button    | `<dsn-button>`    | `defineButton()`    | `variant`, `size`, `disabled`, `loading`, `full-width`, `icon-only`, `type` |
| Icon      | `<dsn-icon>`      | `defineIcon()`      | `name`, `size`, `aria-label`                                                |
| Heading   | `<dsn-heading>`   | `defineHeading()`   | `level`, `appearance`                                                       |
| Paragraph | `<dsn-paragraph>` | `defineParagraph()` | `variant`                                                                   |
| Link      | `<dsn-link>`      | `defineLink()`      | `href`, `disabled`, `current`                                               |

## TypeScript

Alle componenten zijn volledig getypeerd. Importeer de types voor gebruik in je code:

```ts
import type {
  ButtonVariant,
  ButtonSize,
} from '@dsn-starter-kit/components-web';
import type { IconName, IconSize } from '@dsn-starter-kit/components-web';
import type {
  HeadingLevel,
  HeadingAppearance,
} from '@dsn-starter-kit/components-web';
import type { ParagraphVariant } from '@dsn-starter-kit/components-web';
```

## Bouwen

De build genereert de Shadow DOM-CSS uit de gedeelde bronnen en compileert daarna de TypeScript:

```bash
pnpm --filter @dsn-starter-kit/components-web build
```

## Licentie

MIT
