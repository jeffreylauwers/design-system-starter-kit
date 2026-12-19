# File Input

Een gestyled bestandsupload-invoerveld dat de native `<input type="file">` omhult met de knopstijl van het design system.

## Doel

De FileInput component biedt een consistent gestyled bestandsinvoerveld. De browser-native functionaliteit blijft intact: het besturingssysteem opent de eigen bestandskiezer, en de browser bepaalt welke tekst naast de knop verschijnt ("No file chosen", "Geen bestand geselecteerd", etc.). De knop wordt gestyled via het `::file-selector-button` CSS pseudo-element en ziet eruit als `dsn-button--default`. De tekst rechts van de knop wordt subtiel weergegeven zodat de knop visueel de primaire actie is.

<!-- VOORBEELD -->

## Wel gebruiken als...

- Je de gebruiker een bestand wilt laten uploaden (bijlage, afbeelding, document).
- Je native browser file-selectie wilt met een consistent, gestyled uiterlijk.
- Je meerdere bestanden tegelijk wilt accepteren (via `multiple`).
- Je het bestandstype wilt beperken (via `accept`).

## Niet gebruiken als...

- Je drag-and-drop functionaliteit nodig hebt: dat vereist een aparte component.
- Je een al gekozen of geüpload bestand wilt tonen: dat is de rol van de `File`-component. In een uploadstap zijn het geen alternatieven maar een paar, zie hieronder.

## Goed gebruik

- **Koppel `FileInput` altijd aan `File`.** `FileInput` is het kiesmoment; wat er daarna met het bestand gebeurt (uploaden, geslaagd, geweigerd) toont `File`. Zonder die terugkoppeling ziet de gebruiker hooguit de tekst die de browser zelf naast de knop zet, en hoort een screenreadergebruiker niets over de afloop. Zie het patroon **Bestanden uploaden** onder Patronen/Formulieren, en het template **Form step: Upload**.
- **Labels zijn verplicht.** Koppel altijd een `<label>` via `htmlFor`, of gebruik `FormFieldLabel` binnen een `FormField`-structuur.
- **Gebruik `accept` voor filtering.** Beperk het bestandstype via `accept=".pdf,.docx"` om fouten te voorkomen. De browser toont alleen de toegestane bestandstypen in de native kiezer.
- **Valideer altijd server-side.** `accept` is een hint, geen validatie: gebruikers kunnen het omzeilen.
- **Gebruik `multiple` bewust.** Schakel meerdere bestanden in als het formulier dit daadwerkelijk ondersteunt.
- **Bestandsvereisten in de description, met `<br>` per eis.** Zet de eisen (grootte, toegestane typen) in een [FormFieldDescription](?path=/docs/components-formfielddescription--docs) met een `id` en koppel die via `aria-describedby`. Gebruik geen `UnorderedList` in de description: VoiceOver in Safari leest die helemaal niet voor. Zet de eisen in plaats daarvan met een `<br>` op eigen regels, met een spatie vóór en ná de `<br>`, zodat ze scanbaar zijn zonder dat er iets uit de aankondiging valt. Draait de hele stap om het uploaden, zet de eisen dan als echte lijst boven het form field: zo doet het template **Form step: Upload** het.
- **Invalid state.** Visuele feedback bij een validatiefout wordt afgehandeld op het niveau van `FormField` (rode linkerborder), niet op de FileInput zelf. De `invalid` prop zet enkel `aria-invalid="true"` voor screenreaders.

## In een formulierveld

Combineer FileInput met `FormFieldLabel` en een `FormFieldDescription` voor de bestandsvereisten. Geef de description een `id` en verwijs ernaar via `aria-describedby`. Elke eis staat op een eigen regel via een `<br>`, met een spatie vóór en ná die `<br>`:

```html
<div class="dsn-form-field">
  <label class="dsn-form-field-label" for="bestanden-upload">
    Bestanden toevoegen
    <span class="dsn-form-field-label-suffix">(niet verplicht)</span>
  </label>
  <p class="dsn-form-field-description" id="bestanden-upload-description">
    U kunt meerdere bestanden tegelijk toevoegen. <br />
    Elk bestand mag maximaal 10 MB zijn. <br />
    Toegestane bestandstypen: doc, docx, xlsx, pdf, zip, jpg, png, bmp en gif.
  </p>
  <input
    type="file"
    class="dsn-file-input"
    id="bestanden-upload"
    aria-describedby="bestanden-upload-description"
    multiple
  />
</div>
```

Draait een hele formulierstap om het uploaden, dan mag de opsomming een echte lijst zijn. Zet die dan boven het hele form field en houd hem buiten de `aria-describedby`-koppeling. Een `<ul>` binnen een description wordt door VoiceOver in Safari niet voorgelezen; als gewone pagina-inhoud wel:

```html
<ul class="dsn-unordered-list">
  <li>U kunt meerdere bestanden tegelijk toevoegen.</li>
  <li>Elk bestand mag maximaal 10 MB zijn.</li>
  <li>
    Toegestane bestandstypen: doc, docx, xlsx, pdf, zip, jpg, png, bmp en gif.
  </li>
</ul>
<div class="dsn-form-field">
  <label class="dsn-form-field-label" for="bestanden-upload">
    Bestanden toevoegen
  </label>
  <input type="file" class="dsn-file-input" id="bestanden-upload" multiple />
</div>
```

## Design tokens

<!-- tokens: file-input --dsn-form-control-inline-size-full -->

De knop (`::file-selector-button`) gebruikt de `--dsn-button-default-*`, `--dsn-button-size-default-*` en `--dsn-button-disabled-*` tokens rechtstreeks, zodat knopstijl altijd in sync blijft met de Button component.

Een file input rekt niet mee met zijn container: hij is zo breed als de knop plus de tekst ernaast. `--dsn-form-control-inline-size-full` is zijn maximale breedte, zodat hij nooit buiten een smalle container loopt. Past de tekst dan niet meer, dan kort de browser de bestandsnaam in. Op een breed scherm houdt het veld zijn eigen breedte.

## Toegankelijkheid

- Altijd een `<label>` koppelen via `htmlFor` of wrap in `FormField`.
- De `invalid` prop zet `aria-invalid="true"` — visuele feedback voor invalid state wordt door `FormField` afgehandeld.
- Gebruik `aria-describedby` om foutmeldingen of hints (zoals de toegestane bestandstypen) te koppelen.
- Zet de bestandsvereisten als tekst in de description, met een `<br>` per eis en een spatie vóór en ná die `<br>`. VoiceOver in Safari leest een `<ul>` binnen een description helemaal niet voor, waardoor de eisen voor die gebruikers ontbreken. Een lijst boven het form field, buiten de `aria-describedby`-koppeling, wordt wel voorgelezen.
- Herhaal de eis in de foutmelding zodra een bestand wordt geweigerd, zodat de gebruiker op dat moment weet waarom.
- De knop is toetsenbord-bedienbaar: `Tab` focust het veld, `Enter` of `Space` opent de native bestandskiezer.
- Screenreaders lezen de bestandsnaam voor zodra de gebruiker een bestand heeft geselecteerd.
- Minimum touch target grootte van 24x24px conform WCAG 2.5.5.
