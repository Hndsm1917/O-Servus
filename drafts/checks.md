# Code Review Log

Этот файл заполняется Reviewer-агентом. Developer-агент не пишет сюда.

---

## Формат записи

```markdown
### [ДАТА] [СТАТУС] — <описание что проверялось>

**Проверяющий:** <agent-id или имя>
**Статус:** ✅ APPROVED | ⚠️ WARNINGS | ❌ REJECTED

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `path/to/file.ts` | Описание проблемы | 🔴 Критично / 🟡 Важно / ⚪ Стиль | ✅ / ❌ |

**Вердикт:** <итог и рекомендации>
```

---

<!-- Reviewer-агент добавляет записи ниже этой линии -->

### [2026-12-23] ⚠️ WARNINGS — C1–C2: GitHub Actions CI + GitHub Pages demo deploy (`chore/ci-and-deploy`)

**Проверяющий:** reviewer
**Статус:** ⚠️ WARNINGS

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `.github/workflows/deploy.yml:3-6,31-38` | Деплой не зависит от CI: на push в `main` запускается параллельно с `ci.yml` и делает только install + build. Коммит с красными тестами или битыми данными всё равно опубликуется. Предложено: `needs` на переиспользуемый CI (`workflow_call`) или `workflow_run` | 🟡 Важно | ✅ e9363d7 |
| `.github/workflows/deploy.yml:12-15` | `pages: write` и `id-token: write` выданы на уровне workflow, их получает и build-job с `pnpm install`. Нужны только job `deploy` | ⚪ Стиль | ✅ e9363d7 |
| `.github/workflows/deploy.yml:34-38` | Base href вычисляется из имени репозитория. С custom domain сайт отдаётся с `/` и ломается. Предложено: брать `steps.pages.outputs.base_path` | ⚪ Стиль | ✅ e9363d7 |
| `.github/workflows/ci.yml:8-10` | `cancel-in-progress: true` отменяет прогоны и для push в `main`/`dev`, у коммита не остаётся статуса. Предложено: отменять только для pull_request | ⚪ Стиль | ✅ e9363d7 |

**Вердикт:** Можно мержить, блокирующих замечаний нет. Локально зелёные lint / lint:styles / typecheck / test / build. `--frozen-lockfile` проверен в изолированной копии, артефакт `apps/web/dist/o-servus/browser` и `<base href="/O-Servus/">` подтверждены сборкой, все data-URL относительные, поэтому deep links через `404.html` работают. Права и `concurrency: pages` соответствуют официальному шаблону. Изменены только файлы в `.github/**`, в зоне `platform`. До первого деплоя: Settings → Pages → Source: GitHub Actions.

### [2026-12-23] ⚠️ WARNINGS — D1–D3: `persistedSignal` + перевод 7 сервисов, тесты сервисов, `document.querySelector` → `viewChildren` (`refactor/storage-and-tests`)

**Проверяющий:** reviewer
**Статус:** ⚠️ WARNINGS

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `core/storage/persisted-signal.ts:50` | Переопределённый `update` читает значение через `state()` с трекингом. Внутри `effect` это создаёт зависимость от записываемого сигнала, и при `fn`, возвращающем новый объект, получается бесконечный цикл. Исправление: `untracked(state)` плюс тест | 🟡 Важно | ✅ 3ff0169, 166073e |
| `theme.service.ts`, `locale.service.ts`, `signups.service.ts` | Нет спеков на гарантии миграции: при старте ничего не пишется в storage, старый формат читается | ⚪ Стиль | ✅ 2de94a4 / 928bf06 |
| `lexicon/decks/word-index *.spec.ts` | `afterEach` не чистит `o-servus-locale` и `<html lang>`, возможна зависимость тестов от порядка запуска | ⚪ Стиль | ✅ 2de94a4 / 928bf06 |
| roadmap-page, playlist-editor, `units-progress.service.spec.ts` | Таблица зон в `AGENTS.md` не включала файлы, явно названные в D3 | ⚪ Стиль | ✅ Orchestrator обновил `AGENTS.md` |

