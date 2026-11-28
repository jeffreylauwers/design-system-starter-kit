import { memo, useState } from 'react';
import {
  FormField,
  FormFieldset,
  Heading,
  Note,
  Paragraph,
  Select,
  Stack,
  Table,
} from '@dsn-starter-kit/components-react';
import {
  BODY_FONT_SIZES,
  FONTS,
  FONT_CATEGORIES,
  FONT_SIZES,
  LIMITS,
  SCALE_RATIOS,
  fontSizes,
  getFont,
  nearestWeight,
} from '@dsn-starter-kit/theme-engine';
import type {
  FluidViewport,
  FontCategory,
  FontSize,
  ModularStep,
  TypeScale,
  TypographyConfig,
} from '@dsn-starter-kit/theme-engine';
import { SegmentedControl } from '../candidates/SegmentedControl/SegmentedControl';
import { NumberField, formatNumber } from './NumberField';
import { ScaleChart } from './ScaleChart';

const WEIGHT_NAMES: Record<number, string> = {
  100: 'Thin',
  200: 'ExtraLight',
  300: 'Light',
  400: 'Regular',
  500: 'Medium',
  600: 'SemiBold',
  700: 'Bold',
  800: 'ExtraBold',
  900: 'Black',
};

/** Below this, running text gets a hint (WCAG 1.4.8 and 1.4.12). */
const BODY_LINE_HEIGHT = 1.5;

function FontSelect({
  id,
  label,
  value,
  categories,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  categories: FontCategory[];
  onChange: (font: string) => void;
}) {
  return (
    <FormField label={label} htmlFor={id}>
      <Select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {FONT_CATEGORIES.filter(({ category }) =>
          categories.includes(category)
        ).map(({ category, label: groupLabel }) => (
          <optgroup key={category} label={groupLabel}>
            {FONTS.filter((font) => font.category === category).map((font) => (
              <option key={font.id} value={font.id}>
                {font.family}
              </option>
            ))}
          </optgroup>
        ))}
      </Select>
    </FormField>
  );
}

function WeightSelect({
  id,
  label,
  font,
  value,
  onChange,
}: {
  id: string;
  label: string;
  font: string;
  value: number;
  onChange: (weight: number) => void;
}) {
  const weights = getFont(font)?.weights ?? [];
  return (
    <FormField label={label} htmlFor={id}>
      <Select
        id={id}
        value={String(value)}
        onChange={(event) => onChange(Number(event.target.value))}
      >
        {weights.map((weight) => (
          <option key={weight} value={weight}>
            {weight} {WEIGHT_NAMES[weight]}
          </option>
        ))}
      </Select>
    </FormField>
  );
}

function RatioField({
  id,
  step,
  onChange,
}: {
  id: string;
  step: ModularStep;
  onChange: (ratio: number) => void;
}) {
  const preset = SCALE_RATIOS.find(({ ratio }) => ratio === step.ratio);
  // "Eigen ratio" stays chosen while its value happens to be a preset.
  const [ownChoice, setOwnChoice] = useState(false);
  const custom = ownChoice || !preset;
  return (
    <>
      <FormField label="Ratio" htmlFor={`${id}-preset`}>
        <Select
          id={`${id}-preset`}
          value={custom ? 'custom' : String(step.ratio)}
          onChange={(event) => {
            const { value } = event.target;
            setOwnChoice(value === 'custom');
            if (value !== 'custom') onChange(Number(value));
          }}
        >
          {SCALE_RATIOS.map(({ ratio, label }) => (
            <option key={ratio} value={ratio}>
              {formatNumber(ratio)} {label}
            </option>
          ))}
          <option value="custom">Eigen ratio</option>
        </Select>
      </FormField>
      {custom && (
        <NumberField
          id={`${id}-ratio`}
          label="Eigen ratio"
          value={step.ratio}
          min={LIMITS.ratio.min}
          max={LIMITS.ratio.max}
          decimals={3}
          onChange={onChange}
        />
      )}
    </>
  );
}

export interface TypographyPanelProps {
  typography: TypographyConfig;
  viewport: FluidViewport;
  onTypographyChange: (typography: TypographyConfig) => void;
  onViewportChange: (viewport: FluidViewport) => void;
}

/**
 * Fonts per role, the type scale (manual or modular), line heights and the
 * viewport range of the fluid scale, with a table and a chart of the sizes.
 */
