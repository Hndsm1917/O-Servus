---
name: sync-notion
description: Синхронизирует данные из Notion (слова, юниты) в public/data/
---

# Навык: Синхронизация с Notion

## Когда использовать

- Нужно обновить словарь из Notion
- Нужно добавить новые юниты/дни курса
- Данные в Notion изменились и нужно отразить в приложении

## Предусловия

- `.env` содержит `NOTION_TOKEN` и нужные `NOTION_DATABASE_ID_*`
- Node.js доступен (`node --version`)

## Команды

### Слова (words.json)

```bash
pnpm sync:words
# → обновляет public/data/words.json
```

Скрипт: `scripts/sync-notion-words.mjs`
Результат: `public/data/words.json` (208+ слов)

### Юниты (units.json) — когда скрипт появится

```bash
node --env-file=.env scripts/sync-notion-units.mjs
# → обновляет public/data/units.json
```

## После синхронизации

1. Запусти `git diff public/data/` — проверь изменения вручную
2. Убедись, что форматы не изменились (TypeScript-типы должны совпадать)
3. Запусти `pnpm build` — убедись, что приложение собирается
4. Обнови `progress.md` с датой и кратким описанием изменений
5. Коммит:
   ```bash
   git add public/data/words.json
   git commit -m "data: sync words from Notion — $(date +%Y-%m-%d)"
   ```

## Troubleshooting

- `401 Unauthorized` → проверь `NOTION_TOKEN` в `.env`
- Поля не маппируются → проверь маппинг свойств в `scripts/sync-notion-words.mjs` и `NOTION_PROP_*` в `.env`, возможно изменилась структура Notion DB
- `wordIds` ссылаются на несуществующие слова → запусти валидатор упражнений после синка
