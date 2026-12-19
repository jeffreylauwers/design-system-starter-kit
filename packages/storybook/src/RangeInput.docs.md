# RangeInput

Een getal kiezen binnen een bereik, met de schuifregelaar van de browser en de waarde ernaast.

## Doel

RangeInput laat de gebruiker een getal kiezen door te schuiven. Het past bij instellingen waarbij de richting belangrijker is dan het exacte getal, en waarbij de gebruiker het effect wil zien terwijl hij schuift. De regelaar is de native `input type="range"`, gekleurd met `accent-color`: toetsenbord en screenreader komen van de browser.

Met `editable` staat er een invulveld naast de regelaar in plaats van de waarde. Dan kan de gebruiker de waarde ook typen.

<!-- VOORBEELD -->

## Wel gebruiken als...

- De richting of verhouding belangrijker is dan het exacte getal.
- De gebruiker het effect wil zien terwijl hij schuift.
- Het bereik klein en bekend is, met een minimum en maximum.
- De gebruiker het effect wil zien én een exacte waarde moet kunnen invullen: gebruik dan `editable`.

## Niet gebruiken als...

- De gebruiker een exact getal moet invoeren en het effect niet hoeft te zien: gebruik dan [NumberInput](?path=/docs/components-numberinput--docs).
- Er maar een paar vaste stappen zijn: gebruik dan [RadioGroup](?path=/docs/components-radiogroup--docs).

## Goed gebruik

### Altijd in een FormField

Zet RangeInput in een [FormField](?path=/docs/components-formfield--docs), zodat de regelaar een zichtbaar label heeft. FormField koppelt ook de beschrijving aan de regelaar.

### Waarde met eenheid

Geef met `formatValue` de waarde zoals de gebruiker hem moet zien en horen, bijvoorbeeld `1,2×` of `-20°`. Zonder `formatValue` staat het getal er in Nederlandse notatie. De zichtbare waarde heeft een vaste minimale breedte en tabulaire cijfers, zodat de rail niet van lengte verandert als het getal langer wordt.

### Wanneer `editable`

Gebruik `editable` als de gebruiker een exacte waarde nodig heeft, of als schuiven lastig is: bij een groot bereik met kleine stappen, of voor mensen die een regelaar niet precies kunnen bedienen. Het invulveld is een [NumberInput](?path=/docs/components-numberinput--docs) met `inlineSize="sm"`.

- **Wijs het label naar het invulveld.** Het invulveld heeft het id `${id}-number`: zet dat in `htmlFor` van FormField. Een klik op het label zet de focus dan in het veld. De regelaar krijgt dezelfde naam via `aria-labelledby`.
- **Zet het bereik in de beschrijving**, bijvoorbeeld "Tussen 0,3 en 2". Het invulveld houdt de waarde binnen het bereik: na het verlaten van het veld of een Enter wordt de waarde begrensd op het minimum en maximum en afgerond op de stapgrootte. Er komt geen foutmelding, omdat de regelaar nooit buiten zijn grenzen kan.
- **Zet de eenheid in het label of de beschrijving.** Het invulveld toont alleen het getal. `formatValue` geldt bij `editable` alleen voor wat de screenreader bij de regelaar voorleest.
- **Tijdens het typen schuift de regelaar mee** zodra het getal compleet is en binnen het bereik valt. Een half getypt getal zoals `1,` verandert de waarde niet.

## Design tokens

<!-- tokens: range-input --dsn-form-control-max-inline-size --dsn-pointer-target-min-block-size --dsn-focus-outline-width --dsn-focus-outline-style --dsn-focus-outline-color --dsn-focus-outline-offset --dsn-focus-inverse-outline-color -->

## Toegankelijkheid

- **Native regelaar.** De `input type="range"` heeft de rol "schuifregelaar". Pijltjestoetsen, Page Up en Page Down, Home en End komen van de browser.
- **Naam en waarde.** De naam komt van het label. `aria-valuetext` geeft de waarde zoals je hem ziet, met eenheid en Nederlandse notatie. De zichtbare waarde is `aria-hidden`, anders hoor je hem twee keer.
- **Aanraakdoel.** De regelaar is een pointer target hoog, zodat de hele strook rond de rail aanraakbaar is en niet alleen de knop.
- **Slepen is niet nodig.** Een tik op de rail zet de knop op die plek (WCAG 2.5.7). Met `editable` kan de gebruiker de waarde ook typen, met toetsenbord, spraak of aanwijzer. Dat helpt mensen met tremor of weinig precisie, en iedereen die een exact getal wil.
- **Eén label, twee velden.** Bij `editable` hebben de regelaar en het invulveld dezelfde naam; de rol maakt het verschil ("Intensiteit, schuifregelaar" en "Intensiteit, invoerveld"). Er is geen `aria-label` nodig. De beschrijving van FormField hoort bij allebei.
- **Beide in de tab-volgorde.** Eerst de regelaar, dan het invulveld. De regelaar blijft zichtbaar voor hulpsoftware, zodat spraakbediening ("klik Intensiteit") blijft werken.
