import {
  ActionGroup,
  Button,
  Heading,
  Icon,
  Note,
  Paragraph,
  Stack,
} from '@dsn-starter-kit/components-react';
import type { FontInstruction } from '../model/fonts';

export interface ExportSectionProps {
  /** Fonts a project installs from Fontsource; empty for Start's fonts. */
  fonts: FontInstruction[];
  /** The theme has its own type scale, space or viewport range. */
  ownFluidScale: boolean;
  onExportBase: () => void;
  onExportConfig: () => void;
  onExportColors: (mode: 'light' | 'dark') => void;
  onExportGeneric: () => void;
  onReset: () => void;
}

/** Downloads of the theme, and starting over from Start. */
export function ExportSection({
  fonts,
  ownFluidScale,
  onExportBase,
  onExportConfig,
  onExportColors,
  onExportGeneric,
  onReset,
}: ExportSectionProps) {
  const download = <Icon name="download" />;
  return (
    <section aria-labelledby="export-heading">
      <Stack space="lg">
        <Heading level={3} id="export-heading">
          Exporteren
        </Heading>
        <Paragraph>
          Vervang de bestanden in{' '}
          <code>packages/design-tokens/src/tokens/themes/start/</code> en draai{' '}
          <code>pnpm build:tokens</code>. De build schrijft de kleuren uit{' '}
          <code>theme.config.json</code>; typografie, viewport en ruimte staan
          in <code>base.json</code>. Alles wat je hier niet instelt komt van
          Start.
        </Paragraph>
        {ownFluidScale && (
          <Note variant="warning" heading="Eigen schaal" headingLevel={4}>
            <Paragraph>
              Dit thema heeft eigen lettergroottes, ruimte of een eigen
              viewportbereik. Zolang Wireframe de schaal van Start houdt, stopt
              de build bij de scoped CSS (thema per klasse) met een fout. Andere
              fonts, gewichten en regelhoogtes bouwen wel.
            </Paragraph>
          </Note>
        )}
        <ActionGroup>
          <Button
            variant="strong"
            iconStart={download}
            onClick={onExportConfig}
          >
            theme.config.json
          </Button>
          <Button variant="default" iconStart={download} onClick={onExportBase}>
            base.json
          </Button>
          <Button
            variant="default"
            iconStart={download}
            onClick={() => onExportColors('light')}
          >
            colors-light.json
          </Button>
          <Button
            variant="default"
            iconStart={download}
            onClick={() => onExportColors('dark')}
          >
            colors-dark.json
          </Button>
          <Button
            variant="default"
            iconStart={download}
            onClick={onExportGeneric}
          >
            Generieke JSON
          </Button>
        </ActionGroup>
        <Heading level={4}>Lettertypen</Heading>
        {fonts.length ? (
          <>
            <Paragraph>
              Het thema gebruikt fonts die <code>@dsn-starter-kit/core</code>{' '}
              niet laadt. Installeer ze van Fontsource en importeer de
              gewichten:
            </Paragraph>
            <pre className="tc-code">
              <code>
                {[
                  `pnpm add ${fonts.map((font) => font.package).join(' ')}`,
                  '',
                  ...fonts.flatMap((font) =>
                    font.imports.map((file) => `import '${file}';`)
                  ),
                ].join('\n')}
              </code>
            </pre>
          </>
        ) : (
          <Paragraph>
            De fonts van Start (Fira Sans en Fira Mono) laadt{' '}
            <code>@dsn-starter-kit/core</code> al; je hoeft niets te
            installeren.
          </Paragraph>
        )}
        <div>
          <Button variant="subtle" onClick={onReset}>
            Terug naar Start
          </Button>
        </div>
      </Stack>
    </section>
  );
}
