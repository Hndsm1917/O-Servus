---
description: SCSS and BEM naming rules for O-Servus
paths: ["apps/web/src/**/*.scss"]
trigger: always_on
---

# SCSS & BEM Rules

## Именование

- Строго BEM: `block__element--modifier`. Stylelint (`stylelint-selector-bem-pattern`) проверяет автоматически.
- Имя блока = имя компонента в kebab-case: `words-trainer`, `landing-hero`.
- Не используй ID-селекторы (`#id`) в компонентных стилях.
- Не используй `!important` — если нужен, это признак архитектурной проблемы.

## Переменные и токены

- Цвета, типографику и spacing берём из `packages/styles/_tokens.scss`. Не хардкодь цвета.
- Брейкпоинты — через миксины: `@use '@o-servus/styles/mixins' as mixins`.
- Новые токены добавляй в `_tokens.scss`, а не локально в компонент.
- Вид лендинга и обучения различается только токенами: `packages/styles/_surfaces.scss`, атрибут `data-surface="landing|learning"`. Не пиши в компонентах условий «если это лендинг». Правила и роли — в `docs/design-system.md`.
- Новая пара «текст / фон» — строка в `PAIRS` в `scripts/check-contrast.mjs`; `pnpm check:contrast` должен быть зелёным (его гоняет и `pnpm test:scripts` в CI).
- В `_tokens.scss` и `_surfaces.scss` только плоские блоки `селектор { --токен: значение; }`: их разбирает проверка контраста.

## Единицы измерения

- Используй `em` для размеров внутри компонентов. Базовый размер задаёт поверхность в `_surfaces.scss`: лендинг растёт с окном через Resizer, обучение всегда `1rem`. Сам `font-size` поверхности в компонентах не переопределяй.
- `px` допустим только для border, border-radius и box-shadow.
- `rem` — только для глобальных стилей в `styles.scss`.

## Структура файла

```scss
// 1. Переменные компонента (если есть)
// 2. Блок (корневой селектор)
// 3. Элементы (__element)
// 4. Модификаторы (--modifier)
// 5. Состояния (:hover, :focus, :disabled)
// 6. Media queries (в конце)
```

## Запрещено

- Вложенность больше 3 уровней.
- Глобальные селекторы внутри компонентного файла (`:global`, `::ng-deep` — исключение только для third-party).
- Дублирование стилей — проверь `_components.scss` перед написанием нового кода.
