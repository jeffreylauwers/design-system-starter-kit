/**
 * Scoped CSS for switching at runtime with classes (dist/css/scoped/).
 *
 * A custom property is resolved on the element where it is declared. A
 * component token such as
 *
 *   --dsn-button-default-color: var(--dsn-color-action-1-color-default);
 *
 * that is only set on :root gets the light value there, and a container with
 * `dsn-theme-start dsn-mode-dark` inherits it as a finished colour. However
 * well the scoped file overrides the colour token, nothing recomputes the
 * component token. See DR-2026-18.
 *
 * That is why every scoped file repeats not only the tokens that differ on
 * its axis, but also every token that refers to them (through var()). The
 * declarations come verbatim from the full configs, so the class route and
 * the route with a single full config produce the same result.
 *
 * There are two axes:
 *
 * - theme x mode: start-light (on :root), start-dark, wireframe-light,
 *   wireframe-dark. All files contain the same set of tokens, so a container
 *   can restore any combination, however they are nested.
 * - density: default (on :root) and information-dense.
 *
 * A token can depend on one axis through the other. The padding of form
 * fields is a different size per theme (var(--dsn-space-block-md) or -lg),
 * and that size differs per density. If a theme has its own fluid scale, the
 * declaration even differs on both axes: a font size is a computed clamp()
 * per theme in default, and a var() to the theme's min value in
 * information-dense.
 *
 * On a single element the theme file therefore always wins:
 *
 * - In a density file, a declaration that differs per theme has specificity
 *   0 (:where), with an extra rule for each theme where it deviates, for a
 *   density class under a theme container.
 * - In a theme file, a declaration that differs per density gets a rule per
 *   density, with the specificity of the theme class (see
 *   combinationRules).
 *
 * The token build (design-tokens/src/config/scoped.js) reads the declarations
 * from dist/css and writes the files; the theme configurator uses the same
 * rules to produce a theme's CSS export.
 */

/** Name (with --) to value, in the order of the full config. */
export type Declarations = Map<string, string>;

/** A scoped file: the CSS without header, and how many tokens it contains. */
export interface ScopedFile {
  file: string;
  css: string;
  count: number;
  /** Tokens that exist in another config but not in this one. */
  missing: string[];
}

// =============================================================================
// SELECTORS
// =============================================================================

/**
 * Classes that select the density at runtime. The first value is already on
 * :root.
 */
export const densitySelectors: Record<string, string> = {
  default: ':root, .dsn-density-default',
  'information-dense': '.dsn-density-dense',
};

/** Dark also applies to a theme container inside a dsn-mode-dark parent. */
export function themeModeSelector(theme: string, mode: string): string {
  return mode === 'light'
    ? `.dsn-theme-${theme}`
    : `.dsn-theme-${theme}.dsn-mode-${mode}, .dsn-mode-${mode} .dsn-theme-${theme}`;
}

// =============================================================================
// READING
// =============================================================================

/**
 * Reads the declarations from the :root block of a full config.
 * @returns name (with --) to value, in file order
 */
export function readDeclarations(css: string, file = 'css'): Declarations {
  const start = css.indexOf(':root {');
  const end = css.indexOf('\n}', start);
  if (start === -1 || end === -1) {
    throw new Error(`${file}: geen :root-blok gevonden`);
  }

  const declarations: Declarations = new Map();
  const block = css.slice(start + ':root {'.length, end);
  for (const line of block.split('\n')) {
    if (!line.trim()) continue;
    const match = line.match(/^\s*(--[\w-]+):\s*(.*?);(?:\s*\/\*.*\*\/)?\s*$/);
    if (!match) {
      throw new Error(`${file}: onverwachte regel in :root: ${line.trim()}`);
    }
    declarations.set(match[1], match[2]);
  }
  return declarations;
}

// =============================================================================
// DEPENDENCIES
// =============================================================================

const referencesOf = (value: string): string[] =>
  [...value.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]);

/** Tokens whose declaration differs between the given configs. */
function differing(configs: Declarations[]): string[] {
  const names = new Set(configs.flatMap((config) => [...config.keys()]));
  return [...names].filter(
    (name) => new Set(configs.map((config) => config.get(name))).size > 1
  );
}

