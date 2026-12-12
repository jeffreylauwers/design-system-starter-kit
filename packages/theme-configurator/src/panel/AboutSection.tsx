import {
  Heading,
  Icon,
  Link,
  OrderedList,
  Paragraph,
  Stack,
  UnorderedList,
} from '@dsn-starter-kit/components-react';

const ISSUE_URL =
  'https://github.com/jeffreylauwers/design-system-starter-kit/issues/new?labels=theme-configurator&title=%5BTheme+Configurator%5D+';

/**
 * What the configurator is for, how to use it and what it guards. How the
 * colors are calculated is on the color page.
 * Rendered under the page heading "Over de Thema Configurator".
 */
export function AboutSection() {
  return (
    <Stack space="3xl">
      <section aria-labelledby="about-purpose">
        <Stack space="md">
          <Heading level={4} id="about-purpose">
            Waarvoor dient de Thema Configurator?
          </Heading>
          <Paragraph>
            De Thema Configurator maakt een thema voor de starter kit. Je stelt
            de kleuren, de typografie, de ruimte, de vorm, de schaduw en de
            interactie in, en ziet het resultaat direct in een voorbeeld met de
            echte componenten. Je begint bij het thema Start.
          </Paragraph>
          <Paragraph>
            Een thema bestaat uit tokens. De componenten veranderen zelf niet:
            ze verwijzen naar de tokens van het thema en volgen dus vanzelf. Wat
            je niet aanpast, blijft zoals in Start.
          </Paragraph>
        </Stack>
      </section>

      <section aria-labelledby="about-use">
        <Stack space="md">
          <Heading level={4} id="about-use">
            Hoe gebruik je de Thema Configurator?
          </Heading>
          <OrderedList>
            <li>
              Kies onder Configureren een onderdeel, zoals Kleur of Typografie,
              en pas de instellingen aan. Het voorbeeld verandert mee.
            </li>
            <li>
              Kies onder Weergave een scène (de Kitchen Sink of een template uit
              Storybook: homepage, detailpagina of formulier), light of dark
              mode, een schermbreedte en de dichtheid Standaard of Compact.
            </li>
            <li>
              Exporteer een zip voor de starter kit (het thema vervangt Start of
              komt ernaast) en draai <code>pnpm build</code>, of een CSS-bestand
              voor een project dat de packages van npm gebruikt.
            </li>
            <li>
              Deel de link: die bevat het thema. Met Importeren ga je verder met
              een <code>theme.config.json</code> die je eerder exporteerde.
            </li>
          </OrderedList>
          <Paragraph>
            Je browser bewaart je laatste sessie, dus na herladen ga je verder
            waar je was. Met &ldquo;Zet terug naar Start-thema&rdquo; begin je
            opnieuw.
          </Paragraph>
        </Stack>
      </section>

      <section aria-labelledby="about-accessibility">
        <Stack space="md">
          <Heading level={4} id="about-accessibility">
            Toegankelijk, wat je ook instelt
          </Heading>
          <Paragraph>
            De configurator bewaakt de eisen die een thema raken, zodat geen
            instelling een ontoegankelijk thema oplevert:
          </Paragraph>
          <UnorderedList>
            <li>
              Kleur: tekst en iconen halen minimaal 4,5:1 op hun achtergrond,
              randen minimaal 3:1 (WCAG 2). Een tint die dat niet haalt, wordt
              bijgesteld tot hij het wel haalt.
            </li>
            <li>
              Focus: de kleuren gaan pas over naar het thema als elk paar zijn
              contrast haalt, en de outline is minimaal 2px dik.
            </li>
            <li>Klikdoel: minimaal 48px, alleen groter.</li>
            <li>
              Beweging: met verminderde beweging in het systeem zijn alle duren
              0 ms, wat je ook instelt.
            </li>
            <li>
              Typografie: een regelhoogte onder 1,5 voor lopende tekst geeft een
              waarschuwing.
            </li>
          </UnorderedList>
        </Stack>
      </section>

      <section aria-labelledby="about-feedback">
        <Stack space="md">
          <Heading level={4} id="about-feedback">
            Feedback
          </Heading>
          <Paragraph>
            Werkt iets niet zoals verwacht? Maak een issue aan op GitHub met wat
            je instelde, wat je verwachtte en wat je zag.
          </Paragraph>
          <Paragraph>
            <Link
              href={ISSUE_URL}
              external
              iconEnd={<Icon name="external-link" />}
            >
              Issue aanmaken op GitHub
            </Link>
          </Paragraph>
        </Stack>
      </section>
    </Stack>
  );
}
