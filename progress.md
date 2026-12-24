# O-Servus — Workflow Progress

**Последнее обновление:** 2026-12-24
**Обновил:** Orchestrator (Claude Code). Wave 1 смержена в `dev`; Wave 2 смержена в `dev` (линии E, F, G; README со скриншотами, `docs/ai-workflow.md`), `prd.md` без коммерческих цифр.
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
| Дизайн-система, UI Kit | ✅ | Две поверхности, `/style-guide`; лендинг и обучение переведены |
| Лендинг | 🟡 | EN и DE, переделан в Wave 4 V. Форма записи не подключена (`signupsEndpoint` пуст) |
| Impressum, Datenschutz | ✅ | `/impressum`, `/datenschutz`; на открытом демо появятся после мержа в `main` |
| Валидатор данных / генератор / sync юнитов | ✅ | `pnpm validate:data`, `gen:exercises`, `sync:units`, `build:lexicon`, 32 теста `node:test` |
| Типобезопасность раннеров и тесты | ✅ | В units нет `$any`; спеки раннеров и страницы юнита; сброс дня, 404 → «скоро» |
| localStorage-хелпер и тесты сервисов | ✅ | `core/storage/persistedSignal`, 7 сервисов, нет `document.querySelector` |
| CI и демо-деплой | ✅ | CI на `dev`/`main`, деплой Pages из `main` |
| README (EN), `docs/ai-workflow.md` | ✅ | Скриншоты в `docs/assets/screenshots/`, ревью E — дважды |
| Бэкенд `apps/api` | 🟡 | Wave 3: NestJS + Kysely + PostgreSQL, API контента |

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

### ✅ Wave 1: параллельные линии (смержено 2026-12-23)

Итог: тестов в web стало 109 (было 24), в shared 5, у скриптов 22. Ревьюер нашёл 3 реальных бага, которые тесты авторов не ловили: сброс дня не возвращал раннеры в исходное состояние, генератор попадал в замкнутый круг на неготовых днях, relation из Notion обрезался до 25. Все исправлены авторами до мержа. Записей ревью Wave 1: 6.

#### A · `exercise-dev`, ветка `feat/exercise-runners-hardening`
- [x] A1 Убрать `$any()` из `unit-page.html` и `exercise-items.html`: типизированные инпуты раннеров, сужение union в TS
- [x] A2 Тесты раннеров: нормализация, `accepted[]`, multiple-choice, одно событие `completed`
- [x] A3 Итог дня и кнопка «сбросить день» на странице юнита

#### B · `data-pipeline`, ветка `feat/content-pipeline`
- [x] B1 `scripts/validate-data.mjs` → `pnpm validate:data`
- [x] B2 `scripts/generate-exercises.mjs` → `pnpm gen:exercises -- --day N [--dry-run]`
- [x] B3 `scripts/sync-notion-units.mjs` → `pnpm sync:units`

#### C · `platform`, ветка `chore/ci-and-deploy`
- [x] C1 GitHub Actions CI: lint, lint:styles, typecheck, test, build (+ validate:data и test:scripts после B1). Смержено 2026-12-23
- [x] C2 Деплой демо на GitHub Pages (SPA-fallback `404.html`), запускается только после зелёного CI. Смержено 2026-12-23
- [ ] C3 (опц., нужна новая зависимость, отложено) Playwright smoke: лендинг, `/learning/units/15`, одно упражнение

#### D · `quality`, ветка `refactor/storage-and-tests`
- [x] D1 `core/storage`: `persistedSignal` с `try/catch`, на него переведены все сервисы с localStorage
- [x] D2 Тесты `UnitsProgressService`, `WordsProgressService`, `WordIndexService`, `DecksService`, `LexiconService`, `UserLevelService`
- [x] D3 Заменить `document.querySelector` (playlist-editor, roadmap-page, lexicon-page) на template refs

