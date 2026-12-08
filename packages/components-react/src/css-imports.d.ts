// Every component imports its own CSS as a side effect (`import './Button.css'`).
// Since TypeScript 6 `noUncheckedSideEffectImports` is on by default, and
// then such an import needs a declaration.
declare module '*.css';