/** The tokens plus everything that refers to them, directly or through other tokens. */
function withDependents(
  leaves: string[],
  configs: Declarations[]
): Set<string> {
  const dependents = new Map<string, Set<string>>();
  for (const config of configs) {
    for (const [name, value] of config) {
      for (const reference of referencesOf(value)) {
        if (!dependents.has(reference)) dependents.set(reference, new Set());
        dependents.get(reference)?.add(name);
      }
    }
  }

  const result = new Set(leaves);
  const queue = [...leaves];
  while (queue.length) {
    for (const dependent of dependents.get(queue.pop() ?? '') ?? []) {
      if (!result.has(dependent)) {
        result.add(dependent);
        queue.push(dependent);
      }
    }
  }
  return result;
}

// =============================================================================
// WRITING
// =============================================================================

interface AxisValue {
  id: string;
  selector: string;
  label: string;
  file: string;
  /** An element under this value also falls under the selector of `inherits`. */
  inherits?: string;
}

interface Axis {
  label: string;
  /**
   * This axis wins on a single element. A declaration that differs per value
   * of the other axis gets a rule per value here (combinationRules), and
   * specificity 0 on the other axis.
   */
  winsOnElement?: boolean;
  values: AxisValue[];
}

/** The declarations of the full config for value a on this axis and b on the other. */
type AxisConfig = (a: string, b: string) => Declarations;

const where = (selector: string) => `:where(${selector})`;

/** The selector as one compound, so another selector can go before or after it. */
const is = (selector: string) =>
  /^[^\s,>+~]+$/.test(selector) ? selector : `:is(${selector})`;

/** The selector without :root: the class an element carries itself. */
const onElement = (selector: string) =>
  selector
    .split(',')
    .map((part) => part.trim())
    .filter((part) => part !== ':root')
    .join(', ');

function rule(
  selector: string,
  declarations: [string, string | undefined][],
  comment?: string
): string {
  const lines = declarations.map(([name, value]) => `  ${name}: ${value};`);
  const heading = comment ? `/* ${comment} */\n` : '';
  return `${heading}${selector} {\n${lines.join('\n')}\n}\n`;
}

/**
 * Rules for tokens whose declaration differs per value of the other axis, in
 * the file of value a. On an element with the class of a, they give the
 * declaration of the value that applies there, from the full config of that
 * combination. The main rule already has the declaration of the first value.
 *
 * All rules have the specificity of the selector of a, so the last one that
 * matches wins:
 *
 * 1. a container with a different value;
 * 2. the first value inside such a container, or on the same element;
 * 3. a different value on the same element.
 *
 * A density class on the same element therefore always wins. Above that, the
 * density of a container counts, and `dsn-density-default` inside another
 * density. Only dense, inside it default, inside that dense again above the
 * theme class goes wrong: rule 2 then matches too, and without @scope a
 * selector cannot tell which container is closest.
 */
function combinationRules(
  a: AxisValue,
  other: Axis,
  names: string[],
  config: AxisConfig
): string[] {
  const [first, ...rest] = other.values;
  const self = is(a.selector);
  const declarationsOf = (b: AxisValue): [string, string | undefined][] =>
    names.map((name) => [name, config(a.id, b.id).get(name)]);
  const firstOnElement = onElement(first.selector);

  const blocks = rest.map((b) =>
    rule(
      `${where(b.selector)} ${self}`,
      declarationsOf(b),
      `Verschilt per ${other.label}. Binnen een ${b.label} container.`
    )
  );
  if (firstOnElement) {
    blocks.push(
      rule(
        [
          ...rest.map(
            (b) => `${where(b.selector)} ${where(firstOnElement)} ${self}`
          ),
          `${self}${where(firstOnElement)}`,
        ].join(', '),
        declarationsOf(first),
        `${first.label} binnen een andere ${other.label}, of op hetzelfde element.`
      )
    );
  }
  for (const b of rest) {
    blocks.push(
      rule(
        `${self}${where(onElement(b.selector))}`,
        declarationsOf(b),
        `${b.label} op hetzelfde element.`
      )
    );
  }
  return blocks;
}

