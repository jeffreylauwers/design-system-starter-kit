import type { CSSProperties } from 'react';
import {
  Body,
  Button,
  Card,
  CardBody,
  CardHeader,
  CardHeading,
  FormField,
  Paragraph,
  StatusBadge,
  TextInput,
} from '@dsn-starter-kit/components-react';
import type { ColorMode } from '@dsn-starter-kit/theme-engine';
import type { ThemeConfig } from '../model/theme';
import { PreviewFrame } from './PreviewFrame';
import { usePreviewDocument } from './usePreviewDocument';

/** No minimum height: the strip is as high as its content. */
const STRIP_BASE_CSS = `html, body {
  margin: 0;
  background-color: var(--dsn-color-neutral-bg-document);
}
.tc-strip {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: var(--dsn-space-row-lg) var(--dsn-space-column-lg);
  padding: var(--dsn-space-block-xl) var(--dsn-space-inline-xl);
}
.tc-strip__group {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--dsn-space-row-sm) var(--dsn-space-column-sm);
}
.tc-strip__card {
  flex: 1 1 12rem;
}
.tc-strip__elevation {
  display: flex;
  gap: var(--dsn-space-column-lg);
}
.tc-strip__tile {
  display: grid;
  place-items: center;
  font-size: var(--dsn-text-font-size-sm);
  inline-size: var(--dsn-pointer-target-min-inline-size);
  block-size: var(--dsn-pointer-target-min-block-size);
  border-radius: var(--dsn-border-radius-md);
  background-color: var(--dsn-color-neutral-bg-elevated);
  box-shadow: var(--tc-strip-shadow);
}
/* The focus state of a button, shown without focus: the same tokens. */
.tc-strip__focus {
  display: inline-block;
  padding: var(--dsn-space-block-sm) var(--dsn-space-inline-md);
  background-color: var(--dsn-focus-background-color);
  color: var(--dsn-focus-color);
  outline: var(--dsn-focus-outline-width) var(--dsn-focus-outline-style)
    var(--dsn-focus-outline-color);
  outline-offset: var(--dsn-focus-outline-offset);
  box-shadow: 0 0 0
    calc(var(--dsn-focus-outline-offset) + var(--dsn-focus-outline-width))
    var(--dsn-focus-inverse-outline-color);
}`;

export interface ComponentStripProps {
  config: ThemeConfig;
  mode: ColorMode;
  /** Name of the frame, for screen readers. */
  title: string;
}

/**
 * A few components with the configured theme, next to the settings: a
 * button, a text input, a card, a status badge, the three shadows and the
 * focus state. In a frame of its own, like the preview, so the panel stays
 * Start dark.
 */
export function ComponentStrip({ config, mode, title }: ComponentStripProps) {
  const { styles, links } = usePreviewDocument(
    config,
    mode,
    'default',
    STRIP_BASE_CSS
  );
  return (
    <PreviewFrame
      title={title}
      links={links}
      styles={styles}
      className="tc-strip-frame"
      autoHeight
    >
      <Body>
        <div className="tc-strip">
          <div className="tc-strip__group">
            <Button variant="strong">Opslaan</Button>
            <Button variant="default">Annuleren</Button>
            <StatusBadge variant="positive">Actief</StatusBadge>
          </div>
          <FormField label="E-mailadres" htmlFor="strip-email">
            <TextInput id="strip-email" defaultValue="naam@voorbeeld.nl" />
          </FormField>
          <Card className="tc-strip__card">
            <CardHeader>
              <CardHeading level={3}>Een kaart</CardHeading>
            </CardHeader>
            <CardBody>
              <Paragraph>
                Met de hoekafronding en schaduw van het thema.
              </Paragraph>
            </CardBody>
          </Card>
          <div className="tc-strip__elevation">
            {(['sm', 'md', 'lg'] as const).map((size) => (
              <span
                key={size}
                className="tc-strip__tile"
                style={
                  {
                    '--tc-strip-shadow': `var(--dsn-box-shadow-${size})`,
                  } as CSSProperties
                }
              >
                {size}
              </span>
            ))}
          </div>
          <span className="tc-strip__focus">Focus</span>
        </div>
      </Body>
    </PreviewFrame>
  );
}
