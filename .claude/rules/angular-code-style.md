---
description: Angular/TypeScript code style rules for O-Servus
paths: ["apps/web/src/**/*.ts", "apps/web/src/**/*.html"]
trigger: always_on
---

# Angular & TypeScript Rules

## Компоненты

- Только standalone компоненты (`standalone: true`).
- `changeDetection: ChangeDetectionStrategy.OnPush` во всех компонентах, включая корневой `App`.
- Не используй `NgModules` — проект полностью на standalone API.
- Шаблон в отдельном файле `.html`, стили в `.scss`, не инлайн.
- Декоратор `@Component` всегда содержит `selector`, `templateUrl`, `styleUrl`.

## Сигналы и состояние

- Используй `signal()`, `computed()`, `effect()` для локального состояния компонентов.
- `BehaviorSubject` не используется ни в компонентах, ни в сервисах: состояние — `signal()`; для RxJS-интеропа — `toObservable()` / `toSignal()`.
- Не используй `ChangeDetectorRef.detectChanges()` — переходи на signals.
- Доступ к `localStorage` — только через `persistedSignal` / `readStorage` / `writeStorage` из `core/storage`.

## Типизация

- `any` запрещён. Используй `unknown` и сужай тип через type guard.
- Все публичные методы сервисов должны иметь явные возвращаемые типы.
- Формы объектов — `interface` (как в `@o-servus/shared`); union-типы и алиасы (в том числе дискриминированный `Exercise`) — `type`.

## Импорты

- Все импорты Angular из `@angular/core`, `@angular/common`, `@angular/router` и т.д.
- Импорты проекта через относительные пути (`./`, `../`), не через aliases.
- Порядок импортов: Angular → RxJS → сторонние → внутренние проекта.

## Запрещено

- Не используй `document.querySelector` или прямые DOM-манипуляции — используй Angular refs.
- Не используй `eval()` или `Function()`.
- Не логируй данные пользователя или токены (`console.log` с чувствительными данными).
- Не добавляй новые npm-пакеты без явного обсуждения в `progress.md`.
