import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './Body.css';

export interface BodyProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Child-elementen die de document-level stijlen erven
   */
  children?: React.ReactNode;
}

/**
 * Body component
 * Sets document-level CSS styles through CSS inheritance so all child elements
 * automatically inherit the right typography, color and background.
 *
 * @example
 * ```tsx
 * // In an application: wrap the root content
 * <Body>
 *   <h1>Mijn pagina</h1>
 *   <p>Inhoud met geërfde stijlen</p>
 * </Body>
 *
 * // Or apply the CSS class directly to the <body> element
 * // <body class="dsn-body">
 * ```
 */
export const Body = React.forwardRef<HTMLDivElement, BodyProps>(
  ({ className, children, ...props }, ref) => {
    const classes = classNames('dsn-body', className);

    return (
      <div ref={ref} className={classes} {...props}>
        {children}
      </div>
    );
  }
);

Body.displayName = 'Body';
