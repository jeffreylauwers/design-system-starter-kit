import React from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ActionGroup,
  Body,
  Button,
  EmailInput,
  File,
  FileInput,
  FileList,
  FormField,
  Grid,
  GridItem,
  Heading,
  Icon,
  Link,
  LinkButton,
  ModalDialog,
  ModalDialogBody,
  ModalDialogFooter,
  ModalDialogHeader,
  ModalDialogHeading,
  PageBody,
  PageFooter,
  PageHeader,
  PageLayout,
  Paragraph,
  SkipLink,
  Stack,
  UnorderedList,
} from '@dsn-starter-kit/components-react';
import {
  logoSlot,
  footerSlot1,
  footerSlot2,
  footerSlot3,
  footerSlot4,
} from './templateSharedContent';

// =============================================================================
// SHARED CONTENT
// =============================================================================

const mainStyle: React.CSSProperties = {
  paddingBlock: 'var(--dsn-space-block-6xl)',
};

// =============================================================================
// UPLOAD RULES
// =============================================================================

/** Maximum file size, equal to the requirement shown on the page. */
const MAX_BYTES = 10 * 1024 * 1024;

/** Allowed extensions, equal to the requirement shown on the page. */
const TOEGESTANE_EXTENSIES = [
  'doc',
  'docx',
  'xlsx',
  'pdf',
  'zip',
  'jpg',
  'png',
  'bmp',
  'gif',
];

/**
 * Duration of the simulated upload. Long enough to notice the loading state,
 * short enough not to bore when walking through the flow.
 */
const UPLOAD_DUUR_MS = 1500;

type UploadStatus = 'default' | 'loading' | 'uploaded' | 'error';

interface GekozenBestand {
  id: number;
  /** Volledige bestandsnaam inclusief extensie. */
  naam: string;
  /** Extensie in hoofdletters: "PDF". */
  type: string;
  /** Geformatteerde grootte: "1,2 MB". */
  grootte: string;
  status: UploadStatus;
  foutmelding?: string;
}

function extensieVan(bestandsnaam: string): string {
  const laatstePunt = bestandsnaam.lastIndexOf('.');
  return laatstePunt > 0
    ? bestandsnaam.slice(laatstePunt + 1).toLowerCase()
    : '';
}

function formatteerGrootte(bytes: number): string {
  const eenheden = ['B', 'KB', 'MB', 'GB'];
  let waarde = bytes;
  let index = 0;
  while (waarde >= 1024 && index < eenheden.length - 1) {
    waarde /= 1024;
    index += 1;
  }
  const getal = new Intl.NumberFormat('nl-NL', {
    maximumFractionDigits: index === 0 ? 0 : 1,
  }).format(waarde);
  return `${getal} ${eenheden[index]}`;
}

/**
 * Checks a chosen file against the requirements shown on the page. Error
 * message texts follow docs/07-form-flow-patterns.md.
 */
function beoordeel(
  bestandsnaam: string,
  bytes: number
): {
  status: UploadStatus;
  foutmelding?: string;
} {
  const extensie = extensieVan(bestandsnaam);

  if (!TOEGESTANE_EXTENSIES.includes(extensie)) {
    return {
      status: 'error',
      foutmelding:
        'Het gekozen bestandstype is niet toegestaan. Kies een doc, docx, xlsx, pdf, zip, jpg, png, bmp of gif.',
    };
  }

  if (bytes > MAX_BYTES) {
    return {
      status: 'error',
      foutmelding:
        'Het gekozen bestand is te groot. Het bestand mag maximaal 10 MB zijn.',
    };
  }

  return { status: 'loading' };
}

// =============================================================================
// HELPER COMPONENTS
// =============================================================================

type ActiveModal = 'save' | 'stop' | null;

function FormModals({
  activeModal,
  onClose,
}: {
  activeModal: ActiveModal;
  onClose: () => void;
}) {
  return (
    <>
      <ModalDialog isOpen={activeModal === 'save'} onClose={onClose}>
        <ModalDialogHeader>
          <ModalDialogHeading>Opslaan en later verder</ModalDialogHeading>
        </ModalDialogHeader>
        <ModalDialogBody>
          <Stack space="md">
            <Paragraph>
              Vul uw e-mailadres in. Er wordt een unieke link naar uw
              e-mailadres verstuurd. Hiermee kunt u dit formulier op een later
              moment afmaken.
            </Paragraph>
            <FormField label="E-mailadres" htmlFor="modal-email">
              <EmailInput
                id="modal-email"
                autoComplete="email"
                inlineSize="xl"
              />
            </FormField>
          </Stack>
        </ModalDialogBody>
        <ModalDialogFooter>
          <ActionGroup>
            <Button variant="strong">Opslaan</Button>
            <Button variant="default" onClick={onClose}>
              Annuleren
            </Button>
          </ActionGroup>
        </ModalDialogFooter>
      </ModalDialog>
      <ModalDialog isOpen={activeModal === 'stop'} onClose={onClose}>
        <ModalDialogHeader>
          <ModalDialogHeading>Stoppen met het formulier</ModalDialogHeading>
        </ModalDialogHeader>
        <ModalDialogBody>
          <Paragraph>
            Weet u zeker dat u wilt stoppen met het formulier? Uw gegevens
            worden niet opgeslagen.
          </Paragraph>
        </ModalDialogBody>
        <ModalDialogFooter>
          <ActionGroup>
            <Button variant="strong">Stoppen</Button>
            <Button variant="default" onClick={onClose}>
              Annuleren
            </Button>
          </ActionGroup>
        </ModalDialogFooter>
      </ModalDialog>
    </>
  );
}

