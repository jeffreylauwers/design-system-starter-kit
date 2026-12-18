import type { Transform } from '../transform.ts';

/** The class that selects each remaining density at runtime. */
const DENSITY_CLASS: Record<string, string> = {
  default: 'dsn-density-default',
  'information-dense': 'dsn-density-dense',
};

/**
 * 7.0.0 removed the project type `default-fixed-space` (fluid text, fixed
 * space). Its class, its scoped export and its 'theme-mode-density' files
 * go to `default` (fluid text and space) or, with `--density
 * information-dense`, to `information-dense` (fixed text and space).
 */
export const v7DefaultFixedSpace: Transform = {
  name: 'v7/default-fixed-space',
  version: '7.0.0',
  description:
    'Replaces the removed project type default-fixed-space: the class .dsn-density-fixed-space, the export css/scoped/density-default-fixed-space and the files {theme}-{mode}-default-fixed-space.css',
  options: [
    {
      name: 'density',
      values: ['default', 'information-dense'],
      default: 'default',
      description:
        'The project type that replaces default-fixed-space. default keeps fluid text and makes space fluid; information-dense keeps fixed space and makes text fixed.',
    },
  ],
  rules: ({ density }) => [
    {
      kind: 'class',
      from: 'dsn-density-fixed-space',
      to: DENSITY_CLASS[density],
    },
    {
      // css/scoped/density-default-fixed-space(.css)
      kind: 'path',
      from: 'density-default-fixed-space',
      to: `density-${density}`,
    },
    {
      // dist/css/start-light-default-fixed-space.css, and the configuration
      // name start-light-default-fixed-space wherever it is used
      kind: 'path',
      from: /(?<=[a-z0-9]-(?:light|dark)-)default-fixed-space(?![A-Za-z0-9_-])/g,
      to: density,
    },
  ],
  leftovers: [/fixed-space/],
  notes: ({ density }) =>
    density === 'default'
      ? [
          'Space is now fluid: it grows with the viewport, up to 1.25 times the old fixed values at 1440px. Check layouts on wide screens, or run again with --density information-dense to keep space fixed.',
        ]
      : [
          'Font sizes are now fixed at their minimum (the 360px values), where they used to grow with the viewport. Check headings on wide screens, or run again with --density default to keep text fluid.',
        ],
};