export const TypographyPanel = memo(function TypographyPanel({
  typography,
  viewport,
  onTypographyChange,
  onViewportChange,
}: TypographyPanelProps) {
  const { fonts, scale, lineHeights } = typography;
  const sizes = fontSizes(scale);

  const setFonts = (patch: Partial<TypographyConfig['fonts']>) =>
    onTypographyChange({ ...typography, fonts: { ...fonts, ...patch } });
  const setScale = (next: TypeScale) =>
    onTypographyChange({ ...typography, scale: next });

  /** Another font keeps the weights where the new font has them. */
  function setBodyFont(id: string) {
    const font = getFont(id);
    if (!font) return;
    setFonts({
      body: {
        font: id,
        weight: nearestWeight(font, fonts.body.weight),
        boldWeight: nearestWeight(font, fonts.body.boldWeight),
      },
    });
  }

  function setHeadingFont(id: string) {
    const font = getFont(id);
    if (font) {
      setFonts({
        heading: {
          font: id,
          weight: nearestWeight(font, fonts.heading.weight),
        },
      });
    }
  }

  /** Switching keeps the sizes: modular starts from md, manual from now. */
  function setScaleType(type: TypeScale['type']) {
    if (type === scale.type) return;
    if (type === 'manual') {
      setScale({ type: 'manual', sizes });
    } else {
      setScale({
        type: 'modular',
        min: { base: sizes.md.min, ratio: 1.2 },
        max: { base: sizes.md.max, ratio: 1.25 },
      });
    }
  }

  function setManualSize(size: FontSize, end: 'min' | 'max', px: number) {
    if (scale.type !== 'manual') return;
    setScale({
      ...scale,
      sizes: { ...scale.sizes, [size]: { ...scale.sizes[size], [end]: px } },
    });
  }

  function setModular(end: 'min' | 'max', patch: Partial<ModularStep>) {
    if (scale.type !== 'modular') return;
    setScale({ ...scale, [end]: { ...scale[end], ...patch } });
  }

  const tightBody = BODY_FONT_SIZES.filter(
    (size) => lineHeights[size] < BODY_LINE_HEIGHT
  );

  return (
    <Stack space="3xl">
      <section aria-labelledby="type-fonts">
        <Stack space="xl">
          <Heading level={3} id="type-fonts">
            Lettertypen
          </Heading>
          <Paragraph>
            Open-source fonts uit Fontsource, met alleen de gewichten die de
            font echt heeft. Het voorbeeld laadt ze van jsDelivr; de export
            noemt het npm-package.
          </Paragraph>
          <FormFieldset legend="Broodtekst">
            <Stack space="md">
              <FontSelect
                id="font-body"
                label="Lettertype"
                value={fonts.body.font}
                categories={['sans-serif', 'serif', 'monospace']}
                onChange={setBodyFont}
              />
              <WeightSelect
                id="font-body-weight"
                label="Gewicht"
                font={fonts.body.font}
                value={fonts.body.weight}
                onChange={(weight) =>
                  setFonts({ body: { ...fonts.body, weight } })
                }
              />
              <WeightSelect
                id="font-body-bold"
                label="Gewicht vet"
                font={fonts.body.font}
                value={fonts.body.boldWeight}
                onChange={(boldWeight) =>
                  setFonts({ body: { ...fonts.body, boldWeight } })
                }
              />
            </Stack>
          </FormFieldset>
          <FormFieldset legend="Koppen">
            <Stack space="md">
              <FontSelect
                id="font-heading"
                label="Lettertype"
                value={fonts.heading.font}
                categories={['sans-serif', 'serif', 'monospace']}
                onChange={setHeadingFont}
              />
              <WeightSelect
                id="font-heading-weight"
                label="Gewicht"
                font={fonts.heading.font}
                value={fonts.heading.weight}
                onChange={(weight) =>
                  setFonts({ heading: { ...fonts.heading, weight } })
                }
              />
            </Stack>
          </FormFieldset>
          <FormFieldset legend="Monospace">
            <FontSelect
              id="font-monospace"
              label="Lettertype"
              value={fonts.monospace.font}
              categories={['monospace']}
              onChange={(font) => setFonts({ monospace: { font } })}
            />
          </FormFieldset>
        </Stack>
      </section>

      <section aria-labelledby="type-scale">
        <Stack space="xl">
          <Heading level={3} id="type-scale">
            Lettergroottes
          </Heading>
          <Paragraph>
            Elke maat heeft een grootte op de kleinste en op de grootste
            viewport. Daartussen groeit hij in een rechte lijn mee, daarbuiten
            staat hij vast. In de dichtheid Compact staat elke maat altijd op de
            kleinste waarde.
          </Paragraph>
          <SegmentedControl<TypeScale['type']>
            legend="Schaal"
            options={[
              { value: 'manual', label: 'Handmatig' },
              { value: 'modular', label: 'Modulair' },
            ]}
            value={scale.type}
            onChange={setScaleType}
          />
          {scale.type === 'manual' ? (
            <Paragraph>
              Handmatig: je kiest elke maat zelf, op beide viewports. Zo werkt
              Start: een eigen reeks op de kleinste viewport, en op de grootste
              alles 1,25 keer zo groot.
            </Paragraph>
          ) : (
            <>
              <Paragraph>
                Modulair: elke maat is de vorige maal de ratio, vanaf de basis
                (md). Met een grotere ratio op de grootste viewport groeien
                koppen sterker mee dan broodtekst.
              </Paragraph>
              {(['min', 'max'] as const).map((end) => (
                <FormFieldset
                  key={end}
                  legend={
                    end === 'min'
                      ? `Kleinste viewport (${viewport.min}px)`
                      : `Grootste viewport (${viewport.max}px)`
                  }
                >
                  <Stack space="md">
                    <NumberField
                      id={`scale-${end}-base`}
                      label="Basis (px)"
                      description="De grootte van md, de broodtekst."
                      value={scale[end].base}
                      min={LIMITS.fontSize.min}
                      max={LIMITS.fontSize.max}
                      onChange={(base) => setModular(end, { base })}
                    />
                    <RatioField
                      id={`scale-${end}`}
                      step={scale[end]}
                      onChange={(ratio) => setModular(end, { ratio })}
                    />
                  </Stack>
                </FormFieldset>
              ))}
            </>
          )}
          <Table caption="Lettergroottes in px" scrollable>
            <thead>
              <tr>
                <th scope="col">Maat</th>
                <th scope="col">{viewport.min}px</th>
                <th scope="col">{viewport.max}px</th>
              </tr>
            </thead>
            <tbody>
              {FONT_SIZES.map((size) => (
                <tr key={size}>
                  <th scope="row">{size}</th>
                  {(['min', 'max'] as const).map((end) => (
                    <td key={end}>
                      {scale.type === 'manual' ? (
                        <NumberField
                          id={`size-${size}-${end}`}
                          label={`${size} op ${end === 'min' ? viewport.min : viewport.max}px`}
                          hideLabel
                          value={scale.sizes[size][end]}
                          min={LIMITS.fontSize.min}
                          max={LIMITS.fontSize.max}
                          onChange={(px) => setManualSize(size, end, px)}
                        />
                      ) : (
                        formatNumber(sizes[size][end], 2)
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </Table>
          <ScaleChart
            title="Lettergroottes per viewport"
            sizes={FONT_SIZES.map((size) => ({
              name: size,
              range: sizes[size],
            }))}
            viewport={viewport}
          />
          <Paragraph variant="small-print">
            Kies de scène Typografie bij het voorbeeld voor een tekstvoorbeeld
            per maat, en wissel daar van viewport.
          </Paragraph>
        </Stack>
      </section>

      <section aria-labelledby="type-line-height">
        <Stack space="xl">
          <Heading level={3} id="type-line-height">
            Regelhoogte
          </Heading>
          <Table caption="Regelhoogte per maat, als factor" scrollable>
            <thead>
              <tr>
                <th scope="col">Maat</th>
                <th scope="col">Regelhoogte</th>
              </tr>
            </thead>
            <tbody>
              {FONT_SIZES.map((size) => (
                <tr key={size}>
                  <th scope="row">{size}</th>
                  <td>
                    <NumberField
                      id={`line-height-${size}`}
                      label={`Regelhoogte van ${size}`}
                      hideLabel
                      value={lineHeights[size]}
                      min={LIMITS.lineHeight.min}
                      max={LIMITS.lineHeight.max}
                      decimals={3}
                      onChange={(lineHeight) =>
                        onTypographyChange({
                          ...typography,
                          lineHeights: { ...lineHeights, [size]: lineHeight },
                        })
                      }
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          {tightBody.length > 0 && (
            <Note
              variant="warning"
              heading="Krappe regelhoogte"
              headingLevel={4}
            >
              <Paragraph>
                {tightBody.join(' en ')}{' '}
                {tightBody.length === 1 ? 'is' : 'zijn'} maten voor lopende
                tekst en staan onder 1,5. WCAG 1.4.8 (AAA) noemt 1,5 als minimum
                voor alinea’s, en volgens 1.4.12 moet tekst ook met regelhoogte
                1,5 nog passen.
              </Paragraph>
            </Note>
          )}
        </Stack>
      </section>

      <section aria-labelledby="type-viewport">
        <Stack space="xl">
          <Heading level={3} id="type-viewport">
            Viewport
          </Heading>
          <Paragraph>
            Tussen deze breedtes groeien tekst en ruimte mee. Het bereik geldt
            ook voor de ruimte.
          </Paragraph>
          <NumberField
            id="viewport-min"
            label="Kleinste viewport (px)"
            value={viewport.min}
            min={LIMITS.viewport.min}
            max={LIMITS.viewport.max}
            decimals={0}
            check={(min) =>
              min < viewport.max
                ? null
                : `Moet kleiner zijn dan de grootste viewport (${viewport.max}px).`
            }
            onChange={(min) => onViewportChange({ ...viewport, min })}
          />
          <NumberField
            id="viewport-max"
            label="Grootste viewport (px)"
            value={viewport.max}
            min={LIMITS.viewport.min}
            max={LIMITS.viewport.max}
            decimals={0}
            check={(max) =>
              max > viewport.min
                ? null
                : `Moet groter zijn dan de kleinste viewport (${viewport.min}px).`
            }
            onChange={(max) => onViewportChange({ ...viewport, max })}
          />
        </Stack>
      </section>
    </Stack>
  );
});
