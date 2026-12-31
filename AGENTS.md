# Agent guide

## Agent skills

### Issue tracker

Issues and specs live as GitHub Issues in `Guiguerreiro39/movie-list` (via `gh`). See [docs/agents/issue-tracker.md](./docs/agents/issue-tracker.md).

### Triage labels

Canonical 1:1 triage labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`). See [docs/agents/triage-labels.md](./docs/agents/triage-labels.md).

### Domain docs

Multi-package layout (`GLOSSARY.md` at repo root plus `api/GLOSSARY.md` and `mobile/GLOSSARY.md`; cross-cutting ADRs in `docs/adr/` and package ADRs in `api/docs/adr/` and `mobile/docs/adr/`). See [docs/agents/domain.md](./docs/agents/domain.md).

### Runtime verification

- `api/`: [.agents/skills/verify-movie-list-api/SKILL.md](./.agents/skills/verify-movie-list-api/SKILL.md)
- `mobile/`: [.agents/skills/verify-movie-list-mobile/SKILL.md](./.agents/skills/verify-movie-list-mobile/SKILL.md)

## Repo layout

- `api/` (`movie-list-api`, Hono OpenAPI backend) and `mobile/` (`movie-list-mobile`, Expo Router + Effect mobile app) are independent pnpm projects, each with its own `package.json`, lockfile, linter, and `AGENTS.md` (no root pnpm workspace).
- Run `pnpm` inside a project folder (`api/` or `mobile/`), not at the repo root. In offline/sandboxed shells where Corepack blocks `pnpm`, invoke `npm run <script>` or `./node_modules/.bin/<tool>` inside the project folder.
- `api/` owns the OpenAPI contract at `/doc`. When the API changes, resync `mobile/openapi.json` and generated hooks in the same PR either port-free (`cd mobile && pnpm sync:api:dump`) or via `cd mobile && pnpm sync:api` while `api/` runs on `:9999`.
- `DESIGN.md` at the repo root is the single source of truth for `mobile/` design tokens, presets, typography, and component contracts.
- Create or remove isolated ticket and `/interrogate` worktrees with `scripts/worktree.sh` (`add <branch> [base]`, `detach <slug> [base]`, `rm <slug>...`), which creates `.worktrees/<slug>` and symlinks `api/node_modules` and `mobile/node_modules`.

## Verification gates

- `api/`: `pnpm typecheck && pnpm lint && pnpm test && pnpm build` (plus `pnpm db:generate && git diff --exit-code src/infra/db/migrations` after schema edits; use `--maxWorkers=2` when running parallel worktrees; prepend `DATABASE_URL=:memory:` for `drizzle-kit generate` if local `api/.env` has a stale DB URL)
- `mobile/`: `pnpm generate:api && git diff --exit-code src/shared/api/generated && pnpm verify:tokens && pnpm typecheck && pnpm lint && pnpm test` (plus `CI=1 pnpm prebuild` and `CI=1 TMPDIR="$(mktemp -d)" pnpm export -- --clear`, cleaning up generated `ios/`, `android/`, `dist/`, `.expo/`, and `.verification/` artifacts afterwards)
- Contract drift: `(cd api && pnpm --silent openapi:dump) > /tmp/openapi.json && diff -u mobile/openapi.json /tmp/openapi.json`
