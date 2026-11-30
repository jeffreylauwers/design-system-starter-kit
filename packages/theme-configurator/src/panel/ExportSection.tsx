import { Fragment, useState } from 'react';
import {
  Button,
  FileInput,
  FormField,
  Heading,
  Icon,
  Note,
  Paragraph,
  Stack,
  TextInput,
} from '@dsn-starter-kit/components-react';
import { SegmentedControl } from '../candidates/SegmentedControl/SegmentedControl';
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
  onCopyLink: () => void;
  /** Reads a theme.config.json; the errors when it cannot be used. */
  onImport: (file: File) => void;
  importErrors: string[];
  onReset: () => void;
}

/**
 * The theme on its way out: a zip for the starter kit (replacing Start or
 * next to it), a CSS file for npm, the link and reading a
 * theme.config.json back in.
 */
export function ExportSection({
  config,
  fonts,
  link,
  onNameChange,
  onCopyLink,
  onImport,
  importErrors,
  onReset,
}: ExportSectionProps) {
  const [target, setTarget] = useState<ExportTarget>('replace-start');
  const id = themeId(config.name ?? '');
  const folderProblem = themeIdProblem(id, 'folder');
  const classProblem = themeIdProblem(id, 'class');
  const nameError = target === 'new-theme' ? folderProblem : null;
  const icon = <Icon name="download" />;

  return (
    <section aria-labelledby="export-heading">
      <Stack space="xl">
        <Heading level={3} id="export-heading">
          Exporteren
        </Heading>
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
            <SegmentedControl<ExportTarget>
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
                  <code>colors-light.json</code> en{' '}
                  <code>colors-dark.json</code>, plus een README met de stappen.
                  Start staat op <code>:root</code>, dus het hele design system
                  krijgt dit thema.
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

        <section aria-labelledby="export-share">
          <Stack space="lg">
            <Heading level={4} id="export-share">
              Delen en inlezen
            </Heading>
            <Paragraph>
              De link in de adresbalk bevat het thema: wie hem opent, ziet
              hetzelfde thema.
            </Paragraph>
            <div>
              <Button variant="default" onClick={onCopyLink}>
                Kopieer de link
              </Button>
            </div>
            <FormField
              label="theme.config.json inlezen"
              htmlFor="import-config"
              description="Uit een export van de configurator, of uit een themamap. Vervangt het thema dat je nu hebt."
              error={
                importErrors.length ? (
                  // Geen lijst: VoiceOver leest een lijst in een
                  // aria-describedby-koppeling niet voor. Wel <br> met
                  // spaties eromheen, en elke regel een zin.
                  <>
                    Dit bestand kan de configurator niet gebruiken.
                    {importErrors.map((error) => (
                      <Fragment key={error}>
                        {' '}
                        <br /> {/\.$/.test(error) ? error : `${error}.`}
                      </Fragment>
                    ))}
                  </>
                ) : undefined
              }
            >
              <FileInput
                id="import-config"
                className="tc-file-input"
                accept=".json,application/json"
                invalid={importErrors.length > 0}
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) onImport(file);
                  event.target.value = '';
                }}
              />
            </FormField>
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
                  Het thema gebruikt fonts die{' '}
                  <code>@dsn-starter-kit/core</code> niet laadt. Installeer ze
                  van Fontsource en importeer de gewichten; de README in de zip
                  en de kop van de CSS zeggen het ook:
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

        <div>
          <Button variant="subtle" onClick={onReset}>
            Terug naar Start
          </Button>
        </div>
      </Stack>
    </section>
  );
}
