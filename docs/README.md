# Documentatie van het design system

**Versie:** 5.30.0
**Laatst bijgewerkt:** 23 december 2026

Volledige documentatie van de Design System Starter Kit.

---

## 📚 Inhoud

### Kerndocumentatie

0. **[Aan de slag](./00-getting-started.md)**
   - Installeren vanuit npm
   - De CSS inladen per framework (Vite, Next.js)
   - Een eerste component
   - Thema's en donkere modus

1. **[Architectuur](./01-architecture.md)**
   - Token-architectuur (drie niveaus)
   - Configuratiemodel met drie assen (thema × modus × projecttype)
   - Buildsysteem
   - Naamgeving

2. **[Design tokens-referentie](./02-design-tokens-reference.md)**
   - Typografie (fonts, groottes, gewichten, regelhoogtes)
   - Ruimte (vijf soorten: block, inline, text, column, row)
   - Maten (icoongroottes, pointer targets)
   - Kleuren (14 kleurgroepen in lichte en donkere modus)
   - Randen (afronding, dikte)
   - Focus

3. **[Componenten](./03-components.md)**
   - Waar props, tokens, voorbeelden en richtlijnen staan
   - Overzicht van alle componenten per categorie, met links naar de docs-pagina en de bronbestanden
   - Opbouw van een component en gedeelde tokens
   - Implementatienotities

4. **[Ontwikkelworkflow](./04-development-workflow.md)**
   - Tokens wijzigen
   - Scripts
   - CSS-werkwijze
   - Teststrategie

5. **[Naamgeving van CSS en tokens](./06-css-naming-conventions.md)**
   - Namespace-prefix `dsn-`
   - BEM: Block, Element, Modifier
   - CSS custom property structuur (globaal, component, lokale alias)
   - Design token namen in JSON
   - Snelle referentie en veelgemaakte fouten

6. **[Storybook-configuratie](./05-storybook-configuration.md)**
   - Overzicht van de architectuur
   - Van thema wisselen tijdens het gebruik
   - Het component TokenTable
   - Opbouw van de documentatie

7. **[Patronen voor formulierflows](./07-form-flow-patterns.md)**
   - Enkelvoudig vs meerstappenformulier, en de flow-structuur
   - De juiste formuliercontrole kiezen, en bestanden uploaden
   - Validatie en foutmeldingsteksten
   - Review- en bevestigingspagina

8. **[Patronen voor pagina's](./08-page-patterns.md)**
   - Paginastructuur met PageBody
   - Navigatie op de homepage
   - Cards plaatsen met CardGroup of Grid

9. **[Changelog](./changelog.md)**
   - Versiegeschiedenis
   - Nieuwe functies
   - Breaking changes

---

## 🚀 Snelle links

- **[Hoofd-README](../README.md)**: installatie en snel aan de slag
- **[Package: design-tokens](../packages/design-tokens/README.md)**: het package met design tokens
- **[Package: components-react](../packages/components-react/README.md)**: React-componenten
- **[Package: components-web](../packages/components-web/README.md)**: Web Components (uitgefaseerd, verdwijnt in 8.0.0)
- **[Indeling van de repository](./01-architecture.md#indeling-van-de-repository)**: hoe het project is opgebouwd

---

## 💡 Aan de slag

### Nieuw in dit design system?

1. Begin met **[Aan de slag](./00-getting-started.md)**: van installatie tot eerste component in vijf minuten
2. Lees **[Architectuur](./01-architecture.md)** om het tokensysteem te begrijpen
3. Bekijk **[Componenten](./03-components.md)** om te zien wat er is
4. Lees **[Ontwikkelworkflow](./04-development-workflow.md)** voor de richtlijnen om bij te dragen

### Op zoek naar iets specifieks?

- **Een nieuw thema toevoegen?** → [Architectuur: een nieuw thema toevoegen](./01-architecture.md#een-nieuw-thema-toevoegen)
- **Een component, of zijn props en tokens?** → [Componenten](./03-components.md)
- **Tokenwaarden?** → [Design tokens-referentie](./02-design-tokens-reference.md)
- **CSS- en tokennamen?** → [Naamgeving van CSS en tokens](./06-css-naming-conventions.md)
- **Een formulierflow bouwen?** → [Patronen voor formulierflows](./07-form-flow-patterns.md)
- **Een pagina bouwen?** → [Patronen voor pagina's](./08-page-patterns.md)
- **Opzet van Storybook?** → [Storybook-configuratie](./05-storybook-configuration.md)
- **Recente wijzigingen?** → [Changelog](./changelog.md)

---

## 📊 Aantallen

- **Tokens per configuratie:** ~1540
- **Configuraties:** 8 (2 thema's × 2 modi × 2 projecttypes)
- **Componenten:** 73 React-componenten, allemaal gestyled door `components-html` (68 CSS-bestanden)
- **Tests:** 2233 in 88 test suites
- **Storybook-stories:** 650 op 89 pagina's

---

## 🎯 Uitgangspunten

- **Schaalbaar**: vanaf de eerste dag gebouwd om te groeien
- **Themeerbaar**: meerdere thema's en lichte en donkere modus
- **Toegankelijk**: voldoet aan WCAG 2.2 niveau AA
- **Los van een framework**: tokens werken overal
- **Prettig voor ontwikkelaars**: duidelijke namen, goede developer experience
- **Mobile-first**: responsive, vanaf het kleinste scherm opgebouwd

---

## 📝 Uitgangspunten voor de documentatie

Alle documentatie volgt deze principes:

- **Duidelijke opbouw**: logische secties met een inhoudsopgave
- **Met voorbeelden**: codevoorbeelden voor alle functies
- **Actueel**: versienummers en datums in alle docs
- **Met verwijzingen**: links tussen verwante onderwerpen
- **Doorzoekbaar**: beschrijvende koppen en trefwoorden

---

**Gemaakt door Jeffrey Lauwers** • [GitHub-repository](https://github.com/jeffreylauwers/design-system-starter-kit)
