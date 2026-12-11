import { useState } from 'react';
import {
  Button,
  FormField,
  Heading,
  Icon,
  Note,
  Paragraph,
  Stack,
  TextInput,
} from '@dsn-starter-kit/components-react';
import { RadioChoice } from './RadioChoice';
import {
  figmaNote,
  themeCss,
  themeId,
  themeIdProblem,
  themeZip,
  TOKENS_VERSION,
} from '../model/export';
import type { ExportTarget } from '../model/export';
import type { FontInstruction } from '../model/fonts';
import type { ThemeConfig } from '../model/theme';
import { download } from './download';

export interface ExportSectionProps {
  config: ThemeConfig;
  /** Fonts a project installs from Fontsource; empty for Start's fonts. */
  fonts: FontInstruction[];
  /** The link to the configurator with this theme. */
  link: () => string;
  onNameChange: (name: string) => void;
}

/**
 * The theme on its way out: a zip for the starter kit (replacing Start or
 * next to it) and a CSS file for npm, with the fonts a project installs.
 * Rendered under the page heading "Exporteren".
 */
export function ExportSection({
  config,
  fonts,
  link,
  onNameChange,
}: ExportSectionProps) {
  const [target, setTarget] = useState<ExportTarget>('replace-start');
  const id = themeId(config.name ?? '');
  const folderProblem = themeIdProblem(id, 'folder');
  const classProblem = themeIdProblem(id, 'class');
  const nameError = target === 'new-theme' ? folderProblem : null;
  const icon = <Icon name="download" />;

  return (
    <Stack space="3xl">
      <FormField
        label="Naam van het thema"
        htmlFor="export-name"
        description={
          id
            ? `Map en klasse: ${id}. In Storybook staat het thema onder deze naam.`
            : 'Zonder naam heet het thema in Storybook naar zijn map.'
        }
        error={nameError ?? undefined}
      >
        <TextInput
          id="export-name"
          value={config.name ?? ''}
          invalid={!!nameError}
          onChange={(event) => onNameChange(event.target.value)}
        />
      </FormField>

      <section aria-labelledby="export-kit">
        <Stack space="lg">
          <Heading level={4} id="export-kit">
            Voor de starter kit
          </Heading>
          <RadioChoice<ExportTarget>
            legend="Het thema"
            options={[
              { value: 'replace-start', label: 'Vervangt Start' },
              { value: 'new-theme', label: 'Komt naast Start' },
            ]}
            value={target}
            onChange={setTarget}
          />
          <Paragraph>
            {target === 'replace-start' ? (
              <>
                Een zip met de map <code>start/</code>:{' '}
                <code>theme.config.json</code>, <code>base.json</code>,{' '}
                <code>colors-light.json</code> en <code>colors-dark.json</code>,
                plus een README met de stappen. Start staat op{' '}
                <code>:root</code>, dus het hele design system krijgt dit thema.
              </>
            ) : (
              <>
                Een zip met de map <code>{id || 'naam'}/</code> met dezelfde
                vier bestanden en een README. Zet de map naast{' '}
                <code>start/</code>; de build vindt hem zelf.
              </>
            )}
          </Paragraph>
          {target === 'new-theme' && (
            <Note variant="info">
              <Paragraph>{figmaNote()}</Paragraph>
            </Note>
          )}
          {!nameError && (
            <div>
              <Button
                variant="strong"
                iconStart={icon}
                onClick={() => {
                  const { fileName, data } = themeZip(
                    config,
                    target,
                    id,
                    link()
                  );
                  download(data, fileName, 'application/zip');
                }}
              >
                {target === 'replace-start' ? 'start' : id}.zip
              </Button>
            </div>
          )}
        </Stack>
      </section>

      <section aria-labelledby="export-css">
        <Stack space="lg">
          <Heading level={4} id="export-css">
            CSS voor npm
          </Heading>
          <Paragraph>
            Voor een project dat de packages van npm gebruikt: één bestand met
            light en dark onder <code>dsn-theme-{id || 'naam'}</code>, naast{' '}
            <code>@dsn-starter-kit/design-tokens/css</code> {TOKENS_VERSION}.
            Het bevat alle tokens die per thema verschillen, ook die van
            componenten.
          </Paragraph>
          {classProblem ? (
            <Paragraph>
              Een CSS-export heeft een eigen naam nodig. {classProblem}
            </Paragraph>
          ) : (
            <div>
              <Button
                variant="default"
                iconStart={icon}
                onClick={() =>
                  download(
                    themeCss(config, id, link()),
                    `${id}.css`,
                    'text/css'
                  )
                }
              >
                {id}.css
              </Button>
            </div>
          )}
        </Stack>
      </section>

      <section aria-labelledby="export-fonts">
        <Stack space="lg">
          <Heading level={4} id="export-fonts">
            Lettertypen
          </Heading>
          {fonts.length ? (
            <>
              <Paragraph>
                Het thema gebruikt fonts die <code>@dsn-starter-kit/core</code>{' '}
                niet laadt. Installeer ze van Fontsource en importeer de
                gewichten; de README in de zip en de kop van de CSS zeggen het
                ook:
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
        </Stack>
      </section>
    </Stack>
  );
}