**Вердикт:** Можно мержить, блокирующих замечаний нет. Обратная совместимость проверена построчно во всех 7 сервисах: ключи, формат и fallback'и те же. Тема и язык при старте ничего не пишут. Обращения к storage остались только в `core/storage`, `querySelector` в `apps/web/src` нет. Фокус в playlist-editor, roadmap-page и lexicon-page работает как раньше. Lint / lint:styles / typecheck / test (web 70, shared 5) / build зелёные.

### [2026-12-23] ❌ REJECTED — feat/exercise-runners-hardening (A1–A3: TS narrowing вместо `$any()`, тесты раннеров, итог дня + сброс дня)

**Проверяющий:** reviewer
**Статус:** ❌ REJECTED

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `units/unit-page/unit-page.html:53` (+ `unit-page.ts:76-80`) | `track exercise.id + '-' + runKey()` не пересоздаёт раннеры: Angular пропускает track-функцию при `Object.is(live, new)`, а оба ключа считаются от одного и того же `runKey()`. Воспроизведено: после сброса счётчик 0/2, но упражнения остаются заблокированными, и пройти день заново без перезагрузки нельзя | 🔴 Критично | ❌ |
| `units/unit-page/unit-page.spec.ts:38-52` | Тест проверяет только `progress.completed().size`: если удалить `runKey.update(...)`, все 44 теста остаются зелёными | 🔴 Критично | ❌ |
| `units/unit-page/unit-page.html:101-105` | Кнопка сброса удаляет себя по клику, и фокус уходит на `<body>` | 🟡 Важно | ❌ |
| `units/unit-page/unit-page.ts:45-56` | При смене дня может мигнуть итог предыдущего дня | ⚪ Стиль | ❌ |
| `units/unit-page/unit-page.html:63-88` | Нет `@default`: неизвестный `type` рендерит пустую карточку, которую нельзя завершить | ⚪ Стиль | ❌ |
| 4 новых spec-файла | Названия тестов не в форме `it('should …')` | ⚪ Стиль | ❌ |

**Вердикт:** A1 и A2 приняты по существу. Сужение типов действительно типобезопасно: подстановка `SpeakingExercise` в `<app-exercise-items>` даёт TS2322 при `ng build`. Поведение всех 6 типов сохранено. Мутационная проверка показала, что тесты ловят поломку нормализации, `accepted[]` и блокировки выбора. i18n, a11y, BEM и границы владения в порядке. A3 не выполнена: сброс дня не возвращает раннеры в исходное состояние.

### [2026-12-23] ⚠️ WARNINGS → ✅ — feat/exercise-runners-hardening, повторное ревью (3c643dd, 2670e22, 0ef1112; доработки c14be92, 80538f6)

**Проверяющий:** reviewer
**Статус:** ⚠️ WARNINGS (все замечания закрыты до мержа)

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `units/unit-page/*` | Сброс не пересоздавал раннеры (из прошлого ревью). Теперь раннеры получают `done`-input и сбрасываются при переходе true→false. Проверено воспроизведением: 4 типа раннеров, 2 круга | 🔴 Критично | ✅ 3c643dd |
| `units/unit-page/unit-page.spec.ts` | Тест сброса проверяет состояние раннеров через UI, мутации ловятся | 🔴 Критично | ✅ 0ef1112 |
| `units/unit-page/*` | Фокус после сброса, данные предыдущего дня при переключении, `@default` | 🟡 / ⚪ | ✅ 2670e22 |
| `units/unit-page/unit-page.ts:56` | `catchError` глотал любые ошибки, а не только 404 (500 и офлайн показывали «скоро») | 🟡 Важно | ✅ c14be92 |
| `exercise-free-production.ts` | Сброс free-production не был покрыт тестом | ⚪ Стиль | ✅ 80538f6 |
| 3 spec-файла раннеров | Неграмотные названия после механического префикса `should` | ⚪ Стиль | ✅ 80538f6 |

**Вердикт:** Мерж разрешён. Lint / lint:styles / typecheck / test (50) / build зелёные. Мутационная проверка подтвердила спеки сброса, переключения дня, фокуса и 404. Упражнение, завершённое в прошлой сессии, открывается интерактивным, как и на `dev`. Это не регрессия, а кандидат в следующую задачу.

### [2026-12-23] ❌ REJECTED — feat/content-pipeline (B1 validate-data, B2 generate-exercises, B3 sync-notion-units)

