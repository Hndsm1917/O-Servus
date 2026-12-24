# O-Servus — Project Instructions

Мультикластерная ИИ-платформа изучения немецкого языка и адаптации персонала (B2C + B2B). Полное концептуальное ТЗ: [`docs/prd.md`](./docs/prd.md), индекс документов: [`docs/index.md`](./docs/index.md).
Стек: **Angular 22 · TypeScript 6 · SCSS/BEM · pnpm workspaces · Vitest**.
Фронтенд по умолчанию работает на статике: `apps/web/public/data/*.json` + `localStorage`. Бэкенд `apps/api` (NestJS 12 + Kysely + PostgreSQL) существует, пока это API контента (лексикон, юниты, упражнения); авторизации и серверного прогресса нет, API нигде не развёрнут, демо на GitHub Pages остаётся статическим.

---

## Команды

```bash
pnpm start          # dev → http://localhost:4200
pnpm start:admin    # админка → http://localhost:4300 вместе с API (нужна БД)
pnpm build          # production → dist/
pnpm build:admin    # production-сборка админки
pnpm test           # Vitest
pnpm lint           # ESLint (TS + Angular templates)
pnpm lint:styles    # Stylelint (SCSS/BEM)
pnpm gen:exercises -- --day N [--dry-run]   # Claude → exercises/day-N.json
pnpm typecheck      # tsc для app (вместе со spec) и shared; шаблоны дополнительно проверяет `ng build`
pnpm test:scripts   # node:test для scripts/
pnpm content:export # выпуск из админки (БД) → lexicon.json, units.json
pnpm validate:data  # целостность units / exercises / lexicon (roadmap.json не проверяется)
pnpm check:contrast # WCAG AA для всех пар токенов: поверхности × темы × контраст (входит в test:scripts)
```

**Перед коммитом:** `pnpm lint && pnpm lint:styles && pnpm typecheck && pnpm test` — все зелёные (CI дополнительно гоняет `validate:data`, `test:scripts` и `build`).

---

## Архитектура (pnpm workspaces)

```
apps/
├── web/                 # Фронтенд (@o-servus/web)
│   ├── src/app/
│   │   ├── core/        # i18n (LocaleService), layout (DevNav), resizer, storage (persistedSignal), theme
│   │   └── features/    # landing, learning (words, lexicon, units, roadmap), legal, style-guide
│   └── public/data/     # lexicon.json, units.json, roadmap.json, exercises/
├── admin/               # Админка контента (@o-servus/admin): слова, публикация
└── api/                 # Бэкенд (@o-servus/api): NestJS, Kysely, PostgreSQL
    ├── src/             # config, database (миграции), seed, health, lexicon, units, common
    └── test/            # e2e (нужна БД)

packages/
├── shared/              # Общие модели (@o-servus/shared): Word, Unit, Exercise, Lexeme
└── styles/              # Дизайн-система (@o-servus/styles): токены, поверхности, компоненты, шрифты
```

---

## Компоненты

Все компоненты **standalone** без NgModules.

```typescript
@Component({
  selector: 'app-words-trainer',   // префикс app-
  templateUrl: './words-trainer.html',
  styleUrl: './words-trainer.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,  // всегда OnPush
  standalone: true,                // можно не писать в Angular 22, но явно лучше
  imports: [],
})
export class WordsTrainer { ... }  // имя класса без суффикса Component
```

Имена файлов: `kebab-case.ts`. Имена классов: `PascalCase` (без суффикса `Component`).
Шаблон в отдельном `.html`, стили в `.scss` — не инлайн.

---

## Сигналы и состояние

Весь локальный стейт — через Angular Signals. Не `BehaviorSubject`, не `ChangeDetectorRef`.

