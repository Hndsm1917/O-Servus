---
description: Rules for working with data files and content generation in O-Servus
paths: ["apps/web/public/data/**", "scripts/**", "packages/shared/**"]
trigger: always_on
---

# Data & Content Rules

## Работа с JSON-данными

- Не редактируй `public/data/words.json` вручную — источник истины: Notion → `pnpm sync:words`.
- `public/data/exercises/day-N.json` генерируется через `scripts/generate-exercises.mjs`. Не редактируй вручную.
- После генерации упражнений — обязательно запусти валидатор (когда он появится).
- `lexicon.json`, `units.json` — можно редактировать, но только через скрипты синка.

## Схемы данных

- Типы данных зафиксированы в `docs/exercises-architecture.md` (Exercise) и `docs/lexicon-data-model.md` (LexemeView).
- Не добавляй поля в JSON без обновления TypeScript-интерфейсов.
- `wordIds` в упражнениях — ссылки на реальные `id` из `words.json`. Всегда проверяй существование.

## AI-генерация (scripts/)

- Скрипты используют `@anthropic-ai/sdk` (уже в devDependencies).
- API ключ — только из `.env` файла, никогда не хардкодить.
- Используй structured outputs для гарантии валидного JSON.
- Batch API для массовой генерации (−50% к цене).
- После генерации — git diff как ревью перед коммитом.

## Уязвимости

- Ключ Notion (`NOTION_TOKEN`) и ключ Anthropic (`ANTHROPIC_API_KEY`) — только в `.env`, в `.gitignore`.
- Никогда не логируй значения переменных окружения.
- `.env.example` обновляй при добавлении новых переменных.
