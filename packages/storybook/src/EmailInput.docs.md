# EmailInput

Een invoerveld specifiek voor e-mailadressen.

## Doel

De EmailInput component is een gespecialiseerd invoerveld voor e-mailadressen. Het gebruikt `type="email"` voor ingebouwde browservalidatie en `inputmode="email"` voor een geoptimaliseerd toetsenbord op mobiel (met @-teken en .com direct beschikbaar). Browser-autocomplete staat standaard aan via `autocomplete="email"`, zodat gebruikers snel hun opgeslagen e-mailadres kunnen invullen.

<!-- VOORBEELD -->

## Wel gebruiken als...

- Je een e-mailadres van de gebruiker nodig hebt, bijv. voor een inlogformulier, registratie of contactformulier.
- Je wilt dat de browser het e-mailadres valideert en autocomplete aanbiedt.

## Niet gebruiken als...

- Je meerdere e-mailadressen wilt invoeren: overweeg dan een TagInput of tekstinvoer met eigen validatie.
- Het om een vrij tekstveld gaat: gebruik dan [TextInput](?path=/docs/components-textinput--docs).

## Goed gebruik

- **Gebruik FormFieldDescription voor formaathints.** Als het e-mailadresformaat toelichting behoeft, gebruik dan [FormFieldDescription](?path=/docs/components-formfielddescription--docs): niet een placeholder. Placeholder tekst verdwijnt bij typen en is daarna niet meer zichtbaar.
- **Laat browser-autocomplete aan.** De standaard `autocomplete="email"` helpt gebruikers snel invullen. Zet alleen op `off` als daar een goede reden voor is.
- **Combineer met FormField.** Gebruik altijd een label via `FormField` of `FormFieldLabel` voor toegankelijkheid.
- **Geef validatie feedback.** Gebruik de `invalid` prop in combinatie met `aria-invalid` en een `FormFieldErrorMessage`.
- **Kies de juiste inline-size.** Gebruik `inlineSize` met `md`, `lg`, `xl` of `full`. `xs` en `sm` bestaan bij EmailInput niet: een e-mailadres past daar vrijwel nooit in.

## Toegankelijkheid

- `type="email"` zorgt voor ingebouwde browservalidatie en een geoptimaliseerd mobiel toetsenbord.
- `inputmode="email"` geeft op mobiel een toetsenbord met @-teken en veelgebruikte domeinsuffixen.
- `autocomplete="email"` maakt het voor gebruikers eenvoudig om hun e-mailadres in te vullen zonder te typen.

## Toestanden

- **Default**: Leeg, klaar voor invoer
- **Filled**: Bevat een e-mailadres
- **Focus**: Actief, gebruiker typt
- **Hover**: Muis over het veld
- **Disabled**: Niet beschikbaar voor invoer
- **Read-only**: Waarde is zichtbaar maar niet aanpasbaar
- **Invalid**: Validatiefout (bijv. ongeldig e-mailadres)

## Design tokens

EmailInput erft alle tokens van [TextInput](?path=/docs/components-textinput--docs).
