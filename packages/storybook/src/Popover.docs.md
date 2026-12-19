# Popover

Niet-modaal dialoogvenster verankerd aan een triggerelement.

<!-- VOORBEELD -->

## Doel

De Popover toont een zwevend paneel bij een triggerelement. Anders dan `ModalDialog` en `Drawer` blokkeert hij de pagina niet: de achtergrond blijft bruikbaar, en de popover sluit bij Escape of een klik erbuiten. Semantisch is het een niet-modale dialog, opgebouwd uit `PopoverHeader`, `PopoverBody` en `PopoverFooter`.

## Wel gebruiken als...

- Een klein formulier of keuze-UI tijdelijk naast een triggerpunt moet verschijnen (bijv. filters).
- Je beknopte aanvullende informatie met een heading bij een UI-element wilt tonen.
- De achtergrond interactief moet blijven terwijl de inhoud zichtbaar is.

## Niet gebruiken als...

- Het paneel alleen een lijst met acties of links bevat: gebruik dan [PopoverMenu](?path=/docs/components-popovermenu--docs). Een screenreader zou een lijst in een Popover als "dialoog" aankondigen.
- De content de volledige aandacht van de gebruiker vereist: gebruik dan **ModalDialog**.
- De gebruiker een uitgebreid formulier invult en de achtergrond als context nodig heeft: gebruik dan **Drawer**.
- De content een volwaardige werkstroom is die een eigen URL rechtvaardigt: gebruik dan een aparte pagina.

## Goed gebruik

### Popover vs. ModalDialog vs. Drawer

| Situatie                                            | Component       |
| --------------------------------------------------- | --------------- |
| Kleine keuze-UI of filters bij een knop             | **Popover**     |
| Lijst met acties of links bij een knop              | **PopoverMenu** |
| Bevestiging of korte gefocuste keuze                | **ModalDialog** |
| Rij- of itemdetails naast een lijst bekijken        | **Drawer**      |
| Volledige aandacht vereist, achtergrond geblokkeerd | **ModalDialog** |

### Toegankelijke naamgeving

- Heeft de popover een titel (bijv. "Filters"), gebruik dan `PopoverHeader` met `PopoverHeading`. De koppeling via `aria-labelledby` gaat automatisch.
- Zonder zichtbare titel: gebruik de `label` prop (zet `aria-label`). Een zichtbare titel heeft de voorkeur.
- Gebruik nooit beide tegelijk.

### Plaatsing

Met `placement` kies je de kant: `bottom` (standaard), `top`, `end` of `start` (`end` en `start` draaien mee in RTL). Past de popover daar niet, dan klapt hij om. Bij scrollen schuift hij mee met de trigger.

De plaatsing gebeurt met CSS Anchor Positioning (Chrome 133+, Safari 26+, Firefox 147+; de React-laag vanaf Chrome 137). In oudere browsers zet de React-laag de popover bij openen met JavaScript neer, zonder meeschuiven; de HTML/CSS-laag toont hem dan midden in beeld.

**Bekend probleem in Firefox:** wijkt de schrijfrichting van de popover af van die van de pagina (bijv. een `dir="rtl"`-blok op een Nederlandse pagina), dan staat hij aan de verkeerde kant.

### Trigger-element

Geef de trigger mee via de `triggerRef` prop. De React-laag zet dan zelf `aria-expanded` op de trigger en gebruikt hem als anker.

### Zonder JavaScript (HTML/CSS-laag)

- Trigger: `popovertarget="popover-id"`. Zet er geen vaste `aria-expanded` op; dat doet de browser.
- Sluitknop: `popovertarget="popover-id" popovertargetaction="hide"`.
- Heading: `autofocus` en `tabindex="-1"`, zodat de focus bij openen op de titel komt.

> **Uitgefaseerd:** de klasse `dsn-popover-heading` is sinds 7.2.0 uitgefaseerd en verdwijnt in 8.0.0. Gebruik `dsn-popover__heading`, of draai `pnpm codemod v8/heading-elements`. In React verandert er niets: `PopoverHeading` zet de nieuwe klasse zelf.

Escape, light-dismiss, focusherstel en de plaatsing bij de trigger regelt de browser. Open je de popover met eigen JavaScript, geef dan de trigger mee: `popover.showPopover({ source: trigger })`.

## Design tokens

<!-- tokens: popover -->

## Toegankelijkheid

### Toetsenbord en focus

- Bij openen krijgt de `PopoverHeading` de focus, zodat de titel als eerste wordt voorgelezen. Zonder heading krijgt de popover zelf de focus.
- `Escape` sluit de popover en zet de focus terug op de trigger.
- Een klik buiten de popover sluit hem; de focus blijft dan waar de gebruiker klikte.
- Er is geen focus-trap: de focus mag buiten de popover bewegen.

### Schermlezers

- De popover heeft `role="dialog"` en `aria-modal="false"`, en wordt aangekondigd als bijv. "Filters, dialoog".
- De sluitknop gebruikt een `dsn-button__label` span, nooit `aria-label`.
