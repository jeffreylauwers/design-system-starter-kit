import React from 'react';
import { classNames } from '@dsn-starter-kit/core';
import './Card.css';

// =============================================================================
// Context — Card shares href with CardHeading via React context
// =============================================================================

interface CardContextValue {
  href?: string;
}

const CardContext = React.createContext<CardContextValue>({});

// =============================================================================
// Card — root container
// =============================================================================

export interface CardProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * URL voor de stretched link. `CardHeading` en `CardLabel` ontvangen `href`
   * automatisch via React context en zetten hun tekst in een `<a>`.
   */
  href?: string;

  /** Secties: `CardHeader`, `CardPreHeader`, `CardBody`, `CardFooter` */
  children?: React.ReactNode;

  className?: string;
}

/**
 * Card component
 * Configurable container with four optional sections: `CardPreHeader`,
 * `CardHeader`, `CardBody` and `CardFooter` (see DR-2026-11).
 *
 * Always put `CardHeader` before `CardPreHeader` in the JSX: that way a
 * screen reader announces the heading first. The CSS moves the pre-header to the top visually.
 *
 * With `href` the heading becomes a stretched link: the link covers the whole
 * card, and screen readers read only the heading text as the link name.
 *
 * @example
 * ```tsx
 * <Card href="/artikel/slug">
 *   <CardHeader>
 *     <CardHeading level={2}>Artikeltitel</CardHeading>
 *   </CardHeader>
 *   <CardPreHeader>
 *     <Image src="/foto.jpg" alt="" width={800} height={450} ratio="16:9" />
 *   </CardPreHeader>
 *   <CardBody>
 *     <Paragraph>Korte beschrijving.</Paragraph>
 *   </CardBody>
 *   <CardFooter>
 *     <CardAffordance>Lees meer</CardAffordance>
 *   </CardFooter>
 * </Card>
 * ```
 */
export const Card = React.forwardRef<HTMLElement, CardProps>(
  ({ className, href, children, ...props }, ref) => {
    return (
      <CardContext.Provider value={{ href }}>
        <article
          ref={ref}
          className={classNames('dsn-card', className)}
          {...props}
        >
          {children}
        </article>
      </CardContext.Provider>
    );
  }
);

Card.displayName = 'Card';

// =============================================================================
// CardPreHeader — slot shown visually at the top
// =============================================================================

export interface CardPreHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /**
   * Afbeelding, badge, logo of icoon. Een `Image` als direct kind loopt door
   * tot de rand van de card. Zonder children → toont een placeholder met
   * `aspect-ratio: 16 / 9` voor visuele consistentie in een groep.
   *
   * Zet hier geen focusbare elementen in: de pre-header staat in de DOM ná de
   * header, dus de focusvolgorde zou afwijken van de visuele volgorde.
   */
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardPreHeader sub-component
 * Comes after `CardHeader` in the DOM and moves to the top visually via `order: -1`.
 * Without children → automatically shows an image placeholder.
 */
export const CardPreHeader = React.forwardRef<
  HTMLDivElement,
  CardPreHeaderProps
>(({ className, children, ...props }, ref) => {
  return (
    <div
      ref={ref}
      className={classNames('dsn-card__pre-header', className)}
      {...props}
    >
      {children ? (
        children
      ) : (
        <div className="dsn-card__image-placeholder" aria-hidden="true" />
      )}
    </div>
  );
});

CardPreHeader.displayName = 'CardPreHeader';

// =============================================================================
// CardHeader — heading of label, plus bijbehorende badges
// =============================================================================

export interface CardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `CardHeading` of `CardLabel`, optioneel gevolgd door een `StatusBadge` */
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardHeader sub-component
 * Holds the heading or label of the card. Put it before
 * `CardPreHeader` in the JSX.
 */
