# Aan de slag

Met deze handleiding heb je binnen vijf minuten een werkend component. Hij behandelt de installatie, het inladen van de CSS, een eerste component, thema's en waar je daarna verder leest.

---

## 1. Installeren

Installeer de componentbibliotheek, de basisstijlen en de design tokens vanuit npm:

```bash
npm install @dsn-starter-kit/components-react @dsn-starter-kit/core @dsn-starter-kit/design-tokens
# or
pnpm add @dsn-starter-kit/components-react @dsn-starter-kit/core @dsn-starter-kit/design-tokens
```

- `@dsn-starter-kit/design-tokens` levert de design tokens als CSS custom properties: kleuren, typografie en ruimte.
- `@dsn-starter-kit/core` levert een CSS-reset en utility-classes.
- `@dsn-starter-kit/components-react` levert de React-componenten en hun stijlen.

---

## 2. De CSS importeren

Importeer de drie CSS-bestanden één keer in het startpunt van je applicatie, vóór je componenten importeert.

**Vite / gewone React:**

```tsx
// main.tsx
import '@dsn-starter-kit/design-tokens/css';
import '@dsn-starter-kit/core/css';
import '@dsn-starter-kit/components-react/css';
```

**Next.js (App Router):**

```tsx
// app/layout.tsx
import '@dsn-starter-kit/design-tokens/css';
import '@dsn-starter-kit/core/css';
import '@dsn-starter-kit/components-react/css';
```

**Next.js (Pages Router):**

```tsx
// pages/_app.tsx
import '@dsn-starter-kit/design-tokens/css';
import '@dsn-starter-kit/core/css';
import '@dsn-starter-kit/components-react/css';
```

Houd deze volgorde aan: eerst de tokens, dan de reset uit core, dan de componenten. De reset moet vóór de componenten staan, anders overschrijft hij hun stijlen.

Alle drie de imports zijn nodig. Zonder de tokens hebben de componenten geen kleur, lettertype
of ruimte, en je krijgt geen foutmelding. Het JavaScript bevat zelf geen CSS-imports, dus als je deze stap
overslaat komt er niets vanzelf mee. Dat is een bewuste afweging: daardoor kan Node de
packages laden, en werken ze bij server-side rendering. Zie stap 7.

Deze imports zijn zonder extra werk type-veilig, ook met `noUncheckedSideEffectImports`
aan: elke CSS- en SCSS-export heeft een `types`-conditie. Een eigen
`declare module '@dsn-starter-kit/core/css'` is niet nodig.

---

## 3. Je eerste component gebruiken

```tsx
import {
  Stack,
  Heading,
  Paragraph,
  Button,
} from '@dsn-starter-kit/components-react';

export function MyPage() {
  return (
    <Stack space="lg">
      <Heading level={1}>Hallo, design system</Heading>
      <Paragraph>Je bent klaar om te beginnen.</Paragraph>
      <Button variant="strong" onClick={() => alert('geklikt')}>
        Aan de slag
      </Button>
    </Stack>
  );
}
```

Meer heb je niet nodig. Geen extra configuratie, geen theme provider, geen CSS modules.

---

## 4. Thema's

Het systeem heeft twee thema's: **Start** (blauw accent) en **Wireframe** (zwart-wit), elk met een lichte en een donkere modus.

`@dsn-starter-kit/design-tokens/css` zet Start licht op `:root`. Dat is de basis. Heb je alleen dat thema nodig, dan ben je al klaar.

### Wisselen tijdens het gebruik

Wil je van thema of modus wisselen zonder stylesheets te verwisselen, importeer dan de scoped token-bestanden die je nodig hebt. Elk bestand zet zijn tokens onder een class-selector, dus je wisselt door classes te veranderen:

```tsx
import '@dsn-starter-kit/design-tokens/css'; // baseline: Start light
import '@dsn-starter-kit/design-tokens/css/scoped/start-dark';
import '@dsn-starter-kit/design-tokens/css/scoped/wireframe-light';
import '@dsn-starter-kit/design-tokens/css/scoped/wireframe-dark';
```

De classes zijn `dsn-theme-{thema}` en `dsn-mode-{modus}`:

