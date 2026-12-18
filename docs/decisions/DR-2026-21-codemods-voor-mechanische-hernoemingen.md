# DR-2026-21: Codemods voor mechanische hernoemingen, met de hand geschreven

**ID:** DR-2026-21
**Datum:** December 2026
**Status:** Accepted
**Auteurs:** Jeffrey Lauwers

---

## Context

Een breaking change hernoemt of verwijdert CSS-klassen, React-props, tokens of importpaden. Een afnemer past dat nu met de hand aan, op basis van het changelog-item. Sinds DR-2026-20 heeft elk item een voor/na-voorbeeld, maar het zoeken en vervangen blijft handwerk, in elke codebase opnieuw (issue #581).

De breaking changes tot nu toe vallen in drie soorten:

| Soort                                         | Voorbeelden                                                                                                                                                                    |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Hernoeming van klasse, token of importpad     | SummaryList → DataList (5.0.0: klassen, custom properties, exportpad), `--dsn-menu-link-current-indicator-width` (4.0.0), `width` → `inline-size` in klassen en tokens (4.0.0) |
| Hernoeming van een React-prop of -component   | `width` → `inlineSize` (4.0.0), `SummaryList*` → `DataList*` (5.0.0)                                                                                                           |
| Andere markup of compositie, of geen opvolger | Card in vier secties (4.0.0), `dsn-popover-wrapper` (uitgefaseerd in 7.1.0), `<dsn-button variant="link">` (7.0.0, had nooit een stijl)                                        |

De eerste soort is mechanisch: oude naam, nieuwe naam. De tweede ook, maar een prop als `width` komt in elke codebase ook buiten de componenten voor. De derde vraagt een beslissing per plek.

Drie vragen uit het issue:

1. Een eigen package of een script in een bestaand package?
2. Welke soort verandering levert de meeste winst op?
3. Kunnen codemods uit een diff van de manifest gegenereerd worden?

Als proof of concept is `v7/default-fixed-space` gebouwd, voor het project type dat 7.0.0 verwijderde: de klasse `.dsn-density-fixed-space`, de export `css/scoped/density-default-fixed-space` en de bestanden `{thema}-{mode}-default-fixed-space.css`.

---

## Opties overwogen

### Optie 1: Codemods genereren uit de diff van twee manifests

De manifest beschrijft per component de props, slots, states en klassen (DR-2026-16). Een vergelijking tussen twee versies levert een lijst met wat verdween.

**Voordeel:** Geen handwerk per major.
**Nadeel:** Een diff ziet een verwijdering en een toevoeging, geen hernoeming: `dsn-summary-list` weg en `dsn-data-list` erbij kan ook twee losse wijzigingen zijn. De manifest beschrijft geen tokens, geen importpaden en geen klassen buiten een component; het proof of concept had er niets aan, want `.dsn-density-fixed-space` is een dichtheidsklasse uit design-tokens. En sommige wijzigingen hebben een keuze: `default-fixed-space` (fluid tekst, vaste ruimte) heeft geen opvolger die precies hetzelfde doet, dus de afnemer kiest `default` of `information-dense`. Een diff kan die keuze niet aanbieden.

### Optie 2: jscodeshift of ts-morph voor alles

Een parser per bestand, met transforms op de syntaxboom.

**Voordeel:** Precies, ook voor props: alleen `width` op een `TextInput` uit `@dsn-starter-kit/components-react`.
**Nadeel:** Alleen JavaScript en TypeScript. De HTML/CSS-laag is de bron van waarheid (DR-2026-02), en afnemers schrijven die klassen in HTML, CSS, SCSS, Vue, Svelte, Twig, Markdown. Voor een klasse of een custom property voegt een parser niets toe: het is in elke taal een string. En jscodeshift met zijn afhankelijkheden is zwaar voor een rename.

### Optie 3: Met de hand geschreven regels op de tekst, een parser alleen voor props (gekozen)

Een codemod is een lijst regels: oude naam, nieuwe naam. Een tekstmotor past ze toe in elk bestand, ongeacht de taal. Een naam matcht alleen als geheel: `dsn-note` raakt `.dsn-note:hover` en `"dsn-note dsn-note--info"`, niet `dsn-note__body` of `dsn-note--info`. Wat de regels niet kunnen herschrijven (een klassenaam uit een variabele) meldt de codemod met bestand en regel.

**Voordeel:** Eén motor voor alle talen, zonder afhankelijkheden. Een codemod is een paar regels data en is snel te testen met voor/na-voorbeelden. Een keuze zoals `--density` is een optie van de codemod.
**Nadeel:** Met de hand schrijven, per breaking change. Props kan deze motor niet veilig; daarvoor komt er later een tweede soort transform bij.

---

## Beslissing

**Elke breaking change die een klasse, een token (custom property) of een importpad hernoemt, krijgt een codemod in `packages/codemods`. De codemod is met de hand geschreven, als regels voor een tekstmotor, en komt in de minor die de wijziging uitfaseert.**

### 1. Wanneer verplicht

Een codemod is verplicht bij een `(uitgefaseerd)`- of `(breaking)`-item dat een naam vervangt door een andere: een klasse, een modifier, een custom property, een exportpad of een bestandsnaam. Ook als er een keuze is, zoals bij `default-fixed-space`: dan wordt de keuze een optie, met een standaardwaarde.

Niet verplicht:

- **Andere markup of compositie**, zoals de Card in vier secties of de Popover zonder wrapper. Een tekstregel kan een element niet verplaatsen. Het voor/na-voorbeeld blijft de migratie; een codemod mag wel de regels melden die aandacht nodig hebben.
- **Verwijderen zonder opvolger**, zoals `<dsn-button variant="link">`.
- **Een React-prop of -component**, tot de tweede soort transform er is (zie 4).

### 2. Wanneer geschreven

In de minor die het item uitfaseert, naast het changelog-item en de markeringen uit DR-2026-20. Dan kan een afnemer in de 8 weken tot de major migreren terwijl oud en nieuw allebei werken. De codemod draagt de naam van de major die het oude verwijdert (`v8/...`). De **Migratie.** van het changelog-item noemt hem: `pnpm codemod v8/... src`.

### 3. Een eigen package

`packages/codemods`, met een CLI (`pnpm codemod <codemod | major> <pad...> [--dry]`). Een eigen package kan later via `npx` draaien, zonder dat een afnemer de rest van de kit installeert, en `tests/codemods.test.ts` controleert vanuit één plek dat de namen waar een codemod naar herschrijft in de kit bestaan.

Voor het proof of concept is het package privé, net als `theme-engine` zonder build-stap. Publiceren op npm vraagt twee dingen: een build naar JavaScript, omdat Node geen type stripping doet binnen `node_modules`, en een trusted publisher voor het nieuwe package op npmjs.com (zie "Publishing to npm" in `docs/04-development-workflow.md`). Dat gebeurt bij de eerste codemod voor 8.0.0.

### 4. Props: een parser, als het eerste geval zich aandient

Een prop hernoemen vraagt een parser: alleen `width` op een `TextInput` die uit `@dsn-starter-kit/components-react` komt, niet `width` op een `<img>` of in een object. Er staat geen prop-hernoeming klaar voor 8.0.0. Bij de eerste komt er een tweede soort transform bij, op basis van jscodeshift of ts-morph, naast de tekstregels. Tot dan blijft de migratie van een prop het voor/na-voorbeeld.

### 5. De manifest als bron, later

De manifest heeft sinds DR-2026-20 een veld `deprecated` met `replacement` als vrije tekst. Een gestructureerde variant (`"codemod": "v8/..."`, of oud/nieuw-paren) kan later de regels van een codemod voor componentklassen voeden. Niet nu: de manifest dekt tokens, dichtheidsklassen en importpaden niet, en één bron voor de regels (de transform) is genoeg zolang er een handvol codemods per major is.

---

## Impact

| Wat                                  | Waar                                                                |
| ------------------------------------ | ------------------------------------------------------------------- |
| Tekstmotor, CLI en de eerste codemod | `packages/codemods`                                                 |
| Voor/na-tests per codemod            | `packages/codemods/src/transforms/*.test.ts`                        |
| Controle dat doelnamen bestaan       | `tests/codemods.test.ts`                                            |
| Het proces                           | `docs/04-development-workflow.md`, "Uitfaseren en breaking changes" |

---

## Gevolgen

- Een PR die een naam uitfaseert, bevat ook de codemod en zijn test. Dat is een paar regels data en een paar voor/na-voorbeelden.
- Afnemers draaien bij een major eerst `pnpm codemod v{major} src --dry` en zien per bestand en regel wat verandert en wat ze met de hand moeten nakijken.
- De tekstmotor kan een naam die toevallig gelijk is aan een oude klasse herschrijven, ook buiten de kit. Namen met het prefix `dsn-` maken dat onwaarschijnlijk; `--dry` en een schone git-werkmap maken het zichtbaar.

---

## Gerelateerde records

- [DR-2026-20](DR-2026-20-uitfaseren-in-een-minor-verwijderen-in-een-major.md): uitfaseren in een minor, verwijderen in een major; sectie 7 verwees naar dit besluit
- [DR-2026-16](DR-2026-16-manifest-als-gecontroleerde-api-beschrijving.md): de manifest als gecontroleerde API-beschrijving
- [DR-2026-02](DR-2026-02-twee-lagenpatroon-html-css-plus-react.md): HTML/CSS als bron van waarheid, waarom de codemods niet alleen JavaScript lezen
