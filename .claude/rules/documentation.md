---
description: Rules for every Markdown file in O-Servus
paths: ["**/*.md"]
trigger: always_on
---

# Documentation rules

The repository is public. The reader is an engineer who opens it for the first time and has no access to our chats.

## Language and form

- English only. German appears as course content or as a legal or product term.
- One H1, then headings in sentence case. Agent definitions have no H1: their text is a prompt. No emoji and no numbering in headings; numbered sections only where code refers to them (`docs/lexicon-data-model.md`, `docs/admin-design.md`).
- Every file in `docs/`, except the index, starts with a status line under the H1: `> **Status:** … · **Updated:** YYYY-MM-DD`. Change the date with the text.
- Front matter only in `.claude/`, where a tool reads it.
- Relative Markdown links, no `[[wikilinks]]`. Code fences name their language, except directory trees and plain diagrams. Diagrams are Mermaid, so GitHub renders them.
- Short sentences and tables for facts. No marketing adjectives.

## Content

- Describe what the code does today and check it against the code first. Plans go into a section called "Not built yet".
- One fact lives in one file; the others link to it. The map is [`docs/README.md`](../../docs/README.md).
- Do not keep history in the text ("previously", "since Wave 3"). Git keeps it. The exceptions are `progress.md`, `docs/ai-workflow.md` and `drafts/checks.md`, which are records.
- When a document describes something that no longer exists, delete it in the commit that removes the thing.
- Record a decision together with its reason and the option that was turned down.
- Never write personal data, secrets, prices, margins or sales plans. Business notes stay in `drafts/.local/`, which is not in git.

## Before the commit

- Relative links and the commands you mention work.
- A renamed or deleted document has no references left: `git grep <name>`.
