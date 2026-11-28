import {
  Heading,
  Paragraph,
  PreHeading,
  Stack,
} from '@dsn-starter-kit/components-react';
import { FONT_SIZES } from '@dsn-starter-kit/theme-engine';

const PANGRAM = 'Pa’s wijze lynx bezag vroom het fikse aquaduct';

// No component sets the monospace token yet, so the scene does it here.
const MONOSPACE = { fontFamily: 'var(--dsn-text-font-family-monospace)' };

/**
 * A type specimen: every font size with its own line height, from large to
 * small, then headings, running text with bold and code. The sizes are the
 * tokens themselves, so they follow the viewport like everywhere else.
 */
export function TypographyScene() {
  return (
    <Stack space="4xl">
      <Stack space="xl">
        {[...FONT_SIZES].reverse().map((size) => (
          <div key={size}>
            <PreHeading>{size}</PreHeading>
            <p
              style={{
                margin: 0,
                fontSize: `var(--dsn-text-font-size-${size})`,
                lineHeight: `var(--dsn-text-line-height-${size})`,
              }}
            >
              {PANGRAM}
            </p>
          </div>
        ))}
      </Stack>
      <Stack space="lg">
        <Heading level={1}>Kop van niveau 1</Heading>
        <Heading level={2}>Kop van niveau 2</Heading>
        <Heading level={3}>Kop van niveau 3</Heading>
        <Heading level={4}>Kop van niveau 4</Heading>
        <Paragraph variant="lead">
          Een inleidende alinea zet de toon voor de rest van de tekst.
        </Paragraph>
        <Paragraph>
          Lopende tekst met <strong>een vet woord</strong> en code zoals{' '}
          <code style={MONOSPACE}>--dsn-text-font-size-md</code>. Een alinea van
          een paar regels laat zien of de regelhoogte rustig leest, ook als de
          regels lang worden op een brede viewport.
        </Paragraph>
        <Paragraph variant="small-print">
          Kleine tekst, zoals een datum of een bronvermelding.
        </Paragraph>
      </Stack>
    </Stack>
  );
}
