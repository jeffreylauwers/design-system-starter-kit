# @dsn-starter-kit/codemods

Codemods die een breaking change uit een major doorvoeren in de code van een afnemer: hernoemde of verwijderde CSS-klassen, tokens (custom properties) en importpaden. Waarom ze zo werken en wanneer een major er een krijgt, staat in [DR-2026-21](../../docs/decisions/DR-2026-21-codemods-voor-mechanische-hernoemingen.md).

Privé package, proof of concept. Het wordt nog niet gepubliceerd, dus `npx` werkt nog niet; draai het vanuit de repository.

## Gebruik

```bash
# Which codemods exist, with their options
pnpm codemod list

# Preview: report every change, write nothing
pnpm codemod v7/default-fixed-space ../my-app/src --dry

# Run it
pnpm codemod v7/default-fixed-space ../my-app/src

# Every codemod of a major at once
pnpm codemod v7 ../my-app/src
```

Een pad is relatief aan de root van de repository. Een map wordt doorzocht op bestanden met een bekende extensie (HTML, CSS, SCSS, Less, JavaScript, TypeScript, Vue, Svelte, Astro, Markdown, MDX en een paar templatetalen); `node_modules`, `dist`, `build`, `.git` en vergelijkbare mappen worden overgeslagen. Een bestand dat je zelf noemt, wordt altijd meegenomen.

De uitvoer noemt per wijziging het bestand, de regel, de oude en de nieuwe naam. Daarna volgen de regels die de codemod niet kan herschrijven, zoals een klassenaam die uit een variabele wordt samengesteld (`check by hand`), en een opmerking over wat de codemod niet voor je kan beslissen. Draai een codemod in een schone git-werkmap, zodat `git diff` laat zien wat er veranderde. Twee keer draaien verandert niets.

## Codemods

| Codemod                  | Major | Wat                                                                                                                                                                                                                     |
| ------------------------ | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `v7/default-fixed-space` | 7.0.0 | Het project type `default-fixed-space` is weg. Vervangt de klasse `.dsn-density-fixed-space`, de export `css/scoped/density-default-fixed-space` en de bestanden `{thema}-{mode}-default-fixed-space.css`               |
| `v8/heading-elements`    | 8.0.0 | De kop van ModalDialog, Drawer en Popover is een element: `dsn-modal-dialog-heading`, `dsn-drawer-heading` en `dsn-popover-heading` worden `dsn-modal-dialog__heading`, `dsn-drawer__heading` en `dsn-popover__heading` |

### `v7/default-fixed-space`

`default-fixed-space` had fluid tekst en vaste ruimte. Geen van de twee overgebleven project types doet dat, dus je kiest met `--density`:

| `--density`           | Klasse                | Export en bestanden                               | Wat verandert voor de gebruiker                         |
| --------------------- | --------------------- | ------------------------------------------------- | ------------------------------------------------------- |
| `default` (standaard) | `dsn-density-default` | `density-default`, `-default`                     | Ruimte groeit mee met de viewport, tot 1,25× bij 1440px |
| `information-dense`   | `dsn-density-dense`   | `density-information-dense`, `-information-dense` | Tekst blijft op zijn kleinste maat (die bij 360px)      |

Voor:

```tsx
import '@dsn-starter-kit/design-tokens/css/scoped/density-default-fixed-space';

<div className="dsn-theme-start dsn-density-fixed-space">…</div>;
```

Na `pnpm codemod v7/default-fixed-space src`:

```tsx
import '@dsn-starter-kit/design-tokens/css/scoped/density-default';

<div className="dsn-theme-start dsn-density-default">…</div>;
```

### `v8/heading-elements`

Uitgefaseerd in 7.2.0, verwijderd in 8.0.0 ([DR-2026-22](../../docs/decisions/DR-2026-22-headings-in-componenten-als-eigen-element.md)). Hernoemt alleen de klassen; de tokens (`--dsn-modal-dialog-heading-*`) en de React-componenten (`ModalDialogHeading`) heten hetzelfde, en die laat de codemod staan.

Voor:

```html
<h2 class="dsn-modal-dialog-heading" id="dialog-title" tabindex="-1">Titel</h2>
```

Na `pnpm codemod v8/heading-elements src`:

```html
<h2 class="dsn-modal-dialog__heading" id="dialog-title" tabindex="-1">Titel</h2>
```

De codemod meldt daarna dat de kop van Alert, Note en TableOfContents met de hand moet: haal `dsn-heading` en `dsn-heading--heading-N` weg van `dsn-alert__heading`, `dsn-note__heading` en `dsn-table-of-contents__heading`. Dat is geen hernoeming maar het weghalen van een klasse, en of die klasse bij de kop van het component hoort, ziet de tekstmotor niet.

## Een codemod toevoegen

1. Maak `src/transforms/v{major}-{wijziging}.ts` met een `Transform`: de naam (`v8/popover-wrapper`), de major, een beschrijving en de regels. Een regel heeft een `kind` (`class`, `token` of `path`), een `from` en een `to`. Een string als `from` matcht alleen de hele naam, dus `dsn-note` raakt `dsn-note--info` en `dsn-note__body` niet. Een `RegExp` met de vlag `g` gebruik je voor wat geen hele naam is, zoals een deel van een bestandsnaam.
2. Geef `leftovers` op: patronen voor wat na de regels nog op het oude lijkt. Die regels meldt de codemod, in plaats van ze stil te laten staan.
3. Zet hem in `src/transforms/index.ts`.
4. Schrijf een test met voor/na-voorbeelden per laag (HTML, CSS, React, imports), en een die bewijst dat twee keer draaien niets verandert. Zie `src/transforms/v7-default-fixed-space.test.ts`.
5. `tests/codemods.test.ts` controleert dat de naam in `docs/changelog.md` staat en dat de nieuwe namen in de kit bestaan. Breid die controle uit als de codemod nieuwe soorten namen herschrijft.
6. Link de codemod in het changelog-item onder **Migratie.**

Een prop van een React-component hernoemen kan deze tekstmotor niet veilig: `variant` komt in elke codebase ook buiten de componenten voor. Daarvoor is een parser nodig; zie DR-2026-21.

## Geen build-stap

Net als `theme-engine` levert het package zijn TypeScript-broncode, en Node draait die via type stripping (`node src/cli.ts`). Relatieve imports hebben de extensie `.ts`, en `erasableSyntaxOnly` houdt de syntax binnen wat type stripping weg kan halen. Node weigert type stripping binnen `node_modules`, dus publiceren op npm vraagt eerst een build naar JavaScript.
