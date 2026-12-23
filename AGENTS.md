# O-Servus — Agent Constitution

**Проект:** O-Servus — мультикластерная ИИ-платформа изучения немецкого языка и адаптации персонала (B2C + B2B). Полное ТЗ см. в [`docs/prd.md`](./docs/prd.md), индекс базы знаний — в [`docs/index.md`](./docs/index.md).
**Стек:** Angular 22 · TypeScript 6 · SCSS/BEM · pnpm workspaces · Vitest · ESLint · Stylelint.
**Статус:** MVP на статике (JSON файлы + localStorage). Подготовка структуры монорепозитория под бэкенд API (`apps/api`).

---

## Команды проекта

```bash
pnpm start          # dev-сервер → http://localhost:4200
pnpm build          # production build → dist/
pnpm test           # Vitest unit tests
pnpm lint           # ESLint (TypeScript + Angular)
pnpm lint:styles    # Stylelint (SCSS/BEM)
pnpm sync:words     # синк слов из Notion (требует .env с токенами)
```

> Перед работой всегда запускай `pnpm lint && pnpm lint:styles && pnpm test`.
> Коммит только при зелёных всех трёх командах.

---

## Архитектура проекта (Монорепозиторий pnpm workspaces)

```
apps/
├── web/                # Фронтенд (Angular 22)
│   ├── src/app/
│   │   ├── core/       # i18n, layout, resizer, theme
│   │   └── features/   # landing, learning (words, lexicon, units, roadmap), style-guide
│   └── public/data/    # words.json, units.json, lexicon.json, exercises/
└── api/                # Будущий бэкенд (Hono / Fastify / NestJS)

packages/
└── shared/             # @o-servus/shared — общие TypeScript-модели (Word, Unit, Exercise, Lexeme)
```

### Ключевые соглашения

- **Стиль:** SCSS + BEM (`block__element--modifier`). Stylelint обязателен.
- **Компоненты:** standalone Angular components. Шаблон `.html`, стили `.scss`, логика `.ts`, тесты `.spec.ts`.
- **Сигналы:** предпочитаем Angular Signals вместо `BehaviorSubject` для локального состояния.
- **Прогресс:** localStorage. Ключ `o-servus-*`. Схема проектируется с прицелом на переезд на API.
- **i18n:** немецкий контент всегда `lang="de"` в шаблоне.
- **Notion:** только офлайн-синк через `scripts/sync-notion-*.mjs` → `public/data/*.json`. Из браузера к Notion не обращаемся.

---

## Роли агентов

| Роль | Ответственность | Пишет в |
|---|---|---|
| **Orchestrator** | Читает `progress.md`, делегирует задачи, обновляет прогресс | `progress.md` |
| **Researcher** | Анализирует код, документацию, собирает контекст | `drafts/.local/research/` (не в git) |
| **Developer** | Реализует фичи, пишет тесты, рефакторит | `src/` |
| **Reviewer** | Проверяет код, тесты, стили — не свою работу | `drafts/checks.md` |
| **Generator** | Генерирует упражнения/контент через AI-скрипты | `public/data/exercises/` |

### Правила разделения обязанностей

- Developer **не** проверяет собственный код — это делает Reviewer.
- Generator **не** коммитит без прохода через валидатор.
- Все агенты **читают** `progress.md` при старте и **обновляют** при завершении шага.
- Агенты **не пишут** в `src/` без обновления `progress.md`.

---

## Текущее состояние (обновляй в progress.md)

Смотри актуальное состояние в [`progress.md`](./progress.md).

---

## Критерии для бэкенда (этап 2)

Бэкенд нужен только когда наступит **хотя бы одно**:
1. Авторизация + прогресс на нескольких устройствах
2. AI-проверка свободных ответов в рантайме (Anthropic ключ нельзя в браузер)
3. Аудио-упражнения Hören
4. Живые данные из Notion без пересборки

До тех пор — статика + localStorage.