**Проверяющий:** reviewer
**Статус:** ❌ REJECTED

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `scripts/generate-exercises.mjs:185-190` (+ `validate-data.mjs:168`) | Перед записью валидируется весь датасет, а файлы других юнитов могут ещё не существовать. После `sync:units` с днями 16–20 генерация day-16 всегда падает на `missing exercises/day-17.json`. Получается замкнутый круг, задача G невыполнима (воспроизведено) | 🔴 Критично | ❌ |
| `scripts/sync-notion-units.mjs:78` | В ответе query relation содержит максимум 25 ссылок. day-7 (105 wordIds) и day-14 (83) молча обрезаются до 25 | 🔴 Критично | ❌ |
| `scripts/sync-notion-units.mjs:71` | Фолбэк `ceil(day/5)` считает недели по 5 дней, а в данных недели по 7 | 🟡 Важно | ❌ |
| `scripts/sync-notion-units.mjs:116-120` | Дочерние блоки (`has_children`) не запрашиваются, часть теории теряется | 🟡 Важно | ❌ |
| `scripts/sync-notion-units.mjs:123-125` | `units.json` перезаписывается без валидации | 🟡 Важно | ❌ |
| `scripts/validate-data.mjs:155,159-165` | `null` в units/words или не-массив приводит к TypeError без указания места | 🟡 Важно | ❌ |
| `scripts/validate-data.mjs:63-125` | Неизвестные ключи (`acepted`) проходят валидацию | 🟡 Важно | ❌ |
| `scripts/generate-exercises.mjs:26-66` | В схеме нет `minItems: 1`, модель может вернуть пустые массивы, которые потом отбрасывает валидатор | 🟡 Важно | ❌ |
| `scripts/*.test.mjs` | Не покрыт основной сценарий генератора и пагинация sync | 🟡 Важно | ❌ |
| `validate-data.mjs:197`, `generate-exercises.mjs:181,190` | Сообщения об ошибках не называют файл / непонятны, ошибки печатаются дважды | ⚪ Стиль | ❌ |

**Вердикт:** REJECTED, мерж блокируют два 🔴. При этом валидатор покрывает все 6 вариантов `Exercise` (проверено на намеренно испорченной копии данных). На mock API генератор пишет файл только после валидации и не логирует ключ, а `output_config.format` соответствует SDK 0.109. Lint, typecheck, test и build зелёные.

### [2026-12-23] ⚠️ WARNINGS → ✅ — feat/content-pipeline, повторное ревью (e96d900, 5c0dd8f, 4023115; доработка 95f461b)

**Проверяющий:** reviewer
**Статус:** ⚠️ WARNINGS (блокеры закрыты, доработки до мержа)

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `scripts/generate-exercises.mjs` | Замкнутый круг при неготовых днях. Повтор на копии с днями 16–18: генерация работает, чужие ошибки выводятся как предупреждения | 🔴 Критично | ✅ 5c0dd8f |
| `scripts/sync-notion-units.mjs` | Relation обрезался до 25 ссылок. Теперь догружается через `pages.properties.retrieve` с пагинацией | 🔴 Критично | ✅ 4023115 |
| `scripts/*` | Неделя `/7`, вложенные блоки, валидация до записи, устойчивость к `null`, неизвестные ключи, `minItems: 1`, тесты основного сценария (22 теста) | 🟡 Важно | ✅ e96d900 / 5c0dd8f / 4023115 |
| `scripts/sync-notion-units.mjs:118` | `has_more` не описан в типах SDK. Теперь пагинация включается и при 25 inline-ссылках | 🟡 Важно | ✅ 95f461b |
| `scripts/generate-exercises.test.mjs:39` | Временные каталоги не удалялись после тестов | ⚪ Стиль | ✅ 95f461b |
| `package.json` | Не было поля `engines` | ⚪ Стиль | ✅ Orchestrator |
| `scripts/validate-data.mjs` (без `--strict`) | Юнит без файла упражнений — только предупреждение. Безопасно, потому что линия A показывает для 404 заметку «скоро» | 🟡 Важно | ✅ c14be92 (линия A) |

**Вердикт:** Мерж разрешён. `validate:data` и `--strict` проходят (15 / 71 / 208), `test:scripts` 22/22, `--dry-run` работает без ключа и без сети. Генератор проверен на локальном mock API. Реальные вызовы Anthropic и Notion не выполнялись.


