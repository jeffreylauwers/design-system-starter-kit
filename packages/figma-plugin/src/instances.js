/**
 * Nested components: a layer that is an instance of another set.
 *
 * The generator points them out (`type: 'INSTANCE'` in the spec, with the set, the
 * variant and what is different in this host). Here they are looked up and
 * placed. The same pattern as for the icons, but for every set in
 * the library: a Heading in a HeadingGroup then follows the Heading set,
 * instead of being a rebuilt copy that can silently deviate from it.
 */

import { applyBindings, applyEffects, paintsForVector } from './bindings.js';
import { fontFor } from './fonts.js';
import { applyPaints } from './layout.js';
import { nodeAt } from './nodes.js';
import { findPage, loadAllPages } from './pages.js';
import { recolorVectors } from './svg.js';

/** All INSTANCE specs in a tree. */
function collectInstanceSpecs(node, into = []) {
  if (node.type === 'INSTANCE') into.push(node);
  for (const child of node.children ?? []) collectInstanceSpecs(child, into);
  return into;
}

/** The sets and standalone components this import needs, by name. */
function findTarget(name, pageName) {
  const pages = figma.root.children.filter((page) => page.type === 'PAGE');
  // First the page the generator names; if the set is not there, every
  // other page. A designer may have moved a set.
  //
  // Except for a part like `__item`: that name exists on the page of every
  // list, so on another page it is a different item.
  const home = findPage(pageName, (page) =>
    page.children.some((node) => node.name === name)
  );
  const ordered = [
    ...(home ? [home] : []),
    ...(name.startsWith('_') ? [] : pages.filter((page) => page !== home)),
  ];

  for (const page of ordered) {
    for (const node of page.children) {
      if (node.name !== name) continue;
      if (node.type === 'COMPONENT_SET') {
        return new Map(
          node.children
            .filter((child) => child.type === 'COMPONENT')
            .map((child) => [child.name, child])
        );
      }
      // A matrix without axes sits as a standalone component in a canvas frame
      // with the same name; see "Een matrix zonder assen" in the README.
      if (node.type === 'FRAME') {
        const single = node.children.find(
          (child) => child.type === 'COMPONENT' && child.name === name
        );
        if (single) return new Map([[name, single]]);
      }
      if (node.type === 'COMPONENT') return new Map([[name, node]]);
    }
  }
  return null;
}

/** The fonts of the text layers in a component, to load up front. */
function textFontsOf(node, into) {
  if (
    node.type === 'TEXT' &&
    node.fontName &&
    typeof node.fontName === 'object'
  ) {
    into.set(`${node.fontName.family}|${node.fontName.style}`, node.fontName);
  }
  for (const child of node.children ?? []) textFontsOf(child, into);
  return into;
}

/**
 * Looks up every target component of this import, and refuses if one is missing.
 *
 * Refusing and not falling back to a measured layer: a set that looks fine
 * but has rebuilt its Heading is exactly the problem this
 * solves, and you cannot see that from a layer. The same as for missing
 * variables.
 *
 * The fonts of the text layers in those components are loaded here too. An
 * override on `characters` only works if the font of the layer is loaded,
 * and that font comes from the target component, not from this spec.
 *
 * @returns {Promise<Map<string, ComponentNode>>} by `set|variant`
 */
export async function resolveInstanceTargets(spec, log) {
  const required = spec.dependsOn ?? [];
  const instances = spec.components.flatMap((component) =>
    collectInstanceSpecs(component.node)
  );
  if (!required.length && !instances.length) return new Map();

  await loadAllPages();

  const sets = new Map();
  const missingSets = [];
  for (const { name, page } of required) {
    const variants = findTarget(name, page);
    if (variants) sets.set(name, variants);
    else missingSets.push({ name, page });
  }

  if (missingSets.length) {
    throw new Error(
      `${spec.name} bevat instances van ${missingSets
        .map((target) => target.name)
        .join(
          ', '
        )}, maar die staan nog niet in dit bestand. Importeer eerst ${missingSets
        .map((target) => `de JSON van ${target.page}`)
        .join(
          ' en '
        )}; anders wordt het een nagebouwde kopie die niet meebeweegt.`
    );
  }

  const resolved = new Map();
  const missingVariants = new Set();
  for (const instance of instances) {
    const component = sets.get(instance.component)?.get(instance.variant);
    if (!component) {
      missingVariants.add(`${instance.component} (${instance.variant})`);
      continue;
    }
    resolved.set(`${instance.component}|${instance.variant}`, component);
  }

  if (missingVariants.size) {
    throw new Error(
      `${spec.name} wijst naar varianten die in Figma niet bestaan: ${[...missingVariants].slice(0, 3).join(', ')}. Importeer die sets opnieuw met de huidige build.`
    );
  }

  const fonts = new Map();
  for (const component of new Set(resolved.values())) {
    textFontsOf(component, fonts);
  }
  for (const font of fonts.values()) {
    try {
      await figma.loadFontAsync(font);
    } catch {
      log.warn(
        `Font "${font.family} ${font.style}" uit een doelcomponent is niet beschikbaar; tekst-overrides op die laag kunnen mislukken`
      );
    }
  }

  return resolved;
}