```html
<!-- Start theme, light mode: the baseline, no classes required -->
<body>
  ...
</body>

<!-- Start theme, dark mode -->
<body class="dsn-theme-start dsn-mode-dark">
  ...
</body>

<!-- Wireframe theme, dark mode -->
<body class="dsn-theme-wireframe dsn-mode-dark">
  ...
</body>
```

Donkere modus aan- en uitzetten tijdens het gebruik:

```tsx
document.body.classList.add('dsn-theme-start');
document.body.classList.toggle('dsn-mode-dark');
```

De classes werken op elke container, niet alleen op `<body>`. Zo kun je thema's naast elkaar tonen. Importeer ook `css/scoped/start-light` als je een Start-container binnen een Wireframe-container zet: zonder dat bestand erft de geneste container de Wireframe-tokens en houdt hij het Wireframe-uiterlijk.

Density werkt op dezelfde manier, met `dsn-density-dense`, en `dsn-density-default` om binnen een dense container terug te schakelen:

```tsx
import '@dsn-starter-kit/design-tokens/css/scoped/density-information-dense';
import '@dsn-starter-kit/design-tokens/css/scoped/density-default'; // only for dsn-density-default
```

Classes van beide assen zijn te combineren, op één element of genest, in elke importvolgorde: `<body class="dsn-theme-wireframe dsn-mode-dark dsn-density-dense">` geeft precies de waarden van de configuratie Wireframe donker dense. Elk scoped bestand herhaalt alle tokens die van zijn classes afhangen, ook de component-tokens. Een button in een donkere container is dus echt een button in donkere modus.

Drie beperkingen:

- De modus wordt geërfd. Elke themacontainer onder een `dsn-mode-dark`-element is donker; licht binnen donker kan niet.
- Zet de density-class bij voorkeur op hetzelfde element als de thema-class, of erboven. Dieper werkt ook, behalve als er twee verschillende thema's genest boven staan: de padding van formuliervelden volgt dan het Wireframe-thema.
- Bij een thema met een eigen typeschaal of eigen ruimtematen: vermijd een dense container binnen een default container binnen een dense container, allemaal boven een thema-class. Het element met de thema-class krijgt dan de default maten. Een density-class op het thema-element zelf, een density-container erboven, en `dsn-density-default` binnen een dense container werken wel.

### Kiezen tijdens de build

Ligt het thema van je applicatie vast, importeer dan alleen dat ene stylesheet en laat de classes weg. `css/dark` is Start donker op `:root`:

```tsx
import '@dsn-starter-kit/design-tokens/css/dark';
```

### Een eigen thema

