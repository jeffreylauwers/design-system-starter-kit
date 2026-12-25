/**
 * Markup of components that occur as an instance inside another matrix.
 *
 * An instance needs exactly the layers of its own set, also the ones that are
 * off there. A Link in a TableOfContents therefore carries the two icons of the
 * Link set. The class of the element makes the generator recognise it; see
 * "Geneste componenten worden instances" in the README.
 */

import { icon } from './icons.js';
import { levelIndent } from './level-indent.js';

/** Takes up no space in the browser, and is a layer that is off in Figma. */
const HIDDEN = 'style="position: absolute; clip-path: inset(50%);"';

/**
 * An icon that is a layer in the target set but is not shown here.
 */
export const hiddenIcon = (name, slot) =>
  icon(name, { slot }).replace('<svg ', `<svg ${HIDDEN} `);

/**
 * A Link of the default size without icons.
 *
 * In code a Link without `size` inherits its typography. Here it has the default
 * size, which measures the same, so the instance stays on the tokens of its own set.
 */
export const linkInstance = (label) =>
  `<a href="#" class="dsn-link dsn-link--size-default" data-figma-variant="size=default,state=default,disabled=false">
    ${hiddenIcon('chevron-left', 'icon-start')}
    <span data-figma-slot="label">${label}</span>
    ${hiddenIcon('chevron-right', 'icon-end')}
  </a>`;

/**
 * A MenuLink without an expand button.
 *
 * @param {object} item
 * @param {string} item.label
 * @param {boolean} [item.current]
 * @param {number} [item.level]
 * @param {string} [item.iconStart] name of the icon at the start; without it
 *   that layer is off, as in the set
 */
export function menuLinkInstance({
  label,
  current = false,
  level = 1,
  iconStart,
}) {
  const indent = levelIndent(level);
  const variant = `level=${level},state=${current ? 'current' : 'default'},expand=no-expand,interaction=default,expanded=false`;

  return `<li class="dsn-menu-link${level > 1 ? ` dsn-menu-link--level-${level}` : ''}" data-figma-variant="${variant}"${iconStart ? ' data-figma-properties="showIconStart=true"' : ''}${indent.item}>
    <a class="dsn-menu-link__link" href="#"${indent.link}${current ? ' aria-current="page"' : ''}>
      ${iconStart ? icon(iconStart, { slot: 'icon-start' }) : hiddenIcon('settings', 'icon-start')}
      <span class="dsn-menu-link__label">${label}</span>
      <span class="dsn-number-badge dsn-number-badge--negative" aria-hidden="true" data-figma-slot="number-badge" ${HIDDEN}><span data-figma-slot="label">5</span></span>
      ${hiddenIcon('chevron-right', 'icon-end')}
    </a>
  </li>`;
}
