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

### Лексикон (lexicon.json) — после sync:words

```bash
pnpm build:lexicon
# words.json + scripts/lexicon-seeds.json → public/data/lexicon.json
```

### Юниты (units.json)

```bash
pnpm sync:units
# → обновляет public/data/units.json
```

## После синхронизации

1. Запусти `pnpm build:lexicon` (если менялись слова) и `pnpm validate:data`
2. Запусти `git diff public/data/` — проверь изменения вручную
3. Убедись, что форматы не изменились (TypeScript-типы должны совпадать)
4. Запусти `pnpm build` — убедись, что приложение собирается
5. Обнови `progress.md` с датой и кратким описанием изменений
6. Коммит:
   ```bash
   git add apps/web/public/data/words.json apps/web/public/data/lexicon.json
   git commit -m "data: sync words from Notion — $(date +%Y-%m-%d)"
   ```

## Troubleshooting

- `401 Unauthorized` → проверь `NOTION_TOKEN` в `.env`
- Поля не маппируются → проверь маппинг свойств в `scripts/sync-notion-words.mjs` и `NOTION_PROP_*` в `.env`, возможно изменилась структура Notion DB
- `wordIds` ссылаются на несуществующие слова → запусти `pnpm build:lexicon` и `pnpm validate:data` после синка
