import type { CSSProperties } from 'react';
import { TOKEN_STEPS } from '@dsn-starter-kit/theme-engine';
import type { TokenMap } from '@dsn-starter-kit/theme-engine';

const NUMBER = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 3 });
const WIDTH = 300;
const HEIGHT = 72;
const PAD = 8;

interface SeriesProps {
  title: string;
  values: number[];
  min: number;
  max: number;
  format: (value: number) => string;
  colors: string[];
}

function Series({ title, values, min, max, format, colors }: SeriesProps) {
  const x = (index: number) =>
    PAD + (index * (WIDTH - 2 * PAD)) / (values.length - 1);
  const y = (value: number) =>
    HEIGHT - PAD - ((value - min) / (max - min || 1)) * (HEIGHT - 2 * PAD);
  const points = values.map((value, index) => `${x(index)},${y(value)}`);
  const first = TOKEN_STEPS[0];
  const last = TOKEN_STEPS[TOKEN_STEPS.length - 1];

  return (
    <figure className="tc-chart">
      <figcaption className="tc-chart__title">{title}</figcaption>
      <svg
        className="tc-chart__svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={`${title} per stap, van ${first} (${format(values[0])}) tot ${last} (${format(values[values.length - 1])})`}
      >
        <polyline className="tc-chart__line" points={points.join(' ')} />
        {values.map((value, index) => (
          <circle
            key={TOKEN_STEPS[index]}
            className="tc-chart__point"
            cx={x(index)}
            cy={y(value)}
            r={4}
            style={{ '--tc-chip-color': colors[index] } as CSSProperties}
          />
        ))}
      </svg>
    </figure>
  );
}

export interface CurveChartProps {
  tokens: TokenMap;
  /** Hue of the base color; hues are drawn relative to it. */
  baseHue: number;
}

/**
 * Lightness, chroma and hue of the 15 steps of a group, from bg-document to
 * color-document, as three small line charts. Read-only: the sliders next
 * to it change the curves.
 */
export function CurveChart({ tokens, baseHue }: CurveChartProps) {
  const colors = TOKEN_STEPS.map((step) => tokens[step].hex);
  const lightness = TOKEN_STEPS.map((step) => tokens[step].oklch.l);
  const chroma = TOKEN_STEPS.map((step) => tokens[step].oklch.c);
  // Unwrap around the base hue, so 355° next to 5° is a step of 10°.
  const hue = TOKEN_STEPS.map(
    (step) =>
      baseHue + ((((tokens[step].oklch.h ?? 0) - baseHue + 540) % 360) - 180)
  );
  const hueMin = Math.min(...hue);
  const hueMax = Math.max(...hue);

  return (
    <div className="tc-charts">
      <Series
        title="Lichtheid"
        values={lightness}
        min={0}
        max={1}
        format={(value) => NUMBER.format(value)}
        colors={colors}
      />
      <Series
        title="Chroma"
        values={chroma}
        min={0}
        max={Math.max(0.2, ...chroma)}
        format={(value) => NUMBER.format(value)}
        colors={colors}
      />
      <Series
        title="Tint"
        values={hue}
        min={Math.min(hueMin, baseHue - 10)}
        max={Math.max(hueMax, baseHue + 10)}
        format={(value) =>
          `${new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 1 }).format(((value % 360) + 360) % 360)}°`
        }
        colors={colors}
      />
    </div>
  );
}
