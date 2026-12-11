import { Button, Paragraph, Stack } from '@dsn-starter-kit/components-react';

export interface ShareSectionProps {
  onCopyLink: () => void;
}

/** The link with the theme in it. Rendered under the page heading "Delen". */
export function ShareSection({ onCopyLink }: ShareSectionProps) {
  return (
    <Stack space="xl">
      <Paragraph>
        De link in de adresbalk bevat het thema: wie hem opent, ziet hetzelfde
        thema in de configurator. Zo deel je een thema zonder bestanden, en kun
        je later verder waar je gebleven was.
      </Paragraph>
      <div>
        <Button variant="strong" onClick={onCopyLink}>
          Kopieer de link
        </Button>
      </div>
    </Stack>
  );
}
