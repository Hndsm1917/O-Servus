# O-Servus — Workflow Progress

**Последнее обновление:** 2026-12-01  
**Обновил:** Antigravity (отчёт по стоимости разработки, серверов и сравнению LLM: Gemini vs Claude)  
**Текущая фаза:** 🟡 Phase 2.1 — Переход на pnpm workspaces (монорепозиторий) + PRD v1.1 (B2B-first MVP)

---

## 📊 Общий статус

| Компонент | Статус | Заметки |
|---|---|---|
| **Концептуальное ТЗ (PRD v1.1)** | ✅ Обновлено | [`docs/prd.md`](./docs/prd.md) (FinOps-квоты, 0 live-голоса в Free, узкий B2B MVP, Этап 0) |
| **Финансовый аудит и оценка** | ✅ Готово | [`financial-profitability-report.md`](./drafts/research/financial-profitability-report.md), [`O-Servus-independent-assessment.md`](./drafts/research/O-Servus-independent-assessment.md) и [`development-cost-and-llm-comparison.md`](./drafts/research/development-cost-and-llm-comparison.md) |
| Карта базы знаний (MOC) | ✅ Готово | [`docs/index.md`](./docs/index.md) |
| Монорепозиторий pnpm workspaces | ✅ Готово | `apps/web` + `packages/shared` |
| Тренажёр слов (WordsTrainer) | ✅ Готово | Работает, есть тесты |
| Лексикон | ✅ Готово | UI реализован |
| Лендинг | 🟡 В работе | Нужна B2B/B2C воронка и голосовой demo-виджет |
| Роадмап | ✅ Готово | — |
| **Раннеры упражнений** | 🔴 Не начато | Следующий приоритет |
| Страница юнита `/learning/units/:day` | 🔴 Не начато | Зависит от раннеров |
| Генерация exercises JSON | 🔴 Не начато | Нужен скрипт |
| Синк юнитов из Notion | 🔴 Не начато | Нет `units.json` с реальными данными |
| Бэкенд API (`apps/api`) | ⏳ Этап 2.2 | Выбор Hono / Fastify, схема из PRD §5 |

---

## 🗂️ Фазы

### ✅ Phase 0: Инфраструктура агентов (выполнено 2026-11-22)

- [x] Создан `AGENTS.md` — конституция проекта
- [x] Созданы `.claude/rules/` — 4 правила (angular, scss, data, testing)
- [x] Созданы `.claude/skills/` — 4 навыка (new-component, generate-exercises, sync-notion, add-exercise-type)
- [x] Создан `progress.md` — этот файл
- [x] Создана структура `drafts/`

---

### 🟡 Phase 1: Раннеры упражнений (в работе)

**Цель:** Реализовать компоненты-раннеры для 5 типов упражнений + страницу юнита.

**Порядок реализации** (из `docs/exercises-architecture.md` §7):

#### 1.1 Данные юнитов
- [ ] Создать/проверить `public/data/units.json` — формат из `exercises-architecture.md`
- [ ] Создать `scripts/sync-notion-units.mjs` по образцу `sync-notion-words.mjs`

#### 1.2 Раннеры (по сложности)
- [ ] `transform` раннер — `src/app/features/learning/exercises/transform-runner/`
- [ ] `gap-fill` раннер
- [ ] `multiple-choice` раннер
- [ ] `speaking` раннер (самооценка по чек-листу + таймер)
- [ ] `free-production` раннер (самооценка + образцы)
- [ ] `ExerciseRunnerComponent` — диспетчер по `exercise.type`

#### 1.3 Страница юнита
- [ ] Роут `/learning/units` — список недель/дней
- [ ] Роут `/learning/units/:day` — страница дня (теория → упражнения)
- [ ] Прогресс юнита в localStorage (`o-servus-exercise-progress`)

#### 1.4 Генерация данных
- [ ] `scripts/generate-exercises.mjs` — генератор через Anthropic API
- [ ] Генерация `day-15.json` как эталонный пример
- [ ] Валидатор `wordIds` и схемы

---

### ✅ Phase 2.1: Монорепозиторий (pnpm workspaces) (выполнено 2026-11-24)

- [x] Создан `pnpm-workspace.yaml` (`apps/*`, `packages/*`)
- [x] Перенесено Angular-приложение в `apps/web/` (@o-servus/web)
- [x] Создан пакет `@o-servus/shared` в `packages/shared/` с общими моделями (Word, Unit, Exercise, Lexeme)
- [x] Настроен корневой `package.json` со сквозными скриптами через `--filter`
- [x] Обновлена документация и правила агентов (`AGENTS.md`, `CLAUDE.md`, `.claude/rules/`)
- [x] Проверены сборка, линтер и тесты (`pnpm lint`, `pnpm lint:styles`, `pnpm test`, `pnpm build` — всё 100% зелёное)

### ⏳ Phase 2.2: Бэкенд API (когда потребуется)

- [ ] Выбор фреймворка API (Hono / Fastify / NestJS) в `apps/api/`
- [ ] Postgres + Kysely / Drizzle в Docker
- [ ] Auth (OAuth Google или magic link)
- [ ] Перенос прогресса: localStorage → API (офлайн-кэш остаётся)
- [ ] `POST /api/exercises/:id/check` — AI-проверка через Claude

---

## 🔴 Блокеры

| Блокер | Влияет на | Решение |
|---|---|---|
| Нет скрипта `sync-notion-units.mjs` | Phase 1.1 | Создать по образцу sync-notion-words |
| Нет `generate-exercises.mjs` | Phase 1.4 | Создать, нужен ANTHROPIC_API_KEY в .env |

---

## 📝 Рабочие файлы

| Файл | Назначение |
|---|---|
| `drafts/research/` | Черновики анализа и исследований |
| `drafts/checks.md` | Лог ревью кода от Reviewer-агента |
| `drafts/exercise-spec.md` | Спецификация раннеров (если нужна детальная) |

---

## 📌 Следующее действие

**Начни с Phase 1.2** — создай раннер `transform`, это самый простой тип.

Используй skill `add-exercise-type` и `new-component`.
