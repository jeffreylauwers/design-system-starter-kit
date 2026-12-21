import {
  Details,
  Heading,
  Paragraph,
  Stack,
  Table,
  UnorderedList,
} from '@dsn-starter-kit/components-react';

const CHROMA_FACTORS = [
  ['Achtergronden', 'bg-document, bg-elevated', 'basisC × 0,06'],
  ['Achtergronden', 'bg-subtle … bg-active', 'basisC × 0,10 tot 0,22'],
  ['Randen', 'border-subtle', 'basisC × 0,45'],
  ['Randen', 'border-default … border-active', 'basisC × 1,0'],
  ['Tekst', 'color-default … color-active', 'basisC × 1,0'],
];

/**
 * How locking, curves and the color derivation work, under the page's
 * introduction, folded into one Details so it does not push the settings
 * down.
 */
export function ColorInfo() {
  return (
    <Details summary="Uitleg over vastzetten, bijsturen en kleurafleiding">
      <Stack space="2xl">
        <section aria-labelledby="color-lock">
          <Stack space="md">
            <Heading level={4} id="color-lock">
              Huisstijlkleur vastzetten
            </Heading>
            <Paragraph>
              In Start staat elke basiskleur vast op alle drie de rollen, zodat
              je de kleur exact terugziet. Zet je een rol uit, dan leidt de
              configurator die schakering af van de basiskleur. In light mode
              komt een vastgezette kleur er exact op. Dark mode maakt hem
              lichter, met dezelfde tint en chroma, tot hij genoeg contrast
              heeft op de donkere achtergrond, en zet die ene kleur op alle
              vastgezette rollen. De configurator toont hoe ver die van de
              huisstijlkleur afwijkt (ΔE; vanaf ongeveer 0,02 zie je verschil).
            </Paragraph>
            <UnorderedList>
              <li>
                <code>color-default</code>, de tekstkleur: 4,5:1 op bg-default.
                Op hover en active nemen color-hover en color-active het over.
              </li>
              <li>
                <code>border-default</code>, de randkleur: 3:1 op bg-default.
              </li>
              <li>
                <code>inverse-bg-default</code>, het donkere vlak: de inverse
                tekst haalt er 4,5:1 op, ook op hover en active, en het vlak
                zelf 3:1 op bg-default. Vergelijkbaar met &ldquo;stap 9&rdquo;
                in Radix.
              </li>
            </UnorderedList>
            <Paragraph>
              Haalt de kleur een eis niet, dan kun je die rol niet aanvinken en
              stelt de configurator de dichtstbijzijnde donkerdere kleur voor
              die wel voldoet. Hover en active worden van de vastgezette kleur
              afgeleid en halen hun eigen eisen. Naast de WCAG-ratio staat de
              APCA-waarde (Lc) als extra informatie.
            </Paragraph>
          </Stack>
        </section>

        <section aria-labelledby="color-curves">
          <Stack space="md">
            <Heading level={4} id="color-curves">
              Schakeringen bijsturen
            </Heading>
            <Paragraph>
              Per groep stuur je drie curves bij, met een grafiek van de
              lichtheid, chroma en tint van elke stap:
            </Paragraph>
            <UnorderedList>
              <li>
                Lichtheid: alleen als gekoppelde lichtheid uit staat. Gekoppeld
                betekent dat hetzelfde token in elke groep even licht is, dus
                hetzelfde contrast heeft.
              </li>
              <li>
                Chroma: hoe verzadigd de groep is, bovenop de intensiteit.
              </li>
              <li>
                Tintverschuiving: de tint schuift naar de donkere stappen toe,
                zoals geel dat in het donker naar oranje gaat.
              </li>
            </UnorderedList>
            <Paragraph>
              Een groep kan ook in zijn geheel een andere volgen, inclusief de
              inverse kleuren; de export schrijft dan verwijzingen. Die groep
              mag zelf ook weer een groep volgen: in Start volgt action-2
              action-1, die accent-1 volgt. Ontkoppel je een groep, dan neemt
              hij de basiskleur, vastgezette rollen en curves over van de groep
              die hij volgde. Geen instelling levert een thema met een
              contrastfout op.
            </Paragraph>
          </Stack>
        </section>

        <section aria-labelledby="color-derivation">
          <Stack space="md">
            <Heading level={4} id="color-derivation">
              Hoe werkt de kleurafleiding?
            </Heading>
            <Paragraph>
              Het palet bestaat uit drie sporen met elk een eigen kleursterkte:
            </Paragraph>
            <UnorderedList>
              <li>
                Achtergronden: heel licht en licht getint, alleen om
                kleuridentiteit te geven.
              </li>
              <li>
                Randen: middelmatig sterk, zichtbaar tegen hun achtergrond.
              </li>
              <li>
                Tekst en iconen: het sterkst, met de helderheid bijgesteld tot
                het contrast voldoende is.
              </li>
            </UnorderedList>
            <Paragraph>
              De kleuren worden berekend in OKLCH: L is de helderheid (0 is
              zwart, 1 is wit), C de kleursterkte en H de tint. De tint komt
              altijd van de basiskleur. Per spoor wordt de kleursterkte van de
              basiskleur vermenigvuldigd, en de intensiteit vermenigvuldigt daar
              nog eens mee.
            </Paragraph>
            <Table caption="Kleursterkte per spoor (light mode)" scrollable>
              <thead>
                <tr>
                  <th scope="col">Spoor</th>
                  <th scope="col">Tokens</th>
                  <th scope="col">Kleursterkte</th>
                </tr>
              </thead>
              <tbody>
                {CHROMA_FACTORS.map(([track, tokens, factor]) => (
                  <tr key={tokens}>
                    <th scope="row">{track}</th>
                    <td>{tokens}</td>
                    <td>{factor}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
            <Paragraph>
              Haalt een tint het contrast niet, dan past de engine L aan in
              stappen van 0,005, tot de vereiste verhouding gehaald is, ook na
              afronden van de waarde die in de JSON komt. Kleuren buiten sRGB
              worden teruggebracht door de kleursterkte te verlagen.
            </Paragraph>
          </Stack>
        </section>
      </Stack>
    </Details>
  );
}
