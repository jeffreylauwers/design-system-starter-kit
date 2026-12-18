# DR-2026-20: Uitfaseren in een minor, minstens 8 weken later verwijderen in een major

**ID:** DR-2026-20
**Datum:** December 2026
**Status:** Accepted
**Auteurs:** Jeffrey Lauwers

---

## Context

Tussen v2.0.0 (12 juli 2026) en v7.0.0 (1 december 2026) zijn vijf majors uitgebracht. Gemiddeld kwam er dus elke vier à vijf weken een major. `docs/changelog.md` markeert in die releases 22 items als breaking (telling uit issue #576). De migratiehulp verschilt per item: SummaryList → DataList (5.0.0) en de invulvelden (4.0.0) hebben een migratietabel, maar veel items hebben één regel, zoals "Gebruik `default` of `information-dense`" bij het verwijderde projecttype `default-fixed-space` (7.0.0).

Er was geen geschreven uitfaseerproces: niets in `docs/`, `CLAUDE.md`, de READMEs van de packages of `.github`. In de praktijk ging iets weg op het moment dat het weg moest. `default-fixed-space` kwam in 4.3.0 (12 oktober) en verdween in 7.0.0 (1 december), zonder dat een release ertussen aankondigde dat het zou gaan. Een afnemer zag het pas toen de major er was.

De system-health check van 17 december 2026 noemt dit als wat de stap van "Managed" naar "Systematic" tegenhoudt (issue #576).

Twee vragen uit het issue:

1. **Is het snelle ritme bewust?** Voor een starter kit is een snelle major niet per se slecht: de kit is jong, en vroege keuzes kunnen nog terug. Een major is pas duur voor een afnemer als hij niet weet wat er komt en niet weet hoe hij migreert.
2. **Hoe markeer je iets als uitgefaseerd in code?** Er zijn vier lagen die een afnemer leest: de manifest, de React-types, de CSS en de tokens.

---

## Opties overwogen

### Optie 1: Een `next`-branch voor breaking changes

Breaking changes gaan naar een langlevende branch `next`; `main` krijgt alleen minors en patches. Bij een major wordt `next` in `main` gemerged.

**Voordeel:** Breaking changes zijn vanzelf gebundeld. `main` blijft altijd uitbrengbaar als minor.
**Nadeel:** Twee branches die uit elkaar lopen, met merge-conflicten in precies de bestanden die het meest veranderen (manifest, tokens, changelog). De kit heeft één vaste maintainer en werkt met korte feature branches op `main`; een tweede integratiebranch kost meer dan hij oplevert. Een wijziging op `next` is bovendien niet te proberen in de gepubliceerde Storybook.

### Optie 2: Een vast ritme, zonder uitfaseren

Een major op een vaste datum, bijvoorbeeld eens per kwartaal. Tot die datum blijven breaking changes liggen.

**Voordeel:** Voorspelbaar. Eenvoudig.
**Nadeel:** Een breaking change moet dan op een branch wachten, met dezelfde nadelen als optie 1. En een afnemer weet nog steeds pas bij de major wat er verdwijnt.

### Optie 3: Uitfaseren op `main`, verwijderen in de volgende major (gekozen)

Het nieuwe komt in een minor naast het oude. Het oude wordt in die minor uitgefaseerd: het werkt nog, maar is overal gemarkeerd, met een migratiepad. Pas de volgende major haalt het weg. Majors worden niet uitgebracht voor één item, maar bundelen wat er aan uitgefaseerde items klaarstaat.

**Voordeel:** Een afnemer ziet ruim van tevoren wat verdwijnt en kan migreren wanneer het hem uitkomt, met oud en nieuw naast elkaar. Alles gebeurt op `main`. De migratie is per definitie getest, want beide versies werken in dezelfde release.
**Nadeel:** Oud en nieuw bestaan een tijd naast elkaar: meer code, meer tests, en een manifest die beide beschrijft. Niet elke wijziging kan zo; zie de uitzonderingen hieronder.

---

## Beslissing

**Een breaking change wordt eerst in een minor uitgefaseerd en pas verwijderd in een major die minstens 8 weken later komt. Elk uitgefaseerd en elk breaking item heeft een migratiepad met een voor/na-voorbeeld. Majors bundelen: hooguit één per maand.**

### 1. Uitfaseren in een minor

De minor die iets uitfaseert, levert het alternatief mee. Het oude blijft werken. De changelog krijgt een item met de kop `(uitgefaseerd)` volgens het sjabloon in `docs/04-development-workflow.md`, met "Verdwijnt in x.0.0".

### 2. Verwijderen in de eerste major na 8 weken

Een uitgefaseerd item verdwijnt in de eerste major die minstens 8 weken na de minor komt die het aankondigde. Komt de volgende major eerder, dan blijft het item staan en schuift het door naar de major daarna: de milestone, `removal` in de manifest en "Verdwijnt in" in de changelog en de docs gaan mee.

De termijn staat vast, het ritme van de majors niet. Een team dat per sprint of per kwartaal plant en één release overslaat, krijgt zo nooit de waarschuwing en de verwijdering in dezelfde update. Acht weken zijn vier sprints van twee weken: genoeg om de migratie in te plannen.

Niet later zonder reden: een uitgefaseerd item dat zijn eerste mogelijke major overleeft, verliest zijn betekenis als waarschuwing. Wil je het toch houden, haal dan de markering weg en schrijf dat in de changelog.

### 3. Majors bundelen, hooguit één per maand

Een major komt pas als er uitgefaseerde items klaarstaan die hun 8 weken hebben gehad, en hooguit één keer per maand. Een kwartaalritme is overwogen; het is rustiger voor afnemers, maar de kit is jong en moet nog kunnen bewegen. De termijn van 8 weken beschermt afnemers al, ook bij een maandelijkse major. Er komt geen `next`-branch. De uitgefaseerde items voor een major staan in een GitHub-milestone met het versienummer (`8.0.0`), zodat de lijst op één plek staat. De intro van de major in de changelog noemt elk item.

Het ritme tot nu toe, een major per vier à vijf weken zonder aankondiging, hoort bij de opbouw van de kit en is daarmee afgesloten: vanaf 7.0.0 geldt dit proces.

### 4. Uitzonderingen: breaking zonder uitfaseren

Soms kan oud en nieuw niet naast elkaar bestaan. Twee gevallen:

- **Een afhankelijkheid met een eigen major**, zoals React 19 in 5.0.0, die de types verandert.
- **Een fout die het oude onbruikbaar maakt**, zoals een toegankelijkheidsfout die alleen met andere markup op te lossen is.

Dan mag een major de wijziging zonder voorafgaande minor bevatten. Hij volgt wel de bundeling en het sjabloon, met een migratievoorbeeld.

### 5. Markeren in code: op elke laag die een afnemer leest

| Laag      | Markering                                                                                                                             |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Manifest  | Veld `deprecated` op het component of op een prop in `api.props`: `since`, `removal`, `replacement`, optioneel `reason`               |
| React     | `@deprecated` in de JSDoc van het component of de prop, met het alternatief. Editors strepen het door                                 |
| HTML/CSS  | Een comment boven de selector: `/* Deprecated since 7.1.0, removed in 8.0.0: use .dsn-button-link. */`                                |
| Tokens    | `$deprecated` (DTCG) met het alternatief, en de `$description` begint met "Uitgefaseerd:", zodat de tokentabel in Storybook het toont |
| Docs      | Een waarschuwing bovenaan de `.docs.md` van het component, of bij de prop of variant, met het alternatief                             |
| Changelog | Een item `(uitgefaseerd)` volgens het sjabloon                                                                                        |

De manifest is de plek waar tooling het leest, omdat hij al de gecontroleerde API-beschrijving is (DR-2026-16). Het schema eist `replacement`: een uitfasering zonder migratiepad kan niet. `since` moet een minor zijn (`x.y.0`), `removal` een major (`x.0.0`).

**Geen console-waarschuwing in React.** De HTML/CSS-laag kan niet waarschuwen, dus zou het maar in één laag werken. Een waarschuwing per render maakt testlogs van afnemers onleesbaar. JSDoc en de manifest zijn genoeg; de changelog en de docs doen de rest.

### 6. Het sjabloon wordt gecontroleerd

`breakingItemProblems()` in `scripts/release-notes.mjs` controleert elk item `(breaking)` en `(uitgefaseerd)` in `## Unreleased` en in elke release na 7.0.0: de onderdelen **Wat verandert.**, **Waarom.** en **Migratie.**, en na Migratie een codeblok of een tabel. Een breaking change in een bullet onder een andere kop, zoals `- **Breaking:**` in 7.0.0, wordt gemeld: die krijgt geen eigen migratie. De 22 items van vóór het sjabloon worden niet gecontroleerd.

### 7. Codemods

Issue #581 onderzocht codemods voor hernoemingen van klassen, props en tokens. Bestaat er een codemod voor een item, dan linkt de **Migratie.** ernaar, naast het voor/na-voorbeeld. Wanneer een codemod verplicht is, staat in [DR-2026-21](DR-2026-21-codemods-voor-mechanische-hernoemingen.md): bij elke hernoeming van een klasse, token of importpad, geschreven in de minor die uitfaseert.

---

## Impact

| Wat                                  | Waar                                                                |
| ------------------------------------ | ------------------------------------------------------------------- |
| Het proces en het changelog-sjabloon | `docs/04-development-workflow.md`, "Uitfaseren en breaking changes" |
| Veld `deprecated` in de manifest     | `components-html/manifest-schema.json`, `manifest.d.ts`             |
| Controle van de changelog            | `scripts/release-notes.mjs`, `tests/release-notes.test.ts`          |

De eerste toepassing staat in Unreleased: `dsn-popover-wrapper` en `dsn-popover-menu-wrapper` (uitgefaseerd sinds DR-2026-19) hebben een item volgens het sjabloon gekregen en verdwijnen in 8.0.0. Het veld in de manifest gebruiken ze niet: de wrappers zijn CSS-klassen zonder eigen component of prop.

---

## Gevolgen

- Afnemers krijgen minstens 8 weken en één minor waarschuwing voordat iets verdwijnt, behalve in de twee uitzonderingen.
- Een PR die iets uitfaseert, wordt groter: hij bevat het nieuwe, de markeringen op alle lagen en het changelog-item. De PR die het later verwijdert, is klein.
- Tussen twee majors bevat de kit oud en nieuw naast elkaar. Tests dekken beide tot de major.

---

## Gerelateerde records

- [DR-2026-16](DR-2026-16-manifest-als-gecontroleerde-api-beschrijving.md): de manifest als gecontroleerde API-beschrijving, waar het veld `deprecated` in komt
- [DR-2026-21](DR-2026-21-codemods-voor-mechanische-hernoemingen.md): codemods voor hernoemingen, en wanneer ze verplicht zijn
