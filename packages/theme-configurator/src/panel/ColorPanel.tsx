import {
  Button,
  CheckboxOption,
  FormField,
  Heading,
  Icon,
  Paragraph,
  RangeInput,
  Stack,
} from '@dsn-starter-kit/components-react';
import { PageMenu } from '../navigation';
import type { GroupView } from '../model/theme';
import { ColorInfo } from './ColorInfo';
import type { DisplayFormat } from './GroupEditor';
import { RadioChoice } from './RadioChoice';

export const INTENSITY_MIN = 0.3;
export const INTENSITY_MAX = 2;

const NUMBER = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });

export interface ColorPanelProps {
  /** The current value for the slider; the groups may lag behind a little. */
  intensity: number;
  groups: GroupView[];
  format: DisplayFormat;
  showInverse: boolean;
  onIntensityChange: (intensity: number) => void;
  onFormatChange: (format: DisplayFormat) => void;
  onShowInverseChange: (show: boolean) => void;
  onAddGroup: () => void;
}

/** The page id of a color group. */
export function groupPage(name: string): string {
  return `color/group/${name}`;
}

/** A group's name in the menu: with the group it follows. */
export function groupLabel(group: GroupView): string {
  return group.aliasOf ? `${group.name} (volgt ${group.aliasOf})` : group.name;
}

/**
 * The color page: an introduction with how the colors are derived folded
 * under it, then intensity and display, and a menu with a page per color
 * group.
 */
export function ColorPanel({
  intensity,
  groups,
  format,
  showInverse,
  onIntensityChange,
  onFormatChange,
  onShowInverseChange,
  onAddGroup,
}: ColorPanelProps) {
  return (
    <Stack space="3xl">
      <Stack space="lg">
        <Paragraph>
          Per kleurgroep kies je één basiskleur, waaruit een volledig semantisch
          palet volgt. Elke tint wordt gecontroleerd volgens WCAG 2: tekst en
          iconen halen minimaal 4,5:1 op hun achtergrond, randen minimaal 3:1.
        </Paragraph>
        <ColorInfo />
      </Stack>

      <section aria-labelledby="color-general">
        <Stack space="xl">
          <Heading level={4} id="color-general">
            Algemeen
          </Heading>
          <FormField
            label="Intensiteit"
            htmlFor="color-intensity"
            description="Van 0,3 (gedempt) tot 2 (levendig). 1 is de standaard."
          >
            <RangeInput
              id="color-intensity"
              value={intensity}
              min={INTENSITY_MIN}
              max={INTENSITY_MAX}
              step={0.1}
              formatValue={(value) => `${NUMBER.format(value)}×`}
              onChange={onIntensityChange}
            />
          </FormField>
          <RadioChoice<DisplayFormat>
            legend="Waarden tonen als"
            options={[
              { value: 'hex', label: 'HEX' },
              { value: 'oklch', label: 'OKLCH' },
            ]}
            value={format}
            onChange={onFormatChange}
          />
          <CheckboxOption
            id="color-show-inverse"
            label="Inverse kleuren tonen"
            checked={showInverse}
            onChange={(event) => onShowInverseChange(event.target.checked)}
          />
        </Stack>
      </section>

      <section aria-labelledby="color-groups">
        <Stack space="xl">
          <Heading level={4} id="color-groups">
            Kleurgroepen
          </Heading>
          <Paragraph>
            Kies een basiskleur per groep, of laat een groep een andere volgen.
            Een eigen groep krijgt een naam die de tokennaam wordt, bijvoorbeeld{' '}
            <code>dsn.color.brand.*</code>. De tien groepen van Start horen bij
            de tokenstructuur en blijven staan.
          </Paragraph>
          <PageMenu
            label="Kleurgroepen"
            items={groups.map((group) => ({
              page: groupPage(group.name),
              label: groupLabel(group),
            }))}
          />
          <div>
            <Button
              variant="default"
              iconStart={<Icon name="plus" />}
              onClick={onAddGroup}
            >
              Kleurgroep toevoegen
            </Button>
          </div>
        </Stack>
      </section>
    </Stack>
  );
}