```typescript
// Паттерн из реального кода проекта:
private readonly selectedMode = signal<TrainerMode>('translation');
protected readonly mode = computed(() => this.fixedMode() ?? this.selectedMode());
protected readonly currentWord = signal<Word | null>(null);

// effect + untracked — чтобы не создавать нежелательные зависимости:
effect(() => {
  this.wordPool();
  this.mode();
  untracked(() => this.pickNext());
});
```

Правила видимости: `private` → внутренняя логика; `protected` → шаблон; `readonly` — на инжектируемых сервисах и signals.

---

## Инъекция зависимостей

В Angular-коде (`apps/web`, `apps/admin`) только `inject()`. Никогда не используй конструктор для DI.
Исключение — `apps/api`: в NestJS DI идёт через конструктор с `private readonly` (см. [`.claude/rules/backend.md`](./.claude/rules/backend.md)).

```typescript
// ✅
private readonly progress = inject(WordsProgressService);
protected readonly locale = inject(LocaleService);

// ❌ устарело
constructor(private progress: WordsProgressService) {}
```

---

## Шаблоны

Используй новый Angular control flow (`@if`, `@for`, `@switch`), не `*ngIf`/`*ngFor`.

```html
@if (currentWord(); as word) {
  <p class="trainer__term" lang="de">{{ word.term }}</p>
} @else {
  <p class="trainer__empty">{{ locale.t().wordsTrainer.allDone }}</p>
}

@for (gender of genders; track gender) {
  <button type="button" (click)="guessGender(gender)">{{ gender }}</button>
}

@switch (mode()) {
  @case ('gender') { ... }
  @default { ... }
}
```

Немецкий текст всегда с `lang="de"`. Тексты курса (переводы, теория, инструкции, роадмап) — с директивой `appContentLang`: их язык не совпадает с языком меню. Живые регионы — `aria-live="polite"`.

---

## Роутинг

Только lazy loading через `loadChildren` / `loadComponent`:

```typescript
{
  path: 'learning',
  loadChildren: () =>
    import('./features/learning/learning.routes').then((m) => m.LEARNING_ROUTES)
}
```

У каждой новой страницы: `title` с ключом из `core/layout/page-title.strategy.ts` (название на двух языках) и `<main id="main-content" tabindex="-1">` в её каркасе — туда переходит фокус после навигации.

---

## Сервисы

Все сервисы `providedIn: 'root'`. Нет модульных провайдеров.

```typescript
@Injectable({ providedIn: 'root' })
export class WordsProgressService { ... }
```

Паттерн localStorage — только через `persistedSignal` из `core/storage` (единственное место, где разрешён доступ к `localStorage`; пример — `WordsProgressService`):
- Ключи: `o-servus-<feature>-<detail>` (пример: `o-servus-words-known-translation`)
- Новый ключ сразу впиши в `features/legal/privacy.ts`, иначе упадёт `pnpm test:scripts`
- `persistedSignal(key, { fallback, parse, serialize })` читает значение при создании, пишет синхронно и сам ловит ошибки (`jsdom`, приватный режим, переполнение квоты)
- Вызывай в инициализаторе поля сервиса; `try/catch` вокруг `localStorage` в сервисах не пиши

---

## Типизация

```typescript
// ✅ Формы объектов — interface, union — type (паттерн Exercise из проекта):
interface TransformExercise { id: string; type: 'transform'; items: TransformItem[] }
interface GapFillExercise { id: string; type: 'gap-fill'; items: GapFillItem[] }
type Exercise = TransformExercise | GapFillExercise;

// ✅ Строгая типизация из locale.service.ts:
readonly t = computed(() => DICTIONARIES[this.locale()]);

// ❌ any запрещён везде кроме $any() в шаблоне в крайнем случае
```

`import type` — для типов, которые нужны только в compile-time (как в реальном коде: `import type { Word }`)

---

## SCSS / Design Tokens

Две поверхности: `data-surface="landing"` (яркая) и `data-surface="learning"` (спокойная), см. [`docs/design-system.md`](./docs/design-system.md) и живую страницу `/style-guide`. Поверхность задают `landing-layout` и `learning-layout`.

