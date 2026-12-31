# Movie List Glossary

Cross-cutting vocabulary for the `movie-list` monorepo. Package-specific architectural and domain terms live in:

- [api/GLOSSARY.md](./api/GLOSSARY.md) — backend (`movie-list-api`) ports, adapters, auth, DB, SSE, storage, and testing terms
- [mobile/GLOSSARY.md](./mobile/GLOSSARY.md) — mobile (`movie-list-mobile`) FSD layers, Effect contracts, live queries, design tokens, and test harnesses

## Monorepo Terms

- **Movie List API (`api/`)**: Independent pnpm package providing the Hono OpenAPI backend, Better Auth server, PostgreSQL 17 persistence via Drizzle ORM, and canonical `/doc` OpenAPI 3.1.0 schema.
- **Movie List Mobile (`mobile/`)**: Independent pnpm package providing the Expo Router mobile/web client consuming the API contract via Orval-generated Effect schemas and TanStack Query hooks.
- **Contract Dump**: Port-free OpenAPI snapshot exported via `api` `pnpm --silent openapi:dump`, committed at `mobile/openapi.json`, and synced into `mobile/src/shared/api/generated/` via `cd mobile && pnpm sync:api:dump`.
- **Verification Harness**: Project-local runtime verification scripts under `.agents/skills/verify-movie-list-api/` and `.agents/skills/verify-movie-list-mobile/`.
