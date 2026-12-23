# O-Servus — Workflow Progress

**Последнее обновление:** 2026-12-23
**Обновил:** Orchestrator (Claude Code). Wave 0 завершена, состояние сверено с кодом.
**Текущая фаза:** 🟡 Phase 3: доведение MVP до витринного состояния (параллельная работа агентов)

---

## 📊 Общий статус (сверено с кодом 2026-12-23)

| Компонент | Статус | Заметки |
|---|---|---|
| Монорепо (pnpm workspaces) | ✅ | `apps/web` + `packages/shared`. Модели только в `@o-servus/shared`, у пакета свои typecheck и тесты |
| Тренажёр слов, плейлисты, деки | ✅ | `features/learning/words` |
| Лексикон, уровни CEFR | ✅ | `features/learning/lexicon` |
| Роадмап A1–C1 | ✅ | `features/learning/roadmap` |
| Раннеры упражнений (6 типов) | ✅ | `ExerciseItems` (transform / gap-fill / multiple-choice), `ExerciseSpeaking`, `ExerciseFreeProduction`, word-drill через `WordsTrainer` |
| Юниты `/learning/units`, `/learning/units/:day` | ✅ | Прогресс в localStorage (`o-servus-exercise-progress`) |
| Данные курса | 🟡 | `units.json` (15 дней), `exercises/day-1…15.json` (71 упражнение). Дни 16–28 нет |
| Лендинг | 🟡 | DE-перевод лендинга не сделан (`TODO` в `de.ts`) |
| Валидатор данных / генератор / sync юнитов | 🔴 | Задачи B1–B3 |
| Типобезопасность раннеров (`$any`) и тесты | 🔴 | A1–A2 |
| localStorage-хелпер и тесты сервисов | 🔴 | D1–D3 |
| CI и демо-деплой | 🔴 | C1–C3 |
| README (EN), `docs/ai-workflow.md` | 🔴 | E1–E3 |
| Бэкенд `apps/api` | ⏳ planned | Критерии запуска в `AGENTS.md` |

---

## 🧭 Как идёт работа

Orchestrator — основная сессия. Developer-агенты (`.claude/agents/*.md`) работают **параллельно**, каждый в своём git worktree и ветке и **только в своих файлах** (таблица владения — в `AGENTS.md`). Каждая ветка до мержа в `dev` проходит через агента `reviewer`, вердикт записывается в `drafts/checks.md`. Порядок мержа: **C → D → A → B**, затем **E**.

---

## 🗂️ Фазы

### ✅ Phase 0: Инфраструктура агентов (2026-11-22)
`AGENTS.md`, `.claude/rules/` (4 правила), `.claude/skills/` (4 навыка), `progress.md`, `drafts/checks.md`.

### ✅ Phase 1: Юниты и раннеры упражнений (до 2026-12-10)
- [x] Модель `Unit` / `Exercise` (discriminated union)
- [x] Раннеры transform / gap-fill / multiple-choice / speaking / free-production / word-drill
- [x] Страницы `/learning/units` и `/learning/units/:day`, прогресс юнита
- [x] Данные дней 1–15

### ✅ Phase 2.1: Монорепозиторий (2026-11-24)

### ✅ Wave 0: фундамент перед параллельной работой (2026-12-23, Orchestrator)
- [x] Закоммичены `pnpm-workspace.yaml`, `apps/web/package.json`, `packages/shared`: чистый клон снова устанавливается и собирается
- [x] `apps/web` переведён на `@o-servus/shared`, дубли моделей удалены; у shared есть `typecheck` и Vitest
- [x] Удалён неиспользуемый `core/notion` (Notion только через офлайн-синк в `scripts/`)
- [x] Бизнес-ресерч вынесен из репозитория (`drafts/.local/`, в `.gitignore`), `.obsidian/` больше не отслеживается
- [x] Определения агентов в `.claude/agents/`, таблица владения файлами в `AGENTS.md`

### 🟡 Wave 1: параллельные линии

#### A · `exercise-dev`, ветка `feat/exercise-runners-hardening`
- [ ] A1 Убрать `$any()` из `unit-page.html` и `exercise-items.html`: типизированные инпуты раннеров, сужение union в TS
- [ ] A2 Тесты раннеров: нормализация, `accepted[]`, multiple-choice, одно событие `completed`
- [ ] A3 Итог дня и кнопка «сбросить день» на странице юнита

#### B · `data-pipeline`, ветка `feat/content-pipeline`
- [ ] B1 `scripts/validate-data.mjs` → `pnpm validate:data`
- [ ] B2 `scripts/generate-exercises.mjs` → `pnpm gen:exercises -- --day N [--dry-run]`
- [ ] B3 `scripts/sync-notion-units.mjs` → `pnpm sync:units`

#### C · `platform`, ветка `chore/ci-and-deploy`
- [x] C1 GitHub Actions CI: lint, lint:styles, typecheck, test, build (+ validate:data и test:scripts после B1). Смержено 2026-12-23
- [x] C2 Деплой демо на GitHub Pages (SPA-fallback `404.html`), запускается только после зелёного CI. Смержено 2026-12-23
- [ ] C3 (опц., нужна новая зависимость, отложено) Playwright smoke: лендинг, `/learning/units/15`, одно упражнение

#### D · `quality`, ветка `refactor/storage-and-tests`
- [ ] D1 `core/storage`: `persistedSignal` с `try/catch`, на него переведены все сервисы с localStorage
- [ ] D2 Тесты `UnitsProgressService`, `WordsProgressService`, `WordIndexService`, `DecksService`, `LexiconService`, `UserLevelService`
- [ ] D3 Заменить `document.querySelector` (playlist-editor, roadmap-page) на template refs

### ⏳ Wave 2: ревью, мерж, документация
- [ ] R  `reviewer` проверяет каждую ветку Wave 1, записи в `drafts/checks.md`
- [ ] E1 `docs-writer`: README на английском (демо, бейдж CI, Implemented / In progress / Vision)
- [ ] E2 `docs-writer`: `docs/ai-workflow.md` со ссылками на реальные PR и ревью
- [ ] E3 `docs-writer`: сверить docs с кодом, убрать противоречия между `CLAUDE.md`, `AGENTS.md` и `.claude/rules`
- [ ] G  (опц., нужен `ANTHROPIC_API_KEY`) `content-generator`: дни 16–28
- [ ] M  Мерж `dev` → `main`, тег `v0.1.0`

### ⏳ Phase 2.2: Бэкенд API (по критериям из `AGENTS.md`)
- [ ] Выбор фреймворка (Hono / Fastify) в `apps/api/`, Postgres + Kysely / Drizzle
- [ ] Auth, перенос прогресса localStorage → API
- [ ] `POST /api/exercises/:id/check`: AI-проверка свободных ответов

---

## 🔴 Блокеры

| Блокер | Влияет на | Решение |
|---|---|---|
| Нет `ANTHROPIC_API_KEY` в CI/локально | G (генерация дней 16–28) | Генератор поддерживает `--dry-run`; реальная генерация выполняется вручную владельцем |
| Нет Notion-базы Units | B3 (реальный прогон) | Скрипт пишется по контракту из `docs/exercises-architecture.md` §4 |
| GitHub Pages включается в настройках репозитория | C2 | Владелец: Settings → Pages → Source: GitHub Actions |

---

## 📝 Рабочие файлы

| Файл | Назначение |
|---|---|
| `.claude/agents/` | Определения агентов (роли, владение, DoD) |
| `drafts/checks.md` | Лог ревью от агента `reviewer` |
| `drafts/.local/` | Локальные черновики и ресерч (не в git) |
