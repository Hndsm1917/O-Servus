---
description: Backend rules for apps/api (NestJS + Kysely + PostgreSQL)
paths: ["apps/api/**"]
trigger: always_on
---

# Backend Rules (`apps/api`)

Стек: NestJS 12 (ESM, сборка swc), Kysely + `pg`, PostgreSQL, zod для env, Vitest. Описание и эндпоинты — в [`apps/api/README.md`](../../apps/api/README.md).

## Структура и DI

- Один модуль на фичу: тонкий controller → (service) → repository + чистый `*.mapper.ts`.
- Здесь DI через **конструктор с `private readonly`** — так принято в Nest. Правило «только `inject()`» из `CLAUDE.md` относится к Angular-коду (`apps/web`), а не к `apps/api`.
- `any` запрещён (в `apps/api/eslint.config.js` `no-explicit-any` = error).
- В рантайме из `@o-servus/shared` только `import type`: собранный сервер не зависит от TS-исходников пакета.

## SQL и база

- SQL — **только в репозиториях**, в `seed/seed.repository.ts`, `database/` (`snapshot.ts`, `content-writer.ts`, `content-lock.ts`, `commands.ts`) и миграциях. Контроллеры валидируют вход пайпами и делегируют.
- Миграции Kysely: `src/database/migrations/NNNN_name.ts` с `up` **и рабочим `down`**, регистрируются в `migrations/index.ts`. Применяются только скриптами (`pnpm db:migrate`, `pnpm db:migrate:down`, `pnpm db:reset`), никогда при старте приложения и никогда руками через `psql`.
- Типы строк — `src/database/db.generated.ts` (`pnpm --filter @o-servus/api db:codegen`), файл коммитится.
- Сид идемпотентен (повторный запуск ничего не пишет) и выполняется в одной транзакции. После первой правки в админке он отказывается работать: источник теперь база. Не обходи эту защиту.
- Правки админки идут только через `AdminService.change` → `AdminRepository.change`: общая с сидом блокировка, отметка «контент правили», при первой правке выпуск исходного курса. Каждая правка слова поднимает его `version`; номер не сбрасываем, иначе старая вкладка сотрёт новую работу.
- Ученик видит только выпуск (`content_releases`). Черновики и таблицы слов наружу не отдаём.
- Правила «слово готово» — в одном файле `admin/lexeme-rules.ts`; его же читает `scripts/validate-data.mjs`, поэтому в нём только `import type`.
- Контент читается в одном read-only снимке (REPEATABLE READ), чтобы параллельный сид не смешал данные в ответе.

## Конфигурация и секреты

- Админка (`/api/admin`) включается `ADMIN_ENABLED=true`, пока без входа: API слушает только `127.0.0.1` и не стартует в production. Не ослабляй это до появления входа.
- Env валидируется при старте через zod (`src/config/app-config.ts`); при ошибке — читаемое сообщение и выход. Значения в лог не печатаются.
- Секреты только из окружения / `.env` (в git не попадает). В `.env.example` — только локальные значения без секретов. Реальные пароли не коммитить, в `docker-compose.yml` пароль задаётся через `POSTGRES_PASSWORD` с локальным значением по умолчанию.

## Ошибки и HTTP

- Каждый параметр запроса валидируется; неизвестный id → 404, битый ввод → 400, а не 500.
- Недоступная БД (SQLSTATE) → 503 через `common/unavailable.filter.ts`; «контент не загружен» → 503 по проверке `isContentLoaded` из `database/snapshot.ts` (бросается в `units.controller` / `lexicon.service`). Не пустой 200 и не зависание.
- Ответы эндпоинтов описаны в OpenAPI (`/api/docs`); при изменении ответа обновляй схемы в `common/openapi-schemas.ts`.

## Тесты

- `pnpm --filter @o-servus/api test` — unit-тесты без БД (входят в корневой `pnpm test`).
- `pnpm test:e2e` — HTTP + БД из `DATABASE_URL`. Набор **откатывает все миграции**, поэтому он отказывается работать, если имя БД не содержит `test` (или нет `CI=true` / `E2E_ALLOW_ANY_DB=1`). Не снимай эту защиту и не запускай e2e на dev-базе с данными.
- У e2e свой маленький курс в `apps/api/test/fixtures/data`: ответы эндпоинтов сравниваются с ним как JSON-значения, правка контента тесты не ломает.

## Перед коммитом

```bash
pnpm lint && pnpm typecheck && pnpm test && pnpm build:api
createdb o_servus_test && DATABASE_URL=postgres:///o_servus_test pnpm test:e2e   # при изменениях в БД и эндпоинтах
```
