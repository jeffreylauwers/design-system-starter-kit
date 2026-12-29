# Componenten

**Laatst bijgewerkt:** 29 december 2026

Overzicht van alle componenten, met links naar de documentatie en de bronbestanden. Dit document herhaalt geen props, tokens, voorbeelden of richtlijnen: die staan elk op één andere plek.

---

## Inhoud

1. [Waar staat wat?](#waar-staat-wat)
2. [Overzicht](#overzicht)
3. [Opbouw van een component](#opbouw-van-een-component)
4. [Implementatienotities](#implementatienotities)
5. [Een component toevoegen of wijzigen](#een-component-toevoegen-of-wijzigen)

---

## Waar staat wat?

Elk soort informatie over een component heeft één bron. In de paden is `{component-name}` kebab-case en `{ComponentName}` PascalCase.

| Je zoekt                                                | Bron                                                                                                                                  |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Wanneer je het gebruikt, goed gebruik, toegankelijkheid | De docs-pagina in Storybook, geschreven in `packages/storybook/src/{ComponentName}.docs.md`                                           |
| Voorbeelden in HTML/CSS en React                        | De docs-pagina en de stories, `packages/storybook/src/{ComponentName}.stories.tsx`                                                    |
| Props, slots, states en hun Figma-binding               | `packages/components-html/src/{component-name}/{component-name}.manifest.json`                                                        |
| Typen en defaults van de React-props                    | `packages/components-react/src/{ComponentName}/{ComponentName}.tsx`, en Controls op de docs-pagina                                    |
| CSS-klassen                                             | `packages/components-html/src/{component-name}/{component-name}.css`                                                                  |
| Design tokens met waarde en beschrijving                | `packages/design-tokens/src/tokens/components/{component-name}.json`, en als tabel op de docs-pagina                                  |
| Wat uitgefaseerd is, en het alternatief                 | De items met `(uitgefaseerd)` in de [changelog](./changelog.md)                                                                       |
| Installeren en importeren                               | [README van components-html](../packages/components-html/README.md) en [van components-react](../packages/components-react/README.md) |
| Waarom een component technisch zo gebouwd is            | [Implementatienotities](#implementatienotities) hieronder, en de [decision records](./decisions/README.md)                            |

Alle manifesten samen staan in [`manifest.json`](../packages/components-html/manifest.json): handig als je alle componenten in één keer wilt doorzoeken.

---

## Overzicht

De naam linkt naar de docs-pagina in Storybook. De indeling volgt de categorieën uit het manifest. Linkt een component naar de map of het tokenbestand van een ander component, dan gebruikt het de CSS of tokens daarvan.

### Layout

| Component                                                                                                                         | Wat het is                                                                                                 | Bestanden                                                                                                                                                                                                  |
| --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ActionGroup](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-actiongroup--docs)                | Groepeert gerelateerde acties en verzorgt de lay-out van Buttons en Links.                                 | [HTML/CSS](../packages/components-html/src/action-group) · [React](../packages/components-react/src/ActionGroup) · [Tokens](../packages/design-tokens/src/tokens/components/action-group.json)             |
| [Body](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/foundations-body--docs)                             | Zet de basisstijlen van het document (typografie, kleur, achtergrond) op `<body>`; alles erbinnen erft ze. | [HTML/CSS](../packages/components-html/src/body) · [React](../packages/components-react/src/Body)                                                                                                          |
| [BreakoutSection](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/layout-components-breakoutsection--docs) | Laat een sectie buiten de paginabreedte uitslaan tot de volledige viewportbreedte.                         | [HTML/CSS](../packages/components-html/src/breakout-section) · [React](../packages/components-react/src/BreakoutSection) · [Tokens](../packages/design-tokens/src/tokens/components/breakout-section.json) |
| [Container](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/layout-components-container--docs)             | Kader om gerelateerde inhoud, met achtergrond, rand en optionele schaduw.                                  | [HTML/CSS](../packages/components-html/src/container) · [React](../packages/components-react/src/Container) · [Tokens](../packages/design-tokens/src/tokens/components/container.json)                     |
| [Grid](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/layout-components-grid--docs)                       | Rastersysteem met 12 kolommen. Bevat ook `GridItem`.                                                       | [HTML/CSS](../packages/components-html/src/grid) · [React](../packages/components-react/src/Grid) · [Tokens](../packages/design-tokens/src/tokens/components/grid.json)                                    |
| [Hero](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-hero--docs)                              | Introductiesectie direct onder de PageHeader, over de volledige paginabreedte.                             | [HTML/CSS](../packages/components-html/src/hero) · [React](../packages/components-react/src/Hero) · [Tokens](../packages/design-tokens/src/tokens/components/hero.json)                                    |
| [Stack](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/layout-components-stack--docs)                     | Vaste verticale ruimte tussen gestapelde elementen.                                                        | [HTML/CSS](../packages/components-html/src/stack) · [React](../packages/components-react/src/Stack)                                                                                                        |

### Content

| Component                                                                                                              | Wat het is                                                                                    | Bestanden                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Button](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-button--docs)               | Knop die een actie uitvoert.                                                                  | [HTML/CSS](../packages/components-html/src/button) · [React](../packages/components-react/src/Button) · [Tokens](../packages/design-tokens/src/tokens/components/button.json)                        |
| [ButtonLink](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-buttonlink--docs)       | Semantisch een `<a>`, met het uiterlijk van een Button.                                       | [HTML/CSS](../packages/components-html/src/button-link) · [React](../packages/components-react/src/ButtonLink) · [Tokens](../packages/design-tokens/src/tokens/components/button.json)               |
| [CodeBlock](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-codeblock--docs)         | Een blok met een of meer regels code, in een lettertype met vaste tekenbreedte.               | [HTML/CSS](../packages/components-html/src/code-block) · [React](../packages/components-react/src/CodeBlock) · [Tokens](../packages/design-tokens/src/tokens/components/code-block.json)             |
| [Heading](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-heading--docs)             | Kop in de inhoud, met een los te kiezen niveau en uiterlijk.                                  | [HTML/CSS](../packages/components-html/src/heading) · [React](../packages/components-react/src/Heading) · [Tokens](../packages/design-tokens/src/tokens/components/heading.json)                     |
| [HeadingGroup](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-headinggroup--docs)   | Heading en PreHeading in één component.                                                       | [HTML/CSS](../packages/components-html/src/heading-group) · [React](../packages/components-react/src/HeadingGroup)                                                                                   |
| [Icon](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-icon--docs)                   | Icoon uit de icon-registry (Tabler Icons).                                                    | [HTML/CSS](../packages/components-html/src/icon) · [React](../packages/components-react/src/Icon)                                                                                                    |
| [IconList](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-iconlist--docs)           | Lijst met een icoon in plaats van een bullet of nummer.                                       | [HTML/CSS](../packages/components-html/src/icon-list) · [React](../packages/components-react/src/IconList) · [Tokens](../packages/design-tokens/src/tokens/components/icon-list.json)                |
| [Link](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-link--docs)                   | Link naar een andere pagina of sectie.                                                        | [HTML/CSS](../packages/components-html/src/link) · [React](../packages/components-react/src/Link) · [Tokens](../packages/design-tokens/src/tokens/components/link.json)                              |
| [LinkButton](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-linkbutton--docs)       | Semantisch een `<button>`, met het uiterlijk van een Link.                                    | [HTML/CSS](../packages/components-html/src/link-button) · [React](../packages/components-react/src/LinkButton) · [Tokens](../packages/design-tokens/src/tokens/components/link.json)                 |
| [OrderedList](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-orderedlist--docs)     | Een lijst met items in een specifieke volgorde, weergegeven met nummers.                      | [HTML/CSS](../packages/components-html/src/ordered-list) · [React](../packages/components-react/src/OrderedList) · [Tokens](../packages/design-tokens/src/tokens/components/ordered-list.json)       |
| [Paragraph](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-paragraph--docs)         | Een tekstblok voor lopende tekst, met varianten voor verschillende contexten.                 | [HTML/CSS](../packages/components-html/src/paragraph) · [React](../packages/components-react/src/Paragraph) · [Tokens](../packages/design-tokens/src/tokens/components/paragraph.json)               |
| [PreHeading](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-preheading--docs)       | Een contextueel label dat visueel boven een heading staat en er semantisch deel van uitmaakt. | [HTML/CSS](../packages/components-html/src/pre-heading) · [React](../packages/components-react/src/PreHeading) · [Tokens](../packages/design-tokens/src/tokens/components/pre-heading.json)          |
| [UnorderedList](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-unorderedlist--docs) | Een lijst met items zonder specifieke volgorde, weergegeven met bullets.                      | [HTML/CSS](../packages/components-html/src/unordered-list) · [React](../packages/components-react/src/UnorderedList) · [Tokens](../packages/design-tokens/src/tokens/components/unordered-list.json) |

### Weergave en feedback

| Component                                                                                                          | Wat het is                                                                                                     | Bestanden                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Alert](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-alert--docs)             | Belangrijk bericht dat de gebruiker informeert over de huidige activiteit of toestand.                         | [HTML/CSS](../packages/components-html/src/alert) · [React](../packages/components-react/src/Alert) · [Tokens](../packages/design-tokens/src/tokens/components/alert.json)                     |
| [Backdrop](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-backdrop--docs)       | Overlay die de pagina verduistert achter een modaal element.                                                   | [HTML/CSS](../packages/components-html/src/backdrop) · [React](../packages/components-react/src/Backdrop) · [Tokens](../packages/design-tokens/src/tokens/components/backdrop.json)            |
| [Card](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-card--docs)               | Container met vier optionele secties: pre-header, header, body en footer. Bevat ook `CardGroup`.               | [HTML/CSS](../packages/components-html/src/card) · [React](../packages/components-react/src/Card) · [Tokens](../packages/design-tokens/src/tokens/components/card.json)                        |
| [ColorSwatch](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-colorswatch--docs) | Eén kleur met zijn naam, zijn waarde en eventueel het contrast met een eis; of, compact, alleen het kleurvlak. | [HTML/CSS](../packages/components-html/src/color-swatch) · [React](../packages/components-react/src/ColorSwatch) · [Tokens](../packages/design-tokens/src/tokens/components/color-swatch.json) |
| [DataList](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-datalist--docs)       | Toont informatie als key-value paren, typisch aan het einde van een formulier of als metadata-overzicht.       | [HTML/CSS](../packages/components-html/src/data-list) · [React](../packages/components-react/src/DataList) · [Tokens](../packages/design-tokens/src/tokens/components/data-list.json)          |
| [Details](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-details--docs)         | Uitklapbaar blok voor aanvullende informatie die niet iedereen nodig heeft.                                    | [HTML/CSS](../packages/components-html/src/details) · [React](../packages/components-react/src/Details) · [Tokens](../packages/design-tokens/src/tokens/components/details.json)               |
| [DotBadge](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-dotbadge--docs)       | Gekleurde stip die de aandacht trekt bij een statuswijziging, zonder getal of label.                           | [HTML/CSS](../packages/components-html/src/dot-badge) · [React](../packages/components-react/src/DotBadge) · [Tokens](../packages/design-tokens/src/tokens/components/dot-badge.json)          |
| [Drawer](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-drawer--docs)           | Zijpaneel dat vanuit links of rechts de viewport inschuift voor subtaken en contextuele inhoud.                | [HTML/CSS](../packages/components-html/src/drawer) · [React](../packages/components-react/src/Drawer) · [Tokens](../packages/design-tokens/src/tokens/components/drawer.json)                  |
| [File](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-file--docs)               | Bestand met naam, type, grootte, uploadstatus en acties. Bevat ook `FileList`.                                 | [HTML/CSS](../packages/components-html/src/file) · [React](../packages/components-react/src/File) · [Tokens](../packages/design-tokens/src/tokens/components/file.json)                        |
| [Image](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-image--docs)             | Afbeelding met lazy loading en vaste beeldverhoudingen.                                                        | [HTML/CSS](../packages/components-html/src/image) · [React](../packages/components-react/src/Image) · [Tokens](../packages/design-tokens/src/tokens/components/image.json)                     |
| [ModalDialog](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-modaldialog--docs) | Modaal dialoogvenster voor korte, gefocuste acties die de volledige aandacht van de gebruiker vereisen.        | [HTML/CSS](../packages/components-html/src/modal-dialog) · [React](../packages/components-react/src/ModalDialog) · [Tokens](../packages/design-tokens/src/tokens/components/modal-dialog.json) |
| [Note](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-note--docs)               | Visueel uitgelicht bericht voor aanvullende of belangrijke informatie binnen de content-flow.                  | [HTML/CSS](../packages/components-html/src/note) · [React](../packages/components-react/src/Note) · [Tokens](../packages/design-tokens/src/tokens/components/note.json)                        |
| [NumberBadge](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-numberbadge--docs) | Compact inline-element dat een getal toont: zoals het aantal ongelezen berichten of openstaande taken.         | [HTML/CSS](../packages/components-html/src/number-badge) · [React](../packages/components-react/src/NumberBadge) · [Tokens](../packages/design-tokens/src/tokens/components/number-badge.json) |
| [Popover](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-popover--docs)         | Niet-modaal dialoogvenster, verankerd aan een triggerelement.                                                  | [HTML/CSS](../packages/components-html/src/popover) · [React](../packages/components-react/src/Popover) · [Tokens](../packages/design-tokens/src/tokens/components/popover.json)               |
| [ProgressBar](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-progressbar--docs) | Voortgangsbalk voor wachttijden waarvan de duur bekend is.                                                     | [HTML/CSS](../packages/components-html/src/progress-bar) · [React](../packages/components-react/src/ProgressBar) · [Tokens](../packages/design-tokens/src/tokens/components/progress-bar.json) |
| [Spinner](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-spinner--docs)         | Laadindicator voor wachttijden waarvan de duur niet bekend is.                                                 | [HTML/CSS](../packages/components-html/src/spinner) · [React](../packages/components-react/src/Spinner) · [Tokens](../packages/design-tokens/src/tokens/components/spinner.json)               |
| [StatusBadge](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-statusbadge--docs) | Compact label dat de status van een item communiceert met een signaalkleur en optioneel een icoon.             | [HTML/CSS](../packages/components-html/src/status-badge) · [React](../packages/components-react/src/StatusBadge) · [Tokens](../packages/design-tokens/src/tokens/components/status-badge.json) |
| [Table](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-table--docs)             | Tabel met kolom- en rijkoppen, voettekst en sorteerknoppen.                                                    | [HTML/CSS](../packages/components-html/src/table) · [React](../packages/components-react/src/Table) · [Tokens](../packages/design-tokens/src/tokens/components/table.json)                     |

### Navigatie en paginastructuur

| Component                                                                                                                            | Wat het is                                                                                      | Bestanden                                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [BreadcrumbNavigation](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-breadcrumbnavigation--docs) | Toont de hiërarchische locatie van de gebruiker en biedt navigatie naar bovenliggende pagina's. | [HTML/CSS](../packages/components-html/src/breadcrumb-navigation) · [React](../packages/components-react/src/BreadcrumbNavigation) · [Tokens](../packages/design-tokens/src/tokens/components/breadcrumb-navigation.json) |
| [Menu](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-menu--docs)                                 | Verticale of horizontale lijst met MenuLink- en MenuButton-items.                               | [HTML/CSS](../packages/components-html/src/menu) · [React](../packages/components-react/src/Menu) · [Tokens](../packages/design-tokens/src/tokens/components/menu.json)                                                   |
| [MenuButton](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-menubutton--docs)                     | Menu-item voor een actie.                                                                       | [HTML/CSS](../packages/components-html/src/menu-button) · [React](../packages/components-react/src/MenuButton) · [Tokens](../packages/design-tokens/src/tokens/components/menu-item.json)                                 |
| [MenuLink](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-menulink--docs)                         | Menu-item voor een link, met niveaus, actieve staat en uitklapbare subnavigatie.                | [HTML/CSS](../packages/components-html/src/menu-link) · [React](../packages/components-react/src/MenuLink) · [Tokens](../packages/design-tokens/src/tokens/components/menu-link.json)                                     |
| [PageBody](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-pagebody--docs)                         | Vult de ruimte tussen PageHeader en PageFooter en begrenst de inhoud.                           | [HTML/CSS](../packages/components-html/src/page-body) · [React](../packages/components-react/src/PageBody) · [Tokens](../packages/design-tokens/src/tokens/components/page-body.json)                                     |
| [PageFooter](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-pagefooter--docs)                     | Voettekst van de pagina, met vier slots.                                                        | [HTML/CSS](../packages/components-html/src/page-footer) · [React](../packages/components-react/src/PageFooter) · [Tokens](../packages/design-tokens/src/tokens/components/page-footer.json)                               |
| [PageHeader](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-pageheader--docs)                     | Kop van de pagina, met logo, navigatie en zoeken.                                               | [HTML/CSS](../packages/components-html/src/page-header) · [React](../packages/components-react/src/PageHeader) · [Tokens](../packages/design-tokens/src/tokens/components/page-header.json)                               |
| [PageLayout](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-pagelayout--docs)                     | Stapelt PageHeader, PageBody en PageFooter over de volledige paginahoogte.                      | [HTML/CSS](../packages/components-html/src/page-layout) · [React](../packages/components-react/src/PageLayout)                                                                                                            |
| [PopoverMenu](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-popovermenu--docs)                   | Lijst met acties of links in een zwevend paneel, geopend vanuit een triggerknop.                | [HTML/CSS](../packages/components-html/src/popover-menu) · [React](../packages/components-react/src/PopoverMenu) · [Tokens](../packages/design-tokens/src/tokens/components/popover-menu.json)                            |
| [TableOfContents](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-tableofcontents--docs)           | Inhoudsopgave met ankerlinks naar de H2-secties van de huidige pagina.                          | [HTML/CSS](../packages/components-html/src/table-of-contents) · [React](../packages/components-react/src/TableOfContents) · [Tokens](../packages/design-tokens/src/tokens/components/table-of-contents.json)              |

### Branding en toegankelijkheid

| Component                                                                                                    | Wat het is                                                         | Bestanden                                                                                                                                                                             |
| ------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Logo](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-logo--docs)         | SVG-logo dat meekleurt met het thema en de kleurmodus.             | [HTML/CSS](../packages/components-html/src/logo) · [React](../packages/components-react/src/Logo) · [Tokens](../packages/design-tokens/src/tokens/components/logo.json)               |
| [SkipLink](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-skiplink--docs) | Link waarmee toetsenbordgebruikers herhalende navigatie overslaan. | [HTML/CSS](../packages/components-html/src/skip-link) · [React](../packages/components-react/src/SkipLink) · [Tokens](../packages/design-tokens/src/tokens/components/skip-link.json) |

### Formulieren: invoer

| Component                                                                                                                | Wat het is                                                                                     | Bestanden                                                                                                                                                                                                 |
| ------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [ColorInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-colorinput--docs)         | Een kleur intypen in elk CSS-formaat, of kiezen met de kleurkiezer van de browser.             | [HTML/CSS](../packages/components-html/src/color-input) · [React](../packages/components-react/src/ColorInput) · [Tokens](../packages/design-tokens/src/tokens/components/color-input.json)               |
| [DateInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-dateinput--docs)           | Invoerveld voor een datum, met een knop die de datumkiezer opent.                              | [HTML/CSS](../packages/components-html/src/date-input) · [React](../packages/components-react/src/DateInput) · [Tokens](../packages/design-tokens/src/tokens/components/date-input.json)                  |
| [DateInputGroup](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-dateinputgroup--docs) | Drie losse invoervelden voor dag, maand en jaar.                                               | [HTML/CSS](../packages/components-html/src/date-input-group) · [React](../packages/components-react/src/DateInputGroup) · [Tokens](../packages/design-tokens/src/tokens/components/date-input-group.json) |
| [EmailInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-emailinput--docs)         | Invoerveld voor een e-mailadres.                                                               | [HTML/CSS](../packages/components-html/src/text-input) · [React](../packages/components-react/src/EmailInput) · [Tokens](../packages/design-tokens/src/tokens/components/text-input.json)                 |
| [FileInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-fileinput--docs)           | Invoerveld om bestanden te kiezen, met de knopstijl van het design system.                     | [HTML/CSS](../packages/components-html/src/file-input) · [React](../packages/components-react/src/FileInput) · [Tokens](../packages/design-tokens/src/tokens/components/file-input.json)                  |
| [NumberInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-numberinput--docs)       | Invoerveld voor getallen.                                                                      | [HTML/CSS](../packages/components-html/src/text-input) · [React](../packages/components-react/src/NumberInput) · [Tokens](../packages/design-tokens/src/tokens/components/text-input.json)                |
| [PasswordInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-passwordinput--docs)   | Invoerveld voor een wachtwoord.                                                                | [HTML/CSS](../packages/components-html/src/text-input) · [React](../packages/components-react/src/PasswordInput) · [Tokens](../packages/design-tokens/src/tokens/components/text-input.json)              |
| [RangeInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-rangeinput--docs)         | Een getal kiezen binnen een bereik, met de schuifregelaar van de browser en de waarde ernaast. | [HTML/CSS](../packages/components-html/src/range-input) · [React](../packages/components-react/src/RangeInput) · [Tokens](../packages/design-tokens/src/tokens/components/range-input.json)               |
| [SearchInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-searchinput--docs)       | Invoerveld voor een zoekopdracht, met een zoekicoon.                                           | [HTML/CSS](../packages/components-html/src/search-input) · [React](../packages/components-react/src/SearchInput) · [Tokens](../packages/design-tokens/src/tokens/components/search-input.json)            |
| [Select](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-select--docs)                 | Keuzelijst voor één optie.                                                                     | [HTML/CSS](../packages/components-html/src/select) · [React](../packages/components-react/src/Select) · [Tokens](../packages/design-tokens/src/tokens/components/select.json)                             |
| [TelephoneInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-telephoneinput--docs) | Invoerveld voor een telefoonnummer.                                                            | [HTML/CSS](../packages/components-html/src/text-input) · [React](../packages/components-react/src/TelephoneInput) · [Tokens](../packages/design-tokens/src/tokens/components/text-input.json)             |
| [TextArea](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-textarea--docs)             | Tekstveld met meerdere regels.                                                                 | [HTML/CSS](../packages/components-html/src/text-area) · [React](../packages/components-react/src/TextArea) · [Tokens](../packages/design-tokens/src/tokens/components/text-area.json)                     |
| [TextInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-textinput--docs)           | Tekstveld met één regel.                                                                       | [HTML/CSS](../packages/components-html/src/text-input) · [React](../packages/components-react/src/TextInput) · [Tokens](../packages/design-tokens/src/tokens/components/text-input.json)                  |
| [TimeInput](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-timeinput--docs)           | Invoerveld voor een tijd, met een knop die de tijdkiezer opent.                                | [HTML/CSS](../packages/components-html/src/time-input) · [React](../packages/components-react/src/TimeInput) · [Tokens](../packages/design-tokens/src/tokens/components/time-input.json)                  |

### Formulieren: keuzes

| Component                                                                                                                | Wat het is                                          | Bestanden                                                                                                                                                                                               |
| ------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Checkbox](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-checkbox--docs)             | Selectievakje zonder label.                         | [HTML/CSS](../packages/components-html/src/checkbox) · [React](../packages/components-react/src/Checkbox) · [Tokens](../packages/design-tokens/src/tokens/components/checkbox.json)                     |
| [CheckboxGroup](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-checkboxgroup--docs)   | Container voor meerdere CheckboxOption-componenten. | [HTML/CSS](../packages/components-html/src/checkbox-group) · [React](../packages/components-react/src/CheckboxGroup) · [Tokens](../packages/design-tokens/src/tokens/components/checkbox-group.json)    |
| [CheckboxOption](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-checkboxoption--docs) | Checkbox met label.                                 | [HTML/CSS](../packages/components-html/src/checkbox-option) · [React](../packages/components-react/src/CheckboxOption) · [Tokens](../packages/design-tokens/src/tokens/components/checkbox-option.json) |
| [OptionLabel](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-optionlabel--docs)       | Label voor een Checkbox of Radio.                   | [HTML/CSS](../packages/components-html/src/option-label) · [React](../packages/components-react/src/OptionLabel) · [Tokens](../packages/design-tokens/src/tokens/components/option-label.json)          |
| [Radio](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-radio--docs)                   | Keuzerondje zonder label.                           | [HTML/CSS](../packages/components-html/src/radio) · [React](../packages/components-react/src/Radio) · [Tokens](../packages/design-tokens/src/tokens/components/radio.json)                              |
| [RadioGroup](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-radiogroup--docs)         | Container voor meerdere RadioOption-componenten.    | [HTML/CSS](../packages/components-html/src/radio-group) · [React](../packages/components-react/src/RadioGroup) · [Tokens](../packages/design-tokens/src/tokens/components/radio-group.json)             |
| [RadioOption](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-radiooption--docs)       | Radio met label.                                    | [HTML/CSS](../packages/components-html/src/radio-option) · [React](../packages/components-react/src/RadioOption) · [Tokens](../packages/design-tokens/src/tokens/components/radio-option.json)          |

### Formulieren: veldopbouw

| Component                                                                                                                              | Wat het is                                                                       | Bestanden                                                                                                                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [FormField](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-formfield--docs)                         | Combineert label, beschrijving, foutmelding, control en status voor één veld.    | [HTML/CSS](../packages/components-html/src/form-field) · [React](../packages/components-react/src/FormField) · [Tokens](../packages/design-tokens/src/tokens/components/form-field.json)                                         |
| [FormFieldDescription](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-formfielddescription--docs)   | Hulptekst onder het label en boven de control.                                   | [HTML/CSS](../packages/components-html/src/form-field-description) · [React](../packages/components-react/src/FormFieldDescription) · [Tokens](../packages/design-tokens/src/tokens/components/form-field-description.json)      |
| [FormFieldErrorMessage](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-formfielderrormessage--docs) | Foutmelding onder de beschrijving en boven de control.                           | [HTML/CSS](../packages/components-html/src/form-field-error-message) · [React](../packages/components-react/src/FormFieldErrorMessage) · [Tokens](../packages/design-tokens/src/tokens/components/form-field-error-message.json) |
| [FormFieldLabel](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-formfieldlabel--docs)               | Label voor een control, met een optionele suffix als "(niet verplicht)".         | [HTML/CSS](../packages/components-html/src/form-field-label) · [React](../packages/components-react/src/FormFieldLabel) · [Tokens](../packages/design-tokens/src/tokens/components/form-field-label.json)                        |
| [FormFieldLegend](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-formfieldset--docs)                | Legend voor een FormFieldset, met het uiterlijk van FormFieldLabel.              | [HTML/CSS](../packages/components-html/src/form-field-label) · [React](../packages/components-react/src/FormFieldLegend) · [Tokens](../packages/design-tokens/src/tokens/components/form-field-label.json)                       |
| [FormFieldStatus](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-formfieldstatus--docs)             | Statusbericht onder de control.                                                  | [HTML/CSS](../packages/components-html/src/form-field-status) · [React](../packages/components-react/src/FormFieldStatus) · [Tokens](../packages/design-tokens/src/tokens/components/form-field-status.json)                     |
| [FormFieldset](https://jeffreylauwers.github.io/design-system-starter-kit/?path=/docs/components-formfieldset--docs)                   | Combineert legend, beschrijving, foutmelding, controls en status voor een groep. | [HTML/CSS](../packages/components-html/src/form-fieldset) · [React](../packages/components-react/src/FormFieldset) · [Tokens](../packages/design-tokens/src/tokens/components/form-field.json)                                   |

---

## Opbouw van een component

### Twee lagen

Elk component heeft een HTML/CSS-laag, de bron van waarheid, en een React-laag die dezelfde klassen genereert. Zie [DR-2026-02](./decisions/DR-2026-02-twee-lagenpatroon-html-css-plus-react.md).

De derde laag, `components-web`, is uitgefaseerd en verdwijnt in 8.0.0. Hoe je die nog registreert, staat in de [README van components-web](../packages/components-web/README.md); waarom hij verdwijnt in [DR-2026-23](./decisions/DR-2026-23-geen-webcomponenten-laag.md).

### Tokens en klassen

Een component gebruikt component-tokens, die naar semantische tokens verwijzen. Zie [Architectuur: token-architectuur](./01-architecture.md#token-architectuur) en [Naamgeving van CSS en tokens](./06-css-naming-conventions.md).

Een paar componenten hebben geen eigen tokenbestand:

- **Body, Icon en Stack** gebruiken direct semantische tokens.
- **HeadingGroup** voegt alleen lay-out toe en gebruikt de tokens van Heading en PreHeading.
- **PageLayout** gebruikt geen tokens.
- **De overige** gebruiken de tokens van het component waar de link in het overzicht naartoe gaat.

### Gedeelde tokens

- **`dsn.form-control.*`** bevat de gedeelde waarden voor invoervelden, zoals rand, padding, toestanden en breedtes. Ze staan per thema in `packages/design-tokens/src/tokens/themes/`, niet bij de componenten. Zie [Design tokens-referentie](./02-design-tokens-reference.md) voor de breedtes.
- **`dsn.menu-item.*`** bevat de gedeelde stijl van MenuLink en MenuButton. Alleen de current-staat en de inspringing van MenuLink staan in `menu-link.json`.
- **`dsn.popover.*`** is ook de bron voor PopoverMenu: alle tokens in `popover-menu.json` verwijzen ernaar.
- **`dsn.backdrop.*`** geldt ook voor het native `::backdrop` van ModalDialog en Drawer.

### Voortbouwen op een ander component

- **Geen eigen CSS-bestand:** EmailInput, NumberInput, PasswordInput en TelephoneInput renderen `dsn-text-input`, en FormFieldLegend rendert `dsn-form-field-label`. Hun manifest staat in de map van dat component.
- **Eigen CSS bovenop die van een ander component:** dat component declareert `@dsn-depends-on` bovenaan zijn CSS. Hoe je dat doet en welke selectors je dan gebruikt, staat in [Naamgeving van CSS en tokens](./06-css-naming-conventions.md#klassen-van-een-ander-component-declareer-de-afhankelijkheid). Welke imports je nodig hebt, staat in de [README van components-html](../packages/components-html/README.md#componenten-die-de-css-van-een-ander-component-nodig-hebben).

### Koppen

Een kop die bij een component hoort is een eigen element met eigen tokens, geen `dsn-heading`. Zie [DR-2026-22](./decisions/DR-2026-22-headings-in-componenten-als-eigen-element.md).

---

## Implementatienotities

Keuzes die je moet kennen als je de broncode van een component wijzigt, en die niet op de docs-pagina staan. Staat een component hier niet, dan is er niets bijzonders te melden.

### BreadcrumbNavigation

- Het icoon van de terug-pijl zit binnen de `<a>`, zodat het de kleur en de hover-stijl van de link erft.

### Card

- De volgorde in de DOM wijkt af van wat je ziet: de header staat vóór de pre-header, en `order: -1` zet de pre-header bovenaan. Zie [DR-2026-11](./decisions/DR-2026-11-card-secties-en-dom-volgorde.md).

### DateInput en TimeInput

- Allebei hetzelfde patroon: een wijziging in de een hoort meestal ook in de ander. De knop roept `showPicker()` aan via een interne ref, die `handleRef` samenvoegt met de ref van de gebruiker.

### Heading

- De component-tokens heten `dsn.heading.level-{1-6}.*`, omdat `dsn.heading.*` al de gedeelde tokens van het thema bevat.
- De lettergroottes lopen van `3xl` (niveau 1) tot `sm` (niveau 6).

### Icon

- Een icoon toevoegen: zet de SVG in `packages/components-html/assets/icons/` en draai `pnpm build:components`. Dat genereert de icon-registry opnieuw, en de stories pakken het nieuwe icoon vanzelf op.

### LinkButton

- `font: inherit` ontbreekt bewust in `link-button.css`. `dsn-link` regelt dat al, en herhalen zou de lettergrootte van `dsn-link--size-*` overschrijven.

### ModalDialog en Drawer

- `display: flex` staat alleen op de open staat. Op de basis-selector zou het de `display: none` van de browser overschrijven, en is een gesloten venster zichtbaar.
- `flex-direction: column` staat juist wel op de basis-selector, zodat de lay-out niet verspringt tijdens de sluitanimatie.
- De extra focus-trap is gedeeld: `packages/components-react/src/utils/focusTrap.ts`.
- Focus bij openen: [DR-2026-12](./decisions/DR-2026-12-dialogs-focus-bij-openen-op-de-heading.md).

### NumberBadge

- De minimale breedte is `1lh` plus de verticale padding, gelijk aan de hoogte. Daardoor blijft de badge rond bij een kort getal, ook als de tekst meeschaalt.

### Popover en PopoverMenu

- Openen, plaatsen, sluiten en focusherstel zijn gedeeld via de hook `usePopover` in `packages/components-react/src/utils/popover.ts`.
- Plaatsing met CSS Anchor Positioning en de terugval in JavaScript: [DR-2026-19](./decisions/DR-2026-19-popover-plaatsing-met-css-anchor-positioning.md).
- Naast de light-dismiss van de browser luistert de hook naar `pointerdown` op `document`, voor klikken die de browser zelf niet afhandelt.

---

## Een component toevoegen of wijzigen

- **Nieuw component:** volg de [checklist in CONTRIBUTING.md](../CONTRIBUTING.md#checklist-voor-een-nieuw-component) en zet het component in de juiste tabel van het [overzicht](#overzicht).
- **Gewijzigde props, klassen, tokens of richtlijnen:** werk de bron bij uit [Waar staat wat?](#waar-staat-wat). In dit document verandert dan niets.
- **Implementatienotitie:** voeg er alleen een toe als de keuze niet op de docs-pagina hoort en te klein is voor een decision record.

`tests/components-doc.test.ts` controleert dat elk component uit het manifest in de juiste tabel staat en dat de links kloppen.

---

## Gerelateerde documentatie

- **[Architectuur](./01-architecture.md)**: token-architectuur en indeling van de repository
- **[Design tokens-referentie](./02-design-tokens-reference.md)**: welke tokens er zijn, en wanneer je welke gebruikt
- **[Ontwikkelworkflow](./04-development-workflow.md)**: tokens wijzigen, uitfaseren en releases
- **[Storybook-configuratie](./05-storybook-configuration.md)**: opbouw van de docs-pagina's
- **[Patronen voor formulierflows](./07-form-flow-patterns.md)** en **[Patronen voor pagina's](./08-page-patterns.md)**: componenten combineren
