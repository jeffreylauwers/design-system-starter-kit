# Documentatie synchroniseren

Synchroniseer alle projectdocumentatie met de actuele staat van de codebase. Werk elke stap in volgorde af.

Optionele context die meegegeven kan worden (gebruik $ARGUMENTS als startpunt):

> $ARGUMENTS

---

## Stap 1: Begrijp wat er veranderd is

Voer uit:

```
git log --oneline -20
```

Noteer wat er veranderd is:

- Nieuwe componenten toegevoegd?
- Bestaande componenten gewijzigd (API, props, HTML klassen, tokens)?
- Nieuwe of gewijzigde design tokens?
- Breaking changes?
- Versie-bumps?
- Bug fixes of interne refactors?

Dit bepaalt welke bestanden daadwerkelijk updated moeten worden. Niet elk bestand hoeft bij elke sessie te veranderen.

---

## Stap 2: Root `README.md`

Controleer en update waar nodig:

- **Componenttelling**: tel de werkelijke componenten in de codebase en vergelijk
- **Testaantal**: haal het actuele getal op via: `pnpm test run 2>&1 | tail -5`
- **Component tabel**: alle componenten vermeld? HTML/CSS + React + Web Component status correct?
- **Scripts sectie**: zijn er nieuwe scripts bijgekomen in `package.json`?
- **Tech stack**: zijn er versie-wijzigingen (bijv. Storybook, Vitest, TypeScript)?

---

## Stap 3: `docs/` bestanden

### `docs/README.md`

- Componenttelling en statistieken up-to-date?
- Links naar andere docs: alle 5 nummers aanwezig?

### `docs/01-architecture.md`

Alleen updaten als de **architectuur zelf** veranderd is: token-structuur, repo-layout, naming conventions, package-verantwoordelijkheden.

### `docs/02-design-tokens-reference.md`

Updaten bij:

- Nieuwe token-categorieën of schalen
- Gewijzigde token-waarden (spacing, typografie, kleuren, borders)
- Nieuwe token-types (bijv. box-shadow tokens werden hier toegevoegd in PR #73)

### `docs/03-components.md`

Het document is een overzicht dat naar de bronnen verwijst. Updaten bij:

- Nieuwe of verwijderde componenten → de rij in de overzichtstabel van de categorie uit het manifest. `tests/components-doc.test.ts` controleert dit
- Een implementatiekeuze die niet op de docs-pagina past → een korte notitie onder "Implementatienotities"

Voeg geen props, tokens, CSS-klassen, voorbeelden of aantallen toe: die staan in het manifest, de token-JSON, de CSS en de `.docs.md`.

### `docs/04-development-workflow.md`

Updaten bij: nieuwe scripts, gewijzigde test-strategie, nieuwe tooling, CI/CD wijzigingen.

### `docs/06-css-naming-conventions.md`

Updaten bij: nieuwe naamgevingspatronen, nieuwe utility-klassen, wijzigingen in het lokale alias-scoping-patroon of token-naamstructuur.

### `docs/05-storybook-configuration.md`

Updaten bij: nieuwe addons, nieuwe story-types, gewijzigde Storybook config, nieuwe TokenTable features.

### `docs/decisions/`

Controleer of recente commits een beslissing bevatten die een decision record rechtvaardigt. Maak een nieuw record aan als **minstens één** van deze vragen 'ja' is:

- Is er een naamconventie, token-architectuur of component-API veranderd?
- Is er een keuze gemaakt waarbij redelijke mensen het oneens hadden kunnen zijn?
- Is er een vraag beantwoord die al eerder opkwam (of zeker nog zal opkomen)?
- Is er een expliciete trade-off geaccepteerd die toekomstige contributors zouden kunnen terugdraaien zonder de context te kennen?

Zo ja: maak een nieuw bestand aan in `docs/decisions/` met naamconventie `DR-{JAAR}-{VOLGNUMMER}-{korte-beschrijving}.md` en voeg het toe aan de index in `docs/decisions/README.md`. Gebruik de structuur van een bestaand record als template.

Sla deze stap over als de recente commits alleen bug fixes, stijlwijzigingen of toevoegingen zijn die de bestaande patronen volgen.

### `docs/changelog.md`

Voeg een nieuwe entry toe voor commits die nog niet gedocumenteerd zijn. Formaat:

```markdown
## [versie]: YYYY-MM-DD

### Added

- Omschrijving van nieuwe feature of component (PR #nummer)

### Changed

- Omschrijving van wijziging

### Fixed

- Omschrijving van bug fix

### Breaking Changes

- Omschrijving + migratiepad
```

Gebruik commit messages en PR-nummers als bron. Sla het over als alle recente commits al een entry hebben.

---

## Stap 4: `packages/components-html/README.md`

Updaten bij nieuwe componenten:

- **Exports lijst** (onder "In JavaScript/TypeScript Projects"): voeg de nieuwe `./component-name` export toe
- **Components tabel**: voeg een rij toe met CSS-klassen en export path

Controleer ook of de bestaande rijen nog kloppen (klassenamen, export paths).

---

## Stap 5: Storybook `packages/storybook/src/*.docs.md`

**Voor elk nieuw component** dat nog geen `.docs.md` heeft:
Maak een nieuw bestand aan in hetzelfde formaat als bestaande bestanden. Kijk naar een bestaand bestand in dezelfde categorie als voorbeeld. Secties:

1. Titel + korte beschrijving
2. Doel
3. Wel gebruiken als...
4. Niet gebruiken als...
5. Goed gebruik
6. Toegankelijkheid
7. Design tokens: de marker `<!-- tokens: {component-name} -->`, geen handgeschreven tabel

**Voor gewijzigde componenten:**

- Beschrijving updaten als de API of scope veranderd is
- Design tokens: niets bijwerken, de tabel komt via de marker uit de token-JSON. Klopt een beschrijving niet, meld dat dan: de `$description` in de JSON valt buiten deze skill
- Wel gebruiken als... / Niet gebruiken als... aanpassen als de aanbevolen inzet veranderd is

---

## Stap 6: Commit

Zijn er bestanden gewijzigd? Commit ze dan met een beschrijvend bericht:

```
git add README.md docs/README.md docs/03-components.md docs/changelog.md packages/storybook/src/*.docs.md
git commit -m "docs: ..."
```

Gebruik de `docs:` prefix. Noem in de commit message welke versie(s) gedocumenteerd zijn en wat er is toegevoegd of bijgewerkt.

Commit op een feature branch, nooit op main. Vraag daarna aan de gebruiker of je de branch mag pushen en een PR mag openen. Doe dit **niet automatisch**: wacht op expliciete bevestiging.

---

## Regels

- Wijzig **nooit** code-bestanden (`.ts`, `.tsx`, `.css`, `.json` tokens, Storybook stories)
- Wijzig **nooit** bestanden in `.claude/`: dat is Claude's eigen domein
- Voeg **geen** verzonnen statistieken toe: haal testaantal en componenttelling altijd uit de werkelijke codebase
- Houd de **bestaande schrijfstijl** aan: toon, taal (Nederlands of Engels per bestand), opmaak, sectienamen
- Update **alleen wat daadwerkelijk veranderd is**: niet elk bestand hoeft bij elke sessie te wijzigen
- Als iets onduidelijk is: vraag eerst, update daarna
