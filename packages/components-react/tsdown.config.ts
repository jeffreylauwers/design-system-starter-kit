import { defineConfig } from 'tsdown';

const css = {
  // All component CSS in one file, including the @import chains to
  // components-html. The name stays index.css, so the existing export
  // '@dsn-starter-kit/components-react/css' keeps working unchanged.
  fileName: 'index.css',
  splitting: false,
  // Deliberately off: with inject, CSS imports stay in the JS, and those are
  // exactly what make the bundle unloadable in Node (server-side rendering, Jest, require).
  // Consumers import the CSS themselves, once. See DR-2026-07.
  inject: false,
} as const;

export default defineConfig([
  {
    // ESM stays unbundled: one module per component, so the consumer's bundler
    // can drop unused components. Together with "sideEffects": false
    // in package.json that saves a lot: React plus only Button is 214 kB instead
    // of 262 kB.
    entry: ['src/index.ts'],
    format: ['esm'],
    unbundle: true,
    dts: true,
    sourcemap: true,
    clean: true,
    css,
  },
  {
    // CJS is bundled. In unbundle mode tsdown leaves, per component, a
    // require to the stripped CSS module ("./Button.cjs"), a file
    // that does not exist: 69 broken requires. The ESM output does not have that problem.
    // Until that is fixed, CJS stays a single file; those consumers only miss
    // the tree-shaking benefit.
    entry: ['src/index.ts'],
    format: ['cjs'],
    dts: true,
    sourcemap: true,
    clean: false,
    css,
  },
]);
