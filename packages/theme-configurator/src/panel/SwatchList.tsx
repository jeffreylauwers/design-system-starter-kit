import { useId } from 'react';
import { formatColor } from '@dsn-starter-kit/theme-engine';
import type { SwatchData } from '@dsn-starter-kit/theme-engine';
import { ColorSwatch } from '../candidates/ColorSwatch/ColorSwatch';

export type DisplayFormat = 'hex' | 'oklch';

export interface SwatchListProps {
  label: string;
  swatches: [string, SwatchData][];
  format: DisplayFormat;
  onCopy: (value: string) => void;
}

/** One track of a group (backgrounds, borders or text) as a list of swatches. */
export function SwatchList({
  label,
  swatches,
  format,
  onCopy,
}: SwatchListProps) {
  const labelId = useId();
  return (
    <div className="tc-track">
      <p className="tc-track__label" id={labelId}>
        {label}
      </p>
      {/* role="list": Safari drops list semantics when list-style is none. */}
      <ul className="tc-swatches" role="list" aria-labelledby={labelId}>
        {swatches.map(([step, data]) => {
          const value = formatColor(data.oklch, format);
          return (
            <li key={step}>
              <ColorSwatch
                color={data.hex}
                name={step}
                value={value}
                contrast={
                  data.contrastVsBgDefault !== undefined &&
                  data.contrastRequired !== undefined
                    ? {
                        ratio: data.contrastVsBgDefault,
                        required: data.contrastRequired,
                        apca: data.apca,
                      }
                    : undefined
                }
                note={data.isFallback ? 'gelijk aan color-default' : undefined}
                onClick={() => onCopy(value)}
              />
            </li>
          );
        })}
      </ul>
    </div>
  );
}
