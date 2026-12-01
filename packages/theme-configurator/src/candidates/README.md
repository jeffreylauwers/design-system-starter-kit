# Kandidaat-componenten

Componenten die de theme configurator nodig heeft en die de starter kit nog niet heeft. Ze staan hier, niet in `components-html` en `components-react`, totdat ze als volwaardig component zijn uitgewerkt: met component-tokens in `design-tokens`, een manifest, een Figma-matrix en Storybook-docs.

Wat er nu al is, per kandidaat:

- de definitieve `dsn-`-klassen (BEM, zie `docs/06-css-naming-conventions.md`);
- een HTML/CSS-laag (`{naam}.css`) en een React-wrapper (`{Naam}.tsx`);
- alleen tokens: de lokale tokens staan op het block en verwijzen naar semantische tokens, omdat er nog geen component-tokens zijn;
- minimaal pointer target en geen afhankelijkheid van hover;
- tests en een README.

| Kandidaat                                        | Waarvoor in de configurator                                                       | Vervolg                                                                                       |
| ------------------------------------------------ | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| [ColorInput](./ColorInput/README.md)             | De basiskleur van een kleurgroep                                                  | [#546](https://github.com/jeffreylauwers/design-system-starter-kit/issues/546)                |
| [ColorSwatch](./ColorSwatch/README.md)           | Elke schakering van een kleurgroep, met contrast en kopiëren                      | [#547](https://github.com/jeffreylauwers/design-system-starter-kit/issues/547)                |
| [RangeInput](./RangeInput/README.md)             | Intensiteit, en per kleurgroep lichtheid, chroma en tintverschuiving              | [#548](https://github.com/jeffreylauwers/design-system-starter-kit/issues/548)                |
| [SegmentedControl](./SegmentedControl/README.md) | Modus, viewport, dichtheid, weergave van waarden, Instellen of Voorbeeld          | Geen issue: de UI van de configurator staat nog open, mogelijk wordt het een andere oplossing |
| [Tabs](./Tabs/README.md)                         | De onderdelen van het thema: Kleur, Typografie, Ruimte, Vorm, Schaduw, Interactie | Geen issue: zelfde reden als SegmentedControl                                                 |

Wordt een kandidaat een systeemcomponent, dan gebruikt de configurator dat component en verdwijnt de map hier.
