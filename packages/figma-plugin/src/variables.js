/**
 * Writes dist/figma/variables.json out as Figma variable collections.
 *
 * Two passes, for the same reason as in the generator: an alias can only be applied
 * once the target exists, and a component token may refer to another
 * component token.
 *
 * The import is idempotent: existing collections, modes and variables are
 * reused and updated instead of duplicated. That is a hard requirement,
 * because otherwise bindings designers have already made get detached.
 */

import { effectFromSpec } from './bindings.js';
import { assertSchema } from './contract.js';

/**
 * Looks up an existing collection by name, or creates it.
 *
 * A collection under one of its old names (`renamedFrom`) is renamed, not
 * duplicated: the variables keep their ids, and with them every binding a
 * designer already made. Is there already one with the new name, for
 * example because a designer renamed it by hand, then that one is used and
 * the old one is left alone.
 */
async function ensureCollection(name, renamedFrom = [], log) {
  const existing = await figma.variables.getLocalVariableCollectionsAsync();
  const found = existing.find((collection) => collection.name === name);
  if (found) return found;

  const legacy = existing.find((collection) =>
    renamedFrom.includes(collection.name)
  );
  if (legacy) {
    const from = legacy.name;
    legacy.name = name;
    log.info(`collection "${from}" heet nu "${name}"`);
    return legacy;
  }

  return figma.variables.createVariableCollection(name);
}

/**
 * Renames modes with an old name to their new name (`{ old: new }`).
 *
 * Renaming keeps the modeId, and with it the mode a designer already chose on a
 * frame or page. Removing and re-adding would make that choice
 * fall back to the first mode, without anyone noticing. It also counts
 * toward the mode limit: the old mode disappears instead of staying.
 */
function renameLegacyModes(collection, renamedModes = {}, log) {
  for (const [from, to] of Object.entries(renamedModes)) {
    const legacy = collection.modes.find((mode) => mode.name === from);
    if (!legacy) continue;
    if (collection.modes.some((mode) => mode.name === to)) continue;
    collection.renameMode(legacy.modeId, to);
    log.info(`${collection.name}: mode "${from}" heet nu "${to}"`);
  }
}

/**
 * Makes sure the collection has exactly the requested modes.
 * The first mode always exists already (Figma creates it with the collection),
 * so it is renamed instead of added.
 */
function ensureModes(collection, modeNames, log) {
  const modeIds = {};

  modeNames.forEach((modeName, index) => {
    const existing = collection.modes.find((mode) => mode.name === modeName);
    if (existing) {
      modeIds[modeName] = existing.modeId;
      return;
    }

    if (index === 0) {
      collection.renameMode(collection.modes[0].modeId, modeName);
      modeIds[modeName] = collection.modes[0].modeId;
      return;
    }

    try {
      modeIds[modeName] = collection.addMode(modeName);
    } catch (error) {
      // The mode maximum depends on the Figma plan.
      log.error(
        `Mode "${modeName}" kon niet worden toegevoegd aan ${collection.name}: ${error.message}`
      );
    }
  });

  return modeIds;
}

/** Looks up an existing variable in the collection, or creates it. */
function ensureVariable(name, collection, resolvedType, index, log) {
  const existing = index.get(name);
  if (existing) {
    if (existing.resolvedType === resolvedType) return existing;
    // Changing type is not possible; the old variable then has to go.
    log.warn(
      `${name}: type wijzigt van ${existing.resolvedType} naar ${resolvedType}, variable opnieuw aangemaakt`
    );
    existing.remove();
    index.delete(name);
  }

  const created = figma.variables.createVariable(
    name,
    collection,
    resolvedType
  );
  index.set(name, created);
  return created;
}

/** A font-family variable, in whatever collection. */
function isFontFamilyVariable(spec) {
  return spec.type === 'STRING' && /(^|\/)font-family(\/|$)/.test(spec.name);
}

/**
 * Loads every family that is in a font-family variable, in all its styles.
 *
 * A font-family variable that already hangs on text layers converts those
 * layers to the new typeface right away on a new value. Figma refuses that
 * as long as the font is not loaded: `setValueForMode` then throws "unloaded font".
 * On a first import into an empty file that does not matter, on a change of
 * typeface in an existing library it does. Which styles the bound layers
 * use is not known here, so all styles of the family are included.
 */
async function loadVariableFonts(payload, log) {
  const families = new Set();
  for (const collection of payload.collections) {
    for (const spec of collection.variables) {
      if (!isFontFamilyVariable(spec) || !spec.valuesByMode) continue;
      for (const value of Object.values(spec.valuesByMode)) families.add(value);
    }
  }
  if (families.size === 0) return;

  log.progress?.('lettertypes laden');
  const available = await figma.listAvailableFontsAsync();

  for (const family of families) {
    const fonts = available
      .map((entry) => entry.fontName)
      .filter((fontName) => fontName.family === family);

    if (fonts.length === 0) {
      log.warn(
        `Lettertype "${family}" is niet beschikbaar in Figma; installeer het, anders vallen tekstlagen die eraan gebonden zijn terug op een ander font`
      );
      continue;
    }

    for (const fontName of fonts) {
      try {
        await figma.loadFontAsync(fontName);
      } catch (error) {
        log.warn(
          `Lettertype "${fontName.family} ${fontName.style}" laadt niet: ${error.message}`
        );
      }
    }
  }
}

