import type { Transform } from '../transform.ts';

/** The components whose heading was a block of its own until 7.2.0. */
const COMPONENTS = ['modal-dialog', 'drawer', 'popover'] as const;

/**
 * 7.2.0 deprecated the heading blocks of ModalDialog, Drawer and Popover:
 * the heading is an element of its component, like `dsn-card__heading`
 * (DR-2026-22). 8.0.0 removes the old names. The token names
 * (`--dsn-modal-dialog-heading-*`) do not change, and a whole-name match
 * leaves them alone.
 */
export const v8HeadingElements: Transform = {
  name: 'v8/heading-elements',
  version: '8.0.0',
  description:
    'Renames the heading classes dsn-modal-dialog-heading, dsn-drawer-heading and dsn-popover-heading to the elements dsn-modal-dialog__heading, dsn-drawer__heading and dsn-popover__heading',
  rules: () =>
    COMPONENTS.map((component) => ({
      kind: 'class' as const,
      from: `dsn-${component}-heading`,
      to: `dsn-${component}__heading`,
    })),
  // A class name built from a variable, such as `dsn-${type}-heading`.
  leftovers: [/dsn-\$\{[^}]+\}-heading(?![A-Za-z0-9_-])/],
  notes: () => [
    'Alert, Note and TableOfContents: remove dsn-heading and dsn-heading--heading-N from dsn-alert__heading, dsn-note__heading and dsn-table-of-contents__heading by hand. They still work, but then CSS load order decides whether the heading follows the page heading scale and the inverse colour of a Hero or PageFooter.',
  ],
};
