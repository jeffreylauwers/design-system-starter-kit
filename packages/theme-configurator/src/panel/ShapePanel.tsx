import { memo } from 'react';
import {
  FormField,
  FormFieldset,
  Heading,
  Paragraph,
  Select,
  Stack,
} from '@dsn-starter-kit/components-react';
import {
  BORDER_WIDTHS,
  FORM_CONTROL_RADII,
  RADIUS_PRESETS,
  RADIUS_SIZES,
  SHAPE_LIMITS,
  radiiFromBase,
} from '@dsn-starter-kit/theme-engine';
import type {
  BorderWidth,
  FormControlRadius,
  ShapeConfig,
} from '@dsn-starter-kit/theme-engine';
import { RangeInput } from '../candidates/RangeInput/RangeInput';
import { SegmentedControl } from '../candidates/SegmentedControl/SegmentedControl';
import { NumberField, formatNumber } from './NumberField';

const RADIUS_LABELS: Record<FormControlRadius, string> = {
  square: 'Hoekig (square, 0)',
  sm: 'sm',
  md: 'md',
  lg: 'lg',
  round: 'Rond (round)',
};

const WIDTH_LABELS: Record<BorderWidth, string> = {
  thin: 'Dun (thin)',
  medium: 'Middel (medium)',
  thick: 'Dik (thick)',
};

/** The preset whose radii these are, or 'custom'. */
function presetOf(radius: ShapeConfig['radius']): string {
  return (
    RADIUS_PRESETS.find((preset) => {
      const radii = radiiFromBase(preset.base);
      return RADIUS_SIZES.every((size) => radii[size] === radius[size]);
    })?.id ?? 'custom'
  );
}

export interface ShapePanelProps {
  shape: ShapeConfig;
  onShapeChange: (shape: ShapeConfig) => void;
}

/**
 * Corner radius (a preset or a base radius, sm and lg follow, each can
 * deviate), the radius of form controls and the border widths.
 */
export const ShapePanel = memo(function ShapePanel({
  shape,
  onShapeChange,
}: ShapePanelProps) {
  const { radius, borderWidth } = shape;
  const preset = presetOf(radius);
  const derived = RADIUS_SIZES.every(
    (size) => radiiFromBase(radius.md)[size] === radius[size]
  );
  const setRadius = (next: ShapeConfig['radius']) =>
    onShapeChange({ ...shape, radius: next });

  return (
    <Stack space="3xl">
      <section aria-labelledby="shape-radius">
        <Stack space="xl">
          <Heading level={3} id="shape-radius">
            Hoekafronding
          </Heading>
          <Paragraph>
            Kies een preset of een basisradius (md). sm is de helft, lg het
            dubbele; per maat kun je daarna afwijken. square (0) en round
            (volledig rond) liggen vast.
          </Paragraph>
          <SegmentedControl<string>
            legend="Preset"
            options={[
              ...RADIUS_PRESETS.map(({ id, label }) => ({ value: id, label })),
              ...(preset === 'custom'
                ? [{ value: 'custom', label: 'Eigen' }]
                : []),
            ]}
            value={preset}
            onChange={(id) => {
              const chosen = RADIUS_PRESETS.find((item) => item.id === id);
              if (chosen) setRadius(radiiFromBase(chosen.base));
            }}
          />
          <FormField
            label="Basisradius (md)"
            htmlFor="shape-radius-base"
            description={
              derived
                ? 'sm en lg volgen.'
                : 'sm of lg wijkt af; de basisradius zet ze terug op de helft en het dubbele.'
            }
          >
            <RangeInput
              id="shape-radius-base"
              value={radius.md}
              min={0}
              max={32}
              step={1}
              formatValue={(value) => `${formatNumber(value)}px`}
              onChange={(base) => setRadius(radiiFromBase(base))}
            />
          </FormField>
          <FormFieldset legend="Per maat (px)">
            <div className="tc-field-row">
              {RADIUS_SIZES.map((size) => (
                <NumberField
                  key={size}
                  id={`shape-radius-${size}`}
                  label={size}
                  value={radius[size]}
                  min={SHAPE_LIMITS.radius.min}
                  max={SHAPE_LIMITS.radius.max}
                  decimals={1}
                  onChange={(px) => setRadius({ ...radius, [size]: px })}
                />
              ))}
            </div>
          </FormFieldset>
          <FormField
            label="Formuliervelden"
            htmlFor="shape-form-control"
            description="De hoekafronding van tekstvelden, selects en andere formuliervelden. Start houdt ze hoekig."
          >
            <Select
              id="shape-form-control"
              value={shape.formControlRadius}
              onChange={(event) =>
                onShapeChange({
                  ...shape,
                  formControlRadius: event.target.value as FormControlRadius,
                })
              }
            >
              {FORM_CONTROL_RADII.map((option) => (
                <option key={option} value={option}>
                  {RADIUS_LABELS[option]}
                  {option in radius
                    ? ` (${formatNumber(radius[option as keyof typeof radius])}px)`
                    : ''}
                </option>
              ))}
            </Select>
          </FormField>
        </Stack>
      </section>

      <section aria-labelledby="shape-border">
        <Stack space="xl">
          <Heading level={3} id="shape-border">
            Lijndiktes
          </Heading>
          <Paragraph>
            Randen, scheidingslijnen en de dikkere rand van een formulierveld
            bij hover en focus. Van dun naar dik, in hele pixels.
          </Paragraph>
          <div className="tc-field-row">
            {BORDER_WIDTHS.map((width) => (
              <NumberField
                key={width}
                id={`shape-width-${width}`}
                label={`${WIDTH_LABELS[width]} (px)`}
                value={borderWidth[width]}
                min={SHAPE_LIMITS.borderWidth.min}
                max={SHAPE_LIMITS.borderWidth.max}
                decimals={0}
                check={(px) => {
                  const next = { ...borderWidth, [width]: px };
                  return next.thin <= next.medium && next.medium <= next.thick
                    ? null
                    : 'Houd dun ≤ middel ≤ dik.';
                }}
                onChange={(px) =>
                  onShapeChange({
                    ...shape,
                    borderWidth: { ...borderWidth, [width]: px },
                  })
                }
              />
            ))}
          </div>
        </Stack>
      </section>
    </Stack>
  );
});
