# O-Servus: instructions for Claude Code

@AGENTS.md

The imported file holds the commands, the layout, the roles and the workflow. This one adds the code style with examples from the project. The complete rules are in [`.claude/rules/`](./.claude/rules).

## Components

```typescript
@Component({
  selector: 'app-words-trainer',                    // prefix app-
  imports: [],
  templateUrl: './words-trainer.html',              // never inline
  styleUrl: './words-trainer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush   // always
})
export class WordsTrainer {}                        // no "Component" suffix
```

Components are standalone, which is the default in Angular 22, so `standalone: true` is not written. File names are `kebab-case.ts`, class names `PascalCase`.

## Signals and state

Local state is signals, never `BehaviorSubject` or `ChangeDetectorRef`.

```typescript
private readonly selectedMode = signal<TrainerMode>('translation');
protected readonly mode = computed(() => this.fixedMode() ?? this.selectedMode());

// effect + untracked, so that no unwanted dependency appears:
effect(() => {
  this.wordPool();
  this.mode();
  untracked(() => this.pickNext());
});
```

Visibility: `private` for internals, `protected` for the template, `readonly` for signals and injected services.

## Dependency injection

`apps/web` and `apps/admin` use `inject()` only. `apps/api` uses constructor injection with `private readonly`, as Nest does.

```typescript
private readonly progress = inject(WordsProgressService);
protected readonly locale = inject(LocaleService);
```

Services are `providedIn: 'root'`; there are no module providers.

## Templates

New control flow only (`@if`, `@for`, `@switch`).

```html
@if (currentWord(); as word) {
  <p class="trainer__term" lang="de">{{ word.term }}</p>
} @else {
  <p class="trainer__empty">{{ locale.t().wordsTrainer.allDone }}</p>
}
```

- German text carries `lang="de"`. Course text (translations, theory, instructions, roadmap) carries the directive `appContentLang`, because its language differs from the language of the menus.
- Live regions use `aria-live="polite"`.

## Routing

Lazy loading only, with `loadChildren` or `loadComponent`. Every new page gets a `title` with a key from `core/layout/page-title.strategy.ts` (a name in both languages) and a `<main id="main-content" tabindex="-1">` in its layout: focus moves there after navigation.

## Content

- A service that reads course content goes through `core/api/content-source` and never calls `HttpClient` itself, otherwise it loses the fallback to the static files. `UnitsService` is the pattern.
- The course can be empty. A page without content shows `app-course-empty`.

## Storage in the browser

```typescript
readonly completed = persistedSignal<ReadonlySet<string>>('o-servus-exercise-progress-en', {
  fallback: new Set<string>(),
  ...storageCodecs.stringSet
});
```

- `persistedSignal` from `core/storage` is the only way to `localStorage`. It reads once, writes synchronously and handles its own errors, so services have no `try/catch` around it.
- Keys are `o-servus-<feature>-<detail>`.
- A new key also goes into `features/legal/privacy.ts`, otherwise `pnpm test:scripts` fails.

## Types

- `interface` for object shapes, `type` for unions (`Exercise` is a discriminated union).
- `any` is forbidden, `$any()` in a template is a last resort.
- `import type` for everything needed only at compile time.

## Styles

- Two surfaces set the look: `data-surface="landing"` and `data-surface="learning"`. See [`docs/design-system.md`](./docs/design-system.md) and the page `/style-guide`.
- Values come from the tokens in `packages/styles/_tokens.scss`: `--space-*`, `--fs-*`, `--radius-*` and colour roles such as `--fill-accent`, `--text-success`, `--color-text-secondary`. Raw colours are not used in components.
- BEM through nesting (`&__element`, `&--modifier`), sizes in `em`.

```scss
.trainer {
  &__term { font-size: var(--fs-h3); }
  &--done { border-color: var(--border-success); }
}
```

## Interface texts

Every string of the site goes through `LocaleService` (`{{ locale.t().wordsTrainer.modeTranslation }}`), with keys in `core/i18n/translations/en.ts` and `de.ts`. The admin has one language, English: `apps/admin/src/app/core/texts.ts`.

## Accessibility

The level is WCAG 2.2 AA. The spec of a page or a runner calls `axeViolations(host)` from `src/testing/axe.ts`.

## Forbidden

- `NgModules`, `BehaviorSubject`, `ChangeDetectorRef.detectChanges()`
- `any`
- `document.querySelector`: use template refs
- `!important`, except in the reduced-motion reset
- hard-coded strings in templates
- secrets in code or logs, `ANTHROPIC_API_KEY` and `DATABASE_URL` included
