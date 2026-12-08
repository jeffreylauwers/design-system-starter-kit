import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './Backdrop.css';

export interface BackdropProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Schakelt het blur-filter in of uit.
   * Gebruik `false` als fallback voor omgevingen zonder backdrop-filter support.
   * @default true
   */
  blur?: boolean;
}

/**
 * Backdrop component
 * Fixed, full-screen overlay that visually obscures the background content
 * while a modal UI element is open (Modal Dialog, Drawer).
 *
 * Always aria-hidden="true": purely decorative, no interactive role.
 * Render it conditionally from the parent.
 *
 * @example
 * ```tsx
 * {isOpen && <Backdrop />}
 * {isOpen && <Backdrop blur={false} />}
 * ```
 */
export const Backdrop = React.forwardRef<HTMLDivElement, BackdropProps>(
  ({ className, blur = true, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={classNames(
          'dsn-backdrop',
          !blur && 'dsn-backdrop--no-blur',
          className
        )}
        aria-hidden="true"
        {...props}
      />
    );
  }
);

Backdrop.displayName = 'Backdrop';
