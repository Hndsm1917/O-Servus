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

- Цвета, типографику и spacing берём из `src/styles/_tokens.scss`. Не хардкодь цвета.
- Брейкпоинты — через миксины из `src/styles/_mixins.scss`.
- Новые токены добавляй в `_tokens.scss`, а не локально в компонент.

## Единицы измерения

- Используй `em` для размеров внутри компонентов — Resizer конвертирует `font-size` на корне.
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