function UploadPage() {
  const [activeModal, setActiveModal] = React.useState<ActiveModal>(null);
  const [bestanden, setBestanden] = React.useState<GekozenBestand[]>([]);
  const volgendeIdRef = React.useRef(0);
  const timersRef = React.useRef<ReturnType<typeof setTimeout>[]>([]);

  // Clean up running upload timers on unmount
  React.useEffect(() => {
    const lopend = timersRef.current;
    return () => lopend.forEach(clearTimeout);
  }, []);

  function handleBestandskeuze(event: React.ChangeEvent<HTMLInputElement>) {
    const gekozen = Array.from(event.target.files ?? []);
    if (gekozen.length === 0) return;

    const nieuwe: GekozenBestand[] = gekozen.map((bestand) => {
      volgendeIdRef.current += 1;
      const { status, foutmelding } = beoordeel(bestand.name, bestand.size);
      return {
        id: volgendeIdRef.current,
        naam: bestand.name,
        type: extensieVan(bestand.name).toUpperCase(),
        grootte: formatteerGrootte(bestand.size),
        status,
        foutmelding,
      };
    });

    setBestanden((huidig) => [...huidig, ...nieuwe]);

    // Clear the input, so the same file can be chosen again
    event.target.value = '';

    // Simulate the upload for everything that passed the check
    nieuwe
      .filter((bestand) => bestand.status === 'loading')
      .forEach((bestand) => {
        const timer = setTimeout(() => {
          setBestanden((huidig) =>
            huidig.map((item) =>
              item.id === bestand.id ? { ...item, status: 'uploaded' } : item
            )
          );
        }, UPLOAD_DUUR_MS);
        timersRef.current.push(timer);
      });
  }

  function verwijder(id: number) {
    setBestanden((huidig) => huidig.filter((bestand) => bestand.id !== id));
  }

  return (
    <Body>
      <SkipLink href="#main-content" />
      <PageLayout>
        <PageHeader
          logoSlot={logoSlot}
          layout="compact"
          hideMenuButton
          hideSearchButton
        />
        <PageBody>
          <main id="main-content" tabIndex={-1} style={mainStyle}>
            <Grid>
              <GridItem colSpan={12} colStartLg={3} colEndLg={11}>
                <Stack space="3xl">
                  <Heading level={1}>Titel formulier</Heading>

                  <Link href="#" iconStart={<Icon name="arrow-left" />}>
                    Vorige stap
                  </Link>

                  <h2 className="dsn-heading dsn-heading--heading-2">
                    Bestanden toevoegen
                  </h2>

                  <form noValidate>
                    <Stack space="3xl">
                      {/*
                        This step is only about uploading, so the file
                        requirements are a real list above the form field and
                        not in a FormFieldDescription: VoiceOver in Safari does
                        not read a list inside an aria-describedby link at
                        all. As ordinary page content the list keeps its list
                        semantics.
                      */}
                      <UnorderedList>
                        <li>U kunt meerdere bestanden tegelijk toevoegen.</li>
                        <li>Elk bestand mag maximaal 10 MB zijn.</li>
                        <li>
                          Toegestane bestandstypen: doc, docx, xlsx, pdf, zip,
                          jpg, png, bmp en gif.
                        </li>
                      </UnorderedList>

                      <div className="dsn-form-field">
                        {/*
                          The label is visually hidden because the <h2> above
                          carries the same text: that heading is the visible
                          label on this step. Screen readers do get the
                          label, through the for/id link.
                        */}
                        <label
                          className="dsn-visually-hidden"
                          htmlFor="bestand-upload"
                        >
                          Bestanden toevoegen
                        </label>
                        <FileInput
                          id="bestand-upload"
                          onChange={handleBestandskeuze}
                          multiple
                          required
                        />

                        {bestanden.length > 0 && (
                          <FileList
                            style={{
                              marginBlockStart: 'var(--dsn-space-block-lg)',
                            }}
                          >
                            {bestanden.map((bestand) => (
                              <File
                                key={bestand.id}
                                fileName={bestand.naam}
                                fileType={bestand.type}
                                fileSize={bestand.grootte}
                                status={bestand.status}
                                errorMessage={bestand.foutmelding}
                                onDelete={() => verwijder(bestand.id)}
                              />
                            ))}
                          </FileList>
                        )}
                      </div>

                      <ActionGroup
                        direction="vertical"
                        style={{
                          marginBlockStart: 'var(--dsn-space-block-3xl)',
                        }}
                      >
                        <Button variant="strong" type="submit">
                          Volgende stap
                        </Button>
                        <LinkButton onClick={() => setActiveModal('save')}>
                          Opslaan en later verder
                        </LinkButton>
                        <LinkButton onClick={() => setActiveModal('stop')}>
                          Stoppen met het formulier
                        </LinkButton>
                      </ActionGroup>
                    </Stack>
                  </form>
                </Stack>
              </GridItem>
            </Grid>
          </main>
        </PageBody>
        <PageFooter
          slot1={footerSlot1}
          slot2={footerSlot2}
          slot3={footerSlot3}
          slot4={footerSlot4}
        />
      </PageLayout>
      <FormModals
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
      />
    </Body>
  );
}

// =============================================================================
// META
// =============================================================================

const meta: Meta = {
  title: 'Templates/Form flow/Form step: Upload',
  parameters: {
    layout: 'fullscreen',
  },
};

export default meta;

type Story = StoryObj;

// =============================================================================
// STORIES
// =============================================================================

export const Example: Story = {
  name: 'Form step: Upload',
  render: () => <UploadPage />,
};
