/**
 * Variant matrix for Button.
 *
 * Deliberately explicit and not derived from the stories: stories are separate
 * examples, while a Figma component set needs a complete matrix
 * with axes a designer recognises. This matrix is the source for the
 * variant properties in Figma.
 */

import { icon } from '../icons.js';
import { TEKST } from '../text.js';
import { FLAG, skipFlagCombinations } from '../flags.js';
import { axisValues } from '../manifest.js';

/**
 * The two icon slots.
 *
 * `data-icon` becomes the name of the layer in Figma and points the plugin to the
 * icon component this layer becomes an instance of. `data-figma-slot` is
 * what the component properties are attached to.
 *
 * Both slots are always rendered, even though they are off by default in Figma.
 * A Figma property can only turn on or off a layer that exists; a
 * variant that does not render the slot would make the property do nothing half of the
 * time.
 */
const ICON_START = icon('chevron-left', { slot: 'icon-start' });
const ICON_END = icon('chevron-right', { slot: 'icon-end' });

/**
 * The icon of an icon-only button: a slot of its own, and not `icon-start`.
 *
 * The default value of a BOOLEAN property applies to the whole set. If
 * the icon of an icon-only button were bound to `showIconStart`, every new
 * icon-only instance would be empty, because that is off by default. This slot has no
 * boolean: the icon is always there. `settings` as the default, just like the
 * example in CLAUDE.md.
 */
const ICON = icon('settings', { slot: 'icon' });

/**
 * Icon-only only exists for the three emphases without sentiment. A
 * button with only an icon is rarely negative or positive, and this way the
 * set grows by 36 variants instead of 108.
 */
const ICON_ONLY_VARIANTS = new Set(['strong', 'default', 'subtle']);

const skipFlags = skipFlagCombinations({
  flags: ['disabled'],
  base: { state: 'default' },
});

export default {
  component: 'Button',

  /**
   * Web fonts that must be loaded before measuring. Without this
   * the browser falls back to a system font and the text widths are wrong.
   * The name must match a font that is also available in Figma.
   */
  fonts: [
    'https://fonts.googleapis.com/css2?family=Fira+Sans:wght@400;700&display=swap',
  ],

  /** CSS that must be loaded before the computed styles are right. */
  css: [
    '@dsn-starter-kit/design-tokens/dist/css/start-light-default.css',
    '@dsn-starter-kit/components-html/src/icon/icon.css',
    '@dsn-starter-kit/components-html/src/button/button.css',
  ],

  /**
   * The axes of the component set. Every combination becomes one variant.
   * `state` only contains states Figma can show as a separate variant.
   *
   * `variant` and `size` come from the manifest (`button.manifest.json`), in the
   * order of the `ButtonVariant` union in `Button.tsx` and not that of the
   * CSS: Figma shows the values in the order they come in, and that way
   * the three sentiments of the same emphasis are together. A designer
   * chooses emphasis first and then sentiment, after all. `manifest.test.ts` guards
   * that manifest, React and this matrix match.
   */
  axes: {
    variant: axisValues('Button', 'variant'),
    size: axisValues('Button', 'size'),
    state: ['default', 'hover', 'active'],
    disabled: FLAG,
    // An axis and not a BOOLEAN: icon-only has its own padding tokens
    // (`button/size/*/icon-only-padding`), and a boolean can only turn a
    // layer on or off within the same measurement. See issue #451.
    iconOnly: FLAG,
  },

  /**
   * States that arise in the browser via a pseudo-class and must therefore be
   * simulated by Playwright instead of via a class.
   */
  skipVariant: (combination) =>
    skipFlags(combination) ||
    (combination.iconOnly === 'true' &&
      !ICON_ONLY_VARIANTS.has(combination.variant)),

  pseudoStates: { hover: 'hover', active: 'active' },

  /**
   * The component properties of the set, in the order Figma shows them.
   *
   * `slot` refers to a `data-figma-slot` in the markup below. The
   * names follow the React props: `iconStart` and `iconEnd` are the icon
   * in code, so those are the instance swaps here. The boolean that turns them on and
   * off therefore gets `show` in front; two properties in Figma cannot
   * carry the same name.
   *
   * The four icon properties belong to the variants with text, `icon` to the
   * icon-only variants; that is why they are `optional`. The label also stays in
   * an icon-only button: there it is the accessible name, as a hidden
   * layer with the same TEXT property.
   *
   * Deliberately not here yet: `loading` and `fullWidth`. Those have their own tokens
   * and their own questions, see issue #323.
   */
  componentProperties: [
    { name: 'label', type: 'TEXT', slot: 'label' },
    {
      name: 'showIconStart',
      optional: true,
      type: 'BOOLEAN',
      slot: 'icon-start',
      default: false,
    },
    {
      name: 'iconStart',
      optional: true,
      type: 'INSTANCE_SWAP',
      slot: 'icon-start',
      default: 'chevron-left',
    },
    {
      name: 'showIconEnd',
      optional: true,
      type: 'BOOLEAN',
      slot: 'icon-end',
      default: false,
    },
    {
      name: 'iconEnd',
      optional: true,
      type: 'INSTANCE_SWAP',
      slot: 'icon-end',
      default: 'chevron-right',
    },
    {
      name: 'icon',
      type: 'INSTANCE_SWAP',
      slot: 'icon',
      optional: true,
      default: 'settings',
    },
  ],

  /** Builds the markup for one cell of the matrix. */
  render({ variant, size, disabled: isDisabled, iconOnly }) {
    const classes = [
      'dsn-button',
      `dsn-button--${variant}`,
      `dsn-button--size-${size}`,
      iconOnly === 'true' && 'dsn-button--icon-only',
    ]
      .filter(Boolean)
      .join(' ');
    const disabled = isDisabled === 'true' ? ' disabled' : '';
    const label = `<span class="dsn-button__label" data-figma-slot="label">${TEKST}</span>`;

    if (iconOnly === 'true') {
      return `<button type="button" class="${classes}"${disabled} data-figma-root>
        ${ICON}
        ${label}
      </button>`;
    }

    return `<button type="button" class="${classes}"${disabled} data-figma-root>
      ${ICON_START}
      ${label}
      ${ICON_END}
    </button>`;
  },
};
