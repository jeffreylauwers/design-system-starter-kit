import { memo } from 'react';
import {
  FormField,
  Heading,
  Paragraph,
  Select,
  Stack,
} from '@dsn-starter-kit/components-react';
import { SHADOW_LIMITS } from '@dsn-starter-kit/theme-engine';
import type { ShadowConfig } from '@dsn-starter-kit/theme-engine';
import { RangeInput } from '../candidates/RangeInput/RangeInput';
import { without } from '../model/theme';
import { formatNumber } from './NumberField';

const times = (value: number) => `${formatNumber(value, 2)}×`;

export interface ShadowPanelProps {
  shadow: ShadowConfig;
  /** The color groups that can tint the shadow. */
  groups: string[];
  onShadowChange: (shadow: ShadowConfig) => void;
}

/**
 * The three shadows (sm, md, lg) at once: intensity, distance, blur and a
 * tint. Every shadow keeps its three layers.
 */
export const ShadowPanel = memo(function ShadowPanel({
  shadow,
  groups,
  onShadowChange,
}: ShadowPanelProps) {
  const set = (patch: Partial<ShadowConfig>) =>
    onShadowChange({ ...shadow, ...patch });

  return (
    <section aria-labelledby="shadow-heading">
      <Stack space="xl">
        <Heading level={3} id="shadow-heading">
          Schaduw
        </Heading>
        <Paragraph>
          Eén instelling voor de drie schaduwen (sm, md en lg). Elke schaduw
          heeft drie lagen: een scherpe dicht bij het vlak, een zachte verder
          weg en een lichte rand voor dark mode. Dark mode krijgt vanzelf een
          sterkere schaduw: op een donkere ondergrond is een lichte schaduw
          onzichtbaar.
        </Paragraph>
        <FormField
          label="Intensiteit"
          htmlFor="shadow-intensity"
          description="0 is geen schaduw, 1 is Start."
        >
          <RangeInput
            id="shadow-intensity"
            value={shadow.intensity}
            min={SHADOW_LIMITS.intensity.min}
            max={SHADOW_LIMITS.intensity.max}
            step={0.1}
            formatValue={(value) => (value === 0 ? 'Geen' : times(value))}
            onChange={(intensity) => set({ intensity })}
          />
        </FormField>
        <FormField
          label="Afstand"
          htmlFor="shadow-distance"
          description="Hoe ver de schaduw onder het vlak valt; 1 is Start."
        >
          <RangeInput
            id="shadow-distance"
            value={shadow.distance}
            min={SHADOW_LIMITS.distance.min}
            max={SHADOW_LIMITS.distance.max}
            step={0.25}
            formatValue={times}
            onChange={(distance) => set({ distance })}
          />
        </FormField>
        <FormField
          label="Vervaging"
          htmlFor="shadow-blur"
          description="Hoe zacht de rand van de schaduw is; 1 is Start."
        >
          <RangeInput
            id="shadow-blur"
            value={shadow.blur}
            min={SHADOW_LIMITS.blur.min}
            max={SHADOW_LIMITS.blur.max}
            step={0.25}
            formatValue={times}
            onChange={(blur) => set({ blur })}
          />
        </FormField>
        <FormField
          label="Tint"
          htmlFor="shadow-tint"
          description="Zwart, of de donkerste tekstkleur van een kleurgroep. Een getinte schaduw oogt warmer of koeler."
        >
          <Select
            id="shadow-tint"
            value={shadow.tint ?? ''}
            onChange={(event) =>
              onShadowChange(
                event.target.value
                  ? { ...shadow, tint: event.target.value }
                  : without(shadow, 'tint')
              )
            }
          >
            <option value="">Zwart</option>
            {groups.map((group) => (
              <option key={group} value={group}>
                {group}
              </option>
            ))}
          </Select>
        </FormField>
      </Stack>
    </section>
  );
});