/** Builds the scoped files for one axis. */
function buildAxis(axis: Axis, other: Axis, config: AxisConfig): ScopedFile[] {
  const [root] = other.values;
  const all = axis.values.flatMap((a) =>
    other.values.map((b) => config(a.id, b.id))
  );

  // What differs on this axis, for every value of the other axis.
  const leaves = other.values.flatMap((b) =>
    differing(axis.values.map((a) => config(a.id, b.id)))
  );
  const names = withDependents(leaves, all);

  return axis.values.map((a) => {
    const own = config(a.id, root.id);
    const plain: string[] = [];
    const varying: string[] = [];
    const missing: string[] = [];

    // Order of the full config; tokens that only exist elsewhere go last.
    const ordered = [
      ...[...own.keys()].filter((name) => names.has(name)),
      ...[...names].filter((name) => !own.has(name)),
    ];

    for (const name of ordered) {
      if (!own.has(name)) {
        missing.push(name);
        continue;
      }
      const perOther = other.values.map((b) => config(a.id, b.id).get(name));
      if (new Set(perOther).size === 1) plain.push(name);
      else varying.push(name);
    }

    // If this axis wins on a single element, a declaration that differs per
    // value of the other axis is also in the main rule, with the declaration
    // of the first value. The rules after it switch it per value.
    const inMainRule = new Set(
      axis.winsOnElement ? [...plain, ...varying] : plain
    );
    const blocks = [
      rule(
        a.selector,
        ordered
          .filter((name) => inMainRule.has(name))
          .map((name) => [name, own.get(name)])
      ),
    ];

    if (varying.length && axis.winsOnElement) {
      blocks.push(...combinationRules(a, other, varying, config));
    } else if (varying.length) {
      blocks.push(
        rule(
          where(a.selector),
          varying.map((name) => [name, own.get(name)]),
          `Verschilt per ${other.label}: specificiteit 0, zodat een ${other.label}klasse op hetzelfde element wint.`
        )
      );

      const declarationsOf = (b: AxisValue): [string, string | undefined][] =>
        varying.map((name) => [name, config(a.id, b.id).get(name)]);
      const signature = (b: AxisValue) => JSON.stringify(declarationsOf(b));

      for (const b of other.values.slice(1)) {
        const fallback = other.values.find((y) => y.id === b.inherits) ?? root;
        if (signature(b) === signature(fallback)) continue;
        blocks.push(
          rule(
            `${where(b.selector)} ${where(a.selector)}`,
            declarationsOf(b),
            `Binnen een ${b.label} container.`
          )
        );
      }
    }

    return {
      file: a.file,
      css: blocks.join('\n'),
      count: plain.length + varying.length,
      missing,
    };
  });
}

export interface ScopedFilesOptions {
  /** The declarations of the full config of a theme x mode x density. */
  declarations: (
    theme: string,
    mode: string,
    projectType: string
  ) => Declarations;
  /** The first theme is on :root. */
  themes: string[];
  /** The first mode is on :root. */
  modes: string[];
  /** The first density is on :root. */
  projectTypes: string[];
  themeModeSelector?: (theme: string, mode: string) => string;
  densitySelectors?: Record<string, string>;
}

/**
 * The scoped files for theme x mode (`{theme}-{mode}.css`) and density
 * (`density-{density}.css`), without header.
 */
export function scopedFiles({
  declarations,
  themes,
  modes,
  projectTypes,
  themeModeSelector: selectorFor = themeModeSelector,
  densitySelectors: densitySelectorFor = densitySelectors,
}: ScopedFilesOptions): ScopedFile[] {
  // The first value of every axis is on :root.
  const themeModeValues = themes.flatMap((theme) =>
    modes.map((mode) => ({
      id: `${theme}-${mode}`,
      theme,
      mode,
      selector: selectorFor(theme, mode),
      label: `${theme} ${mode}`,
      file: `${theme}-${mode}.css`,
      // An element under a dark container also falls under the light selector
      // of the same theme.
      inherits: mode === modes[0] ? undefined : `${theme}-${modes[0]}`,
    }))
  );
  const themeMode: Axis = {
    label: 'thema',
    // The theme wins on a single element. The other way round would work too,
    // but needs more rules: per density four combinations of theme and mode,
    // against two densities per theme.
    winsOnElement: true,
    values: themeModeValues,
  };
  const density: Axis = {
    label: 'dichtheid',
    values: projectTypes.map((projectType) => ({
      id: projectType,
      selector: densitySelectorFor[projectType],
      label: projectType,
      file: `density-${projectType}.css`,
    })),
  };

  const themeModeConfig = (tm: string, projectType: string) => {
    const value = themeModeValues.find((item) => item.id === tm);
    if (!value)
      throw new Error(`onbekende combinatie van thema en mode: ${tm}`);
    return declarations(value.theme, value.mode, projectType);
  };

  return [
    ...buildAxis(themeMode, density, themeModeConfig),
    ...buildAxis(density, themeMode, (projectType, tm) =>
      themeModeConfig(tm, projectType)
    ),
  ];
}
