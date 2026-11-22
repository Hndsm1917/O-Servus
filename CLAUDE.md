# O-Servus — Project Instructions

Персональное приложение для изучения немецкого языка (A1-A2, австрийский диалект).
Стек: **Angular 22 · TypeScript 6 · SCSS/BEM · pnpm · Vitest**.
MVP на статике: `public/data/*.json` + `localStorage`. Бэкенда нет.

---

## Команды

```bash
pnpm start          # dev → http://localhost:4200
pnpm build          # production → dist/
pnpm test           # Vitest
pnpm lint           # ESLint (TS + Angular templates)
pnpm lint:styles    # Stylelint (SCSS/BEM)
pnpm sync:words     # Notion → public/data/words.json (требует .env)
```

**Перед коммитом:** `pnpm lint && pnpm lint:styles && pnpm test` — все три зелёные.

---

## Архитектура

```
src/app/
├── core/
│   ├── i18n/        # LocaleService + словари de/en (locale.service.ts)
│   ├── layout/      # DevNav
│   ├── notion/      # NotionService + notion-mapper (прокси /api/notion, бэкенда нет)
│   ├── resizer/     # ResizerService — viewport → font-size в px на :root
│   └── theme/       # ThemeService — data-theme/data-contrast на <html>
└── features/
    ├── landing/
    ├── learning/
    │   ├── exercises/   # раннеры упражнений (ещё не реализованы)
    │   ├── lexicon/     # карточки лексикона
    │   ├── roadmap/
    │   └── words/       # WordsTrainer (реализован), плейлисты, прогресс
    └── style-guide/

public/data/
├── words.json       # 208 слов (Word[]) — sync из Notion
├── units.json       # юниты/дни (Unit[])
├── lexicon.json     # LexemeView[]
└── exercises/       # day-N.json (Exercise[]) — AI-генерация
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

Только `inject()`. Никогда не используй конструктор для DI.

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

Немецкий текст всегда с `lang="de"`. Живые регионы — `aria-live="polite"`.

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

---

## Сервисы

Все сервисы `providedIn: 'root'`. Нет модульных провайдеров.

```typescript
@Injectable({ providedIn: 'root' })
export class WordsProgressService { ... }
```

Паттерн localStorage (из `WordsProgressService`):
- Ключи: `o-servus-<feature>-<detail>` (пример: `o-servus-words-known-translation`)
- Всегда оборачивай в `try/catch` — `jsdom` и приватный режим могут выбросить
- Signal-обёртка над хранилищем: читаем при инициализации, пишем синхронно

---

## Типизация

```typescript
// ✅ Дискриминированный union — паттерн Exercise из проекта:
type Exercise =
  | { id: string; type: 'transform'; items: TransformItem[] }
  | { id: string; type: 'gap-fill'; items: GapFillItem[] };

// ✅ Строгая типизация из locale.service.ts:
readonly t = computed(() => DICTIONARIES[this.locale()]);

// ❌ any запрещён везде кроме $any() в шаблоне в крайнем случае
```

`import type` — для типов, которые нужны только в compile-time (как в реальном коде: `import type { Word }`)

---

## SCSS / Design Tokens

Все токены — CSS custom properties из `src/styles/_tokens.scss`:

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

Единицы: `em` внутри компонентов (Resizer масштабирует через `font-size` на `:root`).

---

## i18n

Все UI-строки через `LocaleService`:

```html
{{ locale.t().wordsTrainer.modeTranslation }}
```

Не хардкодь строки в шаблонах. Добавляй ключи в `src/app/core/i18n/translations/de.ts` и `en.ts`.

---

## Данные

- `words.json` — только через `pnpm sync:words`, не редактировать вручную
- `exercises/day-N.json` — только через `scripts/generate-exercises.mjs` (ещё нет)
- `WordsService.getWords()` → `HttpClient.get('data/words.json')` — паттерн для новых сервисов данных
- `wordIds` в упражнениях ссылаются на реальные `id` из `words.json` — проверять через валидатор

---

## Запрещено

- `NgModules` — проект полностью на standalone
- `any` (кроме `$any()` в шаблоне в крайних случаях)
- `ChangeDetectorRef.detectChanges()` — переходи на signals
- `BehaviorSubject` в компонентах — только `signal()`
- `document.querySelector` — используй Angular template refs
- `!important` в SCSS
- Хардкоженные строки в шаблонах — только через `locale.t()`
- `ANTHROPIC_API_KEY` / `NOTION_TOKEN` в коде — только из `.env`
- NotionService в рантайме — бэкенда нет, не трогать в MVP

---

## Агентный workflow

Читай `progress.md` при старте — там текущее состояние задач.
Обновляй `progress.md` при завершении каждого шага.
Детальные правила по ролям — в `AGENTS.md`.
