import {
  Button,
  CheckboxOption,
  FormField,
  Heading,
  Icon,
  Paragraph,
  Stack,
} from '@dsn-starter-kit/components-react';
import type { ColorMode } from '@dsn-starter-kit/theme-engine';
import { RangeInput } from '../candidates/RangeInput/RangeInput';
import { SegmentedControl } from '../candidates/SegmentedControl/SegmentedControl';
import { aliasTargets, dependents } from '../model/theme';
import type { GroupView, ThemeConfig } from '../model/theme';
import { GroupEditor } from './GroupEditor';
import type { DisplayFormat } from './GroupEditor';

export const INTENSITY_MIN = 0.3;
export const INTENSITY_MAX = 2;

const NUMBER = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });

export interface ColorPanelProps {
  /**
   * The config the groups are shown from. It may lag behind a little (see
   * App: useDeferredValue); `intensity` is the current value for the slider.
   */
  config: ThemeConfig;
  intensity: number;
  groups: GroupView[];
  mode: ColorMode;
  format: DisplayFormat;
  showInverse: boolean;
  onIntensityChange: (intensity: number) => void;
  onFormatChange: (format: DisplayFormat) => void;
  onShowInverseChange: (show: boolean) => void;
  onGroupChange: GroupEditorChange;
  onRename: (name: string, newName: string) => string | null;
  onDelete: (name: string) => void;
  onAddGroup: () => void;
  onCopy: (value: string) => void;
}

type GroupEditorChange = Parameters<typeof GroupEditor>[0]['onGroupChange'];

/** The color settings: intensity, display, and every color group. */
export function ColorPanel({
  config,
  intensity,
  groups,
  mode,
  format,
  showInverse,
  onIntensityChange,
  onFormatChange,
  onShowInverseChange,
  onGroupChange,
  onRename,
  onDelete,
  onAddGroup,
  onCopy,
}: ColorPanelProps) {
  return (
    <Stack space="3xl">
      <section aria-labelledby="color-general">
        <Stack space="xl">
          <Heading level={3} id="color-general">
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
          <SegmentedControl<DisplayFormat>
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
        <Stack space="lg">
          <Heading level={3} id="color-groups">
            Kleurgroepen
          </Heading>
          <Paragraph>
            De schakeringen zijn die van {mode} mode; wissel bij het voorbeeld.
            Activeer een kleur om de waarde te kopiëren.
          </Paragraph>
          <div className="tc-groups">
            {groups.map((group) => (
              <GroupEditor
                key={group.name}
                group={group}
                source={config.colors.groups[group.name]}
                intensity={config.colors.intensity}
                targets={aliasTargets(config, group.name)}
                dependents={dependents(config, group.name)}
                format={format}
                showInverse={showInverse}
                onGroupChange={onGroupChange}
                onRename={onRename}
                onDelete={onDelete}
                onCopy={onCopy}
              />
            ))}
          </div>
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
