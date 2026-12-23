---
name: generate-exercises
description: Генерирует JSON-упражнения для юнита (дня курса) через Anthropic API и валидирует результат
---

# Навык: Генерация упражнений

## Когда использовать

Когда нужно создать или обновить `public/data/exercises/day-N.json`.

## Предусловия

- `.env` содержит `ANTHROPIC_API_KEY`
- `public/data/units.json` содержит нужный юнит
- `public/data/words.json` содержит все `wordIds` юнита

## Пайплайн

### Шаг 1: Подготовь контекст

Прочитай нужный юнит из `units.json`:
- `grammarSummary` — теория дня
- `wordIds` — список слов, найди их в `words.json`

### Шаг 2: Запусти генерацию

```bash
pnpm gen:exercises -- --day N [--dry-run] [--force]
```

Скрипт существует: `--dry-run` печатает промпт и схему без ключа.

Параметры генерации:
- Модель: из `ANTHROPIC_MODEL` (по умолчанию см. `.env.example`)
- Structured outputs с JSON-схемой `Exercise[]` из `docs/exercises-architecture.md`
- Скрипт генерирует один день за вызов; Batch API для всех дней — только идея, не реализовано

### Шаг 3: Автоматическая валидация

Скрипт сам валидирует новый день перед записью. После генерации запусти `pnpm validate:data` и проверь:
- [ ] Все `wordIds` существуют в `words.json` и `lexicon.json`
- [ ] Поля `answer` / `options` непустые
- [ ] `type` — один из: `transform | gap-fill | multiple-choice | free-production | speaking | word-drill`
- [ ] JSON валиден (`JSON.parse` без ошибок)

### Шаг 4: Человеческое ревью

```bash
git diff public/data/exercises/
```

Проверь:
- Корректные немецкие формы (Partizip II, артикли)
- Соответствие теме дня
- Адекватные образцы ответов в `free-production`

### Шаг 5: Коммит

```bash
git add public/data/exercises/day-N.json
git commit -m "feat(content): generate exercises for day N — <topic>"
```

### Шаг 6: Обнови progress.md

Запиши: какой день, сколько упражнений каждого типа, дата генерации.

## Оценка стоимости

- Весь курс (28 дней) ≈ $2–3, с Batch API ≈ $1–1.5
