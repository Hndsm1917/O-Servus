---
description: Rules for working with data files and content generation in O-Servus
paths: ["apps/web/public/data/**", "scripts/**", "packages/shared/**"]
trigger: always_on
---

# Data & Content Rules

## Работа с JSON-данными

- Не редактируй `public/data/words.json` вручную — источник истины: Notion → `pnpm sync:words`.
- `public/data/exercises/day-N.json` генерируется через `pnpm gen:exercises -- --day N`. Не редактируй вручную.
- `lexicon.json` — только через `pnpm build:lexicon` (из `words.json` и `scripts/lexicon-seeds.json`; запускай после `pnpm sync:words`). Руками правятся только seeds.
- `units.json` — только через `pnpm sync:units`.
- После любого изменения данных — обязательно `pnpm validate:data` (units, exercises, words, lexicon; `roadmap.json` не проверяется).

## Схемы данных

- Типы данных зафиксированы в `docs/exercises-architecture.md` (Exercise) и `docs/lexicon-data-model.md` (LexemeView).
- Не добавляй поля в JSON без обновления TypeScript-интерфейсов.
- `wordIds` в упражнениях — ссылки на `id` из `words.json`, которые должны существовать и в `lexicon.json` (приложение резолвит их через лексикон). Проверяет `pnpm validate:data`.
- Схемы в `scripts/` (JSON Schema генератора, валидатор) не импортируют `@o-servus/shared`, а зеркалят её модели — при изменении модели обновляй их вручную.

## AI-генерация (scripts/)

- Скрипты используют `@anthropic-ai/sdk` (уже в devDependencies).
- API ключ — только из `.env` файла, никогда не хардкодить.
- Используй structured outputs для гарантии валидного JSON.
- Batch API не реализован: скрипт генерирует один день за вызов.
- После генерации — git diff как ревью перед коммитом.

## Уязвимости

- Ключ Notion (`NOTION_TOKEN`) и ключ Anthropic (`ANTHROPIC_API_KEY`) — только в `.env`, в `.gitignore`.
- Никогда не логируй значения переменных окружения.
- `.env.example` обновляй при добавлении новых переменных.
