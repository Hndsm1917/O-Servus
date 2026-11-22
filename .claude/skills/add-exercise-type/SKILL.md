---
name: add-exercise-type
description: Добавляет новый тип раннера упражнений (transform, gap-fill, multiple-choice и т.д.) в O-Servus
---

# Навык: Добавление типа упражнения

## Когда использовать

Когда нужно реализовать один из типов из `docs/exercises-architecture.md`:
`transform` | `gap-fill` | `multiple-choice` | `free-production` | `speaking`

(тип `word-drill` уже реализован через существующий WordsTrainer)

## Шаги

### 1. Прочитай архитектуру

Прочитай `docs/exercises-architecture.md` §2 и §3 — типы и модель данных.

### 2. Проверь наличие тестового JSON

```bash
ls public/data/exercises/
```

Если `day-15.json` нет — сначала сгенерируй (skill: generate-exercises).

### 3. Создай компонент раннера

Путь: `src/app/features/learning/exercises/<type>-runner/`

Файлы: `.ts`, `.html`, `.scss`, `.spec.ts` (см. skill: new-component)

**Интерфейс раннера** — все раннеры принимают одинаковый Input:
```typescript
@Input() exercise!: Extract<Exercise, { type: '<type>' }>;
@Output() completed = new EventEmitter<{ score?: number }>();
```

### 4. Зарегистрируй в ExerciseRunnerComponent

Файл: `src/app/features/learning/exercises/exercise-runner/`

Добавь в switch-case или `@if` по `exercise.type`.

### 5. Напиши тесты

Минимум:
- Рендерится с валидными данными
- Эмитит `completed` при правильном ответе
- Эмитит `completed` при пропуске (если применимо)

### 6. Проверь

```bash
pnpm lint && pnpm lint:styles && pnpm test
```

### 7. Обнови progress.md

Запиши реализованный тип, путь к компоненту, статус тестов.
