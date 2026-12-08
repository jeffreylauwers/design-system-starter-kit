/**
 * Measures what Figma actually does with the color on a bound layer.
 *
 * This is not a check that repairs anything. It is a measurement, and it exists
 * because four earlier assumptions about the icon color after a second import all
 * turned out to miss the cause. `verifyIconColors` reads the color back on
 * the layer inside the variant and it is correct; in Figma it is still wrong. That can be
 * true in two ways at once, and this measurement separates them:
 *
 * 1. **The color is wrong on a placed instance, not on the variant.** Figma
 *    finds the override of a nested layer back via the layer path, and a
 *    variant is rebuilt from the inside on every import. Then the
 *    plugin measures something on the variant other than what the designer sees on their page.
 * 2. **The color is only cleared after the import.** Everything the plugin writes
 *    happens within one synchronous run. If Figma clears something afterwards, then
 *    every check running in that same run reads back the correct value.
 *
 * Hence two measurements: one directly after the import, one after a tick. And each
 * measurement in two places: on the variant and on every placed instance of it.
 *
 * The TEXT layer is included because it hangs on the same variable as the icons.
 * If the icon loses its color and the text does not, it is something about the nested
 * instance and not about the binding in general.
 *
 * Lives with the smoke test and not in the plugin: in Figma it was only
 * used to find #388, and since the fix it is the check in the smoke
 * test that looks at a placed instance. The layers come from
 * `colorChecks` in the result of `importComponentSet`.
 */

import { nodeAt, paintedNode } from '../src/nodes.js';

/** How long to wait before measuring a second time. */
const SETTLE_MS = 400;

/** How many variants are logged line by line. */
const SAMPLE_VARIANTS = 3;

/**
 * `collection|name` per variable id.
 *
 * A read binding yields an id, and in a log that says nothing. The import's index
 * goes the other way, so it is inverted here.
 */
function namesById(variables) {
  const byId = new Map();
  for (const [name, variable] of variables.byName) byId.set(variable.id, name);
  return byId;
}

