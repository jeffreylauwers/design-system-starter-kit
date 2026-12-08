/**
 * Entry point of the plugin (runs in the Figma sandbox).
 *
 * The plugin reads nothing from disk itself: the UI lets the user pick the JSON files
 * written by the generator and sends the content here.
 * That way the plugin needs no network access and no token.
 */

import { planImports } from './contract.js';
import { importVariables } from './variables.js';
import { importComponentSet } from './components.js';
import { importIconSet } from './icons.js';

figma.showUI(__html__, { width: 420, height: 520 });

/**
 * Collects messages and sends them to the UI.
 *
 * `progress` sits next to the three levels and does not end up in the log: it
 * is the current state, not something to read back. An import of 81 variants
 * takes seconds, and without this nothing happens on screen all that time.
 */
function createLog() {
  const entries = [];
  const push = (level) => (message) => {
    entries.push({ level, message });
    figma.ui.postMessage({ type: 'log', level, message });
  };
  return {
    entries,
    info: push('info'),
    warn: push('warn'),
    error: push('error'),
    progress: (label) => figma.ui.postMessage({ type: 'progress', label }),
  };
}

async function runImport(message, log) {
  if (message.kind === 'variables') {
    const result = await importVariables(message.payload, log);
    const styles = result.effectStyles.created + result.effectStyles.updated;
    return `${result.aliasCount} aliassen gelegd${styles ? `, ${styles} effect styles` : ''}`;
  }
  if (message.kind === 'icons') {
    const result = await importIconSet(message.payload, log);
    return `${result.created} iconen toegevoegd, ${result.updated} bijgewerkt`;
  }
  const result = await importComponentSet(message.payload, log);
  return `${result.created} varianten toegevoegd, ${result.updated} bijgewerkt, ${result.bindings.bound} bindingen${result.page ? ` op ${result.page}` : ''}`;
}

async function handleImport(message) {
  const log = createLog();
  const started = Date.now();

  try {
    const summary = await runImport(message, log);

    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    const errors = log.entries.filter(
      (entry) => entry.level === 'error'
    ).length;

    figma.ui.postMessage({
      type: 'done',
      ok: errors === 0,
      summary: `${summary} in ${seconds}s${errors ? `, ${errors} fouten` : ''}`,
    });
  } catch (error) {
    log.error(error.message);
    figma.ui.postMessage({ type: 'done', ok: false, summary: error.message });
  }
}

/**
 * The imports run one by one: components bind to variables that must already
 * exist, and their icons are instances of the icon set. Without this
 * queue the imports run through each other and whether the order is right depends on the
 * file size. A second selection while the
 * first is still running joins the back of the queue.
 */
let queue = Promise.resolve();

figma.ui.onmessage = (message) => {
  if (message.type === 'import-files') {
    const { jobs, rejected } = planImports(message.files);
    for (const { name, schema } of rejected) {
      figma.ui.postMessage({
        type: 'line',
        level: 'error',
        message: `${name}: onbekend $schema "${schema ?? 'ontbreekt'}"`,
      });
    }
    for (const job of jobs) {
      queue = queue.then(() => {
        figma.ui.postMessage({ type: 'start', name: job.name });
        return handleImport(job);
      });
    }
    return queue;
  }
  if (message.type === 'close') return figma.closePlugin();
  return undefined;
};
