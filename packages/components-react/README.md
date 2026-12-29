# @dsn-starter-kit/components-react

React-componenten voor de Design System Starter Kit.

## Installatie

```bash
pnpm add @dsn-starter-kit/components-react @dsn-starter-kit/core @dsn-starter-kit/design-tokens
```

Importeer daarna één keer de CSS, zie [CSS](#css). Zonder die imports hebben de componenten geen stijl.

## Gebruik

### Componenten importeren

Het package heeft een barrel export, zodat je makkelijk meerdere componenten importeert:

```tsx
// ✅ Recommended: Import multiple components at once
import {
  Button,
  TextInput,
  Heading,
  FormField,
  Icon,
} from '@dsn-starter-kit/components-react';
```

Er zijn geen subpaden per component; importeer alles uit de root van het package.
De ESM-build levert één module per component en het package declareert
`"sideEffects": false`, dus je bundler laat weg wat je niet gebruikt. Gemeten met
Vite 6, geminificeerd: React alleen is 194.47 kB, React plus één `Heading` is
195.02 kB, en React plus alle exports is 263.24 kB.

Een component kost wat het werkelijk meeneemt. `Button` voegt 19.6 kB toe in plaats
van de 0.55 kB van `Heading`, omdat hij `Icon` importeert, en `Icon` draagt de hele
icon-registry mee.

De CommonJS-build is één gebundeld bestand en doet niet aan tree-shaking. Dat is
bewust: ongebundeld laat tsdown per component een `require()` achter die wijst naar
de weggehaalde CSS-module, en die bestaat niet. Gebruikers van ESM krijgen de
kleinere bundel; gebruikers van CommonJS zijn niet slechter af dan voorheen.

### Voorbeeld

```tsx
import { Button, Icon } from '@dsn-starter-kit/components-react';

function App() {
  return (
    <Button variant="strong" size="default">
      <Icon name="check" size="sm" />
      Wijzigingen opslaan
    </Button>
  );
}
```

## Beschikbare componenten

### Layoutcomponenten

- **Container**: visueel kader voor het groeperen van gerelateerde content (achtergrond, border, padding, optionele schaduw)
- **Grid**: 12-koloms CSS Grid container met gutter, outer margin en optionele max-width
- **GridItem**: grid child met colSpan (1–12), responsive varianten en fullBleed prop
- **Stack**: verticale stapeling met consistente ruimte via flexbox + gap (9 space-varianten)

### Contentcomponenten

- **Button**: het component voor de belangrijkste actie, met varianten en maten
- **ButtonLink**: semantisch `<a>`, visueel als Button (navigatie met hoge attentiewaarde)
- **Heading**: semantische kop (h1-h6)
- **Icon**: SVG-icoon, met 45+ iconen
- **Link**: anchor-element, met ondersteuning voor externe links
- **LinkButton**: semantisch `<button>`, visueel als Link (JS-acties met lage attentiewaarde)
- **OrderedList**: genummerde lijst
- **Paragraph**: alinea
- **UnorderedList**: lijst met bullets

### Weergave- en feedbackcomponenten

- **Alert**: belangrijk bericht met `role="alert"` (4 varianten: info, positive, negative, warning)
- **Note**: passieve notitie zonder live region (5 varianten incl. neutral)
- **StatusBadge**: compact inline label met signaalkleur (5 varianten)

### Formuliercomponenten

- **TextInput**: tekstveld van één regel
- **EmailInput**: veld voor een e-mailadres, met validatie
- **PasswordInput**: veld voor een wachtwoord, dat je zichtbaar kunt maken
- **NumberInput**: veld voor een getal
- **TelephoneInput**: veld voor een telefoonnummer
- **SearchInput**: zoekveld
- **TimeInput**: tijdkiezer
- **TextArea**: tekstveld van meerdere regels
- **Checkbox**: checkbox
- **CheckboxGroup**: groep checkboxes met fieldset
- **CheckboxOption**: checkbox met label (voor het gemak)
- **Radio**: radiobutton
- **RadioGroup**: groep radiobuttons met fieldset
- **RadioOption**: radiobutton met label (voor het gemak)
- **OptionLabel**: label voor checkboxes en radiobuttons

### Formulierveldcomponenten

- **FormField**: volledige wrapper voor een formulierveld (label + beschrijving + invoer + foutmelding)
- **FormFieldLabel**: label voor formuliervelden
- **FormFieldDescription**: hulptekst voor formuliervelden
- **FormFieldErrorMessage**: toont een foutmelding
- **FormFieldStatus**: statusindicator voor formuliervelden

## Kenmerken

- **TypeScript**: alle componenten zijn volledig getypeerd
- **JSDoc-documentatie**: uitgebreide documentatie met voorbeelden
- **ForwardRef**: alle componenten geven een ref door
- **Toegankelijkheid**: voldoet aan WCAG 2.2 niveau AA
- **Combineerbaar**: componenten zijn ontworpen om samen te werken
- **Themeerbaar**: gebruikt design tokens, zodat aanpassen eenvoudig is

## Componenten combineren

```tsx
import {
  FormField,
  EmailInput,
  Button,
  Icon,
} from '@dsn-starter-kit/components-react';

function LoginForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  return (
    <form>
      <FormField
        label="E-mailadres"
        htmlFor="email"
        description="We delen je e-mailadres nooit"
        error={error}
      >
        <EmailInput
          id="email"
          invalid={!!error}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </FormField>

      <Button variant="strong" type="submit">
        <Icon name="login" size="sm" />
        Inloggen
      </Button>
    </form>
  );
}
```

## Build

De build van het package bestaat uit:

1. **Iconen genereren**: maakt automatisch de icon-registry uit de SVG-bestanden
2. **TypeScript compileren**: compileert naar JavaScript met typedeclaraties

```bash
# Build the package
pnpm build

# Generate icons only
pnpm generate:icons

# Type check
pnpm type-check

# Watch mode
pnpm watch
```

## CSS

Het JavaScript bevat geen CSS-imports. Daardoor kan Node dit package zelf laden, en
werkt het bij server-side rendering. De keerzijde is dat de stijlen nooit vanzelf
meekomen; importeer ze één keer in het startpunt van je applicatie:

```tsx
import '@dsn-starter-kit/design-tokens/css'; // design tokens, first
import '@dsn-starter-kit/core/css'; // reset + utilities
import '@dsn-starter-kit/components-react/css'; // all component styles
```

`dist/index.css` bevat alle componentstijlen, met de `@import`-ketens naar
`@dsn-starter-kit/components-html` al opgelost.

## Moduleformaten

Het package levert zowel ESM (`dist/index.mjs`) als CommonJS (`dist/index.cjs`), elk
met eigen typedeclaraties. Je bundler of Node kiest de juiste via het
`exports`-veld, dus `import` en `require` werken allebei.

## Afhankelijkheden

- `@dsn-starter-kit/core`: basisutilities en -stijlen
- `@dsn-starter-kit/design-tokens`: design tokens
- `react` (peer dependency): React 18+
- `react-dom` (peer dependency): React DOM 18+

## Licentie

MIT - Jeffrey Lauwers
