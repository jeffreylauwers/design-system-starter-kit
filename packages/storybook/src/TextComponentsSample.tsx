import {
  Heading,
  IconList,
  IconListItem,
  Link,
  OrderedList,
  Paragraph,
  PreHeading,
  Stack,
  UnorderedList,
} from '@dsn-starter-kit/components-react';
import { TEKST } from './story-helpers';

/**
 * Every text component with its own `--dsn-*-color`, for stories of a
 * container with an inverse background. The axe contrast check and Chromatic
 * then notice when the container forgets to override one of them.
 *
 * `tests/inverse-text-colors.test.ts` covers what a story cannot show, such as
 * the active state of a link.
 */
export function TextComponentsSample({
  heading = 'Heading 2',
  headingId,
}: {
  heading?: string;
  headingId?: string;
}) {
  return (
    <Stack space="md">
      <PreHeading>PreHeading</PreHeading>
      <Heading level={2} id={headingId}>
        {heading}
      </Heading>
      <Heading level={3}>Heading 3</Heading>
      <Heading level={4}>Heading 4</Heading>
      <Heading level={5}>Heading 5</Heading>
      <Heading level={6}>Heading 6</Heading>
      <Paragraph>
        {TEKST} met <Link href="#">een link</Link>.
      </Paragraph>
      <UnorderedList>
        <li>{TEKST}</li>
        <li>
          <Link href="#">Link in een lijst</Link>
        </li>
      </UnorderedList>
      <OrderedList>
        <li>{TEKST}</li>
        <li>{TEKST}</li>
      </OrderedList>
      <IconList>
        <IconListItem icon="clock">{TEKST}</IconListItem>
      </IconList>
    </Stack>
  );
}
