# Nieuw backlog item aanmaken

Maak een nieuw GitHub issue aan als backlog item. Het issue **moet altijd** het standaard template volgen: sla geen secties over.

Optionele context meegegeven door de gebruiker (componentnaam, beschrijving, etc.):

> $ARGUMENTS

---

## Stap 1: Bepaal titel en scope

Als de gebruiker geen componentnaam of beschrijving heeft meegegeven via `$ARGUMENTS`, vraag dan:

- Wat is de naam van het component of de feature?
- Is dit een nieuw component, een uitbreiding, of een fix?

Bepaal het juiste titelformaat:

- Nieuw component of feature → `feat(ComponentName): korte beschrijving`
- Bug fix → `fix(ComponentName): korte beschrijving`
- Tooling / docs / refactor → `chore(scopeName): korte beschrijving`

---

## Stap 2: Verzamel de template-inhoud

Vraag de gebruiker naar de volgende onderdelen (gebruik `AskUserQuestion` of vraag ze één voor één via tekst):

1. **User Story**: "Als [gebruiker/ontwikkelaar] wil ik [wat] zodat [waarom]."
2. **Context**: Technische context, gerelateerde issues of code. (optioneel)
3. **Acceptance Criteria**: De concrete done-criteria. (één per regel)
4. **Notities / Open vragen**: Edge cases, twijfels, refinement-punten. (optioneel)

Vraag ook: is dit een **nieuw component**? (bepaalt of de "Bij nieuw component" sectie meegenomen wordt) Zo ja, stel dan `/new-component-issue` voor: die skill werkt ook de HTML, props, tokens, manifest en Figma-matrix uit. Ga hier alleen verder als de gebruiker een kort backlog item wil.

---

## Stap 3: Stel de issue body samen

Lees `.github/ISSUE_TEMPLATE/backlog-item.md` en gebruik de inhoud **onder de frontmatter** letterlijk als template. Neem de frontmatter zelf niet over in de body. Dat bestand is de enige bron: kopieer het template niet naar deze skill, want dan lopen de twee uit elkaar.

Vul de gebruikersinput in op de juiste plekken. Laat HTML-commentaren (`<!-- ... -->`) staan als er geen inhoud voor die sectie is.

**De sectie `### Bij nieuw component`:**

- **Geen nieuw component:** laat de hele sectie weg.
- **Wel een nieuw component:** neem alle regels over, vul `{component-name}` in en haal het commentaar onder de kop weg. Bepaal of het component een Figma-matrix krijgt met de lijst in stap 2f van `.claude/commands/new-component-issue.md`, en laat alleen het deel van die regel staan dat van toepassing is.

---

## Stap 4: Toon ter review

Laat de volledige title én body zien aan de gebruiker. Vraag om expliciete bevestiging voordat het issue aangemaakt wordt.

---

## Stap 5: Maak het issue aan

Na bevestiging van de gebruiker:

```bash
gh issue create --title "TITEL" --body "BODY"
```

Rapporteer de URL van het aangemaakte issue.

---

## Regels

- Gebruik **altijd** het volledige template: sla geen secties over
- Voeg **geen** verzonnen inhoud toe: als iets onbekend is, gebruik de HTML-comment placeholder
- Vraag altijd om **expliciete bevestiging** voordat het issue aangemaakt wordt
- Sectie `### Bij nieuw component` is **verplicht bij nieuwe componenten**, weglaten bij fixes/chores
