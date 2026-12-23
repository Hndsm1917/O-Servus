# Code Review Log

Этот файл заполняется Reviewer-агентом. Developer-агент не пишет сюда.

---

## Формат записи

```markdown
### [ДАТА] [СТАТУС] — <описание что проверялось>

**Проверяющий:** <agent-id или имя>
**Статус:** ✅ APPROVED | ⚠️ WARNINGS | ❌ REJECTED

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `path/to/file.ts` | Описание проблемы | 🔴 Критично / 🟡 Важно / ⚪ Стиль | ✅ / ❌ |

**Вердикт:** <итог и рекомендации>
```

---

<!-- Reviewer-агент добавляет записи ниже этой линии -->

### [2026-12-23] ⚠️ WARNINGS — C1–C2: GitHub Actions CI + GitHub Pages demo deploy (`chore/ci-and-deploy`)

**Проверяющий:** reviewer
**Статус:** ⚠️ WARNINGS

| Файл | Проблема | Серьёзность | Исправлено |
|---|---|---|---|
| `.github/workflows/deploy.yml:3-6,31-38` | Деплой не зависит от CI: на push в `main` запускается параллельно с `ci.yml` и делает только install + build. Коммит с красными тестами или битыми данными всё равно опубликуется. Предложено: `needs` на переиспользуемый CI (`workflow_call`) или `workflow_run` | 🟡 Важно | ✅ e9363d7 |
| `.github/workflows/deploy.yml:12-15` | `pages: write` и `id-token: write` выданы на уровне workflow, их получает и build-job с `pnpm install`. Нужны только job `deploy` | ⚪ Стиль | ✅ e9363d7 |
| `.github/workflows/deploy.yml:34-38` | Base href вычисляется из имени репозитория. С custom domain сайт отдаётся с `/` и ломается. Предложено: брать `steps.pages.outputs.base_path` | ⚪ Стиль | ✅ e9363d7 |
| `.github/workflows/ci.yml:8-10` | `cancel-in-progress: true` отменяет прогоны и для push в `main`/`dev`, у коммита не остаётся статуса. Предложено: отменять только для pull_request | ⚪ Стиль | ✅ e9363d7 |

**Вердикт:** Можно мержить, блокирующих замечаний нет. Локально зелёные lint / lint:styles / typecheck / test / build. `--frozen-lockfile` проверен в изолированной копии, артефакт `apps/web/dist/o-servus/browser` и `<base href="/O-Servus/">` подтверждены сборкой, все data-URL относительные, поэтому deep links через `404.html` работают. Права и `concurrency: pages` соответствуют официальному шаблону. Изменены только файлы в `.github/**`, в зоне `platform`. До первого деплоя: Settings → Pages → Source: GitHub Actions.
