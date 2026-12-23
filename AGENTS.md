# O-Servus — Agent Constitution

**Проект:** O-Servus — мультикластерная ИИ-платформа изучения немецкого языка и адаптации персонала (B2C + B2B). Полное ТЗ см. в [`docs/prd.md`](./docs/prd.md), индекс базы знаний — в [`docs/index.md`](./docs/index.md).
**Стек:** Angular 22 · TypeScript 6 · SCSS/BEM · pnpm workspaces · Vitest · ESLint · Stylelint.
**Статус:** MVP на статике (JSON файлы + localStorage). Бэкенд API (`apps/api`) запланирован, директории пока нет.

---

## Команды проекта

```bash
pnpm start          # dev-сервер → http://localhost:4200
pnpm build          # production build → dist/
pnpm test           # Vitest unit tests
pnpm lint           # ESLint (TypeScript + Angular)
pnpm lint:styles    # Stylelint (SCSS/BEM)
pnpm sync:words     # синк слов из Notion (требует .env с токенами)
pnpm build:lexicon  # words.json + scripts/lexicon-seeds.json → lexicon.json
pnpm typecheck && pnpm validate:data && pnpm test:scripts   # типы, данные, тесты скриптов
```

> Перед работой всегда запускай `pnpm lint && pnpm lint:styles && pnpm typecheck && pnpm test`.
> Коммит только при зелёных командах.

---

## Архитектура проекта (Монорепозиторий pnpm workspaces)

```
apps/
├── web/                # Фронтенд (Angular 22)
│   ├── src/app/
│   │   ├── core/       # i18n, layout, resizer, storage, theme
│   │   └── features/   # landing, learning (words, lexicon, units, roadmap), style-guide
│   └── public/data/    # words.json, units.json, lexicon.json, exercises/
└── api/                # Будущий бэкенд (Hono / Fastify / NestJS)

packages/
└── shared/             # @o-servus/shared — общие TypeScript-модели (Word, Unit, Exercise, Lexeme)
```

### Ключевые соглашения

- **Стиль:** SCSS + BEM (`block__element--modifier`). Stylelint обязателен.
- **Компоненты:** standalone Angular components. Шаблон `.html`, стили `.scss`, логика `.ts`, тесты `.spec.ts`.
- **Сигналы:** состояние — Angular Signals; `BehaviorSubject` в проекте не используется.
- **Прогресс:** localStorage только через `persistedSignal` (`core/storage`). Ключ `o-servus-*`. Схема проектируется с прицелом на переезд на API.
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

### Агенты-исполнители (`.claude/agents/`)

Developer-роль разделена на агентов с **непересекающимися зонами записи**, поэтому они работают параллельно без конфликтов при мерже.

| Агент | Роль | Пишет только в |
|---|---|---|
| `exercise-dev` | Developer | `features/learning/units/**` (кроме `*-progress.service.ts` и его spec), i18n-ключи `exercises`, `unitPage`, `unitsPage` |
| `data-pipeline` | Developer | `scripts/**` (включая `lexicon-seeds.json`), `scripts` в корневом `package.json`, `.env.example`, `apps/web/public/data/lexicon.json` (только как вывод `pnpm build:lexicon`; записано по линии F) |
| `api-dev` | Developer | `apps/api/**`, `docker-compose.yml`, переменные API/БД в `.env.example` (только добавление), корневые скрипты `api:*` / `db:*` / `test:e2e` |
| `platform` | Developer | `.github/**`, deploy-опции в `apps/web/angular.json` |
| `quality` | Developer | `core/storage/**`, `core/theme/**`, `locale.service.ts`, все `*.service.ts` в words / lexicon / landing и `*-progress.service.ts` (вместе со spec-файлами); для замены DOM-доступа — `playlist-editor/**`, `roadmap-page/**`, `lexicon-page/**`; в Wave 3 (линия I) — `core/api/**`, environments, serve/build-конфигурации `api` в `angular.json`, `proxy.conf.json`, `units/units.service.ts`, `roadmap/roadmap.service.ts`; в Wave 2 (линия G) — стили лендинга, `styles/_tokens.scss`, `styles/_mixins.scss`, `styles/components/_card.scss`, `style-guide.scss`, `app.ts` |
| `docs-writer` | Developer (docs) | `README.md`, `docs/**`, `CLAUDE.md`, `AGENTS.md`, `.claude/rules/**`, `.claude/skills/**` |
| `reviewer` | Reviewer | только `drafts/checks.md` (и комментарии к PR) |
| `content-generator` | Generator | `apps/web/public/data/exercises/**`, только через `pnpm gen:exercises` |

Общие файлы (`progress.md`, i18n вне своих ключей, `pnpm-lock.yaml`) правит Orchestrator при мерже.

### Протокол параллельной работы

1. Orchestrator стартует от зелёного `dev` и запускает агентов фоном, каждого в своём worktree (`isolation: worktree`). В промпт передаётся строка задачи из `progress.md` и её Definition of Done.
2. Агент работает в ветке `<type>/<scope>`, делает Conventional Commits и прогоняет `pnpm lint && pnpm lint:styles && pnpm typecheck && pnpm test && pnpm build`.
3. Ветка пушится, PR открывается в `dev` (если `gh` недоступен — ревью идёт по локальной ветке, вердикт только в `drafts/checks.md`; так было в Wave 1). `reviewer` проверяет его и пишет вердикт в `drafts/checks.md` и в PR.
4. ❌ / ⚠️ — правки делает автор-агент, не reviewer. ✅ — Orchestrator мержит в оговорённом порядке и отмечает задачу в `progress.md`.

---

## Текущее состояние (обновляй в progress.md)

Смотри актуальное состояние в [`progress.md`](./progress.md). Описание процесса с примерами — [`docs/ai-workflow.md`](./docs/ai-workflow.md).

---

## Критерии для бэкенда (этап 2)

Бэкенд нужен только когда наступит **хотя бы одно**:
1. Авторизация + прогресс на нескольких устройствах
2. AI-проверка свободных ответов в рантайме (Anthropic ключ нельзя в браузер)
3. Аудио-упражнения Hören
4. Живые данные из Notion без пересборки

До тех пор — статика + localStorage.