---

## Wave 2 (2026-12-23)

> Перед записью README Orchestrator снял скриншоты production-сборки (headless Chrome) и нашёл два бага, которые не ловили ни тесты, ни ревью кода: (1) регрессия с `ddc849b` — тренажёр, слова дня и все word-drill работали на прототипе `lexicon.json` из 6 лексем, поэтому колоды дней были пустыми; (2) в тёмной теме заголовок героя лендинга был почти невидим (1.59:1). Под них заведены линии F и G.

### [2026-12-23] ⚠️ WARNINGS — Wave 2 lane F: lexicon.json из words.json + валидатор wordIds→lexicon (`fix/lexicon-from-words`)

**Проверяющий:** reviewer
**Статус:** ⚠️ WARNINGS

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `scripts/build-lexicon.mjs` + `lexicon.json` | Смешанный язык переводов: 204 лексемы на русском, 6 ручных на английском при `locale: "en"`. В колодах курса Tag, gehen и gemütlich показываются по-английски | 🟡 Важно | ✅ 81f1147 / 8f33b70 / 547618e |
| `scripts/build-lexicon.mjs:97-106` | Ручная лексема опознаётся только по id примеров `ex-NNNN-N`. Без примеров она перезаписывается на втором прогоне (воспроизведено) | 🟡 Важно | ✅ 81f1147 / 8f33b70 / 547618e |
| `scripts/build-lexicon.mjs:105,132` | dayIds ручных лексем не выводятся из units.json и никогда не сужаются | 🟡 Важно | ✅ 81f1147 / 8f33b70 / 547618e |
| `scripts/build-lexicon.mjs:94-95` | Ключ коллизии не учитывает регистр и часть речи: Morgen (сущ.) = morgen (нареч.) | ⚪ Стиль | ✅ 81f1147 / 547618e |
| `lexicon.json` `note` | Описание осталось от прототипа из 6 лексем | ⚪ Стиль | ✅ 81f1147 / 547618e |
| `scripts/validate-data.mjs` | Не проверяются enum `level`, `kind`, `partOfSpeech` | ⚪ Стиль | ✅ 81f1147 / 547618e |
| docs | После `sync:words` нужен `build:lexicon`, документация не обновлена (задача для `docs-writer`) | ⚪ Стиль | ✅ b564134 (линия E) |

**Вердикт:** Можно мержить. Регрессия с `ddc849b` устранена в собранном UI: на скриншотах production-сборки у колод дней есть слова (день 7 — 105, день 15 — 15), на `/learning/units/7` работают «Words of the day» и word-drill. Все 395 `wordIds` юнитов и 586 `wordIds` word-drill находятся. `build:lexicon` детерминирован побайтно. Понижение gemütlich до A1 правильно. Lint, typecheck, test (web 109, shared 5), test:scripts 30/30, build зелёные.

### [2026-12-23] ❌ REJECTED — Lane G: theme-independent on-dark tokens для лендинга + OnPush в корневом `App` (`fix/landing-dark-theme`)

**Проверяющий:** reviewer
**Статус:** ❌ REJECTED

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `landing-parallax.scss:83-92` | Регрессия в контрастном режиме: текст карточек `.parallax__pair` теперь цвета фона секции, а не карточки. Light+high 1.00:1, dark+high 1.17:1 (computed style и скриншоты) | 🔴 Критично (блокирует) | ✅ addc5a7 / 240af00 / f03bf8c |
| `_mixins.scss:16`, `style-guide.scss:46`, `_card.scss` | Тот же корневой баг вне лендинга: заголовок на `--gradient-hero` в тёмной теме почти не виден. Карточка наследует цвет секции | 🟡 Важно (было до ветки) | ✅ addc5a7 / 240af00 / f03bf8c |
| `signup-form.scss:65,94` | В dark+high рамка кнопки захардкожена и невидима, текст ошибки 2.48:1 | ⚪ Стиль (было до ветки) | ✅ addc5a7 / 240af00 / f03bf8c |

