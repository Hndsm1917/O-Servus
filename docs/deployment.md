# Deployment

> **Status:** the site is deployed, the API is not · **Updated:** 2026-12-24

## The site

[`deploy.yml`](../.github/workflows/deploy.yml) publishes `apps/web` to GitHub Pages on every push to `main`:

1. CI runs first (`ci.yml` without the API job). A red check stops the deploy.
2. The build takes its base path from the Pages configuration, so a custom domain works without changes.
3. `index.html` is copied to `404.html`, which makes deep links work in a single-page app. `/impressum` and `/datenschutz` get their own copies and answer with status 200.

`dev` is not deployed. A merge into `main` is a release.

## The API image

[`apps/api/Dockerfile`](../apps/api/Dockerfile) builds the API from the repository root. The runtime image is `node:22-alpine`, runs as the user `node` and has no `pnpm`. CI builds the image and smoke-tests it against PostgreSQL 17. Nothing is pushed to a registry.

The app does not migrate when it starts. Migrations and the seed are one-off commands:

```bash
docker compose up -d --build
docker compose run --rm --entrypoint sh api -c "node dist/database/cli.js up && node dist/seed/cli.js"
curl http://localhost:3000/api/health
```

[`docker-compose.yml`](../docker-compose.yml) is for local work only: its ports are bound to `127.0.0.1` and its password has a local default.

## Before the API goes public

| Requirement | State |
|---|---|
| Login for the admin. Until then it stays off: with `ADMIN_ENABLED=true` the API refuses to start in production | not built |
| Rate limiting | not built |
| Database backups, and a restore that was actually tried | not set up |
| Secrets in the environment of the platform, database not reachable from the internet | rule, see [`backend.md`](../.claude/rules/backend.md) |
| Hosting and backups in the EU, a data processing agreement with the provider | to be chosen |
| Migration as its own step before the new version takes traffic, and a way back to the previous image | commands exist, pipeline does not |
| Uptime check on `/api/health` and error reporting | not set up |
| Static files stay deployed as the fallback of the site | built |

## Hosting options

No provider is chosen. The options that fit one container and one database:

| Option | For | Against |
|---|---|---|
| Platform (Railway, Render, Fly.io) | Build, TLS, logs and rollback included | Higher price per resource, check region and database backups |
| Virtual server in the EU (for example Hetzner) with Docker and Caddy | Full control, low fixed price | Updates, backups and monitoring are your work |
| Serverless with a hosted PostgreSQL | No cost when idle | Cold starts; long AI requests hit the limits |

The recommendation is a platform first. Moving to a server later means moving one container and one database.
