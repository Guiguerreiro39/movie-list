# ADR-0001: Independent-Package Monorepo Structure and Contract Sync

## Status

Accepted

## Context

`movie-list` combines two starter repositories maintained separately:

- `Guiguerreiro39/hono-open-api` (`api/`, pinning `pnpm@10.19.0`, ESLint, Drizzle, Vitest)
- `Guiguerreiro39/expo-open-api` (`mobile/`, pinning `pnpm@11.17.0`, Biome, Expo SDK 58, Metro, Vitest)

Sharing a single root `pnpm-workspace.yaml` and lockfile would couple incompatible toolchains and pnpm versions, complicate Metro/Expo module resolution, and bloat Docker build contexts.

## Decision

Follow the `kora` monorepo convention:

1. Keep `api/` and `mobile/` as independent pnpm projects with their own `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, linter, and `AGENTS.md`.
2. Consolidate repository-wide governance at the monorepo root: `.github/workflows/`, `lefthook.yml`, `commitlint.config.mjs`, `.node-version`, `.release-please-manifest.json`, `release-please-config.json`, `scripts/`, `DESIGN.md`, `GLOSSARY.md`, `docs/agents/`, `docs/adr/`, `docs/github-ruleset.json`, and `.agents/skills/`.
3. Treat `api/` as the single owner of the OpenAPI 3.1.0 contract. Sync `mobile/openapi.json` and `mobile/src/shared/api/generated/` port-free via `cd mobile && pnpm sync:api:dump` (defaulting `API_DIR` to `../api`) and enforce zero drift in CI with the `contract-drift` job.
4. Manage isolated feature/review worktrees via `scripts/worktree.sh`, symlinking `api/node_modules` and `mobile/node_modules` without running `pnpm install`.

## Consequences

- Each package upgrades its dependencies, pnpm version, and bundler configuration independently.
- `api/` Docker builds keep an isolated build context (`context: api`).
- Contributors run `pnpm` inside `api/` or `mobile/`, never at the repo root.