/** `bindings` without `field`, or `undefined` if nothing is left. */
function withoutField(bindings, field) {
  if (!bindings) return bindings;
  const rest = { ...bindings };
  delete rest[field];
  return Object.keys(rest).length ? rest : undefined;
}

/** Fields that go on the layer as a plain assignment. */
const PLAIN_FIELDS = [
  'cornerRadius',
  'topLeftRadius',
  'topRightRadius',
  'bottomRightRadius',
  'bottomLeftRadius',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'itemSpacing',
  'opacity',
  'fontSize',
  'lineHeight',
  'textCase',
  'textDecoration',
  'textAlignHorizontal',
];

/**
 * Applies the overrides from the spec to the layers of an instance.
 *
 * The font of a text layer comes from the fonts the import loaded up front
 * (`context.fonts`); if it is not among them, the layer keeps its own.
 */
export function applyOverrides(instance, spec, context) {
  for (const override of spec.overrides ?? []) {
    const node = nodeAt(instance, override.path);
    const label = `${spec.name} > ${override.path.join(' > ') || 'root'}`;
    if (!node) {
      context.log.error(
        `${label}: deze laag bestaat niet in de instance van ${spec.component} (${spec.variant}); de override is niet gelegd`
      );
      continue;
    }

    try {
      // First the font, then the text: `characters` requires a loaded font,
      // and a different weight is a different font.
      if (node.type === 'TEXT' && override.fontFamily !== undefined) {
        node.fontName =
          context.fonts.get(
            `${override.fontFamily}|${fontFor(override).style}`
          ) ?? node.fontName;
      }
      if (node.type === 'TEXT' && override.characters !== undefined) {
        node.characters = override.characters;
      }
      for (const field of PLAIN_FIELDS) {
        if (override[field] !== undefined) node[field] = override[field];
      }
      // A different size, such as the logo in PageHeader (32px high instead
      // of 48px). First the fixed value, then the binding below; otherwise
      // the layer has the component's size as long as the binding does not
      // arrive.
      if (override.width !== undefined || override.height !== undefined) {
        node.resize(
          override.width ?? node.width,
          override.height ?? node.height
        );
      }
      if (override.letterSpacing !== undefined) {
        node.letterSpacing = { unit: 'PIXELS', value: override.letterSpacing };
      }
      // An icon: the color goes on the vectors inside, like for an icon
      // the host places itself. On the instance itself it would yield a filled
      // area behind the glyph.
      if (override.icon && override.fills !== undefined) {
        const paints = paintsForVector({ ...override, name: label }, context);
        recolorVectors(node.children ?? [], paints);
      } else {
        applyPaints(node, override);
        if (override.fills !== undefined) node.fills = override.fills;
      }

      for (const field of override.unbind ?? []) {
        if (field === 'fills' || field === 'strokes') continue;
        node.setBoundVariable(field, null);
      }
      const bound = override.icon
        ? withoutField(override.boundVariables, 'fills')
        : override.boundVariables;
      applyBindings(
        node,
        { ...override, boundVariables: bound, name: label },
        context
      );
      applyEffects(node, { ...override, name: label }, context);

      // Last: FILL needs an auto-layout parent, and that is the
      // instance (or a frame inside it), which exists now.
      if (override.layoutSizingHorizontal) {
        node.layoutSizingHorizontal = override.layoutSizingHorizontal;
      }
    } catch (error) {
      context.log.error(
        `${label}: override op de instance van ${spec.component} mislukt: ${error.message}`
      );
    }
  }
}
