import { memo, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  Details,
  FormField,
  Heading,
  Paragraph,
  Stack,
  Table,
} from '@dsn-starter-kit/components-react';
import {
  FIXED_SPACE_MAX_PX,
  SPACE_CONCEPTS,
  SPACE_LIMITS,
  SPACE_SIZES,
  spaceSizes,
} from '@dsn-starter-kit/theme-engine';
import type {
  FluidViewport,
  SpaceConcept,
  SpaceConfig,
} from '@dsn-starter-kit/theme-engine';
import { RangeInput } from '../candidates/RangeInput/RangeInput';
import { NumberField, formatNumber } from './NumberField';

const CONCEPTS: Record<SpaceConcept, { label: string; description: string }> = {
  block: {
    label: 'Block',
    description:
      'Verticale ruimte binnen een component, zoals padding boven en onder.',
  },
  inline: {
    label: 'Inline',
    description:
      'Horizontale ruimte binnen een component, zoals padding aan begin en eind.',
  },
  text: {
    label: 'Text',
    description:
      'Ruimte tussen tekst en een icoon, of tussen tekstelementen op dezelfde regel.',
  },
  column: {
    label: 'Column',
    description: 'Horizontale ruimte tussen componenten naast elkaar.',
  },
  row: {
    label: 'Row',
    description: 'Verticale ruimte tussen componenten onder elkaar.',
  },
};

function ConceptTable({
  space,
  concept,
  onChange,
}: {
  space: SpaceConfig;
  concept: SpaceConcept;
  onChange: (space: SpaceConfig) => void;
}) {
  // Like a color group: the table is only rendered while it is open.
  const [open, setOpen] = useState(false);
  const { label, description } = CONCEPTS[concept];
  const sizes = spaceSizes(space, concept);
  const largest = Math.max(...Object.values(sizes).map(({ max }) => max), 1);

  function setMultiplier(size: string, multiplier: number) {
    onChange({
      ...space,
      multipliers: {
        ...space.multipliers,
        [concept]: { ...space.multipliers[concept], [size]: multiplier },
      },
    });
  }

  return (
    <Details summary={label} onToggle={setOpen}>
      {open && (
        <Stack space="md">
          <Paragraph>{description}</Paragraph>
          <Table
            caption={`${label}: vermenigvuldiger en waarde in px`}
            scrollable
          >
            <thead>
              <tr>
                <th scope="col">Maat</th>
                <th scope="col">× basis en px</th>
              </tr>
            </thead>
            <tbody>
              {SPACE_SIZES[concept].map((size) => {
                const { min, max } = sizes[size];
                return (
                  <tr key={size}>
                    <th scope="row">{size}</th>
                    <td>
                      <div className="tc-space-cell">
                        <NumberField
                          id={`space-${concept}-${size}`}
                          label={`Vermenigvuldiger van ${concept} ${size}`}
                          hideLabel
                          value={space.multipliers[concept][size]}
                          min={SPACE_LIMITS.multiplier.min}
                          max={SPACE_LIMITS.multiplier.max}
                          decimals={3}
                          onChange={(multiplier) =>
                            setMultiplier(size, multiplier)
                          }
                        />
                        <span>
                          {min === max
                            ? `${formatNumber(min, 2)}px, vast`
                            : `${formatNumber(min, 2)} tot ${formatNumber(max, 2)}px`}
                        </span>
                        <span
                          className="tc-space-bar"
                          aria-hidden="true"
                          style={
                            {
                              '--tc-bar-max': `${(max / largest) * 100}%`,
                              '--tc-bar-min': `${(min / largest) * 100}%`,
                            } as CSSProperties
                          }
                        />
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </Table>
        </Stack>
      )}
    </Details>
  );
}

export interface SpacePanelProps {
  space: SpaceConfig;
  viewport: FluidViewport;
  onSpaceChange: (space: SpaceConfig) => void;
}

/**
 * The space scale: the base unit, the growth factor and per concept a
 * table with multipliers, the values in px and a bar per size.
 */
export const SpacePanel = memo(function SpacePanel({
  space,
  viewport,
  onSpaceChange,
}: SpacePanelProps) {
  return (
    <Stack space="3xl">
      <section aria-labelledby="space-general">
        <Stack space="xl">
          <Heading level={3} id="space-general">
            Schaal
          </Heading>
          <Paragraph>
            Elke ruimtemaat is de basiseenheid maal een vermenigvuldiger op de
            kleinste viewport ({viewport.min}px), en de groeifactor keer zo
            groot op de grootste ({viewport.max}px). Maten tot en met{' '}
            {FIXED_SPACE_MAX_PX}px groeien niet mee. In de dichtheid Compact
            staat alle ruimte op de kleinste waarde.
          </Paragraph>
          <NumberField
            id="space-base"
            label="Basiseenheid (px)"
            description="Start gebruikt 8."
            value={space.base}
            min={SPACE_LIMITS.base.min}
            max={SPACE_LIMITS.base.max}
            onChange={(base) => onSpaceChange({ ...space, base })}
          />
          <FormField
            label="Groeifactor"
            htmlFor="space-growth"
            description="Hoeveel groter de ruimte op de grootste viewport is. 1 houdt alles vast; Start gebruikt 1,25."
          >
            <RangeInput
              id="space-growth"
              value={space.growth}
              min={SPACE_LIMITS.growth.min}
              max={SPACE_LIMITS.growth.max}
              step={0.05}
              formatValue={(value) => `${formatNumber(value, 2)}×`}
              onChange={(growth) => onSpaceChange({ ...space, growth })}
            />
          </FormField>
        </Stack>
      </section>

      <section aria-labelledby="space-concepts">
        <Stack space="lg">
          <Heading level={3} id="space-concepts">
            Per concept
          </Heading>
          <Paragraph>
            Open een concept om de vermenigvuldigers per maat te zien en aan te
            passen. Het felle deel van een balk is de maat op de kleinste
            viewport, het gedempte deel wat erbij komt tot de grootste.
          </Paragraph>
          <div className="tc-groups">
            {SPACE_CONCEPTS.map((concept) => (
              <ConceptTable
                key={concept}
                space={space}
                concept={concept}
                onChange={onSpaceChange}
              />
            ))}
          </div>
        </Stack>
      </section>
    </Stack>
  );
});
