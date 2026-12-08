import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './DotBadge.css';

export type DotBadgeVariant =
  'negative' | 'positive' | 'warning' | 'info' | 'neutral';

export interface DotBadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  /**
   * Signaalkleur van de stip
   * @default 'negative'
   */
  variant?: DotBadgeVariant;

  /**
   * Voegt een pulserend ring-effect toe om extra aandacht te trekken.
   * De pulse loopt 3 keer (4500ms) en stopt dan vanzelf, zodat de beweging
   * binnen de 5 seconden van WCAG 2.2.2 blijft. De dot zelf blijft staan.
   * @default false
   */
  pulse?: boolean;
}

/**
 * DotBadge component
 * Small colored dot placed next to a Button or Link to draw attention
 * to a status change without a label or number.
 *
 * Always aria-hidden="true": context comes via dsn-visually-hidden in the parent.
 * The parent wrapper needs position: relative.
 *
 * @example
 * ```tsx
 * // Basic usage: negative dot on an icon-only Button
 * <div style={{ position: 'relative', display: 'inline-flex' }}>
 *   <Button variant="subtle" iconOnly iconStart={<Icon name="inbox" aria-hidden />}>
 *     Inbox
 *     <span className="dsn-visually-hidden">, 3 ongelezen berichten</span>
 *   </Button>
 *   <DotBadge variant="negative" />
 * </div>
 *
 * // With pulse effect for urgent status changes
 * <DotBadge variant="negative" pulse />
 * ```
 */
export const DotBadge = React.forwardRef<HTMLSpanElement, DotBadgeProps>(
  ({ className, variant = 'negative', pulse = false, ...props }, ref) => {
    const classes = classNames(
      'dsn-dot-badge',
      `dsn-dot-badge--${variant}`,
      pulse && 'dsn-dot-badge--pulse',
      className
    );

    return <span ref={ref} className={classes} aria-hidden="true" {...props} />;
  }
);

DotBadge.displayName = 'DotBadge';
