# Movie List

Full-stack **Movie List** monorepo combining a **Hono OpenAPI** backend (`api/`) and an **Expo Router + Effect + OpenAPI** mobile app (`mobile/`).

## Requirements

- Node >=24 (pinned in `.node-version`)
- pnpm via Corepack (`corepack enable`; each project pins its own `packageManager` version)
- Docker and Docker Compose (for local PostgreSQL 17, Redis, S3/RustFS, and integration tests)

## Layout

- `api/`: Hono OpenAPI backend (`movie-list-api`, independent pnpm project) — Better Auth, Drizzle ORM (PostgreSQL 17 + lazy PGlite `:memory:` for dev/test), Redis/BullMQ, SSE, S3/local storage, Prometheus metrics
- `mobile/`: Expo Router mobile app (`movie-list-mobile`, independent pnpm project) — Effect, Orval-generated OpenAPI contracts, TanStack Query, Better Auth Expo client, NativeWind, React Native Reusables, Biome, Vitest + MSW
- `docs/`: Cross-cutting Architecture Decision Records (`docs/adr/`), GitHub ruleset (`docs/github-ruleset.json`), and agent guides (`docs/agents/`)
- `.agents/skills/`: Runtime verification harnesses for `api/` and `mobile/`
- [GLOSSARY.md](./GLOSSARY.md): Root vocabulary and pointers to package glossaries
- [DESIGN.md](./DESIGN.md): Single-source design system for `mobile/`
- [AGENTS.md](./AGENTS.md): Monorepo agent guide, layout rules, and verification gates

## Run Locally

Start PostgreSQL 17 and the API:

```sh
cd api && cp .env.example .env && pnpm install && docker compose up -d --wait postgres && pnpm db:migrate && pnpm dev
```

Serves `http://localhost:9999`, with `/health`, `/ready`, `/doc` (OpenAPI JSON), and `/reference`.

Then start the mobile app:

```sh
cd mobile && cp .env.example .env && pnpm install && pnpm start
```

Use `http://localhost:9999` on iOS Simulator/Web, `http://10.0.2.2:9999` on Android Emulator, or `http://<LAN_IP>:9999` on a physical device.

## OpenAPI Contract Sync

Resync `mobile/openapi.json` and generated Effect/React Query hooks without starting a server:

```sh
cd mobile && pnpm sync:api:dump
```

Or pull from a running API server on `:9999`:

```sh
cd mobile && pnpm sync:api
```

## Verification Gates

- `api/`: `pnpm typecheck && pnpm lint && pnpm test && pnpm build`
- `mobile/`: `pnpm verify:tokens && pnpm typecheck && pnpm lint && pnpm test && CI=1 pnpm prebuild && CI=1 TMPDIR="$(mktemp -d)" pnpm export -- --clear`
- Contract drift: `(cd api && pnpm --silent openapi:dump) > /tmp/openapi.json && diff -u mobile/openapi.json /tmp/openapi.json`

## Git Hooks

- Run `cd api && pnpm install` (or `cd mobile && pnpm install`) before your first commit to install Lefthook hooks into the root `.git/hooks`.
- Commit messages must follow Conventional Commits, and direct pushes to `main` are blocked by `scripts/check-branch-push.sh`.
