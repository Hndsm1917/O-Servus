# syntax=docker/dockerfile:1
# Build context is the REPOSITORY ROOT:  docker build -f apps/api/Dockerfile .

FROM node:22-alpine AS build
RUN corepack enable
WORKDIR /repo
# Workspace manifests first so the dependency layer is cached.
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
COPY packages/shared/package.json packages/shared/package.json
COPY packages/styles/package.json packages/styles/package.json
RUN pnpm install --frozen-lockfile --filter @o-servus/api...
COPY apps/api apps/api
# The seed reads the content JSON shipped with the web app.
COPY apps/web/public/data apps/web/public/data
RUN pnpm --filter @o-servus/api build \
 && pnpm --filter @o-servus/api deploy --prod --legacy /out

FROM node:22-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app/apps/api
# Runtime files stay root-owned and read-only for the unprivileged "node" user.
COPY --from=build /out/node_modules ./node_modules
COPY --from=build /out/package.json ./package.json
COPY --from=build /out/dist ./dist
# Seed source (apps/web/public/data relative to dist/seed -> /app/apps/web/public/data).
COPY --from=build /repo/apps/web/public/data /app/apps/web/public/data
USER node
EXPOSE 3000
# Migrations are NOT run on start. Run them as a separate one-off command:
#   docker run --rm --entrypoint sh <image> -c "node dist/database/cli.js up"
#   (seed: node dist/seed/cli.js)   Both need DATABASE_URL.
CMD ["node", "dist/main.js"]