**Вердикт:** Основной фикс корректен. Пересчитанный контраст: заголовок hero 11.24:1 (7.85:1 без вуали), вторичный текст 7.42:1, parallax 9.17/6.13:1, signup 11.86/7.80:1. Light theme без регрессий. OnPush на `App` безопасен: приложение без Zone.js, все компоненты уже OnPush, Resizer и `locale.t()` работают через signals. Lint / lint:styles / typecheck / test (109) / build зелёные. Не мержить, пока не исправлен parallax.

### [2026-12-23] ❌ REJECTED — docs/readme-and-workflow (E1 README EN, E2 docs/ai-workflow.md, E3 сверка правил и docs с кодом)

**Проверяющий:** reviewer
**Статус:** ❌ REJECTED

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `README.md:23-24` | Колоды дней и word-drill названы реализованными, но на `dev` они пустые (регрессия лексикона, исправляется в линии F) | 🟡 Важно (блокирует) | ✅ см. повторное ревью |
| `README.md:87`, `ai-workflow.md:87`, `CLAUDE.md:20` | «tsc in every workspace package» неверно: у `apps/web` не было скрипта `typecheck` | 🟡 Важно (блокирует) | ✅ 01a879c (Orchestrator добавил скрипт) |
| `README.md:28,55` | «Валидатор проверяет каждый JSON» и «скрипты используют shared-модели» неверны: lexicon и roadmap не валидируются, схемы в скриптах скопированы | 🟡 Важно (блокирует) | ✅ см. повторное ревью |
| `README.md:123` | «The code was developed by a team of Claude agents» — переоценка: все фичи появились до `9466e0b`, агенты делали Wave 0–2 | 🟡 Важно (блокирует) | ✅ см. повторное ревью |
| `ai-workflow.md:77,79` | Описание бага `persistedSignal.update` перевёрнуто (tracked → untracked). «Both were truncated» неверно: обрезание было бы только при первом sync | 🟡 Важно (блокирует) | ✅ см. повторное ревью |
| `CLAUDE.md`, `AGENTS.md`, `.claude/rules/data-and-content.md` | Правила всё ещё учат писать доступ к localStorage вручную, а не через `persistedSignal`. Валидатор описан как «когда появится», Batch API противоречит SKILL.md | 🟡 Важно (блокирует) | ✅ см. повторное ревью |
| `docs/prd.md` | Цены и маржинальность в публичном репозитории, README ссылается на этот файл. Решение за владельцем | 🟡 Важно (не блокирует ветку) | ✅ см. повторное ревью |
| разное | Языковая заметка, несуществующий каталог `playlists`, условие запуска демо, формулировки «would fail», Batch API в SKILL.md, `typecheck` в протоколе AGENTS.md, устаревающее исключение OnPush | ⚪ Стиль | ✅ см. повторное ревью |

**Вердикт:** REJECTED, все блокеры текстовые. Проверено: все 20 SHA существуют и соответствуют описанию, числа (6 записей ревью, 24 → 109 тестов, мутационная проверка) верны, ссылки рабочие, mermaid проверен вручную, секретов и персональных данных нет. Все команды из README проходят в worktree.

### [2026-12-23] ✅ APPROVED — Lane G, повторное ревью (`fix/landing-dark-theme`, addc5a7 / 240af00 / f03bf8c)

**Проверяющий:** reviewer
**Статус:** ✅ APPROVED

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `landing-parallax.scss:83-92` | (из прошлого ревью) Текст плашек сливался с фоном в контрастном режиме. Теперь 17.92:1 в обоих high-режимах, серый фон убран | 🔴 Критично | ✅ addc5a7 |
| `_mixins.scss`, `style-guide.scss`, `_card.scss` | (из прошлого ревью) Тёмный текст на тёмном градиенте, карточка наследовала цвет секции. Проверено: в learning-разделе цвет карточек не изменился | 🟡 Важно | ✅ f03bf8c |
| `signup-form.scss`, `_tokens.scss` | (из прошлого ревью) Ошибка теперь 7.85:1 в dark+high (было 2.48:1), рамка через токен | ⚪ Стиль | ✅ 240af00 |
| `AGENTS.md`, `progress.md` | Зона `quality` расширена на стили лендинга, токены и `app.ts` | ⚪ Стиль (процесс) | ✅ Orchestrator |
| `signup-form.scss:129-139` | В контрастном режиме у невалидного поля нет красной рамки (было до ветки). Ошибка видна по тексту и `aria-describedby` | ⚪ Стиль | ❌ бэклог |

