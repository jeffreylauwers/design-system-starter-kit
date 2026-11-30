/**
 * Scoped CSS voor runtime omschakelen met klassen (dist/css/scoped/).
 *
 * Een custom property wordt opgelost op het element waar hij gedeclareerd
 * staat. Een componenttoken als
 *
 *   --dsn-button-default-color: var(--dsn-color-action-1-color-default);
 *
 * dat alleen op :root staat, krijgt daar de light-waarde, en die erft een
 * container met `dsn-theme-start dsn-mode-dark` als kant-en-klare kleur. Het
 * scoped bestand kan de kleurtoken nog zo goed overschrijven: niets rekent de
 * componenttoken opnieuw uit. Zie DR-2026-18.
 *
 * Daarom herhaalt elk scoped bestand niet alleen de tokens die op zijn as
 * verschillen, maar ook elke token die daar (via var()) naar verwijst. De
 * declaraties komen letterlijk uit de volledige configs, zodat de klassenroute
 * en de route met één volledige config hetzelfde opleveren.
 *
 * Er zijn twee assen:
 *
 * - thema x mode: start-light (op :root), start-dark, wireframe-light,
 *   wireframe-dark. Alle bestanden bevatten dezelfde set tokens, zodat een
 *   container elke combinatie kan terugzetten, hoe ze ook genest zijn.
 * - dichtheid: default (op :root) en information-dense.
 *
 * Een token kan op de ene as afhangen van de andere. De padding van
 * formuliervelden is per thema een andere maat (var(--dsn-space-block-md) of
 * -lg) en die maat verschilt per dichtheid. Heeft een thema een eigen fluid
 * schaal, dan verschilt de declaratie zelfs op beide assen: een lettergrootte
 * is in default een uitgerekende clamp() per thema en in information-dense een
 * var() naar de min-waarde van het thema.
 *
 * Op één element wint daarom altijd het themabestand:
 *
 * - In een dichtheidsbestand staat een declaratie die per thema verschilt met
 *   specificiteit 0 (:where), met een extra regel per thema waarvoor hij
 *   afwijkt, voor een dichtheidsklasse onder een themacontainer.
 * - In een themabestand krijgt een declaratie die per dichtheid verschilt een
 *   regel per dichtheid, met de specificiteit van de themaklasse (zie
 *   combinationRules).
 *
 * De token-build (design-tokens/src/config/scoped.js) leest de declaraties uit
 * dist/css en schrijft de bestanden; de theme configurator maakt er met
 * dezelfde regels de CSS-export van een thema mee.
 */

/** Naam (met --) naar waarde, in de volgorde van de volledige config. */
export type Declarations = Map<string, string>;

/** Een scoped bestand: de CSS zonder kop, en hoeveel tokens erin staan. */
export interface ScopedFile {
  file: string;
  css: string;
  count: number;
  /** Tokens die in een andere config wel bestaan, in deze niet. */
  missing: string[];
}

// =============================================================================
// SELECTORS
// =============================================================================

/**
 * Klassen waarmee de dichtheid op runtime gekozen wordt. De eerste waarde
 * staat al op :root.
 */
export const densitySelectors: Record<string, string> = {
  default: ':root, .dsn-density-default',
  'information-dense': '.dsn-density-dense',
};

/** Dark geldt ook voor een thema-container binnen een dsn-mode-dark ouder. */
export function themeModeSelector(theme: string, mode: string): string {
  return mode === 'light'
    ? `.dsn-theme-${theme}`
    : `.dsn-theme-${theme}.dsn-mode-${mode}, .dsn-mode-${mode} .dsn-theme-${theme}`;
}

// =============================================================================
// LEZEN
// =============================================================================

/**
 * Leest de declaraties uit het :root-blok van een volledige config.
 * @returns naam (met --) naar waarde, in bestandsvolgorde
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
// AFHANKELIJKHEDEN
// =============================================================================

const referencesOf = (value: string): string[] =>
  [...value.matchAll(/var\((--[\w-]+)/g)].map((match) => match[1]);

/** Tokens waarvan de declaratie verschilt tussen de gegeven configs. */
function differing(configs: Declarations[]): string[] {
  const names = new Set(configs.flatMap((config) => [...config.keys()]));
  return [...names].filter(
    (name) => new Set(configs.map((config) => config.get(name))).size > 1
  );
}

/** De tokens plus alles wat er, rechtstreeks of via andere tokens, naar verwijst. */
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
// SCHRIJVEN
// =============================================================================

interface AxisValue {
  id: string;
  selector: string;
  label: string;
  file: string;
  /** Een element onder deze waarde valt ook onder de selector van `inherits`. */
  inherits?: string;
}