Все токены — CSS custom properties из `packages/styles/_tokens.scss`:

```scss
// Пространство:
var(--space-3xs)   // 0.25em
var(--space-2xs)   // 0.5em
var(--space-xs)    // 0.75em
var(--space-sm)    // 1em
var(--space-md)    // 1.5em
var(--space-lg)    // 2em

// Типографика:
var(--fs-caption)   // 0.75em
var(--fs-body)      // 1em
var(--fs-h3)        // 2em

// Цвета (семантические):
var(--color-surface)
var(--color-text-primary)
var(--color-text-secondary)   // второстепенный текст
var(--fill-accent)            // brand red #e2001a
var(--text-success) / var(--bg-success)

// Радиус:
var(--radius-sm/md/lg/pill)
```

BEM в SCSS — вложенность через `&__element` и `&--modifier`:

```scss
.trainer {
  &__card { ... }
  &__term { font-size: var(--fs-h3); }
  &--done { ... }
}
```

Единицы: `em` внутри компонентов. Размер задаёт поверхность: на лендинге текст растёт с окном (Resizer, в границах `1rem`–`1.25rem`), в обучении всегда `1rem`.

Доступность: WCAG 2.2 AA. В тесте страницы или раннера вызывай `axeViolations(host)` из `src/testing/axe.ts`.

---

## i18n

Все UI-строки через `LocaleService`:

```html
{{ locale.t().wordsTrainer.modeTranslation }}
```

Не хардкодь строки в шаблонах. Добавляй ключи в `src/app/core/i18n/translations/de.ts` и `en.ts`.
В админке язык один, английский: её тексты лежат в `apps/admin/src/app/core/texts.ts`.

---

## Данные

- Курс сейчас пуст: старый (переводы на русском) снят, новый на английском вводится через админку ([`docs/admin-design.md`](./docs/admin-design.md); запуск — `pnpm start:admin`). Пустые страницы показывают `app-course-empty`
- `lexicon.json` и `units.json` — источник слов и дней, руками не наполняем: их пишет `pnpm content:export` из текущего выпуска
- `exercises/day-N.json` — только через `pnpm gen:exercises -- --day N` (`scripts/generate-exercises.mjs`)
- `UnitsService.getUnits()` через `core/api/content-source` — паттерн для новых сервисов данных
- `wordIds` в упражнениях ссылаются на `id` из `lexicon.json` — проверять через `pnpm validate:data`

---

## Бэкенд (`apps/api`)

Подробно — [`.claude/rules/backend.md`](./.claude/rules/backend.md) и [`apps/api/README.md`](./apps/api/README.md). Главное:

- SQL только в репозиториях; контроллеры тонкие.
- Миграции Kysely только скриптами (`pnpm db:migrate`), у каждой есть рабочий `down`; при старте приложения миграции не выполняются.
- `test:e2e` откатывает все миграции, поэтому не запускается на БД без `test` в имени (или без `CI=true`).
- Env валидируется при старте (zod), секреты только из `.env`, в код и логи не попадают.

## Запрещено

- `NgModules` — проект полностью на standalone
- `any` (кроме `$any()` в шаблоне в крайних случаях)
- `ChangeDetectorRef.detectChanges()` — переходи на signals
- `BehaviorSubject` в компонентах — только `signal()`
- `document.querySelector` — используй Angular template refs
- `!important` в SCSS
- Хардкоженные строки в шаблонах — только через `locale.t()`
- `ANTHROPIC_API_KEY` в коде — только из `.env`
- Секреты и реальные пароли БД в коде и логах (`DATABASE_URL` — только из окружения)

---

## Агентный workflow

Читай `progress.md` при старте — там текущее состояние задач.
Обновляй `progress.md` при завершении каждого шага.
Детальные правила по ролям и таблица владения файлами — в `AGENTS.md`, определения агентов — в `.claude/agents/`.
