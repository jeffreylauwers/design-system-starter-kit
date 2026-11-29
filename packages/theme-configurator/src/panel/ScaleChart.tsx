import type { FluidViewport, SizeRange } from '@dsn-starter-kit/theme-engine';
import { formatNumber } from './NumberField';

const WIDTH = 320;
const HEIGHT = 260;
const PAD = { top: 12, right: 40, bottom: 28, left: 36 };
/** Smallest distance between two labels on the right, in SVG units. */
const LABEL_GAP = 20;

export interface ScaleChartProps {
  title: string;
  sizes: { name: string; range: SizeRange }[];
  viewport: FluidViewport;
}

/**
 * Every size as a line from its value at the smallest viewport to its value
 * at the largest, the straight line the clamp() follows. Read-only: the
 * table next to it has the numbers and the inputs.
 */
export function ScaleChart({ title, sizes, viewport }: ScaleChartProps) {
  const top = Math.max(...sizes.flatMap(({ range }) => [range.min, range.max]));
  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;
  const y = (px: number) => PAD.top + plotHeight - (px / top) * plotHeight;
  const left = PAD.left;
  const right = PAD.left + plotWidth;

  // Labels on the right, pushed apart where lines end close together.
  const labels = sizes
    .map(({ name, range }) => ({ name, y: y(range.max) }))
    .sort((a, b) => b.y - a.y);
  for (let index = 1; index < labels.length; index++) {
    labels[index].y = Math.min(
      labels[index].y,
      labels[index - 1].y - LABEL_GAP
    );
  }

  const first = sizes[0];
  const last = sizes[sizes.length - 1];
  const summary = `${title}: elke maat groeit van de kleinste viewport (${viewport.min}px) naar de grootste (${viewport.max}px), van ${first.name} (${formatNumber(first.range.min, 1)} naar ${formatNumber(first.range.max, 1)}px) tot ${last.name} (${formatNumber(last.range.min, 1)} naar ${formatNumber(last.range.max, 1)}px).`;

  return (
    <figure className="tc-chart">
      <figcaption className="tc-chart__title">{title}</figcaption>
      <svg
        className="tc-chart__svg"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={summary}
      >
        <line
          className="tc-chart__axis"
          x1={left}
          y1={PAD.top + plotHeight}
          x2={right}
          y2={PAD.top + plotHeight}
        />
        <line
          className="tc-chart__axis"
          x1={left}
          y1={PAD.top}
          x2={left}
          y2={PAD.top + plotHeight}
        />
        <text className="tc-chart__label" x={left} y={HEIGHT - 8}>
          {viewport.min}px
        </text>
        <text
          className="tc-chart__label"
          x={right}
          y={HEIGHT - 8}
          textAnchor="end"
        >
          {viewport.max}px
        </text>
        <text
          className="tc-chart__label"
          x={left - 4}
          y={PAD.top + 4}
          textAnchor="end"
        >
          {formatNumber(top, 0)}
        </text>
        <text
          className="tc-chart__label"
          x={left - 4}
          y={PAD.top + plotHeight}
          textAnchor="end"
        >
          0
        </text>
        {sizes.map(({ name, range }) => (
          <line
            key={name}
            className="tc-chart__line"
            x1={left}
            y1={y(range.min)}
            x2={right}
            y2={y(range.max)}
          />
        ))}
        {labels.map(({ name, y: labelY }) => (
          <text
            key={name}
            className="tc-chart__label"
            x={right + 6}
            y={labelY + 4}
          >
            {name}
          </text>
        ))}
      </svg>
    </figure>
  );
}
