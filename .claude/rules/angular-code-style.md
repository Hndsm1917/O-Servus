---
description: Angular and TypeScript code style for O-Servus
paths: ["apps/web/src/**/*.ts", "apps/web/src/**/*.html", "apps/admin/src/**/*.ts", "apps/admin/src/**/*.html"]
trigger: always_on
---

# Angular and TypeScript rules

## Components

- Standalone only, no `NgModules`. `standalone: true` is the default and is not written.
- `changeDetection: ChangeDetectionStrategy.OnPush` everywhere, the root `App` included.
- `selector` with the prefix `app-`, `templateUrl` and `styleUrl`; nothing inline.
- The class name has no `Component` suffix.

## Signals and state

- Local state is `signal()`, `computed()` and `effect()`. For RxJS there are `toObservable()` and `toSignal()`.
- No `BehaviorSubject`, in components or services. No `ChangeDetectorRef.detectChanges()`.
- `localStorage` only through `persistedSignal`, `readStorage` and `writeStorage` from `core/storage`. Data that exists nowhere else is `shared: true` and changes through `update`, otherwise a second tab overwrites it.

## Types

- `any` is forbidden. Use `unknown` and narrow it with a type guard.
- Public methods of services declare their return type.
- `interface` for object shapes, `type` for unions and aliases, `import type` for what is needed only at compile time.

## Imports

- Order: Angular, RxJS, third party, `@o-servus/*`, relative.
- Inside an app imports are relative (`./`, `../`).

## Forbidden

- `document.querySelector` and direct DOM changes: use template refs.
- `eval()` and `Function()`.
- Logging user data or tokens.
- A new npm package that was not agreed in `progress.md`.
