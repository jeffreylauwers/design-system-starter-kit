import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './PageLayout.css';

export interface PageLayoutProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Paginainhoud: doorgaans `PageHeader`, `PageBody` en `PageFooter`.
   */
  children: React.ReactNode;

  /**
   * Extra CSS-klassen
   */
  className?: string;
}

/**
 * PageLayout component
 * Structural wrapper that stacks `PageHeader`, `PageBody` and `PageFooter`
 * vertically via flexbox. Guarantees that the page always fills the full viewport
 * (`min-block-size: 100dvh`) and that `PageFooter` always sits at the bottom
 * once `PageBody` has `flex: 1`.
 *
 * `PageLayout` is a neutral `<div>` without a semantic role. The semantic
 * landmarks come from the children (`<header>`, `<main>`, `<footer>`).
 *
 * @example
 * ```tsx
 * <SkipLink href="#main-content" />
 * <PageLayout>
 *   <PageHeader logoSlot={<Logo />} />
 *   <PageBody>
 *     <main id="main-content" tabIndex={-1}>
 *       <Container>...</Container>
 *     </main>
 *   </PageBody>
 *   <PageFooter slot1={<Logo />} />
 * </PageLayout>
 * ```
 */
export const PageLayout = React.forwardRef<HTMLDivElement, PageLayoutProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={classNames('dsn-page-layout', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

PageLayout.displayName = 'PageLayout';