De npm-packages bevatten Start en Wireframe. Met de [themaconfigurator](https://jeffreylauwers.github.io/design-system-starter-kit/theme-configurator/) maak je een eigen thema, dat je op twee manieren exporteert.

**Als CSS, voor een project dat de npm-packages gebruikt.** Download `{naam}.css` en importeer het na de tokens van het package:

```tsx
import '@dsn-starter-kit/design-tokens/css';
import './my-theme.css';
```

Zet daarna `dsn-theme-my-theme` op `<body>` of een container, met `dsn-mode-dark` voor de donkere modus. Het bestand bevat elk token dat per thema verschilt, ook de component-tokens: dezelfde set als de scoped bestanden van het package zelf. In de kop staat voor welke versie van `@dsn-starter-kit/design-tokens` het is gemaakt: tokens die een latere versie toevoegt, houden de waarde van Start tot je opnieuw exporteert. De link in de kop opent het thema in de configurator.

**Als zip, voor een fork van de starter kit.** Het thema vervangt Start (de standaard) of komt ernaast:

1. Pak de zip uit. Er zit een README in met deze stappen.
2. Vervang de bestanden in `packages/design-tokens/src/tokens/themes/start/` door die in `start/`, of zet de eigen map van het thema, bijvoorbeeld `my-theme/`, naast `start/`.
3. Draai `pnpm build`.

Zonder de configurator kopieer je `themes/start/` naar een eigen map, zet je `name` in de `theme.config.json` en pas je de tokens aan.

De build vindt de map zelf. `css/scoped/my-theme-light` en `-dark`, de class `dsn-theme-my-theme` en de themaknop in Storybook volgen vanzelf, zonder het thema ergens te registreren.

Wil je Start zelf tot je thema maken, pas dan de bestanden in `themes/start/` aan in plaats van een map toe te voegen: Start is wat `css` en `css/dark` op `:root` zetten. Meer details, ook over de grens die Figma aan het aantal thema's stelt, staan onder "Een nieuw thema toevoegen" in [`packages/design-tokens/README.md`](../packages/design-tokens/README.md).

---

## 5. HTML/CSS (zonder framework)

Alle componenten zijn beschikbaar als gewone CSS-classes als je geen React gebruikt:

```bash
npm install @dsn-starter-kit/components-html @dsn-starter-kit/core @dsn-starter-kit/design-tokens
```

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

<div class="dsn-stack dsn-stack--space-lg">
  <h1 class="dsn-heading dsn-heading--heading-1">Hallo, design system</h1>
  <p class="dsn-paragraph">Je bent klaar om te beginnen.</p>
  <button type="button" class="dsn-button dsn-button--strong">
    <span class="dsn-button__label">Aan de slag</span>
  </button>
</div>
```

Een machineleesbaar overzicht van alle componenten en hun CSS-classes:

```ts
import manifest from '@dsn-starter-kit/components-html/manifest';
```

---

## 6. Web Components

> **Uitgefaseerd:** `@dsn-starter-kit/components-web` is sinds 7.3.0 uitgefaseerd en verdwijnt in 8.0.0. Gebruik de HTML/CSS-componenten uit sectie 5, of `components-react`. Waarom staat in [DR-2026-23](decisions/DR-2026-23-geen-webcomponenten-laag.md).

Een deel van de componenten is beschikbaar als Web Components, los van een framework:

```bash
npm install @dsn-starter-kit/components-web @dsn-starter-kit/core @dsn-starter-kit/design-tokens
```

```html
<link
  rel="stylesheet"
  href="node_modules/@dsn-starter-kit/design-tokens/dist/css/variables.css"
/>
<script type="module">
  import { defineAllComponents } from './node_modules/@dsn-starter-kit/components-web/dist/index.mjs';

  defineAllComponents();
</script>

<dsn-button variant="strong">Aan de slag</dsn-button>
<dsn-heading level="1">Hallo, design system</dsn-heading>
```

Beschikbare Web Components: `Button`, `Heading`, `Icon`, `Link`, `OrderedList`, `Paragraph`, `UnorderedList`.

---

## 7. Moduleformaten en server-side rendering

`@dsn-starter-kit/components-react`, `@dsn-starter-kit/core` en
`@dsn-starter-kit/design-tokens` leveren zowel een ESM- als een CommonJS-build, met
bijpassende typedeclaraties per formaat. Je bundler of Node kiest de juiste via het
`exports`-veld, dus dit werkt allebei:

```js
import { Button } from '@dsn-starter-kit/components-react'; // ESM
const { Button } = require('@dsn-starter-kit/components-react'); // CommonJS
```

Het JavaScript bevat geen CSS-imports. Daardoor kan Node de packages zelf laden en
werkt server-side rendering zonder bundler:

```js
// works in plain Node, without a build step
import { renderToString } from 'react-dom/server';
import { Button } from '@dsn-starter-kit/components-react';
```

De keerzijde: stijlen komen nooit vanzelf mee. Importeer de CSS één keer in het
startpunt van je applicatie, zoals beschreven in stap 2.

---

## Verder lezen

- **[Storybook](https://jeffreylauwers.github.io/design-system-starter-kit/)**: alle componenten met interactieve voorbeelden en richtlijnen
- **[Design tokens-referentie](./02-design-tokens-reference.md)**: welke tokens er zijn, wanneer je welke gebruikt, en waar je de waarden vindt
- **[Componentenreferentie](./03-components.md)**: overzicht van alle componenten, en waar je props, tokens en voorbeelden vindt
- **[Bijdragen](../CONTRIBUTING.md)**: componenten toevoegen of wijzigen
- **[Upgraden vanaf 2.x](./changelog.md#upgraden-van-2x-naar-300)**: de vier breaking changes in 3.0.0, waarvan er twee alleen met de hand geschreven HTML/CSS raken