interface Axis {
  label: string;
  /**
   * Deze as wint op één element. Een declaratie die per waarde van de andere
   * as verschilt krijgt hier een regel per waarde (combinationRules), op de
   * andere as specificiteit 0.
   */
  winsOnElement?: boolean;
  values: AxisValue[];
}

/** De declaraties van de volledige config voor waarde a op deze as en b op de andere. */
type AxisConfig = (a: string, b: string) => Declarations;

const where = (selector: string) => `:where(${selector})`;

/** De selector als één compound, zodat er een andere selector voor of achter kan. */
const is = (selector: string) =>
  /^[^\s,>+~]+$/.test(selector) ? selector : `:is(${selector})`;

/** De selector zonder :root: de klasse die een element zelf draagt. */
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
 * Regels voor tokens waarvan de declaratie per waarde van de andere as
 * verschilt, in het bestand van waarde a. Op een element met de klasse van a
 * geven ze de declaratie van de waarde die daar geldt, uit de volledige config
 * van die combinatie. De hoofdregel heeft de declaratie van de eerste waarde
 * al.
 *
 * Alle regels hebben de specificiteit van de selector van a, dus de laatste
 * die past wint:
 *
 * 1. een container met een andere waarde;
 * 2. de eerste waarde binnen zo'n container, of op hetzelfde element;
 * 3. een andere waarde op hetzelfde element.
 *
 * Een dichtheidsklasse op hetzelfde element wint dus altijd. Daarboven telt de
 * dichtheid van een container, en `dsn-density-default` binnen een andere
 * dichtheid. Alleen dense, daarin default, daarin weer dense boven de
 * themaklasse gaat mis: regel 2 past dan ook, en een selector kan zonder
 * @scope niet zien welke container het dichtst bij is.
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

/** Bouwt de scoped bestanden voor één as. */
function buildAxis(axis: Axis, other: Axis, config: AxisConfig): ScopedFile[] {
  const [root] = other.values;
  const all = axis.values.flatMap((a) =>
    other.values.map((b) => config(a.id, b.id))
  );

  // Wat op deze as verschilt, bij elke waarde van de andere as.
  const leaves = other.values.flatMap((b) =>
    differing(axis.values.map((a) => config(a.id, b.id)))
  );
  const names = withDependents(leaves, all);

  return axis.values.map((a) => {
    const own = config(a.id, root.id);
    const plain: string[] = [];
    const varying: string[] = [];
    const missing: string[] = [];

    // Volgorde van de volledige config; tokens die alleen elders bestaan achteraan.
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

    // Wint deze as op één element, dan staat een declaratie die per waarde van
    // de andere as verschilt ook in de hoofdregel, met de declaratie van de
    // eerste waarde. De regels daarna zetten hem per waarde om.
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
  /** De declaraties van de volledige config van een thema x mode x dichtheid. */
  declarations: (
    theme: string,
    mode: string,
    projectType: string
  ) => Declarations;
  /** Het eerste thema staat op :root. */
  themes: string[];
  /** De eerste mode staat op :root. */
  modes: string[];
  /** De eerste dichtheid staat op :root. */
  projectTypes: string[];
  themeModeSelector?: (theme: string, mode: string) => string;
  densitySelectors?: Record<string, string>;
}

/**
 * De scoped bestanden voor thema x mode (`{thema}-{mode}.css`) en dichtheid
 * (`density-{dichtheid}.css`), zonder kop.
 */
export function scopedFiles({
  declarations,
  themes,
  modes,
  projectTypes,
  themeModeSelector: selectorFor = themeModeSelector,
  densitySelectors: densitySelectorFor = densitySelectors,
}: ScopedFilesOptions): ScopedFile[] {
  // De eerste waarde van elke as staat op :root.
  const themeModeValues = themes.flatMap((theme) =>
    modes.map((mode) => ({
      id: `${theme}-${mode}`,
      theme,
      mode,
      selector: selectorFor(theme, mode),
      label: `${theme} ${mode}`,
      file: `${theme}-${mode}.css`,
      // Een element onder een dark container valt ook onder de light-selector
      // van hetzelfde thema.
      inherits: mode === modes[0] ? undefined : `${theme}-${modes[0]}`,
    }))
  );
  const themeMode: Axis = {
    label: 'thema',
    // Op één element wint het thema. Andersom zou ook kunnen, maar dan zijn
    // er meer regels nodig: per dichtheid vier combinaties van thema en mode,
    // tegen per thema twee dichtheden.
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
