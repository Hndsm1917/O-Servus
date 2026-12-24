# Product requirements

> **Status:** product vision; only the site, the lexicon and the content admin exist today · **Updated:** 2026-12-24

This document describes the product O-Servus should become. What the code does now is in the [architecture](./architecture.md), the order of the current work in [`progress.md`](../progress.md). Commercial terms, limits per plan and calculations are not part of this repository.

| | |
|---|---|
| Positioning | Workforce onboarding and German training for international employees |
| Market | Upper Austria first, then the rest of Austria and the DACH region |
| Principle | One core, several tenants, companies first (B2B) |

## Two audiences, one core

The core holds the lexicon, the exercises and spaced repetition; live voice with quotas and cost tracking comes later. Two products use it:

1. **Companies (B2B), the priority.** Employers and temp agencies (*Zeitarbeit*) in manufacturing, logistics, retail and hospitality bring international staff up to speed in the language of their workplace.
2. **Learners (B2C), the second channel.** People who study Austrian German for daily life and for the exams. The free word trainer and the lexicon exist. Paid plans wait until company pilots have proved the demand.

### Roles

| Role | Scope | Can do |
|---|---|---|
| `platform_superadmin` | everything | manage tenants, base content, prompts, limits and quotas |
| `b2b_hr_admin` | one company | manage staff, import a glossary, see the aggregated report |
| `b2b_shift_lead` | one department | see the aggregated readiness of the shift, test and approve the content |
| `b2b_trainee` | one company | train with the situations and the glossary of the company, in the own language |
| `b2c_learner` | no tenant | study alone: words, lexicon, exercises, recorded audio |

Data is isolated by `tenant_id` and Row-Level Security in PostgreSQL.

### Life of an account

- **Joining a company.** The HR admin sends an invite link or uploads a list. The new account gets the role `b2b_trainee` and the tenant of the employer.
- **Leaving a company.** The account is not deleted. It becomes a `b2c_learner` without a tenant and keeps its words and history. Live voice, once it exists, stays with the company.
- **Both at once (stage 3).** An employee can add a personal plan. Company reports never include personal study.

## Landing page

The landing page serves both audiences, with the pilot request of a company as the main action and the free word trainer as the second.

- **For companies:** international staff become productive faster and mentors have less to repeat. Action: ask for a pilot. Savings are presented as a result to be measured in the pilot, not as a promise.
- **For learners:** living Austrian German, from the checkout to the doctor. Action: start with the lexicon.
- **Data protection block:** hosting in the EU, a data processing agreement. Zero data retention is claimed only for providers where the contract confirms it.
- **Voice demo without sign-up (stage 2, together with live voice).** The first line is a recording, then two or three short replies by push-to-talk. It is protected by a bot check, a limit per visitor and a daily budget; when the budget is used up, the demo plays a recording.

Today the page addresses learners only.

## Company content

| Part | Stage 1 | Later |
|---|---|---|
| Occupation preset | one occupation, warehouse and dispatch work in manufacturing and logistics: its words and phrases and 15–20 typical situations as written exercises | more occupations after the first is proved |
| Glossary | import from CSV or JSON: German term, Austrian variant, simple explanation, context, job tag | editing in the browser |
| Documents | not included | upload of PDF and DOCX, terms suggested by AI |
| Spoken scenarios | not included | structured templates for live voice, then an editor with preview for HR |

The word trainer works on the glossary without any AI cost at runtime.

### Report for HR

The report shows completed exercises, activity per group and progress with the company's terms; with live voice also the remaining minutes. It is **aggregated only**. The platform does not score individual employees and does not judge whether someone fits a job. The reasons are data protection, Austrian labour law and the EU AI Act.

## Voice (stage 2)

Live voice was planned as the main attraction for learners. With companies first it can wait: a pilot needs the words of the workplace, not a conversation partner. This section describes the plan for the time after the first pilots.

- **Mode:** push-to-talk, not an open call. It copes with noise in a warehouse and with weak mobile networks, and it uses fewer minutes.
- **Pipeline:** speech recognition that handles A1–A2 accents, a fast and inexpensive language model with a sliding window (the last six to eight turns and a short summary), and an Austrian text-to-speech voice. Candidates are Deepgram Nova-3, a Claude Haiku or Gemini Flash model, and Azure `de-AT` voices. The choice is made after measuring.
- **Audio cache:** repeated phrases are synthesised once and served from storage.
- **Latency:** at most 1.5 seconds from releasing the button to the start of the answer.

### Quotas and cost tracking

Every session logs recognised seconds, model tokens, synthesised characters and cache hits, so the cost per user and tenant is known.

| Who | Live voice |
|---|---|
| Free learner, former employee | none |
| Paying learner (stage 3) | a monthly limit that can be extended |
| Company | a monthly pool shared by all seats, with notices at 80 % and 100 % |
| Demo on the landing page | a daily budget for the whole platform |

## Data

The content tables exist and are described in the [lexicon data model](./lexicon-data-model.md). The product adds:

| Entity | Purpose | Stage |
|---|---|---|
| `users` | account, native language, current level | 1 |
| `tenants` | company, seat limit, state of the pilot or contract; the voice pool follows in stage 2 | 1 |
| `tenant_memberships` | user, tenant, role, department, active or revoked | 1 |
| Company glossary | terms of one tenant with job tag. It should extend `lexemes` with an owner and not become a second word table | 1 |
| `scenarios` | spoken scenarios: title, track, prompt, target words, published or not; common or of one tenant | 2 |
| `simulation_sessions` | duration, usage and cost of a voice session, feedback | 2 |
| `tts_audio_cache` | text hash and voice, address of the audio | 2 |
| Progress | per user and word, see the design in the data model | 1 |
| `company_documents` | uploaded files and their state | 2 |
| `subscriptions` | plans of paying learners | 3 |

## Requirements

- **Data protection.** Databases and processing in the EU. A data processing agreement and rules for keeping and deleting recordings and transcripts exist before the first commercial use.
- **Labour law.** No automated assessment of individual employees. HR sees aggregated progress only.
- **Accessibility.** WCAG 2.2 AA, see the [design system](./design-system.md).
- **Mobile first.** The trainee works with one hand on a phone, with text from 16 px and an unstable connection.
- **Interface languages.** Today English and German. Stage 1 adds Hungarian and Romanian, with about 16,000 workers each in Upper Austria ([Chamber of Commerce, February 2026](https://www.biz-up.at/fileadmin/user_upload/Biz-up/Biz-up/6_News/2026/Q1/mgu-004-26-internationale-fachkraefte_draft_final.pdf)): first the translations of the words, then the interface. Croatian or Serbian, Polish, Ukrainian, Russian, Turkish and Arabic (right to left) follow, depending on the pilot groups.

## Stages

Demand is tested before the platform is built. The project is at stage 0. This repository holds the prototype and everything one learner needs alone, including a later login. The company part (tenants, company roles, glossaries, reports) is built in a private repository.

| Stage | Goal | Content | Done when |
|---|---|---|---|
| 0 | Prove the problem | talks with companies and their staff, a light prototype for one occupation | companies agree to a pilot |
| 1 | Narrow product for the pilot | accounts, tenants, one occupation with 15–20 situations, glossary import with the existing word trainer, aggregated report | pilots are used regularly and companies want to continue |
| 2 | Repeatable B2B | full compliance package, document upload, more languages; live voice by push-to-talk, the scenario editor and the voice demo if customers ask for them | several customers without custom work |
| 3 | Learners | paid plan, daily-life tracks (*Meldezettel*, *e-card*, *AMS*), automatic change to a personal account when someone leaves a company | – |
