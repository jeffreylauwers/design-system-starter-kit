# ColorInput

Een kleur intypen in elk CSS-formaat, of kiezen met de kleurkiezer van de browser.

## Doel

ColorInput is een tekstveld voor een kleur, met de kleurkiezer van de browser ernaast. Een gewone `input type="color"` kent alleen `#rrggbb`, en een tekstveld alleen laat de kleur niet zien. Met ColorInput typt de gebruiker een kleur in elk CSS-formaat, zoals `#0057b0` of `oklch(0.47 0.16 256)`, of kiest hij er een. Het tekstveld is een gewone [TextInput](?path=/docs/components-textinput--docs): label, beschrijving, foutmelding en toestanden komen van FormField en TextInput.

<!-- VOORBEELD -->

## Wel gebruiken als...

- De gebruiker een kleur invoert die ook buiten `#rrggbb` mag vallen, zoals `oklch()`.
- De gebruiker een kleur zowel exact wil typen als visueel wil kiezen.
- De gebruiker de kleur moet zien terwijl hij hem invoert.

## Niet gebruiken als...

- De gebruiker kiest uit een vaste set kleuren: gebruik dan [RadioGroup](?path=/docs/components-radiogroup--docs) met de kleuren als opties.
- De kleur alleen getoond wordt, zonder dat de gebruiker hem verandert: toon dan de waarde als tekst, bijvoorbeeld in een [DataList](?path=/docs/components-datalist--docs).

## Goed gebruik

### Altijd in een FormField

Zet ColorInput in een [FormField](?path=/docs/components-formfield--docs). Het label van FormField wijst met `htmlFor` naar het tekstveld, en FormField koppelt beschrijving en foutmelding aan dat veld. Zet in de beschrijving welke formaten mogen, bijvoorbeeld "Elke CSS-kleur, bijvoorbeeld #0057b0 of oklch(0.47 0.16 256)".

### De kleurkiezer en `pickerValue`

De kleurkiezer van de browser kent alleen `#rrggbb`. Geef daarom met `pickerValue` dezelfde kleur als hex mee. Het omrekenen doe je zelf, zodat het component geen kleurbibliotheek nodig heeft. Is de getypte waarde (nog) geen kleur, laat de kiezer dan de laatste geldige kleur houden.

### Kiezen vervangt het formaat

Kiest de gebruiker een kleur in de kiezer, dan wordt de waarde `#rrggbb`, ook als er `oklch()` stond. Wil je het formaat houden, reken de gekozen kleur dan terug in `onPick`. Zonder `onPick` gaat de gekozen kleur naar `onChange`.

### Ongeldige waarde

Controleer de waarde zelf, bijvoorbeeld met `CSS.supports('color', waarde)`, en zet dan `invalid` en een foutmelding in FormField. `invalid` staat alleen op het tekstveld: de kiezer heeft altijd een geldige kleur. Zeg in de foutmelding hoe het wel moet: "Dit is geen kleur. Gebruik bijvoorbeeld #0057b0 of oklch(0.47 0.16 256)."

### Breedte

ColorInput gebruikt de maximale breedte van een formulierveld. Een kleur in `oklch()` is ongeveer 25 tekens; het tekstveld heeft een monospace-lettertype, zodat waarden onder elkaar goed te vergelijken zijn.

## Design tokens

<!-- tokens: color-input --dsn-form-control-max-inline-size --dsn-focus-outline-width --dsn-focus-outline-style --dsn-focus-outline-color --dsn-focus-outline-offset --dsn-focus-inverse-outline-color -->

## Toegankelijkheid

- **Twee velden, twee namen.** Het tekstveld krijgt zijn naam van het label van FormField. De kiezer heeft een eigen, visueel verborgen label via `pickerLabel`, bijvoorbeeld "Kleurkiezer voor accent-1". Ze doen iets anders, dus ze hebben een andere naam: zo kan spraakbediening ze ook uit elkaar houden.
- **Tabvolgorde.** Eerst de kiezer, dan het tekstveld.
- **Ongeldige waarde.** `invalid` zet `aria-invalid="true"` op het tekstveld; de foutmelding komt van FormField en is aan het veld gekoppeld.
- **Geen spellingcontrole, geen autocomplete.** Een kleurwaarde is geen tekst en geen gegeven over de gebruiker zelf: `spellcheck="false"` en `autocomplete="off"`.
- **Aanraakdoel.** De kiezer is minimaal een pointer target groot.
- **Het dialoogvenster van de kiezer** is dat van de browser en het besturingssysteem; de toegankelijkheid daarvan ligt buiten het component. Het tekstveld is altijd een alternatief: wie de kiezer niet kan bedienen, typt de kleur.
