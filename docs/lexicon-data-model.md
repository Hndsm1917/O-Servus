# Лексикон: модель данных

Документ фиксирует структуру данных лексикона так, чтобы при написании бэкенда её не пришлось придумывать заново. Фронтенд уже работает с этими типами: `public/data/lexicon.json` — это ровно тот ответ, который должен вернуть API, поэтому переезд с файла на HTTP будет заменой источника, а не переписыванием кода.

> **Статус файла (2026-12-24).** `lexicon.json` пуст: прежний курс с русскими переводами (208 слов из Notion, 210 лексем) снят, от Notion отказались. Новые слова вводятся через админку, она же выгружает `lexicon.json` ([`docs/admin-design.md`](./admin-design.md)); локаль переводов — `en`. Целевая БД ниже — проект; часть её (лексемы, формы, переводы, примеры, привязка к дням) реализована в `apps/api`, отличия описаны в блоке «Реализация» после этого абзаца.

Целевая СУБД — PostgreSQL, запросы через Kysely (решение из `docs/backend-architecture.md`).

> **Реализация (Wave 3).** Схема из раздела 2 частично реализована в [`apps/api/src/database/migrations/0002_lexicon.ts`](../apps/api/src/database/migrations/0002_lexicon.ts) (плюс `units`, `exercises`, `content_meta` в `0001`). Отличия реальной схемы от SQL ниже:
>
> - **Идентификаторы — `text`, а не `uuid`**: в прежнем контенте были uuid из Notion и рукописные `lex-0102`.
> - **`CHECK` вместо enum'ов** (`kind`, `level`, артикль, вспомогательный глагол и т. д.): список значений проще менять миграцией.
> - **`unit_lexemes` вместо `lexeme_units`**: одна таблица `unit_lexemes(unit_id, lexeme_id, position)` с ключом `units.id`. `Unit.wordIds` читается по `position`, `Lexeme.dayIds` — через join с `units.day`. Прежний вариант с внешним ключом на `units.day` ломал сид при перенумерации дня (находка ревью Wave 3), а дублирование связи не нужно. Сид проверяет, что `dayIds` в `lexicon.json` согласуются с `wordIds` в `units.json`.
> - **`position` у лексем, юнитов и упражнений (у примеров — `sort_order`)** сохраняет порядок файлов, чтобы ответы совпадали со статическими JSON.
> - **`content_meta`**: служебная таблица ключ–значение (`lexicon.locale`, `lexicon.userLevel` из источника сида, пока нет пользователей); сид пишет её последней, и её наличие означает «контент загружен» (иначе эндпоинты отвечают 503).
> - **`owner_user_id`** (и всё, что связано с пользователями и плейлистами) ждёт миграции пользователей; разделы 3–4 по-прежнему проект.
> - **Омонимы — открытый вопрос.** Уникальность `(headword, part_of_speech)` (в БД — уникальный индекс по `headword` и `coalesce(part_of_speech, '')`) запрещает две лексемы с одинаковой формой и частью речи, например `die Bank` (скамейка) и `die Bank` (банк). Решение (отдельный признак значения / `sense` в ключе) не принято, в бэклоге.

## 1. Главное решение: одна таблица лексем, а не «слова» и «фразы» отдельно

Задача описывает лексикон как две таблицы: слова и словосочетания. Технически их выгоднее держать в одной таблице `lexemes` с дискриминатором `kind`, а специфику выносить в дочерние таблицы.

Причины:

- Плейлист, прогресс, привязка к дням и переводы одинаковы для слова и для фразы. При двух таблицах каждая из этих связей удваивается, и любой запрос «что я учу сегодня» превращается в `UNION`.
- Пользовательские записи (пункт 5 задачи) тоже бывают и словами, и фразами. С одной таблицей это одна строка с `owner_user_id`.
- Граница между словом и фразой размыта: `Grüß Gott` — фраза, `Handy` — слово, а `zu Fuß gehen` — спорно. Дискриминатор позволяет менять решение без миграции схемы.

Специфичные для части речи поля (артикль, формы глагола) живут в отдельных таблицах 1:1 — это классическая class-table inheritance. Альтернатива с `jsonb`-колонкой гибче, но теряет проверки на уровне БД, а набор частей речи в немецком фиксирован и меняться не будет.

## 2. Таблицы

### `lexemes` — общий ствол

