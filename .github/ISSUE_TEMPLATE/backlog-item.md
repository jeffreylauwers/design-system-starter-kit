---
name: Backlog item
about: Nieuw backlog item voor het design system
title: 'feat(ComponentName): korte beschrijving'
labels: ''
assignees: ''
---

## User Story

Als [gebruiker/ontwikkelaar] wil ik [wat] zodat [waarom].

## Context

<!-- Technische context: relevante patronen, betrokken componenten, links naar gerelateerde issues of code. -->

## Acceptance Criteria

- [ ]
- [ ]

## Definition of Done

### Voorbereiding

- [ ] Feature branch aangemaakt: `git checkout -b feature/naam`

### Werkzaamheden

- [ ] Implementatie afgerond

### Bij nieuw component

<!-- Geen nieuw component? Haal deze sectie dan weg. -->

- [ ] Beide lagen uitgewerkt: HTML/CSS en React (geen web component, zie DR-2026-23)
- [ ] CSS toegevoegd aan de `exports` map in `packages/components-html/package.json`
- [ ] Export toegevoegd aan `packages/components-react/src/index.ts`
- [ ] Manifest met `api`-blok aangemaakt: `packages/components-html/src/{component-name}/{component-name}.manifest.json`, daarna `manifest.json` opnieuw gegenereerd (`pnpm --filter @dsn-starter-kit/components-html build:manifest`)
- [ ] Figma-matrix aangemaakt: `packages/figma-sync/src/matrices/{component-name}.js`, gecontroleerd met `pnpm build:figma-components {component-name}`. Valt het component onder de uitzonderingen in `packages/figma-sync/README.md` ("Welke componenten wel en niet een matrix krijgen"), dan daar toegevoegd met de reden
- [ ] Drie Storybook-bestanden aangemaakt (`.stories.tsx`, `.docs.mdx`, `.docs.md`)
- [ ] `packages/storybook/src/Introduction.mdx` bijgewerkt (datum + componentnaam in de lijst)
- [ ] Component in de overzichtstabel van `docs/03-components.md` gezet

### Kwaliteitscontrole

- [ ] Lint en opmaak schoon: `pnpm lint && pnpm format:check`
- [ ] TypeScript schoon: `pnpm build && pnpm type-check`
- [ ] Tests groen: `pnpm test`

### Documentatie

- [ ] Decision record in `docs/decisions/` bij een nieuwe architectuurkeuze, `CLAUDE.md` bij een nieuwe projectregel
- [ ] Relevante `.docs.md` bijgewerkt
- [ ] `docs/changelog.md` bijgewerkt onder `## Unreleased`

### Oplevering

- [ ] PR aangemaakt: `gh pr create`
- [ ] CI groen op de branch
- [ ] PR gemerged: `gh pr merge --merge`

## Notities / Open vragen

<!-- Edge cases, twijfels, dingen om op te letten tijdens refinement. -->
