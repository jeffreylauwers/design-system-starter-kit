import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { Icon } from '../Icon';
import './ColorSwatch.css';

export interface ColorSwatchContrast {
  /** Contrast ratio, e.g. 4.62. */
  ratio: number;
  /** The ratio it must reach, e.g. 4.5 for text or 3 for borders. */
  required: number;
  /** APCA Lc of the same pair, shown as extra information. */
  apca?: number;
}

export type ColorSwatchSize = 'small' | 'default';

export interface ColorSwatchProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  'children' | 'value' | 'color'
> {
  /**
   * De kleur in het kleurvlak, elke CSS-kleur. Komt binnen via
   * `--dsn-color-swatch-color`.
   */
  color: string;

  /**
   * Alleen het kleurvlak, zonder naam, waarde en contrast. Geen knop maar een
   * decoratieve `<span aria-hidden="true">`: de tekst of knop ernaast noemt de
   * kleur. `name`, `value`, `contrast`, `note` en `actionLabel` doen dan niets.
   * @default false
   */
  compact?: boolean;

  /**
   * Grootte van de compacte vorm: even hoog als een Button van dezelfde
   * grootte, zodat ze naast elkaar op één lijn staan. Alleen met `compact`.
   * @default 'default'
   */
  size?: ColorSwatchSize;

  /**
   * Naam van de kleur, bijvoorbeeld `bg-default`. Nodig zonder `compact`.
   */
  name?: string;

  /**
   * De waarde als tekst, in het gekozen formaat; meestal wat er gekopieerd
   * wordt. Nodig zonder `compact`.
   */
  value?: string;

  /**
   * Contrast met een eis: `{ ratio, required, apca? }`. Gehaald of niet staat
   * er met een icoon en een getal, nooit alleen met kleur.
   */
  contrast?: ColorSwatchContrast;

  /**
   * Korte opmerking onder de waarde, bijvoorbeeld dat de kleur een fallback is.
   */
  note?: string;

  /**
   * Wat activeren doet, aan het eind van de toegankelijke naam.
   * @default 'kopieer'
   */
  actionLabel?: string;

  /**
   * Extra CSS-klassen.
   */
  className?: string;
}

const RATIO = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 2 });
const WHOLE = new Intl.NumberFormat('nl-NL', { maximumFractionDigits: 0 });
const formatRatio = (ratio: number) => RATIO.format(ratio);

/**
 * One color with its name, value and, when given, its contrast. The swatch
 * is a button; the caller decides what activating it does, usually copying
 * the value. Pass and fail are shown with an icon and a number, never with
 * color alone.
 *
 * With `compact` it is only the color area: a decorative, non-interactive
 * `<span aria-hidden="true">`, for a color next to a button or text that
 * names it. The ref then points to that span. `size` makes it as high as a
 * Button of the same size.
 *
 * @example
 * ```tsx
 * // Swatch that copies its value
 * <ColorSwatch
 *   color="#2f3a8c"
 *   name="color-default"
 *   value="#2f3a8c"
 *   contrast={{ ratio: 7.82, required: 4.5 }}
 *   onClick={() => copy('#2f3a8c')}
 * />
 *
 * // Compact: only the color area, next to a button that names the color
 * <ColorSwatch color="#2f3a8c" compact size="small" />
 * <Button size="small">Gebruik #2f3a8c</Button>
 * ```
 */
export const ColorSwatch = React.forwardRef<HTMLElement, ColorSwatchProps>(
  (
    {
      color,
      compact = false,
      size = 'default',
      name,
      value,
      contrast,
      note,
      actionLabel = 'kopieer',
      className,
      style,
      type = 'button',
      ...props
    },
    ref
  ) => {
    const swatchStyle = {
      ...style,
      '--dsn-color-swatch-color': color,
    } as React.CSSProperties;

    if (compact) {
      return (
        <span
          {...(props as React.HTMLAttributes<HTMLSpanElement>)}
          ref={ref as React.Ref<HTMLSpanElement>}
          className={classNames(
            'dsn-color-swatch',
            'dsn-color-swatch--compact',
            size === 'small' && 'dsn-color-swatch--size-small',
            className
          )}
          style={swatchStyle}
          aria-hidden="true"
        />
      );
    }

    const pass = contrast ? contrast.ratio >= contrast.required : true;
    const contrastText = contrast
      ? `, contrast ${formatRatio(contrast.ratio)}:1, haalt ${formatRatio(contrast.required)}:1${pass ? '' : ' niet'}${contrast.apca === undefined ? '' : `, APCA Lc ${WHOLE.format(Math.abs(contrast.apca))}`}`
      : '';

    return (
      <button
        {...props}
        ref={ref as React.Ref<HTMLButtonElement>}
        type={type}
        className={classNames('dsn-color-swatch', className)}
        style={swatchStyle}
      >
        {/* One sentence as the accessible name, so it does not depend on how a
            browser joins the separate parts. It contains the visible text. */}
        <span className="dsn-visually-hidden">
          {`${name ?? ''}: ${value ?? ''}${contrastText}${note ? `, ${note}` : ''}, ${actionLabel}`}
        </span>
        <span className="dsn-color-swatch__chip" aria-hidden="true" />
        <span className="dsn-color-swatch__name" aria-hidden="true">
          {name}
        </span>
        <span className="dsn-color-swatch__value" aria-hidden="true">
          {value}
        </span>
        {contrast && (
          <span
            className={classNames(
              'dsn-color-swatch__contrast',
              !pass && 'dsn-color-swatch__contrast--fail'
            )}
            aria-hidden="true"
          >
            <Icon name={pass ? 'check' : 'alert-triangle'} size="sm" />
            {formatRatio(contrast.ratio)}:1
            {contrast.apca !== undefined && (
              <span className="dsn-color-swatch__apca">
                Lc {WHOLE.format(Math.abs(contrast.apca))}
              </span>
            )}
          </span>
        )}
        {note && (
          <span className="dsn-color-swatch__note" aria-hidden="true">
            {note}
          </span>
        )}
      </button>
    );
  }
);

ColorSwatch.displayName = 'ColorSwatch';