### ✅ Wave 2: исправления по скриншотам, документация, релиз
- [x] F  `data-pipeline`: `lexicon.json` собирается из `words.json` и `units.json` + `scripts/lexicon-seeds.json` (`pnpm build:lexicon`), регрессия `ddc849b` исправлена. Смержено
- [x] G  `quality`: on-dark токены (лендинг в тёмной и контрастной теме), OnPush в корневом `App`. Смержено
- [x] `typecheck` для `apps/web` (01a879c)
- [x] R  `reviewer` проверил каждую ветку Wave 1 (A и B — дважды), записи в `drafts/checks.md`
- [x] E1 `docs-writer`: README на английском (демо, бейдж CI, Implemented / In progress / Vision)
- [x] E2 `docs-writer`: `docs/ai-workflow.md` со ссылками на реальные PR и ревью
- [x] E3 `docs-writer`: сверить docs с кодом, убрать противоречия между `CLAUDE.md`, `AGENTS.md` и `.claude/rules`
- [x] `docs/prd.md`: коммерческие цифры убраны по решению владельца (e71c2fe)
- [ ] (опц., нужен `ANTHROPIC_API_KEY`) `content-generator`: дни 16–28
- [x] M  Мерж `dev` → `main`, тег `v0.1.0` (4851ecc); GitHub Pages включены, демо: https://hndsm1917.github.io/O-Servus/

### ✅ Wave 3: бэкенд (NestJS + Kysely + PostgreSQL)

Решения владельца (2026-12-23): Kysely без ORM; первая волна — каркас и API контента; auth позже (email + пароль, JWT); деплой API пока не делаем (демо на Pages остаётся на статике).
Контракт: `GET /api/lexicon?locale=`, `GET /api/units`, `GET /api/units/:unitId/exercises` отдают ровно то же, что `lexicon.json`, `units.json`, `exercises/<unitId>.json`.

- [x] H  `api-dev`: `apps/api` — NestJS, конфиг из env, Kysely, миграции схемы контента (`docs/lexicon-data-model.md` + units + exercises), идемпотентный сид из JSON, `/api/health`, три GET-эндпоинта, OpenAPI, unit + e2e тесты, Dockerfile, `docker-compose.yml`. Смержено (три ревью)
- [x] I  `quality`: фронт читает контент из API, если задан `apiBaseUrl` (dev-прокси `/api`), иначе статика; при сетевой ошибке, 5xx или таймауте — фолбэк на статику. Смержено (заодно исправлен пустой roadmap при юните без упражнений)
- [x] K  `platform`: job `api` в CI — Postgres 17 service, migrate → seed → e2e, проверка сборки Docker-образа; Pages не ждёт job `api` (`skip_api`). Смержено
- [x] L  `docs-writer`: README, `CLAUDE.md`, `AGENTS.md`, `docs/backend-architecture.md` (Kysely вместо Prisma), `.claude/rules/backend.md`
- [x] R  `reviewer`: ревью каждой ветки (I — 1, H — 3, K — 2, L — 1)

### 🟡 Wave 4: редизайн (до мержа `dev` → `main` и тега `v0.2.0`)

Решение владельца (2026-12-24): стиль лендинга и обучения разный. Лендинг продаёт максимально широкой аудитории, обучение интуитивное и не перегружено цветом. Видение и правила: `docs/design-system.md`.

Решения владельца (2026-12-24): уровень доступности WCAG 2.2 AA; в обучении действия петролевые, не красные; масштабирование под окно остаётся на лендинге и убирается из обучения; axe добавлен как dev-зависимость `apps/web`; папка с референсами в `.gitignore` (чужие материалы).

