---
title: "Архитектура O-Servus: обзор и карта модулей"
tags:
  - architecture
  - visual
  - modules
  - overview
updated: 2026-11-24
---

# 🗺️ Архитектура O-Servus: Карта модулей и подсистем

Документ описывает техническую структуру платформы **O-Servus** в формате монорепозитория (`pnpm workspaces`), связывая продуктовые требования из [[prd]] с конкретными модулями и пакетами.

> [!TIP]
> Рядом с этим документом лежит интерактивный холст **`docs/architecture.canvas`**. Откройте его в Obsidian для визуального зума и перемещения между модулями.

---

## 1. Интерактивная архитектурная диаграмма

```mermaid
flowchart TB
    %% --- Слой бизнес-видения (PRD) ---
    subgraph Vision["🎯 1. Продуктовые контуры (docs/prd.md)"]
        direction LR
        B2B["🏢 B2B Контур (HR & Бизнес)\n• Онбординг иностранных смен\n• Импорт глоссариев и RAG по регламентам\n• Конструктор рабочих симуляций\n• HR Readiness Dashboard"]
        B2C["👤 B2C Контур (Частные ученики)\n• Самостоятельное изучение A1–B2\n• Австрийский диалект (Austriazismen)\n• Бытовая интеграция (AMS, врач, аренда)\n• Подготовка к экзаменам (ÖIF, Goethe)"]
    end

    %% --- Слой монорепозитория ---
    subgraph Monorepo["📦 2. Монорепозиторий (pnpm workspaces)"]
        direction TB

        %% --- Shared-пакет ---
        subgraph Shared["packages/shared (@o-servus/shared)"]
            SharedModels["📐 Доменные модели и контракты:\n• Word, WordGender, WordArticle\n• Unit, TheoryBlock, Exercise\n• Lexeme, LexemeView, CefrLevel\n• Tenant, UserRole, Scenario, VocabItem"]
        end

        %% --- Фронтенд ---
        subgraph WebApp["apps/web (@o-servus/web — Angular 22)"]
            direction TB
            Landing["🌐 Landing Page\n• Split-Intent Hero (B2C / B2B)\n• Zero-Friction Demo Sandbox (<3 реплики)\n• ROI-калькулятор для HR"]
            
            subgraph Features["Features (Обучение)"]
                Words["📇 Words Trainer\n• Дрилл артиклей, перевода, множественного числа\n• Пользовательские плейлисты"]
                Lexicon["📖 Lexicon Module\n• Единый каталог лексем A1–C1\n• Таблицы форм (глаголы, сущ., прил.)\n• Продуктовый гейтинг по уровням"]
                Units["📅 Units & Exercises\n• Дни курса (теория + упражнения)\n• Раннеры: transform, gap-fill, MC, speaking"]
                Roadmap["🗺️ Roadmap\n• Карта тем и экзаменационных модулей"]
            end

            subgraph Core["Core (Инфраструктура фронтенда)"]
                I18n["🌍 i18n: LocaleService (de, en)\n(в перспективе: uk, ro, tr, ar)"]
                Theme["🎨 ThemeService: Light, Dark, High-Contrast"]
                Resizer["📱 ResizerService: Адаптивный font-size (em)"]
                DevNav["🧭 DevNav: Навигация для разработки"]
            end
        end

        %% --- Бэкенд ---
        subgraph ApiApp["apps/api (@o-servus/api — NestJS + Kysely + PostgreSQL; реализован только API контента, остальное — план)"]
            direction TB
            Auth["🔐 Auth & Multi-Tenancy\n• Изоляция по tenant_id (Row-Level Security)\n• RBAC: superadmin, hr_admin, trainee, b2c"]
            VoiceEngine["🎙️ Core Voice Engine\n• WebSockets / WebRTC потоковый пайплайн\n• STT → LLM (Claude) → TTS (Австрийские голоса)\n• Целевая задержка < 1.5 сек"]
            DomainRAG["📑 B2B Domain Engine\n• Парсинг PDF/DOCX регламентов\n• RAG и автоматическое извлечение терминов\n• Генератор сценариев диалогов"]
            FinOps["💶 FinOps & Telemetry\n• Контроль расхода токенов и минут аудио\n• Расчёт себестоимости (€ / юзер, € / тенант)"]
        end
    end

    %% --- Слой инфраструктуры ---
    subgraph Infra["☁️ 3. Инфраструктура и хранилище"]
        DB[(PostgreSQL + RLS\n• Реляционные связи\n• JSONB для Exercise\n• Векторные эмбеддинги для RAG)]
        CDN["Глобальный CDN\n(Cloudflare Pages / Netlify)\n• Статика фронтенда\n• 0ms cold-start, $0/мес"]
    end

    %% --- Потоки и зависимости ---
    Vision -.-> Landing
    WebApp -->|импорт типов| Shared
    ApiApp -->|импорт типов| Shared
    Landing --> Features
    Features --> Core
    WebApp -.->|статический билд| CDN
    ApiApp -->|Kysely / Drizzle| DB
```

