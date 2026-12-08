import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import { Grid } from '../Grid';
import { GridItem } from '../Grid';
import './PageFooter.css';

export type PageFooterColorScheme = 'default' | 'inverse';

export interface PageFooterProps extends Omit<
  React.HTMLAttributes<HTMLElement>,
  'children'
> {
  /** Kolom 1 (inline-start). Doorgaans het organisatielogo in een `<a>`. */
  slot1?: React.ReactNode;

  /** Kolom 2. Optioneel — wordt niet gerenderd als weggelaten. */
  slot2?: React.ReactNode;

  /** Kolom 3. Vrije inhoud: navigatielinks, tekst, adressen, etc. */
  slot3?: React.ReactNode;

  /** Kolom 4 (inline-end). Vrije inhoud: juridische links, social media, etc. */
  slot4?: React.ReactNode;

  /**
   * Kleurschema van de footer.
   * - `default`: accent-1 achtergrond (`bg-default`)
   * - `inverse`: accent-1-inverse achtergrond voor een donkere huisstijlvariant
   * @default 'default'
   */
  colorScheme?: PageFooterColorScheme;
}

/**
 * PageFooter component
 * Page footer with an accent-1 background, a thick border-block-start and
 * a 4-column grid. Responsive: stacked vertically on mobile,
 * four equal columns on large viewports (≥ 64em).
 *
 * The `<footer>` element as a direct descendant of `<body>` implicitly has
 * `role="contentinfo"`; no extra attribute needed.
 *
 * @example
 * ```tsx
 * <PageFooter
 *   slot1={
 *     <a href="/">
 *       <Logo aria-hidden={true} />
 *       <span className="dsn-visually-hidden">Starter Kit — terug naar homepage</span>
 *     </a>
 *   }
 *   slot3={
 *     <UnorderedList>
 *       <li><Link href="/nieuws">Nieuws</Link></li>
 *       <li><Link href="/over-ons">Over ons</Link></li>
 *     </UnorderedList>
 *   }
 *   slot4={
 *     <UnorderedList>
 *       <li><Link href="/privacy">Privacyverklaring</Link></li>
 *       <li><Link href="/accessibility">Toegankelijkheid</Link></li>
 *     </UnorderedList>
 *   }
 * />
 * ```
 */
export const PageFooter = React.forwardRef<HTMLElement, PageFooterProps>(
  (
    {
      className,
      slot1,
      slot2,
      slot3,
      slot4,
      colorScheme = 'default',
      ...props
    },
    ref
  ) => {
    const classes = classNames(
      'dsn-page-footer',
      colorScheme === 'inverse' && 'dsn-page-footer--inverse',
      className
    );

    return (
      <footer ref={ref} className={classes} {...props}>
        <div className="dsn-page-footer__inner">
          <Grid>
            {slot1 && (
              <GridItem colSpan={12} colSpanLg={3}>
                {slot1}
              </GridItem>
            )}
            {slot2 && (
              <GridItem colSpan={12} colSpanLg={3}>
                {slot2}
              </GridItem>
            )}
            {slot3 && (
              <GridItem colSpan={12} colSpanLg={3}>
                {slot3}
              </GridItem>
            )}
            {slot4 && (
              <GridItem colSpan={12} colSpanLg={3}>
                {slot4}
              </GridItem>
            )}
          </Grid>
        </div>
      </footer>
    );
  }
);

PageFooter.displayName = 'PageFooter';
