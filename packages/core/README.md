# @dsn-starter-kit/core

Basisutilities en globale stijlen voor het design system: een CSS-reset, utility-classes en gedeelde JavaScript-helpers.

## Kenmerken

- CSS-reset (normalize + eigen standaardinstellingen)
- Utility-classes in CSS
- `classNames()`: stelt classnamen op basis van voorwaarden samen
- `bem()` / `bemModifiers()`: helpers voor BEM-classnamen

## Installatie

```bash
pnpm add @dsn-starter-kit/core @dsn-starter-kit/design-tokens
```

## Gebruik

### CSS

```css
/* Import the design tokens first: the reset and utilities read them */
@import '@dsn-starter-kit/design-tokens/css';
@import '@dsn-starter-kit/core/css';
```

### JavaScript / TypeScript

```ts
import { classNames, bem, bemModifiers } from '@dsn-starter-kit/core';

// Conditional class names
classNames('btn', isActive && 'btn--active', className);
// => 'btn btn--active custom-class'

// BEM block + element
bem('card', 'header');
// => 'card__header'

// BEM with modifiers
bemModifiers('card', { active: true, size: 'lg' });
// => 'card card--active card--size-lg'
```

## Exports

| Export                          | Beschrijving                                      |
| ------------------------------- | ------------------------------------------------- |
| `classNames(...args)`           | Voegt de argumenten die truthy zijn samen         |
| `bem(block, element?)`          | Geeft de string block of block\_\_element terug   |
| `bemModifiers(base, modifiers)` | Geeft de basisclass terug met de modifier-classes |

## Bouwen

```bash
pnpm --filter @dsn-starter-kit/core build
```

## Licentie

MIT
