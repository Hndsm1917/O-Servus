# O-Servus — Agent Constitution

**Проект:** O-Servus — персональное приложение для изучения немецкого языка (A1-A2, австрийский диалект).
**Стек:** Angular 22 · TypeScript 6 · SCSS/BEM · pnpm · Vitest · ESLint · Stylelint.
**Статус:** MVP на статике (JSON файлы + localStorage). Бэкенд не реализован.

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

## Архитектура проекта

### Структура src/

```
src/app/
├── core/               # Переиспользуемые сервисы и инфраструктура
│   ├── i18n/           # Локализация (locale.service, переводы de/en)
│   ├── layout/         # DevNav и другие layout-компоненты
│   ├── notion/         # NotionService + notion-mapper (прокси-контракт)
│   ├── resizer/        # Viewport-driven font-size (сигналы Angular)
│   └── theme/          # ThemeService
└── features/           # Функциональные модули
    ├── landing/        # Лендинг (hero, parallax, ridges)
    ├── learning/       # Основной модуль обучения
    │   ├── exercises/  # Раннеры упражнений (transform, gap-fill, MC, speaking, free-prod)
    │   ├── lexicon/    # Лексикон (карточки слов)
    │   ├── roadmap/    # Карта прогресса
    │   └── words/      # Тренажёр слов (WordsTrainer — уже реализован)
    └── style-guide/    # Стайлгайд компонентов
```

### Данные (public/data/)

```
words.json        — 208 слов из Notion (Word[])
units.json        — юниты/дни курса (Unit[])
lexicon.json      — расширенный лексикон (LexemeView[])
exercises/        — JSON на каждый день (day-N.json, Exercise[])
```

### Ключевые соглашения

- **Стиль:** SCSS + BEM (`block__element--modifier`). Stylelint обязателен.
- **Компоненты:** standalone Angular components. Шаблон `.html`, стили `.scss`, логика `.ts`, тесты `.spec.ts`.
- **Сигналы:** предпочитаем Angular Signals вместо `BehaviorSubject` для локального состояния.
- **Прогресс:** localStorage. Ключ `o-servus-*`. Схема проектируется с прицелом на переезд на API.
- **i18n:** немецкий контент всегда `lang="de"` в шаблоне.
- **NotionService:** работает через прокси `/api/notion`. Бэкенда ещё нет — не трогать в MVP.

---

## Роли агентов

| Роль | Ответственность | Пишет в |
|---|---|---|
| **Orchestrator** | Читает `progress.md`, делегирует задачи, обновляет прогресс | `progress.md` |
| **Researcher** | Анализирует код, документацию, собирает контекст | `drafts/research/` |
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
