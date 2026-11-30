# @dsn-starter-kit/theme-engine

The calculations behind the themes: color groups in OKLCH with WCAG 2 contrast rules, generating a theme's color tokens from its `theme.config.json`, and the fonts, type scale and space scale of a theme's `base.json`.

Private package. It is not published; it is used by:

- `@dsn-starter-kit/design-tokens`: `generate:colors` writes `colors-light.json` and `colors-dark.json` of every theme that has a `theme.config.json`
- `@dsn-starter-kit/theme-configurator`: the interactive configurator, also for its zip and CSS export

## No build step

The package ships its TypeScript source (`exports` points at `src/index.ts`). Vite and Vitest read it as is, and Node runs it directly through type stripping. Two rules keep that working:

- Relative imports carry the `.ts` extension
- Only syntax that type stripping can erase: no `enum`, `namespace` or parameter properties. `erasableSyntaxOnly` in `tsconfig.json` enforces this

## Color groups

`buildColorGroup()` turns one base color into 15 tokens plus 15 inverse tokens, for light or dark mode, along three tracks:

| Track       | Tokens                                            | Rule                                                 |
| ----------- | ------------------------------------------------- | ---------------------------------------------------- |
| Backgrounds | `bg-document` … `bg-active`                       | Fixed lightness per step, barely tinted              |
| Borders     | `border-subtle` … `border-active`                 | `border-default`, `-hover`, `-active` reach 3:1      |
| Text        | `color-subtle` … `color-document`                 | Every text color reaches 4.5:1 on its own background |
| Inverse     | the same steps, dark in light mode and vice versa | Text reaches 4.5:1 on all six inverse backgrounds    |

Lightness is adjusted until a rule is met, on the value as generated and on the value rounded to the precision of the `oklch()` export. `src/palette.test.ts` checks every rule on 30 base colors, both modes and three intensities.

## Fluid scale

`fluid.ts` holds the calculation behind `fluid({min}, {max})` (DR-2026-13): `toPx`, `splitTopLevel`, `fluidClamp` and `readFluidViewport`. The `dsn/fluid` transform in design-tokens' `config.js` and the theme configurator both use it, so a preview shows exactly the clamp() the build writes.

## Fonts

`fonts.ts` lists the fonts a theme can choose from: 19 open source fonts (all SIL Open Font License 1.1), in three categories (`sans-serif`, `serif`, `monospace`). Per font: the Fontsource id (`@fontsource/{id}`), the family name, the weights it really has, whether it has italics, and the pinned version of the Fontsource package. Fira Sans and Fira Mono, Start's fonts, are in it.

- `fontFamilyValue(font)` writes the font stack for a token: `Fira Sans, sans-serif`, or `'Source Sans 3', sans-serif` for a name that is not a valid CSS identifier without quotes
- `nearestWeight(font, weight)` gives the closest weight the font has
- `fontsourceUrl(font, weight)` gives the style sheet on jsDelivr, at the pinned version

To add a font: check its license and weights on Fontsource (`https://api.fontsource.org/v1/fonts/{id}`) and pin the latest version of `@fontsource/{id}`.

## Typography and space

`typography.ts` and `space.ts` describe the fluid scale of a theme (DR-2026-13) in px, as people think of it; `base.ts` turns it into the rem values of `base.json`.

- **Type scale:** `manual` (min and max per size, `sm` to `4xl`) or `modular` (base and ratio at the smallest and at the largest viewport; md is the base, each step is the previous one times the ratio). `fontSizes(scale)` gives the px per size, rounded to what `base.json` gets. `SCALE_RATIOS` has the common ratios.
- **Line heights** per size. `BODY_FONT_SIZES` (`sm`, `md`) are running text.
- **Space:** a base unit in px, a multiplier per concept and size, and one growth factor: min is base × multiplier, max is min × growth. Sizes up to 2px do not grow. `spaceSizes(space, concept)` gives the px.
- **Viewport:** the smallest and the largest viewport of the fluid scale, whole px, min smaller than max.

`readBaseSettings(base)` reads all of it from a `base.json`. `applyBaseSettings(template, settings)` writes the given parts back, changing only `$value`: font sizes in rem, and in a manual scale max as `calc(min * factor)` where that is exact, the way Start writes it. Reading Start and writing it back gives Start's `base.json` byte for byte.

## Shape, shadow, focus and motion

`shape.ts` and `interaction.ts` describe the rest of a theme outside its color groups, in px and ms.

- **Shape:** radius `sm`, `md` and `lg` (`radiiFromBase` gives half, the base and twice; `RADIUS_PRESETS` has Hoekig 0, Subtiel 4, Zacht 8 (Start) and Rond 16), the radius token form controls point at, and the border widths thin ≤ medium ≤ thick. `square`, `round` and `none` are fixed.
- **Shadow:** intensity, distance and blur for sm, md and lg at once, plus an optional tint group. `shadowValue` keeps Start's three layers (direct, ambient, highlight) and scales offset and blur; `shadowColors` mixes the tint with transparent (`color-mix(in srgb, …)`), 12/6% in light and 60/40% with an 8% white highlight in dark at intensity 1. Intensity 0 gives transparent colors, as Wireframe has. `shadowTintColor` takes the light color-document of the tint group.
- **Focus:** background, text, outline and inverse ring per mode, style, width (at least 2px) and offset. `checkFocus` checks text 4.5:1 on the background, the outline 3:1 on the page (neutral bg-document) and the ring 3:1 on an inverse surface (neutral-inverse bg-document); `focusSurfaces` gives those surfaces from the config.
- **Motion:** durations fast, normal, slow and slower in ms, and easings default, enter, exit and move as `cubic-bezier()` (x1 and x2 from 0 to 1) or `linear`. `instant` and `linear` are fixed.
- **Pointer target:** 48px (3rem) or more.

