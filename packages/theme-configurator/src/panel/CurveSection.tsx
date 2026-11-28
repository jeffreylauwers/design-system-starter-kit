import {
  CheckboxOption,
  Details,
  FormField,
  Paragraph,
  Stack,
} from '@dsn-starter-kit/components-react';
import { CURVE_RANGES, parseToOklch } from '@dsn-starter-kit/theme-engine';
import type {
  ColorCurves,
  ColorGroupSource,
  TokenMap,
} from '@dsn-starter-kit/theme-engine';
import { RangeInput } from '../candidates/RangeInput/RangeInput';
import { without } from '../model/theme';
import { CurveChart } from './CurveChart';

const NUMBER = new Intl.NumberFormat('nl-NL', {
  maximumFractionDigits: 2,
  signDisplay: 'exceptZero',
});

const DEFAULTS: Required<ColorCurves> = {
  lightness: 0,
  chroma: 1,
  hueShift: 0,
};

/** The group with new curves; values at their default are left out. */
function withCurves(
  source: ColorGroupSource,
  curves: ColorCurves,
  linkedLightness: boolean
): ColorGroupSource {
  const kept = Object.fromEntries(
    Object.entries(curves).filter(
      ([key, value]) =>
        value !== DEFAULTS[key as keyof ColorCurves] &&
        !(key === 'lightness' && linkedLightness)
    )
  ) as ColorCurves;
  const rest = without(source, 'curves', 'linkedLightness');
  return {
    ...rest,
    ...(linkedLightness ? {} : { linkedLightness: false }),
    ...(Object.keys(kept).length ? { curves: kept } : {}),
  };
}

export interface CurveSectionProps {
  name: string;
  source: ColorGroupSource;
  /** The group's tokens in the mode shown, for the chart. */
  tokens: TokenMap;
  onChange: (source: ColorGroupSource) => void;
}

/**
 * Steering the shades of a group: lightness (only with linked lightness
 * off), chroma and a hue shift towards the dark steps, with a chart of the
 * result.
 */
export function CurveSection({
  name,
  source,
  tokens,
  onChange,
}: CurveSectionProps) {
  const curves = { ...DEFAULTS, ...source.curves };
  const linked = source.linkedLightness !== false;
  const id = `curves-${name}`;
  const baseHue = parseToOklch(source.base)?.h ?? 0;

  const set = (patch: ColorCurves, linkedLightness = linked) =>
    onChange(withCurves(source, { ...curves, ...patch }, linkedLightness));

  return (
    <Details summary="Schakeringen bijsturen">
      <Stack space="xl">
        <Paragraph>
          Hoe licht, hoe verzadigd en welke tint elke stap krijgt. De
          contrasteisen blijven gelden: tekst en randen worden zo nodig
          bijgesteld.
        </Paragraph>
        <div>
          <CheckboxOption
            id={`${id}-linked`}
            label="Gekoppelde lichtheid"
            checked={linked}
            aria-describedby={`${id}-linked-description`}
            onChange={(event) => set({}, event.target.checked)}
          />
          <p className="tc-lock__feedback" id={`${id}-linked-description`}>
            Aan: elk token heeft in elke groep dezelfde lichtheid, dus hetzelfde
            contrast. Uit: je kunt de lichtheid van deze groep verschuiven.
          </p>
        </div>
        <FormField
          label="Lichtheid"
          htmlFor={`${id}-lightness`}
          description={
            linked
              ? 'Zet gekoppelde lichtheid uit om de lichtheid te verschuiven.'
              : 'Lager is donkerder, hoger is lichter.'
          }
        >
          <RangeInput
            id={`${id}-lightness`}
            value={linked ? 0 : curves.lightness}
            min={CURVE_RANGES.lightness.min}
            max={CURVE_RANGES.lightness.max}
            step={0.01}
            disabled={linked}
            formatValue={(value) => (value === 0 ? '0' : NUMBER.format(value))}
            onChange={(lightness) => set({ lightness })}
          />
        </FormField>
        <FormField
          label="Chroma"
          htmlFor={`${id}-chroma`}
          description="Hoe verzadigd de groep is, bovenop de intensiteit."
        >
          <RangeInput
            id={`${id}-chroma`}
            value={curves.chroma}
            min={CURVE_RANGES.chroma.min}
            max={CURVE_RANGES.chroma.max}
            step={0.05}
            formatValue={(value) =>
              `${new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 }).format(value)}×`
            }
            onChange={(chroma) => set({ chroma })}
          />
        </FormField>
        <FormField
          label="Tintverschuiving"
          htmlFor={`${id}-hue`}
          description="In graden bij de donkerste stap, minder naar de lichte stappen toe. Bijvoorbeeld geel dat in het donker naar oranje schuift."
        >
          <RangeInput
            id={`${id}-hue`}
            value={curves.hueShift}
            min={CURVE_RANGES.hueShift.min}
            max={CURVE_RANGES.hueShift.max}
            step={1}
            formatValue={(value) =>
              `${value === 0 ? '0' : NUMBER.format(value)}°`
            }
            onChange={(hueShift) => set({ hueShift })}
          />
        </FormField>
        <CurveChart tokens={tokens} baseHue={baseHue} />
      </Stack>
    </Details>
  );
}
