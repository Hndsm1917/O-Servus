---
title: "O-Servus: Knowledge Map & Documentation Index"
tags:
  - moc
  - index
  - architecture
  - docs
updated: 2026-12-24
---

# 🗺️ O-Servus Knowledge Map

Добро пожаловать в базу знаний и архитектурный индекс проекта **O-Servus**. Документы связаны двусторонними ссылками (`[[wikilinks]]`) для удобной навигации в Obsidian и передачи контекста ИИ-агентам.

---

## 🎯 1. Продукт и видение (Product & Vision)

* **[[prd]]** — **Product Requirements Document (PRD v1.1)**:
  * Мультикластерная ИИ-платформа (B2C + B2B)
  * Ролевая модель доступа (`platform_superadmin`, `b2b_hr_admin`, `b2b_shift_lead`, `b2b_trainee`, `b2c_learner`)
  * Голосовой пайплайн (STT → LLM → TTS)
  * B2B Domain Engine (импорт глоссариев, RAG по регламентам, конструктор симуляций)
  * Схема базы данных с `tenant_id` и RLS

---

## 🏗️ 2. Техническая архитектура (Engineering & System Design)

* **[[architecture-overview]]** — **Интерактивная карта архитектуры и модулей**:
  * Граф связей монорепозитория (`apps/web`, `apps/api`, `packages/shared`, PRD, БД)
  * Детальный разбор каждого пакета и модуля
  * Визуальный холст: `docs/architecture.canvas` (открывается в Obsidian)
* **[[backend-architecture]]** — Архитектура бэкенда (частично реализована: `apps/api` — API контента на NestJS + Kysely + PostgreSQL):
  * Обоснование стека (Node.js/TypeScript, PostgreSQL, Kysely (выбран), NestJS (выбран))
  * Реляционная модель данных + JSONB для полиморфных сущностей
  * 4 критерия перехода на собственный API-сервер
  * Монорепозиторий pnpm workspaces
* **[[exercises-architecture]]** — Архитектура учебных упражнений:
  * Таксономия форматов (`transform`, `gap-fill`, `multiple-choice`, `free-production`, `speaking`, `word-drill`)
  * Модель данных `Exercise` (discriminated union)
  * Пайплайн пакетной AI-генерации упражнений по дням курса
* **[[admin-design]]** — Админка контента (в работе): слова, черновики, публикация, выгрузка в JSON вместо Notion
* **[[design-system]]** — Дизайн-система: две поверхности (лендинг и обучение), роли цвета, происхождение токенов, правила доступности
* **[[lexicon-data-model]]** — Модель данных лексикона:
  * Единый ствол лексем (`lexemes`) вместо разделения на слова и фразы
  * Формы частей речи (существительные, глаголы, прилагательные)
  * Локализация переводов и правила доступа по уровням CEFR (A1–C1)

---

## 🚀 3. Инфраструктура и деплой (DevOps & Deployment)

* **[[deployment-guide]]** — Практическое руководство по деплою:
  * PaaS (Railway / Render / Fly.io) vs VPS (Hetzner Cloud)
  * Настройка Docker, Caddy (авто-HTTPS), ротация бэкапов БД
  * Независимый деплой фронтенда (CDN) и бэкенда (Docker)
  * Защита маржинальности (FinOps) и DSGVO / GDPR комплаенс

---

## 🤖 4. Процесс разработки и агенты (Workflows & Agents)

* **[[ai-workflow]]** — Как репозиторий строится агентами (English): роли, владение файлами, ревью, реальные примеры
* **[[../.claude/rules/backend.md|.claude/rules/backend.md]]** — Правила бэкенда (`apps/api`: NestJS, Kysely, миграции, e2e-защита)
* **[[../apps/api/README.md|apps/api/README.md]]** — Как запустить API контента, эндпоинты, переменные окружения, решения
* **[[../AGENTS.md|AGENTS.md]]** — Конституция ИИ-агентов (роли, правила, обязанности)
* **[[../CLAUDE.md|CLAUDE.md]]** — Правила кодстайла (Angular 22, OnPush, Signals, BEM)
* **[[../progress.md|progress.md]]** — Актуальный статус спринтов и задач
