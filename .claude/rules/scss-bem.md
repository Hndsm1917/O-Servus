---
description: SCSS, BEM and design token rules for O-Servus
paths: ["apps/web/src/**/*.scss", "apps/admin/src/**/*.scss", "packages/styles/**/*.scss"]
trigger: always_on
---

# SCSS and BEM rules

## Names

- Strict BEM: `block__element--modifier`. Stylelint checks the pattern.
- The block is named after the component in kebab-case: `words-trainer`, `landing-hero`.
- No ID selectors.

## Tokens

- Colours, type and spacing come from `packages/styles/_tokens.scss`. A new token goes there and not into a component.
- Breakpoints come from mixins: `@use '@o-servus/styles/mixins' as mixins`.
- Landing and learning differ only by tokens (`packages/styles/_surfaces.scss`, attribute `data-surface`). A component has no "if this is the landing page". Roles and rules: [`docs/design-system.md`](../../docs/design-system.md).
- A new pair of text and background is a line in `PAIRS` of `scripts/check-contrast.mjs`, and `pnpm check:contrast` stays green.
- `_tokens.scss` and `_surfaces.scss` contain flat blocks only (`selector { --token: value; }`), because the contrast check parses them.

## Units

- `em` inside components. The surface sets the base size; a component does not override it.
- `px` only for borders, radii and shadows. `rem` only in global styles.

## Order in a file

1. variables of the component
2. block
3. elements
4. modifiers
5. states (`:hover`, `:focus`, `:disabled`)
6. media queries

## Forbidden

- More than three levels of nesting.
- `!important`, except in the reduced-motion reset.
- Global selectors in a component file; `::ng-deep` only for third-party markup.
- Copies of shared styles: look into `packages/styles/components/` first.