/**
 * @param {object} payload the content of variables.json
 * @param {object} log collector with .info/.warn/.error
 */
export async function importVariables(payload, log) {
  assertSchema(payload, 'variables');

  const state = new Map();

  await loadVariableFonts(payload, log);

  // ---------------------------------------------------------------------------
  // Pass 1: collections, modes and all variables with their literal value.
  // ---------------------------------------------------------------------------
  for (const spec of payload.collections) {
    log.progress?.(
      `${spec.name}: ${spec.variables.length} variables schrijven`
    );
    const collection = await ensureCollection(spec.name, spec.renamedFrom, log);
    renameLegacyModes(collection, spec.renamedModes, log);
    const modeIds = ensureModes(collection, spec.modes, log);

    const allVariables = await figma.variables.getLocalVariablesAsync();
    const index = new Map(
      allVariables
        .filter((v) => v.variableCollectionId === collection.id)
        .map((v) => [v.name, v])
    );

    const variables = new Map();

    for (const spec2 of spec.variables) {
      const variable = ensureVariable(
        spec2.name,
        collection,
        spec2.type,
        index,
        log
      );
      variables.set(spec2.name, variable);

      if (spec2.description) variable.description = spec2.description;

      // Aliases come in pass 2; here only the fixed values.
      if (!spec2.valuesByMode) continue;

      for (const [modeName, value] of Object.entries(spec2.valuesByMode)) {
        const modeId = modeIds[modeName];
        if (!modeId) continue;
        try {
          variable.setValueForMode(modeId, value);
        } catch (error) {
          log.error(`${spec2.name} (${modeName}): ${error.message}`);
        }
      }
    }

    state.set(spec.name, { collection, modeIds, variables });
    log.info(
      `${spec.name}: ${spec.variables.length} variables, ${spec.modes.length} modes`
    );
  }

  // ---------------------------------------------------------------------------
  // Pass 2: aliases. Now all targets exist.
  // ---------------------------------------------------------------------------
  log.progress?.('aliassen leggen');
  let aliasCount = 0;
  let aliasFailed = 0;

  for (const spec of payload.collections) {
    const entry = state.get(spec.name);

    for (const spec2 of spec.variables) {
      if (!spec2.alias) continue;

      const target = state.get(spec2.alias.collection);
      const targetVariable = target && target.variables.get(spec2.alias.name);
      if (!targetVariable) {
        log.error(
          `${spec2.name}: aliasdoel ${spec2.alias.collection} / ${spec2.alias.name} niet gevonden`
        );
        aliasFailed += 1;
        continue;
      }

      const alias = figma.variables.createVariableAlias(targetVariable);
      const variable = entry.variables.get(spec2.name);

      // An alias applies to every mode of its own collection; the target resolves
      // per mode itself. That way the delegation chain stays intact in Figma.
      for (const modeId of Object.values(entry.modeIds)) {
        try {
          variable.setValueForMode(modeId, alias);
        } catch (error) {
          log.error(`${spec2.name}: alias mislukt: ${error.message}`);
          aliasFailed += 1;
        }
      }
      aliasCount += 1;
    }
  }

  log.info(
    `${aliasCount} aliassen gelegd${aliasFailed ? `, ${aliasFailed} mislukt` : ''}`
  );

  const effectStyles = await importEffectStyles(
    payload.effectStyles ?? [],
    state,
    log
  );

  return { aliasCount, aliasFailed, effectStyles };
}

/**
 * Writes the semantic shadow tokens as effect styles.
 *
 * Update by name, never discard and recreate: a layer that uses a style
 * hangs on its id. A new style with the same name is to
 * Figma a different style, and then every layer a designer already attached to it
 * keeps a detached copy of the old shadow. The same trade-off as for the
 * icons and the variants.
 *
 * The color of each layer hangs on a Semantic variable; that way a style
 * without modes of its own still follows the theme and light/dark switch.
 */
async function importEffectStyles(specs, state, log) {
  if (!specs.length) return { created: 0, updated: 0, bound: 0 };
  log.progress?.(`${specs.length} effect styles schrijven`);

  const existing = new Map(
    (await figma.getLocalEffectStylesAsync()).map((style) => [
      style.name,
      style,
    ])
  );

  let created = 0;
  let updated = 0;
  let bound = 0;
  for (const spec of specs) {
    let style = existing.get(spec.name);
    if (style) {
      updated += 1;
    } else {
      style = figma.createEffectStyle();
      style.name = spec.name;
      created += 1;
    }
    if (spec.description) style.description = spec.description;

    style.effects = spec.effects.map((effectSpec) => {
      const result = effectFromSpec(
        effectSpec,
        (reference) => {
          const variable = state
            .get(reference.collection)
            ?.variables.get(reference.name);
          if (!variable) {
            log.error(
              `${spec.name}: ${reference.collection} / ${reference.name} niet gevonden; de schaduwkleur volgt de modes niet`
            );
          }
          return variable ?? null;
        },
        (field, reference, error) =>
          log.error(
            `${spec.name}: ${field} kon niet aan ${reference.name} gebonden worden: ${error.message}`
          )
      );
      bound += result.bound;
      return result.effect;
    });
  }

  log.info(
    `${specs.length} effect styles (${created} nieuw, ${updated} bijgewerkt), ${bound} schaduwkleuren gebonden`
  );
  return { created, updated, bound };
}
