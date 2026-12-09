# PopoverMenu

Lijst met acties of links in een zwevend paneel, geopend vanuit een triggerknop.

<!-- VOORBEELD -->

## Doel

PopoverMenu toont een korte lijst knoppen of links bij één trigger, zoals de acties voor een tabelrij of de accountnavigatie onder een gebruikersnaam. Het paneel ziet eruit en gedraagt zich als een [Popover](?path=/docs/components-popover--docs), maar is géén dialoogvenster: geen rol, geen heading en geen sluitknop, alleen een lijst met `MenuButton`- en `MenuLink`-items. Het menu sluit bij Escape, bij een klik erbuiten en zodra de gebruiker een item kiest.

## Wel gebruiken als...

- Je een actiemenu per tabelrij nodig hebt (Bewerken, Dupliceren, Verwijderen).
- Je accountnavigatie onder de gebruikersnaam in de PageHeader wilt aanbieden.
- Je secundaire acties achter een "Meer acties"-knop wilt plaatsen.

## Niet gebruiken als...

- Het paneel een heading, formulier of andere controls bevat (bijv. filters): gebruik dan **Popover**.
- Er maar één actie is: gebruik dan een gewone **Button**.
- De lijst hoofdnavigatie is die altijd zichtbaar moet zijn: gebruik dan **Menu** in een `<nav>`.

## Goed gebruik

### PopoverMenu vs. Popover

| Inhoud van het paneel                    | Component       |
| ---------------------------------------- | --------------- |
| Lijst met acties (knoppen)               | **PopoverMenu** |
| Lijst met links                          | **PopoverMenu** |
| Heading met tekst, formulier of controls | **Popover**     |
| Bevestiging die de hele pagina blokkeert | **ModalDialog** |

Een actielijst in een `Popover` kondigt een screenreader aan als "dialoog", wat de gebruiker op het verkeerde been zet.

### Trigger en context

Het menu heeft zelf geen naam; de context komt uit het label van de trigger. Bij een actiemenu per tabelrij hoort de rij in het label, visueel verborgen:

```tsx
<Button
  ref={triggerRef}
  variant="subtle"
  size="small"
  iconOnly
  iconStart={<Icon name="dots-vertical" aria-hidden />}
  onClick={() => setIsOpen((v) => !v)}
>
  Toon acties
  <span className="dsn-visually-hidden"> voor Laptop Pro</span>
</Button>
```

Via `triggerRef` krijgt de trigger automatisch `aria-expanded`.

### Sluiten na een keuze

Het menu sluit zichzelf als een item wordt gekozen en roept dan `onClose` aan. Gebruik `onClick` op een item alleen voor de actie zelf, niet om het menu te sluiten. De uitklapknop van een `MenuLink` met sub-items sluit het menu niet.

### Plaatsing

`placement` werkt als bij de [Popover](?path=/docs/components-popover--docs): `bottom` (standaard), `top`, `end` of `start`, met omklappen, meeschuiven bij scrollen en dezelfde browserondersteuning.

### Inverse context

In een inverse `PageHeader` houdt het paneel een lichte achtergrond, net als `.dsn-popover`.

### Zonder JavaScript (HTML/CSS-laag)

- Trigger: `popovertarget="menu-id"`. Zet er geen vaste `aria-expanded` op; dat doet de browser.
- Na een keuze sluit het menu niet vanzelf: roep in de actie-handler `hidePopover()` aan. De focus gaat dan terug naar de trigger.

Escape, light-dismiss, focusherstel en de plaatsing bij de trigger regelt de browser. Open je het menu met eigen JavaScript, geef dan de trigger mee: `menu.showPopover({ source: trigger })`.

## Design tokens

Alle tokens delegeren naar de Popover, zodat beide panelen gelijk ogen.

<!-- tokens: popover-menu -->

## Toegankelijkheid

### Structuur

- Het paneel heeft **geen** `role`, `aria-modal` of `aria-label`: het is geen dialoogvenster.
- De inhoud is een `<ul class="dsn-menu" role="list">`. `role="list"` is nodig omdat Safari/VoiceOver een lijst zonder lijstmarkering anders niet aankondigt.
- **Geen `role="menu"` of `menuitem`.** Die rollen beloven pijltjestoetsnavigatie; half geïmplementeerd is dat slechter dan een gewone lijst.
- De trigger gebruikt een `dsn-button__label` span, nooit `aria-label`.

### Toetsenbord en focus

- Bij openen gaat de focus naar het eerste item; `Tab` en `Shift+Tab` lopen door de items. Er is geen focus-trap.
- `Escape` of een item kiezen sluit het menu en zet de focus terug op de trigger.
- Een klik buiten het menu sluit het; de focus blijft dan waar de gebruiker klikte.

### Schermlezers

- Bij openen leest een screenreader het eerste item voor, binnen een lijst ("lijst, 3 items"), zonder aankondiging als dialoogvenster.
