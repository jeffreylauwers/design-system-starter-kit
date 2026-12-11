import { Fragment } from 'react';
import {
  FileInput,
  FormField,
  Paragraph,
  Stack,
} from '@dsn-starter-kit/components-react';

export interface ImportSectionProps {
  /** Reads a theme.config.json; the errors when it cannot be used. */
  onImport: (file: File) => void;
  importErrors: string[];
}

/**
 * Reading a theme.config.json back in. Rendered under the page heading
 * "Importeren".
 */
export function ImportSection({ onImport, importErrors }: ImportSectionProps) {
  return (
    <Stack space="xl">
      <Paragraph>
        Ga verder met een thema dat je eerder hebt geëxporteerd, of met een
        thema uit de starter kit. Het bestand vervangt het thema dat je nu hebt.
      </Paragraph>
      <FormField
        label="theme.config.json inlezen"
        htmlFor="import-config"
        description="Uit een export van de configurator, of uit een themamap."
        error={
          importErrors.length ? (
            // No list: VoiceOver does not read a list in an
            // aria-describedby link. Instead <br> with spaces
            // around it, and every line a sentence.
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
  );
}
