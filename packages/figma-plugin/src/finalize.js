/**
 * What can only happen at the end of a component import: pinning absolute layers,
 * applying effect styles, setting and checking the icon colors last, and
 * reporting the bindings.
 */

import { placeInParent } from './layout.js';
import { paintedNode } from './nodes.js';
import { recolorVectors } from './svg.js';

/**
 * Sets the constraints of absolute layers, once all sizes are fixed.
 *
 * A frame only gets its measured size after its children (`applySizing`). A
 * child that already hangs on the right edge then moves along with that resize: the button
 * of DateInput ended up outside the field that way, exactly the difference between
 * the width the frame started with and the measured width. On a second
 * import a reused layer already carries its constraints, so the position is
 * redone here too.
 */
export function pinAbsolute(context) {
  for (const { node, spec, parentSpec } of context.pinned) {
    try {
      placeInParent(node, spec, parentSpec);
      node.constraints = spec.constraints;
    } catch (error) {
      context.log.warn(
        `${spec.name ?? spec.type}: constraints niet toegestaan (${error.message})`
      );
    }
  }
}

/**
 * Sets the icon colors once more, as the very last step of the import.
 *
 * An icon is an instance of the icon component, and its color is an
 * override on the nested `Group > Shape`. Anything Figma does with that
 * instance afterwards can wipe that override: an instance swap property sets the
 * `mainComponent` of the layer, and on such a swap Figma discards the
 * overrides. The icon then falls back to the neutral color of the
 * icon component, and that is exactly what happened in Figma.
 *
 * Whoever writes last wins, so the color is written last. That also saves
 * figuring out which step in between exactly clears the override: the
 * order no longer matters after that.
 *
 * `node.children` is read again here and not reused: after a
 * swap they are different layers than during the build.
 */
export function recolorIcons(context) {
  for (const job of context.recolors) {
    recolorVectors(job.node.children ?? [], job.paints);
  }
  return context.recolors.length;
}

/**
 * Reads back whether the icons actually carry their variable.
 *
 * An icon that has lost its binding looks in Figma like an icon that
 * works fine, until someone switches to dark mode. Letting that happen silently is
 * therefore not an option; see also `reportBindings`.
 *
 * **What this check does not see.** It looks at the layer inside the variant, and that
 * was always correct for issue #388: the color was only lost on a placed
 * instance of it. A consistently green result here is therefore no proof that a
 * designer sees the right color. The smoke test measures that side, with
 * `scripts/diagnose.js`. For that reason this stays a warning and not a
 * hard error: it does not measure the place where it went wrong.
 */
export function verifyIconColors(context) {
  const lost = [];

  for (const job of context.recolors) {
    const expected = job.paints?.[0]?.boundVariables?.color?.id;
    if (!expected) continue;

    const paint = paintedNode(job.node)?.fills[0];
    if (paint?.boundVariables?.color?.id !== expected) {
      lost.push(job.name ?? 'icon');
    }
  }

  if (lost.length) {
    const unique = [...new Set(lost)];
    context.log.warn(
      `${lost.length} icoonlagen dragen hun kleur-variable niet (${unique.slice(0, 3).join(', ')}${unique.length > 3 ? ', ...' : ''}); ze volgen de theme-schakelaar niet`
    );
  }

  return lost.length;
}

/**
 * Attaches the layers with a shadow to their effect style.
 *
 * At the end and not during the build: `setEffectStyleIdAsync` is asynchronous
 * (under `documentAccess: dynamic-page` the synchronous setter no longer
 * exists), and the build is synchronous. Until this moment the measured effects are on
 * the layer, and they are equal to the style; if the style is missing, they
 * stay. Then the layer looks right but does not follow a change to the
 * style, and that is reported.
 */
export async function applyEffectStyles(context) {
  const queue = context.effectStyleQueue;
  if (!queue.length) return { applied: 0, missing: [] };

  const styles = new Map(
    (await figma.getLocalEffectStylesAsync()).map((style) => [
      style.name,
      style,
    ])
  );
  let applied = 0;
  const missing = new Set();

  for (const { node, name, spec } of queue) {
    if (!name) {
      // An override that removes the component's style. Assigning
      // again detaches and keeps the effects that are there.
      node.effects = [...node.effects];
      continue;
    }
    const style = styles.get(name);
    if (!style) {
      missing.add(name);
      continue;
    }
    try {
      await node.setEffectStyleIdAsync(style.id);
      applied += 1;
    } catch (error) {
      context.log.warn(
        `${spec.name ?? 'laag'}: effect style ${name} kon niet gelegd worden: ${error.message}`
      );
    }
  }

  for (const name of missing) {
    context.log.warn(
      `Effect style ${name} bestaat niet in dit bestand; de schaduw staat er als losse effects. Importeer variables.json opnieuw om de styles aan te maken.`
    );
  }
  return { applied, missing: [...missing] };
}

/**
 * Reports how many layers hang on a variable, and what did not succeed.
 * A missing variable is not an error but is something to see: that layer
 * keeps a fixed value and does not follow the theme switch.
 */
export function reportBindings(payload, stats, log) {
  const expected = payload.bindings?.bound;
  log.info(
    `${stats.bound} lagen aan een variable gebonden${expected !== undefined ? ` van de ${expected} verwachte` : ''}`
  );

  for (const name of stats.missing) {
    log.warn(
      `Variable ${name} bestaat niet in dit bestand; vaste waarde blijft staan`
    );
  }

  return { ...stats, missing: [...stats.missing] };
}