---

## 2. Разбор модулей монорепозитория

### 2.1. `packages/shared` (`@o-servus/shared`)
Центральное хранилище контрактов между всеми частями платформы:
* **Модели лексики:** `Word`, `WordGender`, `Lexeme`, `LexemeExample`, `NounForms`, `VerbForms`.
* **Модели обучения:** `Unit`, `TheoryBlock`, `Exercise` (дискриминированное объединение 6 форматов), `Roadmap`.
* **B2B-модели (по [[prd]] §5):** `Tenant`, `TenantMembership`, `Scenario`, `VocabItem`, `SimulationSession`.

---

### 2.2. `apps/web` (`@o-servus/web`)
Клиентское приложение на **Angular 22** (Standalone Components, Signals, SCSS/BEM, OnPush).

| Слой / Модуль | Расположение | Описание |
|---|---|---|
| **Landing** | `src/app/features/landing/` | Публичная воронка: Split-Intent экран (B2C vs B2B), калькулятор текучки, голосовой интерактивный demo-виджет. |
| **Words Trainer** | `src/app/features/learning/words/` | Тренажёр лексики: дрилл рода (`der/die/das`), перевод, множественное число, плейлисты. |
| **Lexicon** | `src/app/features/learning/lexicon/` | Интерактивный словарь: фильтры по уровням A1–C1, парадигмы склонения и спряжения. Подробнее в [[lexicon-data-model]]. |
| **Units & Exercises** | `src/app/features/learning/units/` | Пошаговое обучение по дням курса. Архитектура раннеров описана в [[exercises-architecture]]. |
| **Roadmap** | `src/app/features/learning/roadmap/` | Карта тем подготовки к языковым сертификатам (ÖIF/Goethe). |
| **Legal** | `src/app/features/legal/` | `/impressum` и `/datenschutz` на немецком. Данные владельца только в `legal.config.ts`; `scripts/legal-pages.test.mjs` сверяет текст с ключами `localStorage` и с `signupsEndpoint`. |
| **Core** | `src/app/core/` | Инфраструктурные сервисы: локализация (`LocaleService`), темы (`ThemeService`), масштабирование (`ResizerService`), названия страниц и фокус при навигации (`PageTitleStrategy`, `PageNavigation`), хранилище (`core/storage`: `persistedSignal` — единственная точка доступа к `localStorage`). |

---

### 2.3. `apps/api` (`@o-servus/api`)
Бэкенд-сервер платформы: **NestJS 12 + Kysely + PostgreSQL**. Сейчас реализован API контента (лексикон, юниты, упражнения; см. [`apps/api/README.md`](../apps/api/README.md)); перечисленные ниже возможности — план, их в коде нет.

* **Multi-Tenancy & RLS:** изоляция данных корпоративных клиентов на уровне СУБД по `tenant_id`.
* **Voice Streaming Engine:** потоковый аудио-пайплайн поверх WebSockets (Speech-to-Text → LLM-генерация реплики → Text-to-Speech с австрийским выговором).
* **B2B Domain Engine:** модуль загрузки производственных инструкций компаний и автоматического составления глоссариев.
* **FinOps:** защита маржинальности и телеметрия затрат на API в реальном времени.

Детали развёртывания и архитектуры описаны в [[backend-architecture]] и [[deployment-guide]].

---

## 3. Навигация по документации

* [[prd]] — Исходное техническое задание и продуктовая спецификация (v1.0).
* [[backend-architecture]] — Обоснование стека бэкенда, БД и критерии перехода на API.
* [[exercises-architecture]] — Спецификация форматов упражнений и скриптов генерации.
* [[lexicon-data-model]] — Реляционная схема лексикона и австрийских соответствий.
* [[deployment-guide]] — Docker, CI/CD, Hetzner VPS, Caddy и безопасность.
* [[index]] — Главный индекс базы знаний.
