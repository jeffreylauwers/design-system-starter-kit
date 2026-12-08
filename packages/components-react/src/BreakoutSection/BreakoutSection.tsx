import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './BreakoutSection.css';

export type BreakoutSectionAs = 'div' | 'section' | 'article' | 'aside';

export interface BreakoutSectionProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * HTML-element — ontkoppelt semantiek van visuele stijl
   * @default 'section'
   */
  as?: BreakoutSectionAs;

  children?: React.ReactNode;
}

/**
 * BreakoutSection layout component
 * Lets a section "break out" of a constrained page width to span the full
 * viewport width via `margin-inline: calc(50% - 50vw)`.
 *
 * Requirement: the parent (.dsn-page-body) has `overflow-x: clip` so no
 * horizontal scrollbar appears.
 *
 * @example
 * ```tsx
 * <BreakoutSection style={{ backgroundColor: 'var(--dsn-color-accent-1-inverse-bg-default)' }}>
 *   <div style={{ maxInlineSize: 'var(--dsn-page-max-inline-size)', marginInline: 'auto', paddingInline: 'var(--dsn-page-body-padding-inline)' }}>
 *     <Heading level={2}>Uitgeslagen sectie</Heading>
 *   </div>
 * </BreakoutSection>
 * ```
 */
export const BreakoutSection = React.forwardRef<
  HTMLElement,
  BreakoutSectionProps
>(({ as: As = 'section', className, children, ...props }, ref) => {
  const classes = classNames('dsn-breakout-section', className);

  return (
    <As ref={ref as React.Ref<HTMLDivElement>} className={classes} {...props}>
      {children}
    </As>
  );
});

BreakoutSection.displayName = 'BreakoutSection';