- [x] S  Orchestrator: разбор референсов, токены двух поверхностей, компоненты, UI Kit (`/style-guide`), Manrope на своём хостинге, проверка контраста `pnpm check:contrast`, `axeViolations` для тестов. Реальные страницы на поверхности ещё не переведены
- [x] T  Лендинг на поверхности `landing` (ветка `feat/landing-redesign`, ревью ⚠️ WARNINGS, все 8 замечаний исправлены в 106634a, в `dev`). Hero с живым упражнением (`demo-task`, общий с UI Kit), пары слов без зачёркивания, карточки с фрагментами продукта, сцена «путь до экзамена», статус в `.offset-grid`, бонусы и форма на последней сцене. Хребты только у записи и неподвижны, `landing-parallax` удалён. Форма переводит фокус на ошибку и на «спасибо»; спеки с `axeViolations`
- [x] U  Обучение на поверхности `learning` (ветка `feat/learning-redesign`, ревью ❌ REJECTED из-за блокера: лишний Enter стирал прогресс тренажёра; всё исправлено, повторная проверка ✅ APPROVED, в `dev`). Общий каркас `.page`, на узком экране меню за кнопкой (раньше оно занимало половину телефона). Прокручивается страница, а не блок внутри неё. Задания на `.choice` и `.notice`, вердикт словом и иконкой, пустой ответ отдельно от неверного. Боковые панели на нативном `<dialog>` (`app-drawer`). Карта A1–C1 списком, открыт только текущий уровень. Убраны пустые заглушки «картинка и аудио позже» в карточке слова. Исправлен skip-link: из обучения он уводил на лендинг
- [x] V  Лендинг «показывает, а не рассказывает» (ветка `feat/landing-copy`, ревью V и X вместе ⚠️ WARNINGS, все 11 замечаний исправлены в c21e075, в `dev`). Было 569 слов, стало 248 (EN) и 228 (DE). Первый экран: игра из трёх австрийских фраз вместо упражнения с радиокнопками. Пары слов с рисунками, три крупных фрагмента продукта со ссылкой в тренажёр, горная тропа A1–C1, свёрнутые вопросы. Полный немецкий текст. Форма честно говорит, что ещё не подключена; при сбое отправки не пишет «вы в списке», а даёт повторить. `demo-task` остался только в UI Kit
- [x] Решение владельца (2026-12-24): бонусы за раннюю запись (скидка, галочка) с сайта убраны, проект пока некоммерческий. Хранение заявок осталось как было: `SignupsService`, дата `createdAt` потом отличит ранних участников
- [x] X  `/impressum` и `/datenschutz` (`features/legal`, та же ветка и то же ревью, в `dev`) по ТЗ владельца: частный некоммерческий проект, § 25 MedienG. Ссылки в подвале каждой страницы. Текст описывает то, что делает код, это сверяет `scripts/legal-pages.test.mjs`
- [x] Решения владельца по X (2026-12-24): фамилия Pavlov; вместо Linz на сайте Oberösterreich (EN: Upper Austria); фраза о будущих ценах остаётся. Остальные юридические вопросы (статус, полный адрес, Gewerbe) ближе к запуску прототипа
- [ ] Перед подключением `signupsEndpoint`: цель (в том числе будущие бонусы), получатель и срок хранения в `privacy.ts`, галочка согласия в форме (§ 174 TKG 2021)
- [ ] Немецкий текст лендинга вычитать носителю
- [ ] W  Доступность: проход по всем страницам с клавиатуры, VoiceOver и зумом 200 %. Известно заранее: у всех страниц один `<title>` (WCAG 2.4.2); при переходе по меню фокус остаётся в меню; русский контент (названия дней, переводы, инструкции) не помечен `lang="ru"` (3.1.2). После T и U
- [ ] R  `reviewer`: каждая ветка отдельно, на снимках в четырёх режимах
- [ ] M  Новые скриншоты в README, мерж `dev` → `main`, тег `v0.2.0`

T и U не пересекаются по файлам и идут параллельно. Порядок мержа: T → U → V → W. В T и U к Definition of Done добавляется `axeViolations` в спеке каждой изменённой страницы.

### 📋 Бэклог (из ревью Wave 1)
- [ ] Восстанавливать состояние «завершено» в раннерах для упражнений, пройденных в прошлых сессиях
- [x] Оставшиеся `$any($event.target)` в signup-form: закрыто в Wave 4 V
- [ ] ESLint для `scripts/`
- [ ] `UnitsService`: с настроенным API снимок, взятый при его сбое, держится до перезагрузки страницы; решить до деплоя API (ревью U)
- [ ] Список «трудные» в тренажёре: верный ответ сразу убирает слово, результат не показан; после последнего слова фокус теряется (`decks.service.ts`, ревью U)
- [x] Красная рамка невалидного поля в контрастном режиме (signup-form): закрыто в Wave 4 T
- [ ] API: омонимы одной части речи (уникальность `(headword, part_of_speech)`), rate limit перед публичным деплоем
- [ ] Синхронизировать `.prettierrc` со стилем кода (сейчас prettier добавляет запятые в конце строк)
- [x] Перевести лендинг на немецкий: закрыто в Wave 4 V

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