export const CardHeader = React.forwardRef<HTMLDivElement, CardHeaderProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={classNames('dsn-card__header', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardHeader.displayName = 'CardHeader';

// =============================================================================
// CardBody — inhoudssectie
// =============================================================================

export interface CardBodyProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `Paragraph`, `CardDescription`, `CardMeta` of andere inhoud */
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardBody sub-component
 * Content section below the header.
 */
export const CardBody = React.forwardRef<HTMLDivElement, CardBodyProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={classNames('dsn-card__body', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardBody.displayName = 'CardBody';

// =============================================================================
// CardHeading — heading met stretched link
// =============================================================================

export interface CardHeadingProps extends React.HTMLAttributes<HTMLHeadingElement> {
  /**
   * Semantisch heading-niveau. Visuele appearance is altijd "card-heading".
   * @default 2
   */
  level?: 2 | 3 | 4;

  /** Heading-tekst */
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardHeading sub-component
 * Receives `href` automatically via React context from the parent `Card`.
 * When `href` is available, the heading text sits in an `<a class="dsn-card__link">`.
 * The `::before` pseudo-element covers the whole card (stretched link).
 */
export const CardHeading = React.forwardRef<
  HTMLHeadingElement,
  CardHeadingProps
>(({ className, level = 2, children, ...props }, ref) => {
  const { href } = React.useContext(CardContext);
  const Tag = `h${level}` as 'h2' | 'h3' | 'h4';

  return (
    <Tag
      ref={ref}
      className={classNames('dsn-card__heading', className)}
      {...props}
    >
      {href ? (
        <a href={href} className="dsn-card__link">
          {children}
        </a>
      ) : (
        children
      )}
    </Tag>
  );
});

CardHeading.displayName = 'CardHeading';

// =============================================================================
// CardLabel — compact label without heading semantics
// =============================================================================

export interface CardLabelProps extends React.HTMLAttributes<HTMLParagraphElement> {
  /** Label-tekst */
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardLabel sub-component
 * Use instead of `CardHeading` when the card does not introduce a new
 * topic, such as login options or settings. Receives `href` via
 * context, just like `CardHeading`.
 */
export const CardLabel = React.forwardRef<HTMLParagraphElement, CardLabelProps>(
  ({ className, children, ...props }, ref) => {
    const { href } = React.useContext(CardContext);

    return (
      <p
        ref={ref}
        className={classNames('dsn-card__label', className)}
        {...props}
      >
        {href ? (
          <a href={href} className="dsn-card__link">
            {children}
          </a>
        ) : (
          children
        )}
      </p>
    );
  }
);

CardLabel.displayName = 'CardLabel';

// =============================================================================
// CardDescription — korte omschrijving
// =============================================================================

export interface CardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardDescription sub-component
 * Short description with its own typography tokens.
 */
export const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  CardDescriptionProps
>(({ className, children, ...props }, ref) => {
  return (
    <p
      ref={ref}
      className={classNames('dsn-card__description', className)}
      {...props}
    >
      {children}
    </p>
  );
});

CardDescription.displayName = 'CardDescription';

// =============================================================================
// CardMeta — additional data, such as a date
// =============================================================================

export interface CardMetaProps extends React.HTMLAttributes<HTMLParagraphElement> {
  /** Bijv. een `<time>`-element of een auteur */
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardMeta sub-component
 * Additional data for the card, such as a date.
 */
export const CardMeta = React.forwardRef<HTMLParagraphElement, CardMetaProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <p
        ref={ref}
        className={classNames('dsn-card__meta', className)}
        {...props}
      >
        {children}
      </p>
    );
  }
);

CardMeta.displayName = 'CardMeta';

// =============================================================================
// CardFooter — voettekst
// =============================================================================

export interface CardFooterProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `CardAffordance`, of een `Link` / `ButtonLink` naar een andere bestemming */
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardFooter sub-component
 * Always sits at the bottom of the card. Links and buttons sit above the stretched
 * link and stay independently clickable. For a visual "Lees meer" to
 * the same destination as the card: use `CardAffordance`.
 */
export const CardFooter = React.forwardRef<HTMLDivElement, CardFooterProps>(
  ({ className, children, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={classNames('dsn-card__footer', className)}
        {...props}
      >
        {children}
      </div>
    );
  }
);

CardFooter.displayName = 'CardFooter';

// =============================================================================
// CardAffordance — visual hint without interaction of its own
// =============================================================================

export interface CardAffordanceProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Bijv. "Lees meer" */
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardAffordance sub-component
 * A `<span aria-hidden="true">` that looks like a link. The stretched
 * link already catches the click, so no second tab stop is needed.
 */
export const CardAffordance = React.forwardRef<
  HTMLSpanElement,
  CardAffordanceProps
>(({ className, children, ...props }, ref) => {
  return (
    <span
      ref={ref}
      className={classNames('dsn-card__affordance', className)}
      aria-hidden="true"
      {...props}
    >
      {children}
    </span>
  );
});

CardAffordance.displayName = 'CardAffordance';

// =============================================================================
// CardGroup — layout wrapper
// =============================================================================

export interface CardGroupProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * Semantisch container-element.
   * Gebruik `div` wanneer cards geen lijst-context hebben.
   * @default 'ul'
   */
  as?: 'ul' | 'div';

  /** `Card` componenten */
  children?: React.ReactNode;

  className?: string;
}

/**
 * CardGroup sub-component
 * Flexbox wrapper that guarantees equal height and aligns the footer of each card at the bottom.
 * Renders `role="list"` when `as="ul"`, needed because CSS resets remove list semantics.
 */
export const CardGroup = React.forwardRef<HTMLElement, CardGroupProps>(
  ({ className, as: Tag = 'ul', children, ...props }, ref) => {
    const roleProps = Tag === 'ul' ? { role: 'list' as const } : {};

    return (
      <Tag
        ref={ref as React.Ref<HTMLUListElement & HTMLDivElement>}
        className={classNames('dsn-card-group', className)}
        {...roleProps}
        {...props}
      >
        {children}
      </Tag>
    );
  }
);

CardGroup.displayName = 'CardGroup';