**Вердикт:** Можно мержить. Скриншоты 1440x900 во всех четырёх режимах: лендинг (верх, parallax, signup, signup с ошибками), `/style-guide`, learning-раздел. Lint / lint:styles / typecheck / test (web 109, shared 5) / build зелёные.

### [2026-12-23] ⚠️ WARNINGS — docs/readme-and-workflow, повторное ревью (aae357b, b564134, 236585d)

**Проверяющий:** reviewer
**Статус:** ⚠️ WARNINGS (одна 🟡 правка до мержа, повторное ревью не нужно)

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| все блокеры E1 | Колоды и word-drill, typecheck, валидатор, схемы скриптов, авторство агентов, tracked/untracked, `persistedSignal` в правилах, data-and-content | 🟡 Важно | ✅ 060c97d / 01a879c / aae357b / b564134 / 7dfcf83 |
| `docs/prd.md` | Цены и маржинальность в публичном репозитории | 🟡 Важно (решение владельца) | ✅ e71c2fe (Orchestrator, по решению владельца) |
| `README.md:127` | Монорепо-фикс (Wave 0) и скрипт `typecheck` Orchestrator закоммитил прямо в `dev`, без worktree и ревью, а README приписывал их агентам | 🟡 Важно (до мержа) | ✅ b61511e |
| `SKILL.md:71`, `README.md:45,117`, `ai-workflow.md:71,96`, `AGENTS.md:77`, `CLAUDE.md` «Данные» | Строка Batch API, язык roadmap, сборщик лексикона, число тестов Wave 1, lexicon в валидаторе, зона `data-pipeline`, `build:lexicon` | ⚪ Стиль | ✅ b61511e |

**Вердикт:** Мерж после правки README:127. Зелёные: install --frozen-lockfile, lint, lint:styles, typecheck (shared + web app/spec), test (web 109, shared 5), test:scripts 32/32, validate:data (15/71/208/210), build, `gen:exercises --dry-run` без ключа. Все SHA существуют, Wave 2 сверена с `checks.md`, скриншоты соответствуют подписям.

---

## Wave 3 (2026-12-23)

### [2026-12-23] ⚠️ WARNINGS — Wave 3 lane I: фронт читает контент из API при `apiBaseUrl`, иначе статика, фолбэк на 0/5xx (`feat/web-api-source`)

**Проверяющий:** reviewer
**Статус:** ⚠️ WARNINGS

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `roadmap/roadmap.service.ts:33-51` | `forkJoin` по упражнениям всех юнитов падает на одном 404, `/learning/roadmap` пустой с `ERROR`. Воспроизведено с фейковым API (`day-16` без упражнений); в статике случится с днями 16–28. Баг был до ветки | 🟡 Важно | ✅ c36a950 |
| `core/api/content-source.ts:39-47` | Нет таймаута: зависший API (пул ждёт недоступный Postgres) — ни ошибки, ни фолбэка | ⚪ Стиль | ✅ c36a950 |
| `content-source.spec.ts`, `units.service.spec.ts` | Тест 404 проверяет только `status`, а `unit-page` полагается на `instanceof HttpErrorResponse` | ⚪ Стиль | ✅ c36a950 |
| `angular.json:56,90` | Build-конфигурация `development-api`, serve — `api`: `ng build --configuration api` падает | ⚪ Стиль | ✅ c36a950 |
| `lexicon.service.spec.ts`, `units.service.spec.ts` | Второй top-level `describe`; шпион `console.warn` не восстанавливается | ⚪ Стиль | ✅ c36a950 |
| `units/units.service.ts` | Файл зоны `exercise-dev`, выдан линии I задачей. Нарушения нет | ⚪ Стиль | ✅ записано в AGENTS.md |

**Вердикт:** Можно мержить. Production-сборка с `--base-href /O-Servus/` проверена по бандлу: `apiBaseUrl:""`, `/api` нет, URL статики прежние. `ng serve --configuration api` без API: прокси отдаёт 500, страницы units / unit / lexicon / roadmap рендерятся из статики, ровно одно `console.warn`. С фейковым API 404 на упражнения даёт «coming soon» без фолбэка. Lint / lint:styles / typecheck / test (web 121, shared 5) / build зелёные.
