# RangeInput

**Status: kandidaat.** Nog geen component van de starter kit. Het uitwerken tot systeemcomponent staat in [#548](https://github.com/jeffreylauwers/design-system-starter-kit/issues/548); zie ook [het overzicht](../README.md).

Een getal kiezen binnen een bereik, met de schuifregelaar van de browser en de waarde ernaast.

## Waarom nodig

De configurator heeft instellingen waarbij de richting belangrijker is dan het exacte getal: de intensiteit, en per kleurgroep de lichtheid, de chroma en de tintverschuiving. Een NumberInput vraagt dan om een getal dat je niet kent; een schuifregelaar laat je kijken terwijl je schuift.

## HTML/CSS

```html
<label for="intensity">Intensiteit</label>
<div class="dsn-range-input">
  <input
    id="intensity"
    class="dsn-range-input__input"
    type="range"
    min="0.3"
    max="2"
    step="0.1"
    value="1.2"
    aria-valuetext="1,2×"
  />
  <span class="dsn-range-input__value" aria-hidden="true">1,2×</span>
</div>
```

Houd `aria-valuetext` en de zichtbare waarde gelijk wanneer de waarde verandert.

## React

```tsx
<FormField label="Intensiteit" htmlFor="intensity">
  <RangeInput
    id="intensity"
    value={intensity}
    min={0.3}
    max={2}
    step={0.1}
    formatValue={(value) => `${format(value)}×`}
    onChange={setIntensity}
  />
</FormField>
```

## Toegankelijkheid

- De native `input type="range"`: pijltjestoetsen, Page Up en Page Down, Home en End komen van de browser, en screenreaders kennen de rol "schuifregelaar".
- De naam komt van het label (FormField). `aria-valuetext` geeft de waarde zoals je hem ziet, met eenheid en Nederlandse notatie.
- De zichtbare waarde is `aria-hidden`: anders hoor je hem twee keer.
- De input is een pointer target hoog, zodat de hele strook rond de rail aanraakbaar is, niet alleen de knop.
- De kleur komt van `accent-color`; de onderdelen van de regelaar worden niet per browser nagebouwd.

## Nog te doen voor een systeemcomponent

Component-tokens (`dsn.range-input.*`), een manifest, een Figma-matrix en Storybook-docs. Overwegen: een variant met de minimum- en maximumwaarde onder de rail.
