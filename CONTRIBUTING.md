# Bijdragen aan de Design System Starter Kit

Bedankt dat je bijdraagt. Deze handleiding behandelt alles wat je nodig hebt voor een goede PR: de criteria voor een bijdrage, de afspraken over branches, een checklist voor je PR, en hoe de afspraken van het systeem worden bewaakt.

---

## Inhoud

1. [Voordat je begint](#voordat-je-begint)
2. [Criteria voor een bijdrage](#criteria-voor-een-bijdrage)
3. [Afspraken over branches](#afspraken-over-branches)
4. [Checklist voor een nieuw component](#checklist-voor-een-nieuw-component)
5. [Checklist voor je PR](#checklist-voor-je-pr)
6. [Opbouw van een commit-bericht](#opbouw-van-een-commit-bericht)
7. [Een pull request openen](#een-pull-request-openen)
8. [Werken met AI](#werken-met-ai)

---

## Voordat je begint

Lees de docs die bij je wijziging horen voordat je code schrijft. De volledige documentatie staat in `docs/`:

| Soort wijziging                        | Lees eerst                                                   |
| -------------------------------------- | ------------------------------------------------------------ |
| Nieuw component                        | `docs/06-css-naming-conventions.md`, `docs/03-components.md` |
| Token-wijziging                        | `docs/02-design-tokens-reference.md`                         |
| Wijziging in architectuur of structuur | `docs/01-architecture.md`                                    |
| Vraag over workflow of tooling         | `docs/04-development-workflow.md`                            |
| Storybook-stories of docs-pagina's     | `docs/05-storybook-configuration.md`                         |

---

## Criteria voor een bijdrage

Een PR is klaar om te mergen als hij aan al deze punten voldoet:

- Werkt **beide lagen** uit: een HTML/CSS-implementatie in `packages/components-html` en een React-wrapper in `packages/components-react`. Daar valt niet over te onderhandelen: de CSS-classes zijn de bron van waarheid, React is gemak daarbovenop.
- Gebruikt **uitsluitend design tokens**: geen hardcoded kleuren, ruimtewaarden of transitieduren in de CSS.
- Volgt overal de **BEM-naamgeving** met het prefix `dsn-` (`dsn-block`, `dsn-block__element`, `dsn-block--modifier`).
- Is standaard toegankelijk: semantische HTML, ARIA-attributen waar nodig, te bedienen met het toetsenbord. Gebruik bij buttons altijd een span `dsn-button__label`, nooit `aria-label`. Zie [CLAUDE.md](CLAUDE.md) voor het precieze patroon.
- Gebruikt **logical properties** in CSS (`padding-inline-start`, `margin-block-end`) in plaats van fysieke (`padding-left`, `margin-bottom`).
- Schrijft **mobile-first CSS**: basisstijlen voor kleine schermen, media queries met `min-width` om naar boven uit te breiden.
- Bevat **tests** voor alle props, varianten en toestanden.
- Bevat **Storybook-stories** en een docs-pagina in het vereiste formaat.
- Alle CI-controles slagen: lint, type-check, tests, build.

---

## Afspraken over branches

```
feature/component-name     # new component or feature
fix/short-description      # bug fix
docs/what-changed          # documentation-only change
chore/what-changed         # tooling, config, dependency updates
refactor/what-changed      # internal refactor with no behaviour change
```

Maak een branch altijd vanaf `main`. Commit nooit direct op `main`.

```bash
git checkout main
git pull
git checkout -b feature/my-component
```

---

## Checklist voor een nieuw component

Elk nieuw component heeft precies deze bestanden nodig, niet meer en niet minder:

**HTML/CSS-laag**

```
packages/components-html/src/{component-name}/
  ├── {component-name}.css
  └── {component-name}.manifest.json
```

**React-laag**

```
packages/components-react/src/{ComponentName}/
  ├── {ComponentName}.tsx
  ├── {ComponentName}.test.tsx
  ├── {ComponentName}.css        # @import from components-html
  └── index.ts                   # exports the component and its prop types
```

Er is geen derde laag: `components-web` is uitgefaseerd en krijgt geen nieuwe componenten ([DR-2026-23](docs/decisions/DR-2026-23-geen-webcomponenten-laag.md)).

**Storybook**

```
packages/storybook/src/
  ├── {ComponentName}.stories.tsx
  ├── {ComponentName}.docs.mdx
  └── {ComponentName}.docs.md
```

**Figma**

```
packages/figma-sync/src/matrices/{component-name}.js
```

Elk component krijgt een matrix, behalve de uitzonderingen in [de README van figma-sync](packages/figma-sync/README.md#welke-componenten-wel-en-niet-een-matrix-krijgen). Valt jouw component daaronder, zet het dan daar in de lijst met de reden. Component tokens komen vanzelf in Figma.

**Registraties**

- Voeg de CSS toe aan de `exports` map in `packages/components-html/package.json`
- Voeg een export toe aan `packages/components-react/src/index.ts`
- Genereer `packages/components-html/manifest.json` opnieuw met `pnpm --filter @dsn-starter-kit/components-html build:manifest`; bewerk het niet met de hand
- Zet het component in de lijst in `packages/storybook/src/Introduction.mdx`
- Zet het component in de overzichtstabel van zijn categorie in `docs/03-components.md`. Props, tokens en voorbeelden horen daar niet: het document verwijst naar de bron

**Design tokens** (alleen als er nieuwe tokens nodig zijn)

```
packages/design-tokens/src/tokens/components/{component-name}.json
packages/design-tokens/src/tokens/themes/start/base.json          # structural tokens
packages/design-tokens/src/tokens/themes/start/colors-light.json  # colour tokens
packages/design-tokens/src/tokens/themes/start/colors-dark.json   # always update both modes
```

**Regel voor de token-hiërarchie:** zoek bij een gewijzigde tokenwaarde uit waar die uiteindelijk wordt gedefinieerd (meestal `base.json`) en pas hem daar aan. Omzeil de delegatieketen nooit door een waarde opnieuw te definiëren in een component-tokenbestand dat al naar een gedeeld token verwijst.

---

## Checklist voor je PR

Draai deze commando's en los fouten op voordat je een PR opent:

```bash
pnpm lint            # 0 lint errors and warnings
pnpm format:check    # code is formatted
pnpm build           # required: generates source files the type-check needs
pnpm type-check      # 0 TypeScript errors, all packages including Storybook
pnpm test            # all tests green
```

Dit is dezelfde volgorde als in de eerste CI-job (`.github/workflows/ci.yml`).
CI draait daarna ook de Figma-smoketest, de Storybook-tests en Chromatic, dus
een groene lokale run is nog geen groene CI-run. `pnpm build` is niet optioneel:
`components-web` importeert gegenereerde bestanden die de build maakt en die in
`.gitignore` staan, dus op een verse clone faalt `pnpm type-check` zonder build.

Controleer daarna:

- [ ] Zowel de HTML/CSS- als de React-implementatie is er
- [ ] Geen hardcoded waarden in de CSS, alleen tokens `var(--dsn-*)`
- [ ] BEM-classnamen volgen de afspraak met het prefix `dsn-`
- [ ] Buttons met alleen een icoon gebruiken `dsn-button__label`, geen `aria-label`
- [ ] Nieuwe kleur-tokens voor de donkere modus staan naast die voor de lichte modus
- [ ] De namen van Storybook-stories zijn Engels (bijv. `AllStates`, niet `AlleStates`)
- [ ] Lange tekst in stories gebruikt de gedeelde constanten uit `story-helpers.tsx`
- [ ] De docs-pagina in Storybook volgt de vereiste volgorde van secties (titel, doel, wel gebruiken als, niet gebruiken als, goed gebruik, toegankelijkheid, design tokens)
- [ ] `packages/storybook/src/Introduction.mdx` is bijgewerkt met het nieuwe component
- [ ] `docs/changelog.md` heeft een entry voor de wijziging

---

## Opbouw van een commit-bericht

Gebruik [Conventional Commits](https://www.conventionalcommits.org/), in het Engels:

```
feat(ComponentName): add initial implementation
fix(Button): correct disabled state token reference
docs(TextInput): add accessibility section
chore: bump all packages to 1.2.0
refactor(Stack): extract gap logic into shared mixin
test(Select): add test for keyboard navigation
```

Stage alleen specifieke bestanden, nooit `git add -A` of `git add .`:

```bash
git add packages/components-html/src/my-component/my-component.css
git add packages/components-react/src/MyComponent/MyComponent.tsx
# ...
git commit -m "feat(MyComponent): add initial implementation"
```

---

## Een pull request openen

```bash
gh pr create
```

Zet in de beschrijving van de PR:

- Wat de wijziging doet en waarom
- Welke component(en) het raakt
- Een link naar het bijbehorende issue (als dat er is)
- Screenshots of links naar Storybook bij visuele wijzigingen

CI moet helemaal groen zijn voordat je merget. Gebruik na goedkeuring `gh pr merge --merge`.

Voor het ophogen van versies, zie de sectie over versiebeheer in [`docs/04-development-workflow.md`](docs/04-development-workflow.md).

---

## Werken met AI

Dit project is ingericht voor Claude Code. [`CLAUDE.md`](CLAUDE.md) bevat de kernregels, zoals het patroon met twee lagen, de token-hiërarchie, de toegankelijke naamgeving van buttons en de taalregel. Voor de details, zoals BEM, de namen van stories en de opbouw van de Storybook-docs, verwijst het naar [`docs/`](docs/README.md).

Werk je met Claude Code aan een bijdrage:

1. Claude leest `CLAUDE.md` automatisch aan het begin van elke sessie.
2. De afspraken in `CLAUDE.md` en `docs/` gelden voor iedereen, ook als je zonder AI werkt.
3. De checklist voor je PR hierboven geldt net zo goed voor code die door AI is gegenereerd als voor code die een mens schreef. CI is de laatste poort, hoe de code ook geschreven is.

Beoordeel je PR's die met AI zijn gemaakt, gebruik dan dezelfde criteria als bij elke andere PR. De checklist bestaat juist omdat de afspraken zo gedetailleerd zijn dat je ze zonder systematische controle makkelijk mist.