```sql
CREATE TYPE lexeme_kind AS ENUM ('word', 'phrase');
CREATE TYPE cefr_level  AS ENUM ('A1', 'A2', 'B1', 'B2', 'C1');
CREATE TYPE part_of_speech AS ENUM (
  'noun', 'verb', 'adjective', 'adverb', 'pronoun', 'preposition',
  'conjunction', 'numeral', 'particle', 'interjection', 'expression'
);

CREATE TABLE lexemes (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind              lexeme_kind    NOT NULL,
  level             cefr_level     NOT NULL,
  headword          text           NOT NULL,
  part_of_speech    part_of_speech,
  is_austrian       boolean        NOT NULL DEFAULT false,
  standard_variant  text,
  image_url         text,
  audio_url         text,
  owner_user_id     uuid REFERENCES users (id) ON DELETE CASCADE,
  created_at        timestamptz    NOT NULL DEFAULT now(),
  updated_at        timestamptz    NOT NULL DEFAULT now()
);

CREATE INDEX lexemes_level_idx ON lexemes (level) WHERE owner_user_id IS NULL;
CREATE INDEX lexemes_owner_idx ON lexemes (owner_user_id) WHERE owner_user_id IS NOT NULL;
CREATE UNIQUE INDEX lexemes_catalog_headword_idx
  ON lexemes (headword, part_of_speech) WHERE owner_user_id IS NULL;
```

`owner_user_id IS NULL` означает запись общего каталога, иначе — личная запись пользователя. Это то, что на фронтенде уже реализовано как «свои слова в общем индексе»: единый тип везде ниже по течению.

`standard_variant` — для австрицизмов: у `Erdapfel` там `Kartoffel`. Отдельная колонка, а не пример, потому что это свойство слова и по нему строится отдельный набор в тренажёре.

`level` — свойство самой лексемы, а не связки с днём: `Haus` остаётся A1 независимо от того, на каком занятии его проходят. На этом же поле стоит правило доступа из пункта 2 задачи.

### `lexeme_nouns` — артикль и формы существительного

```sql
CREATE TYPE german_article AS ENUM ('der', 'die', 'das');

CREATE TABLE lexeme_nouns (
  lexeme_id uuid PRIMARY KEY REFERENCES lexemes (id) ON DELETE CASCADE,
  article   german_article NOT NULL,
  plural    text,
  genitive  text
);
```

`plural IS NULL` — значимое состояние, а не пропуск данных: у `Wasser`, `Fleisch`, `Milch` множественного числа нет, и тренажёр множественного числа обязан их пропускать. Если понадобится различать «нет формы» и «ещё не заполнено», добавляйте `has_plural boolean NOT NULL DEFAULT true` — но пока в дампе таких случаев ровно пять и все они Singularetantum.

### `lexeme_verbs` — формы глагола

```sql
CREATE TYPE german_auxiliary AS ENUM ('haben', 'sein');

CREATE TABLE lexeme_verbs (
  lexeme_id    uuid PRIMARY KEY REFERENCES lexemes (id) ON DELETE CASCADE,
  auxiliary    german_auxiliary NOT NULL,
  is_separable boolean NOT NULL DEFAULT false,
  is_irregular boolean NOT NULL DEFAULT false,
  present_ich  text NOT NULL,
  present_du   text NOT NULL,
  present_er   text NOT NULL,
  present_wir  text NOT NULL,
  present_ihr  text NOT NULL,
  present_sie  text NOT NULL,
  praeteritum  text NOT NULL,
  partizip_2   text NOT NULL
);
```

Формы Präsens вынесены в шесть отдельных колонок, а не в общую таблицу «лексема-форма-лицо-число». Общая таблица гибче, но немецкая парадигма фиксирована и мала, а карточке слова нужна именно готовая таблица шести форм — при нормализованном варианте каждый показ слова стоил бы джойна с шестью строками и сборкой на приложении. Если позже появятся Konjunktiv II и Imperativ, они добавятся такими же колонками.

### `lexeme_adjectives`

```sql
CREATE TABLE lexeme_adjectives (
  lexeme_id   uuid PRIMARY KEY REFERENCES lexemes (id) ON DELETE CASCADE,
  comparative text,
  superlative text
);
```

### `lexeme_translations` — перевод под язык пользователя