/** `dsn/Components|link/color` becomes `Components|link/color`. */
function short(name) {
  return name ? name.replace(/^dsn\//, '') : name;
}

/** The name behind a read binding, or whatever was there instead. */
function nameOf(id, byId) {
  if (!id) return 'geen binding';
  return short(byId.get(id) ?? `onbekende variable ${id}`);
}

/**
 * The path of child indexes from `root` to `node`.
 *
 * By index and not by name: a placed instance mirrors the layers of its
 * component in order, and layer names are not unique. The two icons in
 * the same variant are both named after their glyph.
 */
function pathTo(root, node) {
  const path = [];
  let current = node;

  while (current && current !== root) {
    const parent = current.parent;
    if (!parent) return null;
    const index = parent.children.indexOf(current);
    if (index === -1) return null;
    path.unshift(index);
    current = parent;
  }

  return current === root ? path : null;
}

/** The variable id bound to the first fill of this layer. */
function boundColorOf(node) {
  const paint = node?.fills?.[0];
  return paint?.boundVariables?.color?.id ?? null;
}

/**
 * The placed instances of a variant.
 *
 * Which API yields them differs per version, and neither exists in the
 * mock. Without instances the measurement stays usable; it then just reports
 * nothing about the side that matters most.
 */
async function placedInstancesOf(variant) {
  try {
    if (typeof variant.getInstancesAsync === 'function') {
      return (await variant.getInstancesAsync()) ?? [];
    }
    if (Array.isArray(variant.instances)) return variant.instances;
  } catch {
    // Without loadAllPagesAsync Figma refuses this; then there is nothing to measure.
  }
  return [];
}

/** The layers the import should have bound to a color variable. */
function buildProbes(colorChecks) {
  const probes = [];

  for (const check of colorChecks ?? []) {
    if (!check.variant) continue;

    const painted = paintedNode(check.node);
    const path = painted ? pathTo(check.variant, painted) : null;

    probes.push({
      variant: check.variant,
      slot: check.spec.componentSlot ?? check.spec.type.toLowerCase(),
      name: check.spec.name ?? check.spec.type,
      type: check.spec.type,
      wanted: `${check.spec.boundVariables.fills.collection}|${check.spec.boundVariables.fills.name}`,
      path,
    });
  }

  return probes;
}

/** Reads back every probe, on the variant and on every instance of it. */
async function measure(probes, byId) {
  const instancesPerVariant = new Map();
  const rows = [];

  for (const probe of probes) {
    if (!probe.path) {
      rows.push({ probe, onVariant: null, onInstances: [] });
      continue;
    }

    if (!instancesPerVariant.has(probe.variant)) {
      instancesPerVariant.set(
        probe.variant,
        await placedInstancesOf(probe.variant)
      );
    }

    rows.push({
      probe,
      onVariant: nameOf(boundColorOf(nodeAt(probe.variant, probe.path)), byId),
      onInstances: instancesPerVariant
        .get(probe.variant)
        .map((instance) =>
          nameOf(boundColorOf(nodeAt(instance, probe.path)), byId)
        ),
    });
  }

  return { rows, instances: instancesPerVariant };
}

/** Counts how many layers carry what the spec wanted, per place and per layer type. */
function tally(rows) {
  const counts = {
    variantOk: 0,
    variantWrong: 0,
    instanceOk: 0,
    instanceWrong: 0,
    iconInstanceWrong: 0,
    textInstanceWrong: 0,
    unmeasured: 0,
  };

  for (const { probe, onVariant, onInstances } of rows) {
    if (!probe.path) {
      counts.unmeasured += 1;
      continue;
    }

    const wanted = short(probe.wanted);
    if (onVariant === wanted) counts.variantOk += 1;
    else counts.variantWrong += 1;

    for (const actual of onInstances) {
      if (actual === wanted) {
        counts.instanceOk += 1;
        continue;
      }
      counts.instanceWrong += 1;
      if (probe.type === 'TEXT') counts.textInstanceWrong += 1;
      else counts.iconInstanceWrong += 1;
    }
  }

  return counts;
}

/**
 * Line by line, so the measurement can be read through and not just counted.
 *
 * Variants with a placed instance go first. Without that priority a
 * sample of the first three variants leaves out exactly the side that
 * matters: with nine variants and one instance the chance is small that it is
 * among them, and then it says "no instance" three times and nothing else.
 */
function sampleLines(allRows, log) {
  const seen = new Set();
  const rows = [
    ...allRows.filter((row) => row.onInstances.length),
    ...allRows.filter((row) => !row.onInstances.length),
  ];

  for (const { probe, onVariant, onInstances } of rows) {
    if (!probe.path) {
      log.warn(
        `    ${probe.name}: geen laag met een vulling gevonden; niet gemeten`
      );
      continue;
    }

    if (!seen.has(probe.variant) && seen.size >= SAMPLE_VARIANTS) continue;
    if (!seen.has(probe.variant)) {
      seen.add(probe.variant);
      log.info(`  ${probe.variant.name}`);
    }

    const wanted = short(probe.wanted);
    const variantCell = onVariant === wanted ? 'zoals gevraagd' : onVariant;
    const instanceCell = onInstances.length
      ? onInstances
          .map((actual) => (actual === wanted ? 'zoals gevraagd' : actual))
          .join(' / ')
      : 'geen instance';

    log.info(
      `    ${probe.slot} (${probe.name}) wil ${wanted} | variant: ${variantCell} | instance: ${instanceCell}`
    );
  }
}

/**
 * Measures the colors, waits a tick, and measures them again.
 *
 * @param {object} input `{ colorChecks, variables }`: the `colorChecks` from the
 *   result of `importComponentSet`, and the index from `loadVariableIndex`
 * @param {object} log collector with .info/.warn/.error
 * @param {string} name the name of the component set, for the heading in the log
 */
export async function diagnoseColors({ colorChecks, variables }, log, name) {
  const byId = namesById(variables);
  const probes = buildProbes(colorChecks);

  if (!probes.length) {
    log.warn(`DIAGNOSE ${name}: geen gebonden kleurlagen om te meten`);
    return null;
  }

  const first = await measure(probes, byId);
  const placed = [...first.instances.values()].reduce(
    (total, list) => total + list.length,
    0
  );
  const variants = new Set(probes.map((probe) => probe.variant)).size;

  log.info(
    `DIAGNOSE ${name}: ${probes.length} gebonden kleurlagen in ${variants} varianten, ${placed} geplaatste instances gevonden`
  );

  if (!placed) {
    log.warn(
      '  Er staat geen geplaatste instance van deze varianten in het bestand. Sleep een variant naar een gewone pagina en importeer nog een keer; zonder instance is de belangrijkste helft van deze meting leeg.'
    );
  }

  const before = tally(first.rows);
  log.info(
    `  direct na de import | variant: ${before.variantOk} zoals gevraagd, ${before.variantWrong} niet | instance: ${before.instanceOk} zoals gevraagd, ${before.instanceWrong} niet`
  );
  if (before.instanceWrong) {
    log.info(
      `    van de afwijkende lagen op een instance zijn er ${before.iconInstanceWrong} icoon en ${before.textInstanceWrong} tekst`
    );
  }

  sampleLines(first.rows, log);

  // The second measurement. Everything the plugin writes happens in one synchronous
  // run; if Figma clears something afterwards, it shows here and nowhere
  // else.
  await new Promise((resolve) => setTimeout(resolve, SETTLE_MS));
  const second = await measure(probes, byId);
  const after = tally(second.rows);

  const changed = second.rows.filter((row, index) => {
    const was = first.rows[index];
    return (
      row.onVariant !== was.onVariant ||
      row.onInstances.join(' ') !== was.onInstances.join(' ')
    );
  }).length;

  log.info(
    `  na ${SETTLE_MS}ms opnieuw gemeten | variant: ${after.variantOk} zoals gevraagd, ${after.variantWrong} niet | instance: ${after.instanceOk} zoals gevraagd, ${after.instanceWrong} niet`
  );
  log.info(
    changed
      ? `  ${changed} van de ${probes.length} lagen zijn tussen de twee metingen veranderd: Figma ruimt de kleur na de import nog op`
      : '  geen enkele laag is tussen de twee metingen veranderd: wat de plugin achterlaat blijft staan'
  );

  return { probes: probes.length, placed, before, after, changed };
}
