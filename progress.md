# O-Servus — Workflow Progress

**Последнее обновление:** 2026-11-22  
**Обновил:** Antigravity (инициализация системы)  
**Текущая фаза:** 🟡 Phase 1 — Упражнения по юнитам

---

## 📊 Общий статус

| Компонент | Статус | Заметки |
|---|---|---|
| Тренажёр слов (WordsTrainer) | ✅ Готово | Работает, есть тесты |
| Лексикон | ✅ Готово | UI реализован |
| Лендинг | ✅ Готово | — |
| Роадмап | ✅ Готово | — |
| **Раннеры упражнений** | 🔴 Не начато | Следующий приоритет |
| Страница юнита `/learning/units/:day` | 🔴 Не начато | Зависит от раннеров |
| Генерация exercises JSON | 🔴 Не начато | Нужен скрипт |
| Синк юнитов из Notion | 🔴 Не начато | Нет `units.json` с реальными данными |
| Бэкенд (NestJS + Postgres) | ⏳ Этап 2 | Критерии — см. AGENTS.md |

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

### ⏳ Phase 2: Бэкенд (когда сработает критерий)

Не начинать до наступления одного из критериев (см. AGENTS.md).

- [ ] pnpm workspaces: `apps/web` + `apps/api` + `packages/shared`
- [ ] NestJS + Kysely + Docker Postgres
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