```sql
CREATE TABLE lexeme_translations (
  lexeme_id uuid NOT NULL REFERENCES lexemes (id) ON DELETE CASCADE,
  locale    text NOT NULL,
  value     text NOT NULL,
  PRIMARY KEY (lexeme_id, locale)
);
```

Это ответ на пункт 6. Перевод — не колонка лексемы, а отдельная строка на язык. API отдаёт уже выбранный перевод строкой, фронтенд про остальные языки не знает и не должен знать: иначе каждый ответ раздувается на все локали, а клиент берёт на себя выбор, который проще сделать одним `WHERE locale = $1` в запросе.

`locale` — `text`, а не enum: список языков интерфейса будет меняться чаще, чем схема, и добавление украинского не должно быть миграцией типа.

Запрос всегда должен иметь фолбэк, иначе новый язык обнулит выдачу:

```sql
SELECT COALESCE(t.value, fallback.value) AS translation
FROM lexemes l
LEFT JOIN lexeme_translations t        ON t.lexeme_id = l.id AND t.locale = $1
LEFT JOIN lexeme_translations fallback ON fallback.lexeme_id = l.id AND fallback.locale = 'en'
```

### `lexeme_examples` — предложения с этим словом

```sql
CREATE TABLE lexeme_examples (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  lexeme_id  uuid NOT NULL REFERENCES lexemes (id) ON DELETE CASCADE,
  text       text NOT NULL,
  audio_url  text,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE lexeme_example_translations (
  example_id uuid NOT NULL REFERENCES lexeme_examples (id) ON DELETE CASCADE,
  locale     text NOT NULL,
  value      text NOT NULL,
  PRIMARY KEY (example_id, locale)
);
```

Примеров может быть несколько — отсюда отдельная таблица, а не колонка. Переводы примеров локализуются тем же способом, что и переводы лексем.

### `lexeme_units` — привязка к дням курса

```sql
CREATE TABLE lexeme_units (
  lexeme_id uuid NOT NULL REFERENCES lexemes (id) ON DELETE CASCADE,
  day       int  NOT NULL,
  PRIMARY KEY (lexeme_id, day)
);
```

Связь многие-ко-многим: одно слово встречается и на дне 3, и на недельном повторении дня 7.

## 3. Плейлисты

```sql
CREATE TABLE playlists (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title      text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE playlist_items (
  playlist_id uuid NOT NULL REFERENCES playlists (id) ON DELETE CASCADE,
  lexeme_id   uuid NOT NULL REFERENCES lexemes (id) ON DELETE CASCADE,
  position    int  NOT NULL,
  PRIMARY KEY (playlist_id, lexeme_id)
);

CREATE INDEX playlists_user_idx ON playlists (user_id);
```

Плейлисты приватны: все запросы обязаны фильтровать по `user_id` из сессии, а не принимать его из тела запроса. Элемент плейлиста всегда ссылается на лексему — разницы между «словом из каталога» и «своей записью» здесь нет, она выражена через `lexemes.owner_user_id`. Именно поэтому пользовательские записи не стоит выносить в отдельную таблицу: иначе `playlist_items` пришлось бы делать с двумя взаимоисключающими внешними ключами.

## 4. Прогресс

```sql
CREATE TYPE trainer_mode AS ENUM ('translation', 'gender', 'plural');

CREATE TABLE lexeme_progress (
  user_id      uuid NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  lexeme_id    uuid NOT NULL REFERENCES lexemes (id) ON DELETE CASCADE,
  mode         trainer_mode NOT NULL,
  known_at     timestamptz,
  missed_count int NOT NULL DEFAULT 0,
  PRIMARY KEY (user_id, lexeme_id, mode)
);
```

Прогресс принадлежит паре «пользователь + лексема + режим», а не набору, в котором слово встретилось. Выученное на дне 2 `möchten` не должно всплывать заново в плейлисте, куда его тоже положили. Прогресс набора считается пересечением его состава с этой таблицей.

## 5. Уровень пользователя и правило доступа

```sql
ALTER TABLE users ADD COLUMN current_level cefr_level NOT NULL DEFAULT 'A1';
```

Правило из пункта 2: пользователь видит лексемы своего уровня и всех предыдущих, но не следующих. Уровни упорядочены, поэтому сравнение делается по порядковому номеру enum:

```sql
WHERE l.level <= $current_level     -- enum сравнивается в порядке объявления
  AND (l.owner_user_id IS NULL OR l.owner_user_id = $user_id)
```