`readThemeSettings(base, { light, dark })` reads all of it, plus typography and space, from a theme's files. `applyBaseSettings` writes the base.json part, `applyColorSettings` the shadow and focus colors of one mode. Reading Start and writing it back gives Start's files exactly.

## Token trees to CSS

`mergeTokenTrees()` merges token JSON the way Style Dictionary merges source files: a later tree wins per token. `flattenTokens()` turns the result into CSS custom properties as the build writes them with `outputReferences`: a reference stays a `var()`, a fluid token becomes a clamp(), and literal values get the build's CSS transforms: `transparent` becomes `rgba(0, 0, 0, 0)`, a hex color lowercase with six digits, a `duration` or `time` token seconds (`1500ms` becomes `1.5s`). Each token carries its `$type` as `type`. With the component tokens and a project type merged in, every theme in the repository matches `dist/css` token for token, 1487 per configuration (tested in the theme configurator); only the order differs.

## Scoped CSS

`scoped.ts` holds the rules for the files in `dist/css/scoped/` (DR-2026-18): per theme × mode and per density, the tokens that differ on that axis plus every token that refers to them, with extra rules where a declaration differs on both axes. `scopedFiles({ declarations, themes, modes, projectTypes })` returns the files without a header; `readDeclarations()` reads the `:root` block of a full configuration. The token build (`design-tokens/src/config/scoped.js`) reads `dist/css` and writes the files; the theme configurator feeds it a new theme's declarations next to the repository's themes for its CSS export. `themeModeSelector()` and `densitySelectors` are the classes both use.

## Theme config

```json
{
  "name": "Start",
  "colors": {
    "intensity": 1,
    "groups": {
      "neutral": { "base": "#595959" },
      "accent-1": { "base": "oklch(0.468 0.164 255.8)" },
      "info": { "alias": "accent-1" }
    }
  }
}
```

- `name` (optional): the display name, for instance in the Storybook theme toolbar. The token build writes it to `dist/json/themes.json`; without it the build takes the folder name
- `base`: any CSS color. The group and its inverse group are generated from it
- `alias`: the group refers to another group, token for token, including the inverse group. The target must have its own `base`
- `intensity`: scales the chroma of every group; 1 is the default curve
- `lock` (optional, with `base`): roles the base color is put on exactly, in light mode: `color-default` (4.5:1 on bg-default), `border-default` (3:1 on bg-default) and `inverse-bg-default` (inverse text 4.5:1 on all six inverse backgrounds, itself 3:1 on bg-default). Hover and active are derived from it. Dark mode derives as always. `checkLock()` gives the ratios per role, `suggestLockColor()` the nearest darker color that passes
- `curves` (optional): `lightness` (-0.1 to 0.1, only with `linkedLightness: false`), `chroma` (0.3 to 2, on top of the intensity) and `hueShift` (-60 to 60 degrees at the darkest step)
- `linkedLightness` (optional, default true): the same token has the same lightness in every group
- `typography`, `viewport`, `space`, `shape`, `shadow`, `focus`, `motion`, `pointerTarget` (optional): see above. Without them `base.json` and the color files keep their own values: Start's config has only `name` and `colors`. The theme configurator writes them, and the matching `base.json`, when they differ from Start. The token build reads `base.json`; `tests/theme-colors.test.ts` checks that the two agree

```json
{
  "typography": {
    "fonts": {
      "body": { "font": "inter", "weight": 400, "boldWeight": 600 },
      "heading": { "font": "lora", "weight": 700 },
      "monospace": { "font": "jetbrains-mono" }
    },
    "scale": {
      "type": "modular",
      "min": { "base": 16, "ratio": 1.2 },
      "max": { "base": 20, "ratio": 1.25 }
    },
    "lineHeights": {
      "sm": 1.5,
      "md": 1.5,
      "lg": 1.25,
      "xl": 1.25,
      "2xl": 1.25,
      "3xl": 1.25,
      "4xl": 1.1
    }
  },
  "viewport": { "min": 360, "max": 1440 }
}
```

A theme with its own type scale, space or viewport builds next to a theme that keeps Start's scale. Its fluid tokens then differ per theme and per density, and the theme files in `css/scoped/` get a rule per density for them (DR-2026-18, rule 4).

`validateThemeConfig()` rejects unknown top-level keys, fonts outside the list, weights a font does not have, sizes, ratios, line heights, multipliers, radii, widths, durations and shadow values outside their range, an unknown tint group, an invalid easing, and focus colors that miss their contrast. It also rejects a lock the color cannot reach, so no config produces a token with a contrast error. `src/options.test.ts` walks through base colors, curves, intensities and every possible lock to prove it.

Every swatch also carries its APCA value (`apca`, Lc) next to the WCAG 2 ratio, as extra information: `apcaContrast()` follows the APCA-W3 0.0.98G-4g constants.

```ts
import {
  validateThemeConfig,
  generateColorTokens,
  applyColorTokens,
} from '@dsn-starter-kit/theme-engine';

validateThemeConfig(config); // [] or a list of problems
const values = generateColorTokens(config, 'light');
const json = applyColorTokens(colorsLightJson, values);
```

`applyColorTokens()` only changes `$value`. Key order, `$type`, `$description` and every token outside the color groups stay as they are. It throws when the JSON and the config do not describe the same groups.