Важно: это правило продуктовое, а не про безопасность — в нём нет чужих данных, только ещё не открытый материал. Поэтому его допустимо держать в запросе выдачи. Фильтр `owner_user_id`, наоборот, защищает приватность и обязан стоять в каждом запросе без исключений.

## 6. Что отдаёт API

Ответ `GET /api/lexicon?level=A2` собирается в одну плоскую структуру — именно её сейчас изображает `public/data/lexicon.json`:

```jsonc
{
  "locale": "en",              // язык, на котором пришли переводы
  "userLevel": "A2",           // уровень пользователя на момент ответа
  "lexemes": [
    {
      "id": "...",
      "kind": "word",
      "level": "A1",
      "headword": "Tag",
      "partOfSpeech": "noun",
      "translation": "day",    // уже выбранный перевод, не словарь локалей
      "isAustrian": false,
      "standardVariant": null,
      "imageUrl": null,
      "audioUrl": null,
      "dayIds": [1],
      "noun": { "article": "der", "plural": "die Tage", "genitive": "des Tages" },
      "examples": [
        { "id": "...", "text": "Guten Tag!", "translation": "Good day!", "audioUrl": null }
      ]
    }
  ]
}
```

Смена языка интерфейса означает перезапрос лексикона — так и задумано в пункте 6. Клиент не кэширует переводы между локалями.

## 7. Миграция текущего дампа

> **Неактуально с 2026-12-24.** Дамп из Notion снят вместе с прежним курсом. Раздел оставлен как история: он объясняет, каких полей (уровень, формы, управление) не хватало словам.

В `public/data/words.json` лежат 208 слов из Notion. Соответствие полей:

| words.json           | Куда переезжает                                  |
| -------------------- | ------------------------------------------------ |
| `id`                 | `lexemes.id` (uuid из Notion сохраняется)         |
| `term`               | `lexemes.headword`                                |
| `gender` / `article` | `lexeme_nouns.article`                            |
| `plural`             | `lexeme_nouns.plural` (артикль в строке уже есть) |
| `partOfSpeech`       | `lexemes.part_of_speech` (нужен маппинг, ниже)    |
| `translation`        | `lexeme_translations (locale = 'ru')`             |
| `example`            | `lexeme_examples.text`                            |
| `exampleTranslation` | `lexeme_example_translations (locale = 'ru')`     |
| `unit` (`Lektion N`) | не переносится напрямую, см. ниже                 |
| `isAustrian`         | `lexemes.is_austrian`                             |

Три вещи, которые дамп не закрывает и которые придётся заполнять отдельно:

1. **Уровень.** В текущих данных его нет вообще. Все 208 слов — материал A1–A2, но разложить их точно можно только вручную или по дню курса, на котором слово впервые встречается.
2. **Формы глаголов.** В дампе их нет: у 31 глагола есть только инфинитив и перевод. Таблица форм на карточке слова до заполнения будет пустой.
3. **Части речи.** В Notion они записаны строками вроде `Verb + Dativ`, `Präp + Akk`, `Verb + Modal` — это часть речи плюс управление. При переносе часть речи идёт в `part_of_speech`, а управление стоит сохранить отдельной колонкой `government text` на `lexemes` или в `lexeme_verbs`, иначе информация потеряется.

Поле `unit` (`Lektion 1…12`) — это нумерация из личной базы Notion, она не совпадает с днями курса: день 1 состоит из 18 слов Lektion 1 плюс одно из Lektion 6, а дни 7 и 14 — недельные повторения на 105 и 83 слова. Переносить его в `lexeme_units` напрямую нельзя; связь с днями нужно брать из `units.json`, где состав дня задан явными списками id.

## 8. Открытые вопросы

- **Уровень у фразы.** Сейчас `level` обязателен для любой лексемы. Если окажется, что одну и ту же фразу уместно давать на разных уровнях, поле переедет в `lexeme_units`.
- **Аудио.** Колонки `audio_url` заведены, но чем они наполняются — синтезом или записью носителя — решение не принято. От этого зависит, нужна ли отдельная таблица вариантов озвучки (мужской/женский голос, австрийский/стандартный выговор).
- **Картинки.** `image_url` рассчитан на внешнее хранилище (S3-совместимое). Если картинок будет много, понадобится таблица ассетов с размерами и alt-текстом на каждом языке — сейчас alt придётся собирать из `headword`.
