# Media Catalog & Metadata APIs for KINO — Primary-Source Evaluation & Sync Architecture

> **Research Date:** 2027-01-02 · **Scope:** Selecting catalog metadata, artwork, episode timing, and cross-ID providers for **KINO** (a TV Time-inspired mobile movie & TV tracking app described in `DESIGN.md`), tailored to the existing `movie-list-api` stack (Hono OpenAPI, Drizzle + PostgreSQL 17, Redis/ioredis, BullMQ worker, SSE live queries, S3/local storage).

---

## Executive Recommendation

- **Primary Catalog & Artwork Provider:** **TMDB API v3** — best overall fit for both **movies and TV series**, richest `16:9` backdrops, textless artwork filtering (`iso_639_1: null`), title logos, `2:3` posters, Season 0 specials, `episode_groups`, movie release-type breakdowns (`Premiere`/`Theatrical`/`Digital`/`Physical`/`TV`), daily ID exports, `/changes` endpoints, and external ID cross-mapping.
- **Commercial Launch Blocker (Plan Early):** TMDB's free API tier is **strictly non-commercial** (ads, subscriptions, paid downloads, or IAPs all trigger commercial licensing via `sales@themoviedb.org`). Treat TMDB commercial licensing (or switching commercial metadata rights to TheTVDB/Trakt) as a pre-monetization gate.
- **Optional Enrichment / Air-Timestamp Partner:** **TVmaze API** (TV-only, keyless, **CC BY-SA 4.0**, commercial-friendly with attribution) — solves TMDB's biggest gap for KINO's real-time TV workflows: **exact ISO 8601 `airstamp` broadcast/streaming timestamps with timezone offset** (TMDB only gives date-only `YYYY-MM-DD`).
- **Optional Community Signals / Sync Partner:** **Trakt API** (free for commercial apps on the Standard tier, **no bulk catalog mirroring allowed**, **strict no-hotlinking rule on images**) — strong fit only for *optional user-initiated Trakt OAuth sync* or live trending/anticipated lists, *not* as KINO's primary persisted catalog database.
- **Avoid as Primary:** **TheTVDB v4** (strongest anime/alternate ordering + exact artwork dimensions, but revenue-tiered licensing hits $1k/yr at $50k and $10k/yr at $250k, and its episode still target of `640×360` lags high-DPI full-bleed mobile headers) and **OMDb API** (Patreon-funded, IMDb-centric, poor TV episode/artwork/still fidelity, no formal SLA).

---

## Side-by-Side Comparison Matrix

| Criterion | **TMDB (v3)** | **TheTVDB (v4)** | **Trakt API (v2)** | **TVmaze API** | **OMDb API** |
|---|---|---|---|---|---|
| **Coverage** | Movies + TV + People + Companies | Movies + TV + People + Lists | Movies + TV + People + User Sync | **TV only** (no movies) | Movies + TV (basic episode lookup) |
| **Free Tier — Commercial Use?** | **No.** Non-commercial only; ads/subs/IAP = commercial | **Conditional.** Free only under **$50k/yr** revenue (or user-supported PINs) | **Yes.** Standard tier free for commercial, ad-supported & paid apps | **Yes.** CC BY-SA 4.0 allows commercial use with attribution + ShareAlike | Unclear / community Patreon model; no formal enterprise license terms |
| **Commercial Pricing** | Custom via `sales@themoviedb.org` *(community reports ~$149/mo plan; verify quote directly)* | `<$50k/yr`: Free · `$50k–$250k`: **$1,000/yr** · `$250k–$1M`: **$10,000/yr** · `$1M+`: Custom (or end-user **$11.99–$12/yr** PIN) | Standard: Free · **Developer Premium: $149/mo** (`apiz.trakt.tv`, higher limits, limited-access endpoints) | Free public API · Optional paid Premium tier for SLA/higher scale | Free: 1,000 req/day · Patreon **$1/$5/$10/$25/mo** (100k–unlimited/day) |
| **Attribution Required?** | **Yes.** Approved TMDB logo (less prominent than KINO) + non-endorsement notice | **Yes.** Clear attribution + direct link to `TheTVDB.com` wherever metadata is shown | **Yes.** Must follow branding/GitHub-verified app rules & respect user limits | **Yes.** Attribution link to `tvmaze.com` + CC BY-SA 4.0 notice | Recommended / IMDb attribution where applicable |
| **Rate Limits** | Dynamic; docs/devs cite ~**50 req/s** *(legacy: 40 req / 10s)*; HTTP `429` | Enforced per key/tier; HTTP `429` *(no single public fixed cap)* | Dynamic via `X-Ratelimit` header *(Standard historically ~1,000 GET / 5 min; 1 write/s)*; HTTP `429` + `Retry-After` | **≥20 calls / 10s per IP**; HTTP `429` | Free: **1,000 req/day** · Patron: 100k–unlimited/day |
| **Local DB Mirror / Caching** | Cache allowed, **max 6 months** TTL; must refresh; no reselling raw dataset | Local cache/sync encouraged via `/updates`, but no unauthorized bulk competing mirror | Caching for active app features OK; **no bulk harvesting or reusable catalog mirror** | Permitted (CC BY-SA 4.0); `/updates/shows` built for local sync | Basic caching common; no explicit bulk-mirror license |
| **Hotlinking Images** | CDN `image.tmdb.org/t/p/{size}{path}` designed for direct delivery (no hotlink ban) | Served from TheTVDB artwork CDN; standard usage with active key | **Strictly prohibited.** Hotlinking blocked (`media.trakt.tv` / `walter-r2.trakt.tv`); **must cache locally** | Served from `static.tvmaze.com` (medium + original untouched) | Poster API (`img.omdbapi.com`) restricted to Patreon **$5+/mo** |
| **SLA / Reliability** | No SLA on free tier; public status page ([status.themoviedb.org](https://status.themoviedb.org/)) | Enterprise SLA negotiated only on custom contracts; v3 shut down | No SLA on Standard; public status page ([status.trakt.tv](https://status.trakt.tv/)) | Public best-effort; paid Premium offers SLA | Best-effort solo/Patreon service; no SLA |
| **TV Episode Air Time** | `YYYY-MM-DD` **date-only** (origin country, no TZ or clock time) | `airsDays` / `airsTime` at series level + episode `aired` date | **Full UTC ISO 8601** `first_aired` (`YYYY-MM-DDTHH:mm:ss.000Z`) | **Full ISO 8601 `airstamp`** with timezone offset | Date-only string |
| **Per-Episode Runtime** | **Yes** (`runtime`, int minutes on episode & season detail) | **Yes** (`runtime` + series `averageRuntime`) | **Yes** (`runtime` int minutes with `?extended=full`) | **Yes** (`runtime` int minutes per episode) | Often missing or series-level only |
| **Specials / Ordering** | **Season 0** specials + `/episode_groups` (absolute, DVD, broadcast, etc.) | Best-in-class: `default`/`official`, `dvd`, `absolute`, `alternate`, `regional`, `altdvd` | Seasons incl. Season 0 (`number: 0`) | Specials flag (`type: "special"`), DVD/alternate sparse | Basic numbered seasons only |
| **Movie Release Dates** | **Full per-country types 1–6** (`Premiere`, `Theatrical Ltd`, `Theatrical`, `Digital`, `Physical`, `TV`) | Basic theatrical/regional dates (weaker than TMDB) | Country/theatrical + `released` date | N/A (no movies) | Single `Released` date string |
| **External IDs** | `imdb_id`, `tvdb_id`, `wikidata_id`, `tvrage_id`, socials | `remoteIds` array (IMDb, TMDB, Wikidata, etc.) | `ids`: `trakt`, `slug`, `imdb`, `tmdb`, `tvdb`, `tvrage` | `externals`: `imdb`, `thetvdb`, `tvrage` | Keyed by `imdbID` (`ttXXXXXXX`) only |
| **Backdrops / Stills / Logos** | `16:9` backdrops (`w1280`, `original`), stills (`w300`, `original`), **posters (`w500`, `w780`, `original`)**, **SVG/PNG title & network logos** | `1920×1080` fanart, `680×1000` posters, **`640×360` HD episode stills** | Posters, fanart, logos, clearart, banners, thumbs (via `?extended=full`, **must self-host**) | `original` + `medium` poster/episode images; **no title logo library** | Posters only (up to 2000×3000 on Patron `$5+`); **no backdrops/stills** |
| **Incremental Sync Feed** | `/changes` endpoints + daily `.json.gz` ID exports (`files.tmdb.org`) | `/updates?since=<unix>` with `methodInt` (`1`=C, `2`=U, `3`=D) + `mergeToId` | `/sync/last_activities` (user), delta calendars & trending | `/updates/shows?since=day\|week\|month` | None |

---

## 1. Commercial Licensing, Pricing & Mandatory Attribution

### 1.1 TMDB (The Movie Database)
- **Commercial Eligibility:** TMDB's free API key is **strictly non-commercial**. TMDB defines commercial use as any project whose primary purpose is to create revenue for its owner—including **display ads, paid downloads, subscriptions, and in-app purchases** ([TMDB Developer FAQ](https://developer.themoviedb.org/docs/faq), [TMDB API Terms of Use](https://www.themoviedb.org/api-terms-of-use)).
  - **Impact on KINO:** Launching KINO publicly as a *free, non-monetized* beta/MVP can qualify under the non-commercial tier (confirm edge cases if accepting donations/tips), **but adding ads, KINO Pro subscriptions, or paid app-store pricing requires a commercial license** arranged via `sales@themoviedb.org` (include country of origin in the inquiry).
- **Pricing:** TMDB's official FAQ directs commercial applicants to `sales@themoviedb.org` for custom commercial agreements rather than publishing a universal public pricing matrix on the FAQ page ([TMDB Developer FAQ](https://developer.themoviedb.org/docs/faq)). Developer reports commonly cite a **~$149/month** standard commercial plan, though KINO **must confirm current pricing and terms directly in writing with TMDB** before commercial launch.
- **Mandatory Attribution & Logo Rules:** Both free and commercial users must ([TMDB Logos & Attribution](https://www.themoviedb.org/about/logos-attribution), [TMDB API Terms of Use](https://www.themoviedb.org/api-terms-of-use)):
  1. Display an **approved, unmodified TMDB logo** (no altering color, aspect ratio, or orientation) sized **less prominently** than KINO's own brand mark.
  2. Display the required non-endorsement notice prominently (e.g., in `System` / About / Legal screen):
     > *"This product uses the TMDB API but is not endorsed or certified by TMDB."*
     *(Terms phrasing variant: "This [application] uses TMDB and the TMDB APIs but is not endorsed, certified, or otherwise approved by TMDB.")*
  3. Never imply endorsement, certification, or partnership.
- **Competing Products & UGC Restrictions:** Standard API terms prohibit **repackaging, sublicensing, or reselling TMDB's raw metadata/images as a standalone database/API feed** to third parties. Building a consumer tracking/social app with KINO's *own* user-generated ratings, watch logs, and live episode discussions (Projection Room / Shutter Veil comments) is standard usage—just keep KINO's UGC strictly in KINO-owned PostgreSQL tables clearly separated from TMDB-sourced metadata.

### 1.2 TheTVDB (v4)
- **Commercial Eligibility & Revenue-Tiered Pricing:** TheTVDB v4 explicitly allows commercial apps under two models ([TheTVDB API Information](https://thetvdb.com/api-information), [TheTVDB Licensing](https://thetvdb.com/api-information/licensing)):
  1. **Negotiated Project License (annual revenue tiers):**
     - `< $50,000 / year`: **Free** (attribution required)
     - `$50,000 – $250,000 / year`: **$1,000 / year**
     - `$250,000 – $1,000,000 / year`: **$10,000 / year**
     - `$1,000,000+ / year`: **Custom contract**
  2. **User-Supported Model:** No direct license fee from KINO, but every end user must hold a paid **TheTVDB subscription (~$11.99–$12.00/year)** and enter a subscriber PIN inside KINO—unacceptable UX friction for a consumer TV Time-inspired mobile app.
- **Mandatory Attribution:** Clear attribution with a **direct link to `TheTVDB.com`** must be displayed to end users whenever they view TheTVDB-sourced metadata (e.g., *"Metadata provided by TheTVDB"*) ([TheTVDB Terms](https://thetvdb.com/terms), [TheTVDB API Information](https://thetvdb.com/api-information)).
- **UGC & Competing Services:** Users grant TheTVDB broad rights over contributions submitted *to* TheTVDB; KINO's own ratings/discussions remain KINO's. Bulk harvesting or redistributing TheTVDB as a standalone competing metadata store violates their Terms ([TheTVDB Terms](https://thetvdb.com/terms)).

### 1.3 Trakt API (v2)
- **Commercial Eligibility & Pricing:** Trakt's **API Use Policy** explicitly permits **free, paid, ad-supported, and subscription-based commercial apps** on the **Standard tier (`api.trakt.tv`) at $0/month**, with no revenue share or per-user fees ([Trakt Developer Guides](https://developer.trakt.tv/guides), [Trakt API Use Policy](https://trakt.tv/terms)).
  - **Developer Premium ($149/month):** Uses dedicated host `apiz.trakt.tv`, grants higher rate limits, unlocks select Limited Access endpoints, and **exempts KINO from counting toward end users' third-party community app connection caps**. *(Note: Distinct from consumer Trakt VIP subscriptions.)*
  - Creating an API app requires verifying identity via a connected **GitHub account**; user login flows must use OAuth (PKCE recommended) via `auth.trakt.tv`.
- **Critical Competing-Product & Mirroring Restriction:** Trakt **explicitly forbids** *"scraping, bulk harvesting, or mirroring Trakt data to build a reusable copy of its catalog, community activity, ratings, or lists"* or redistributing Trakt data as a dataset/feed for independent catalogs.
  - **Impact on KINO:** Because KINO is itself a TV/movie tracking app with its own catalog & ratings, **do not use Trakt as KINO's mirrored PostgreSQL catalog backend**. Use Trakt strictly as an *optional integration* (import/export a user's Trakt watch history or enrich live trending lists with short TTLs). If KINO ever ends the Trakt integration, Trakt-sourced catalog metadata must stop being used.

### 1.4 TVmaze API
- **Commercial Eligibility & Pricing:** Public API is **free, keyless, and commercially permitted** under **Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0)** ([TVmaze API](https://www.tvmaze.com/api)). A paid **Premium** tier is available if enterprise SLA or higher volume is needed.
- **ShareAlike Nuance & Attribution:**
  - You must credit **`tvmaze.com`** with a link wherever its metadata is displayed and note CC BY-SA 4.0.
  - CC BY-SA 4.0 covers **TVmaze's textual metadata/schedules**—if you *redistribute* modified TVmaze metadata databases publicly, those derivatives must remain CC BY-SA 4.0. It does **not** force KINO's proprietary app source code or original user-generated comments/ratings to become open source, *as long as* catalog fields and KINO UGC remain cleanly separated.
  - Note: Images returned by TVmaze remain subject to third-party rights owners rather than CC BY-SA.

### 1.5 OMDb API
- **Commercial Eligibility & Pricing:** Operated as a small Patreon-supported project ([OMDb API](https://www.omdbapi.com/), [OMDb Patreon](https://www.patreon.com/omdb)). Free keys allow **1,000 req/day**; Patreon tiers scale access (`$1/mo`: ~100k/day, `$5/mo`: ~500k/day + Poster API, `$10/mo`: higher/unlimited + Poster API, `$25/mo`: Sponsor).
- **Risk for KINO:** No formal commercial SLA or enterprise license agreement, relies heavily on IMDb IDs and user-contributed records (raising downstream IMDb terms ambiguity if scaled aggressively), and lacks rich artwork/episode metadata. **Not recommended** for a production commercial app beyond optional quick IMDb-rating lookup—and even then, verify rights carefully.

---

## 2. Rate Limits, Caching/Storage Permissions & SLA/Reliability

### 2.1 Rate Limits
- **TMDB:** Historically **40 req / 10s** per IP (legacy), now dynamically managed with developer guidance commonly citing **~50 req/s** ([TMDB Rate Limiting](https://developer.themoviedb.org/docs/rate-limiting)). Exceeding thresholds returns HTTP `429 Too Many Requests`. Use backend throttling/queues and local persistence—never proxy every mobile tap straight to TMDB.
- **TheTVDB v4:** Enforces per-account/tier rate limits with HTTP `429` responses; exact numbers are not published as a single static constant ([TheTVDB v4 API Repo](https://github.com/thetvdb/v4-api)). Requires Bearer JWT obtained via `POST /login` using API key (+ optional subscriber PIN).
- **Trakt:** **Do not hardcode limits.** Read the dynamic `X-Ratelimit` JSON header (bucket, period, limit, remaining, reset) and `Retry-After` on HTTP `429` ([Trakt Developer Guides](https://developer.trakt.tv/guides)). Historically Standard defaulted around ~1,000 GET / 5 min and 1 write/s (`POST`/`PUT`/`DELETE`); edge abuse layers can also emit `429` without headers.
- **TVmaze:** Documented **at least 20 calls per 10 seconds per IP**; returns HTTP `429` on bursts ([TVmaze API](https://www.tvmaze.com/api)).
- **OMDb:** Hard daily key caps (**1,000/day** free; **100k–unlimited/day** on Patreon).

### 2.2 Storage, Caching TTLs & Hotlinking Rules
- **TMDB:**
  - **Caching cap: Maximum 6 months.** TMDB's API Terms forbid caching TMDB data indefinitely; cached records must be refreshed before the 6-month TTL expires ([TMDB API Terms of Use](https://www.themoviedb.org/api-terms-of-use)). Practically, KINO will refresh active/trending titles far more frequently (hours–days) and dormant titles via a 90–150 day sweep, guaranteeing compliance.
  - **Images:** TMDB serves assets via `https://image.tmdb.org/t/p/{file_size}{file_path}` (configured via `GET /3/configuration`). Hotlinking directly to TMDB's image CDN is standard and explicitly supported by `/configuration` ([TMDB Image Basics](https://developer.themoviedb.org/docs/image-basics)). For high-traffic optimization or offline thumbnails, caching via CDN/proxy while honoring terms & attribution is standard practice.
  - **HTTP caching headers:** TMDB emits `Cache-Control` / `ETag` headers that can be honored in Redis/HTTP clients.
- **TheTVDB v4:**
  - Actively recommends caching static reference endpoints (`/seasons/types`, `/artwork/types`, genres, content ratings) heavily and keeping a local synced copy updated via `GET /updates?since=<unix>` ([TheTVDB v4 OpenAPI](https://thetvdb.github.io/v4-api/), [TheTVDB v4 API Repo](https://github.com/thetvdb/v4-api)).
  - `methodInt` values in `/updates`: `1` (Created), `2` (Updated), `3` (Deleted — check `mergeToType` & `mergeToId` to repoint duplicate IDs without breaking user watch history!).
- **Trakt:**
  - **No hotlinking images (STRICT):** Loading images directly from `media.trakt.tv` or `walter-r2.trakt.tv` in mobile clients is **explicitly prohibited and blocked** ([Trakt Developer Guides](https://developer.trakt.tv/guides)). Every Trakt image **must be downloaded and cached** on KINO's storage/CDN (`StoragePort` → S3).
  - Metadata caching is allowed *only* to power active features—not as a persistent standalone catalog mirror.
- **TVmaze:**
  - Strongly encourages local caching and incremental syncing via `GET /updates/shows?since=day|week|month` (or Unix timestamps) ([TVmaze API](https://www.tvmaze.com/api)). Images served via `static.tvmaze.com`.

### 2.3 SLA, Uptime & Deprecation History
- **TMDB:** No SLA on free tier; public operational dashboard at [status.themoviedb.org](https://status.themoviedb.org/). Very stable v3 API with long deprecation windows (v3 remains the core catalog API alongside v4 auth/lists).
- **TheTVDB:** **Notable breaking deprecation history:** v3 was deprecated and shut down (2021–2022 transition) when moving to v4's subscription/licensed model. No public standalone status subdomain; formal SLA only via custom enterprise contracts.
- **Trakt:** Public status via Instatus at [status.trakt.tv](https://status.trakt.tv/). Active platform migrations (e.g., `auth.trakt.tv` / PKCE, `extended=full` superseding `extended=images`). No SLA on Standard tier.
- **TVmaze:** Mature, stable, unchanged core REST schema; paid Premium tier for SLA.
- **OMDb:** Minimal operational transparency, no status page, no SLA.

---

## 3. Data Fidelity for TV Series & Movies

### 3.1 TV Series (Shows → Seasons → Episodes)

| Requirement | **TMDB (v3)** | **TheTVDB (v4)** | **Trakt (v2)** | **TVmaze** |
|---|---|---|---|---|
| **Hierarchy** | `series` → `seasons[]` → `episodes[]` | `series` → `seasons[]` → `episodes[]` | `show` → `season` → `episode` | `show` → `seasons` → `episodes` |
| **Season 0 Specials** | Native (`season_number: 0`) | Native (`season 0` / specials) | Native (`number: 0`) | `type: "special"` episodes |
| **Alternate Ordering** | **`/episode_groups`** (DVD, Absolute, Digital, Broadcast, Story Arc, Production) | **First-class `season-type` path param**: `default`, `official`, `dvd`, `absolute`, `alternate`, `regional`, `altdvd`, `alttwo` | Primarily aired order (`number` / `season`) | Limited (mostly aired order; `webChannel` vs `network`) |
| **Air Date & Timezone** | **`air_date`: `"YYYY-MM-DD"` only!** Origin country local broadcast date; **no clock time or TZ offset** (causes off-by-1-day bugs in US/EU/APAC if parsed as UTC midnight!) | Series-level `airsDays` + `airsTime` string; episode `aired` date | **Full UTC ISO 8601 `first_aired`** (`"2026-04-12T01:00:00.000Z"`) — convert cleanly to user local TZ | **Full ISO 8601 `airstamp`** with explicit offset (`"2026-04-12T01:00:00+00:00"`) |
| **Per-Episode Runtime (for `Sync TV Clock`)** | **Yes** — integer `runtime` (minutes) on episode/season payloads ([TV Episode Details](https://developer.themoviedb.org/reference/tv-episode-details)) | **Yes** — integer `runtime` + series `averageRuntime` | **Yes** — integer `runtime` (minutes) with `?extended=full` | **Yes** — integer `runtime` (minutes) per episode |

> [!IMPORTANT]
> **Critical Insight for KINO's `Sync TV Clock` & `Diary` 7-Day Screening Strip (`DESIGN.md`):**
> - **Per-episode runtime accuracy:** TMDB returns episode-level `runtime` in integer minutes (e.g. `43`, `62`)—essential because prestige streaming episodes vary wildly (`38m` vs `74m`) and KINO's **35mm Timeline Spoiler Curtain** and **Shutter Veil** (`12m ahead · 40:22`) need exact episode duration to calibrate timeline notches! Always handle `null` runtimes gracefully (fallback chain: `episode.runtime` → `series.episode_run_time[0]` → TVmaze `runtime` → manual/median season runtime, flagged as estimated).
> - **Air-date timezone bug warning:** Because TMDB's `air_date` is date-only (`YYYY-MM-DD`), never store it as `timestamptz` at `00:00:00Z` without distinguishing `airDate` (`date`) from `airTimestamp` (`timestamptz | null`). Pair with **TVmaze `airstamp`** (via `tvdb_id`/`imdb_id` lookup) whenever an exact countdown or "airing tonight" notification/7-day strip placement is needed.
> - **Season 0 & Anime Ordering:** Store episodes keyed by `(mediaId, seasonNumber, episodeNumber)` with `episodeOrderType` extensible to support TMDB `/episode_groups` (or TheTVDB `season-type`) later without migrating user watch logs (`user_episode_watches` can reference stable internal `episode.id`).

### 3.2 Movies
- **Release Dates (Theatrical vs Digital/Streaming):**
  - **TMDB is the undisputed winner.** `GET /3/movie/{movie_id}/release_dates` (appendable via `append_to_response=release_dates`, max **20** appended sub-resources per request) returns per-country ISO-3166-1 arrays with explicit release type codes ([Movie Release Dates](https://developer.themoviedb.org/reference/movie-release-dates)):
    - `1` = Premiere · `2` = Theatrical (limited) · `3` = Theatrical · `4` = **Digital** (streaming/PVOD) · `5` = Physical · `6` = TV
  - This directly enables KINO to show *"In Theaters"* vs *"Streaming Now"* badges and accurate release countdowns per user region.
  - **TheTVDB v4** covers movies with basic dates/statuses, weaker than TMDB on regional Digital/Physical splits.
  - **Trakt** has `released` + certifications, weaker granularity than TMDB's type 1–6 matrix.
  - **TVmaze** has **no movie database**.
- **Runtime, Status Codes & Localization:**
  - TMDB provides movie `runtime` (minutes), `status` (`Rumored`, `Planned`, `In Production`, `Post Production`, `Released`, `Canceled`), and full localized `translations` (`iso_639_1` / `iso_3166_1` titles, overviews, taglines, posters, logos).
  - TheTVDB v4 also offers strong multilingual aliases and `translations` endpoints for international TV/anime fans.

### 3.3 External ID Cross-Mapping
All top providers support clean cross-mapping so KINO is never locked to a single vendor:
- **Internal Primary Key:** Always use KINO-owned UUID/ULID primary keys (`media.id`, `season.id`, `episode.id`) so user watch logs, Vernier ratings, and Shutter Veil timestamped comments survive provider swaps or upstream ID merges.
- **Store external ID columns / join table:**
  - `tmdb_id` (unique per `media_type`: movie vs tv)
  - `imdb_id` (`ttXXXXXXX`)
  - `tvdb_id` (integer — note TMDB `/tv/{id}/external_ids` provides `imdb_id`, `tvdb_id`, `tvrage_id`, `wikidata_id`)
  - `tvmaze_id` (integer — resolved via `GET https://api.tvmaze.com/lookup/shows?imdb=...` or `?thetvdb=...`)
  - `trakt_id` / `trakt_slug` (optional, only if Trakt sync is added)
- Watch for **upstream merges** (e.g., TheTVDB `/updates` `mergeToId`, TMDB deleted IDs in daily exports): handle redirects/aliases gracefully instead of cascading deletes over user ratings/comments!

---

## 4. Visual Asset Quality for `DESIGN.md`

KINO's **Projection Room** aesthetic (`DESIGN.md`) lives or dies on **full-bleed edge-to-edge cinema photography** melting into `#090807` (dark) / `#f6f2ea` (light) with sharp `4px` (`rounded-xs`) architectural corners:
- **Program Hero:** Full-bleed anamorphic `16:9` backdrop melting into Carbon Obsidian.
- **Screening Halls Strip:** Horizontal `16:9` episode stills carrying italic viewer whispers.
- **Program Gallery & Hall Inset:** `2:3` posters with clean title lockups.
- **Optional Title Treatments:** Transparent PNG/SVG logos over full-bleed hero art (for Criterion/MUBI editorial polish).

### 4.1 Asset Sizing & Quality Comparison

| Asset Slot (`DESIGN.md`) | **TMDB (`image.tmdb.org/t/p/`)** | **TheTVDB v4** | **TVmaze (`static.tvmaze.com`)** | **Trakt** |
|---|---|---|---|---|
| **Hero Backdrop (`16:9`)** | `w300`, `w780`, **`w1280`**, **`original`** (often 1920×1080 to 3840×2160; textless via `iso_639_1: null`) | Standard **`1920×1080`** fanart | Limited landscape banners; no rich textless hero gallery | Fanart available via `?extended=full` (**must self-host**) |
| **Episode Still (`16:9`)** | `w92`, `w185`, `w300`, **`original`** (typically 1280×720–1920×1080 HD stills) | Standard **`640×360`** HD (`640×480` SD) — soft on full-bleed Retina/3x screens! | `medium` + `original` untouched | Thumbs via `?extended=full` (**must self-host**) |
| **Poster (`2:3`)** | `w92`, `w154`, `w185`, `w342`, **`w500`**, **`w780`**, **`original`** | Standard **`680×1000`** | `medium` + `original` | Posters via `?extended=full` (**must self-host**) |
| **Title / Network Logos** | **`logos` array** (`w45`..`w500`, `original`; **SVG + transparent PNG**) | ClearLogo / ClearArt supported | **None** | Logos / clearart (**must self-host**) |
| **Quality Ranking Metadata** | **`aspect_ratio`, `width`, `height`, `iso_639_1`, `vote_average`, `vote_count`** | Artwork type IDs & ratings | Minimal | Minimal |

### 4.2 Practical Selection Rules for KINO (`DESIGN.md`)
1. **Always fetch `GET /3/configuration` daily** and cache `images.secure_base_url` + size arrays in Redis (never hardcode base URLs long-term per [TMDB Image Basics](https://developer.themoviedb.org/docs/image-basics)).
2. **Hero & Screening Hall Backdrop Selection (`iso_639_1: null` first):**
   - Query `/images?include_image_language=en,null` (localized language + `null`).
   - Prefer **textless backdrops (`iso_639_1 === null`)** with `aspect_ratio` ≈ `1.778` (`16:9`), `width >= 1280`, sorted by `vote_average * log(vote_count + 1)` so KINO's `Fraunces-Bold` title overlay never collides with baked-in poster typography!
   - Deliver `w1280` for mobile heroes (`390–430pt` @ `3x` = `1170–1290px` ideal balance of sharpness & payload!) and `w780` for `16:9` Screening Hall carousel cards.
3. **Episode Still Selection:** Use `w300` only for tiny list thumbnails/skeletons and **`original`** (or server-proxied resized `w780`/`1280` WebP/AVIF if originals exceed ~1.5 MB) for full-bleed Hall episode headers.
4. **Poster Selection:** Use `w342` or `w500` in the staggered 2-column Program grid and compact Hall inset; reserve `w780` for zoomed poster sheets.
5. **Title Logos:** When rendering optional SVG logos from TMDB networks/companies/titles, always request `original` (vectors don't raster-scale) ([TMDB Image Basics](https://developer.themoviedb.org/docs/image-basics)).
6. **Note on Focal Points:** None of these APIs ship automated face/subject focal-point coordinates. Default hero crops to `contentPosition="center"` / slight top bias (`top 25%` on portraits/character stills) and store optional `focal_x`/`focal_y` overrides on KINO's `media` table for hand-curated Critic Picks.

---

## 5. Recommended Ingestion & Sync Architecture for `api/`

This architecture maps directly onto the existing `movie-list-api` infrastructure (`api/src/infra/`):
- **PostgreSQL 17 + Drizzle** (`db`): Local mirrored metadata cache (bounded by TMDB's 6-month TTL) + permanent KINO-owned UGC.
- **Redis (`ioredis`) via `CachePort`** (`cache.scoped("catalog")`): Hot read caching, `/configuration` storage, search query coalescing, and namespace versioning.
- **BullMQ (`BullMQQueueAdapter` / `QueuePort`)** (`api/src/worker.ts` using `defineJob` + `upsertSchedule` in UTC): All outbound API syncing, rate-limited hydration, trending snapshots, and air-date refreshes.
- **PubSub (`PubSubPort`) → SSE**: Optional live event push when an active Hall's episode metadata or trending carousel updates.
- **Storage (`StoragePort` — S3 / Local)**: Unused for TMDB hotlinked images initially (saves massive egress & storage cost); ready if KINO later adds image proxying/resizing, user avatars, or Trakt-imported assets (mandatory caching).

### 5.1 Provider Composition (Primary + Optional Enrichment)

1. **Primary Catalog & Artwork:** **TMDB API v3**
   - Handles movies, TV series, seasons (incl. Season 0), episodes (with `runtime`), `release_dates` (types 1–6), `external_ids`, `images` (backdrops/posters/stills/logos), `trending`, `discover`, and `search/multi`.
   - Use **`append_to_response`** (up to 20 items, e.g., `external_ids,release_dates,images,credits,videos,translations` for movies; `external_ids,images,credits,episode_groups,content_ratings` for TV) to slash API calls by 5–6×!
2. **Secondary Lightweight Enrichment (TV Air Timestamps & Fallback Runtimes):** **TVmaze API** (keyless, CC BY-SA 4.0)
   - Triggered *only* asynchronously in the BullMQ worker for **active/upcoming TV series** (`status IN ('Returning Series', 'In Production')` or episodes airing within ±14 days).
   - Resolves `tvmaze_id` via `GET /lookup/shows?imdb={imdb_id}` or `?thetvdb={tvdb_id}` and stores exact ISO 8601 `airstamp` + fallback `runtime` alongside TMDB's date-only `air_date`.
   - Gives KINO exact local-timezone air countdowns and accurate 7-day Diary screening strips **without paying for TheTVDB or risking Trakt's mirroring clauses**.
3. **Optional Future Integration (User-Opt-In Only):** **Trakt API v2**
   - Never mirror Trakt's catalog. Only connect if users ask to import/scrobble their existing Trakt history via OAuth PKCE (`auth.trakt.tv`).

### 5.2 Data Layer Strategy: Local Mirror vs Redis vs Live Pass-Through

| Data Type | Where It Lives | TTL / Refresh Policy | Why |
|---|---|---|---|
| **User UGC** (watch logs, Vernier ratings, moods, Shutter Veil comments, Diary queue) | **PostgreSQL (Permanent)** | Owned by KINO forever | Keyed to KINO's internal UUIDs (`media.id`, `episode.id`) — decoupled from provider IDs & TMDB 6-month TTL. |
| **Hydrated Catalog Entities** (`media`, `seasons`, `episodes`, `media_external_ids`, `media_release_dates`, `media_images`) | **PostgreSQL (Bounded Mirror)** | **`synced_at`** tracked; **never > 150 days** (comfortably inside TMDB's 6-month max TTL) | Enables fast joins with user Diary/ratings, full-text search on tracked items, instant Hall rendering, and resilience if TMDB rate-limits or blips. |
| **TMDB `/configuration` (image base URL & size tiers)** | **Redis** (`cache.scoped("catalog")`) + DB fallback | **24 hours** | Changes rarely; avoids hardcoding `image.tmdb.org` URLs. |
| **Trending / Program Discovery Lists** (`trending/all/day`, `trending/tv/week`, `movie/now_playing`) | **Redis** (ordered ID lists) + referenced rows hydrated in PG | **2–6 hours** (SWR) | Keeps Program screen instant with zero hot-path TMDB calls. |
| **Live Search (`/search/multi`)** | **Live Pass-Through + Redis Cache** | **15–30 minutes** per normalized query `(q, type, page, lang)` | Avoids mirroring millions of obscure titles; coalesces bursts and stays within TMDB rate limits. **Hydrate full entity into PG only when a user opens/tracks/logs it.** |

### 5.3 Minimal Drizzle Schema Blueprint (Conceptual)

Separate upstream metadata tables from permanent user tables cleanly:
- `media`: `id (uuid PK)`, `type ('movie' | 'tv')`, `title`, `originalTitle`, `overview`, `tagline`, `status`, `primaryReleaseDate (date)`, `theatricalReleaseDate (date?)`, `digitalReleaseDate (date?)`, `runtimeMinutes (int?)`, `posterPath`, `backdropPath`, `backdropAspectRatio`, `logoPath`, `voteAverage`, `popularity`, `providerSource ('tmdb')`, `syncedAt (timestamptz)`, `expiresAt (timestamptz)` (always `syncedAt + 150d`).
- `media_external_ids`: `mediaId (FK)`, `provider ('tmdb' | 'imdb' | 'tvdb' | 'tvmaze' | 'trakt')`, `externalId (text)`, unique `(provider, externalId)` and `(mediaId, provider)`.
- `seasons`: `id (uuid PK)`, `mediaId (FK)`, `seasonNumber (int, 0 = specials)`, `name`, `overview`, `posterPath`, `airDate (date?)`, `episodeCount (int)`.
- `episodes`: `id (uuid PK)`, `seasonId (FK)`, `mediaId (FK)`, `seasonNumber (int)`, `episodeNumber (int)`, `name`, `overview`, `airDate (date?)`, **`airTimestamp (timestamptz?)`** *(enriched from TVmaze `airstamp`)*, **`runtimeMinutes (int?)`** *(exact TMDB, fallback TVmaze)*, **`runtimeIsEstimated (boolean)`**, `stillPath`, `syncedAt`.
- `media_release_dates`: `mediaId (FK)`, `countryCode (char(2))`, `releaseType (1..6)`, `releaseDate (date)`, `certification`.
- `catalog_sync_state`: `provider`, `cursor / lastExportDate / lastChangesRunAt`.

*(Note: Keep `providerAttribution` metadata cleanly rendered on `System` / About screens with TMDB logo + notice, and TVmaze CC BY-SA 4.0 link when displaying TVmaze-sourced `airstamp` times.)*

### 5.4 Hydration-on-View & Stale-While-Revalidate (SWR) Flow

1. **Search:** User types → `GET /catalog/search?q=...` checks Redis `catalog:search:{hash}` (TTL `20m`). Miss → calls TMDB `/search/multi` (with a Redis-backed outbound token bucket capped well below 50 req/s, e.g., **25 req/s** burst / **15 req/s** sustained). Returns lightweight summary cards (`tmdbId`, `type`, `title`, `year`, `posterUrl`, `alreadyInLibrary`). **Zero bulk DB writes on keystrokes.**
2. **Hydration-on-View (`GET /catalog/tv/:tmdbId` or `/catalog/movie/:tmdbId`):**
   - Look up `media_external_ids` (`provider='tmdb'`).
   - **Cache Miss (First view ever):** Synchronously fetch `GET /3/tv/{id}?append_to_response=external_ids,images,content_ratings,credits` (+ Season metadata), upsert `media` + `seasons`, return response immediately, and **enqueue background BullMQ job `catalog.hydrateSeasons`** (to pull full episode lists with exact `runtime`) + **`catalog.enrichAirTimestamps`** (TVmaze `airstamp` lookup for returning shows).
   - **Fresh Hit (`now - syncedAt < staleThreshold`):** Serve directly from PostgreSQL (or Redis hot JSON cache, TTL `5m–15m`). Zero upstream call.
   - **Stale Hit (`staleThreshold <= age < 150d`):** **Serve immediately from PostgreSQL (SWR!)** and enqueue a **deduplicated** BullMQ job (`jobId: "catalog-refresh-tv-<tmdbId>"`) so concurrent viewers never trigger duplicate TMDB fetches.
     - *Stale Thresholds:* Returning / airing TV shows: **12–24 hours** · Upcoming movies (within 60 days of release): **24 hours** · Released movies (>1 yr old) / ended TV shows: **30–90 days** (hard max **150 days** to guarantee compliance with TMDB's 6-month limit).

### 5.5 BullMQ Worker Jobs & Refresh Schedules (`api/src/worker.ts`)

Follow the exact `defineJob` + `upsertSchedule(..., { tz: "UTC" })` pattern from `api/src/modules/files/files.jobs.ts`:

| Job Name (`defineJob`) | Schedule (UTC Cron) | Purpose & Rate-Limit Safeguards |
|---|---|---|
| `catalog.syncConfiguration` | `0 3 * * *` (Daily 03:00) | Fetches TMDB `GET /3/configuration`; updates Redis `catalog:config` (TTL 26h) with `secure_base_url` and image size lists. |
| `catalog.refreshTrending` | `0 */4 * * *` (Every 4h) | Fetches TMDB `trending/movie/day`, `trending/tv/day`, `trending/all/week`, `movie/now_playing`, `tv/on_the_air`. Stores ordered ID lists in Redis, enqueues hydration jobs for any unhydrated/stale items. Optionally publishes `catalog.trending.updated` via `PubSubPort`. |
| `catalog.refreshChanges` | `30 4 * * *` (Daily 04:30) | Calls TMDB `/movie/changes` & `/tv/changes` for the past 24h; intersects returned IDs with **only the rows KINO actually tracks in PostgreSQL** and enqueues targeted refresh jobs. Saves orders of magnitude of API calls vs blind polling! |
| `catalog.refreshUpcomingEpisodes` | `0 */6 * * *` (Every 6h) | Queries PG for tracked TV shows with episodes airing in `[now - 2d, now + 14d]` or missing `airTimestamp`/`runtimeMinutes`. Enqueues TMDB season refresh + **TVmaze `/shows/{id}/episodes`** enrichment (respecting TVmaze's **20 req / 10s** limit via a BullMQ concurrency/limiter guard). |
| `catalog.sweepExpiringCache` | `0 5 * * 0` (Weekly Sun 05:00) | Finds any PG `media` row with `syncedAt < now - 140 days` (safety buffer before TMDB's 180-day / 6-month limit). Either refreshes the row if referenced by active user logs/lists, or purges unreferenced stale cache rows. |
| `catalog.hydrateMedia` | On-demand (deduped `jobId`) | Hydrates full movie (`release_dates`, `images`, `external_ids`, `credits`) or TV show + seasons + episodes (`runtime`, `stillPath`). Shares an outbound rate-limiter guard (`RedisRateLimiterAdapter` or token bucket) capped below upstream limits with exponential backoff on HTTP `429`/`5xx`. |
| `catalog.enrichAirTimestamps` | On-demand (chained) | Resolves `tvmaze_id` from `imdb_id`/`tvdb_id`, fetches exact ISO 8601 `airstamp` and fills missing episode `runtimeMinutes`. |

> **Worker Concurrency Note:** `BullMQQueueAdapter` (`api/src/infra/queue/bullmq-queue.ts`) currently shares a single queue (`"jobs"`) with `DEFAULT_WORKER_CONCURRENCY = 5`. When adding TVmaze (20 calls / 10s) and TMDB (~25 req/s internal cap) sync jobs, wrap outbound HTTP clients with a shared Redis token-bucket limiter (or add per-provider BullMQ queue/limiter support later) so bulk hydration bursts never starve `files.*` / `auth.*` jobs or trigger IP-wide `429` bans.

### 5.6 Image URL Strategy
- **Do NOT store full hardcoded CDN URLs** like `https://image.tmdb.org/t/p/w500/abc.jpg` in PostgreSQL columns. Store only **relative `file_path`** (`/abc.jpg`) + provider enum (`tmdb`).
- Build typed responsive URLs in the API response DTO layer using the cached `/configuration` `secure_base_url`:
  - `posterThumbUrl` → `w342` (lists, Diary rows)
  - `posterUrl` → `w500` (Program 2-column gallery, Hall inset)
  - `backdropUrl` → `w1280` (full-bleed Projection Room hero)
  - `backdropCompactUrl` → `w780` (16:9 Screening Hall strip)
  - `stillUrl` → `original` (Hall episode header) / `w300` (compact preview)
  - `logoUrl` → `original` (SVG / transparent PNG title lockup)
- Because `movie-list-api` owns OpenAPI (`mobile/openapi.json`), returning explicit resolved URLs (`posterUrl`, `backdropUrl`, `stillUrl`) in API responses keeps `movie-list-mobile` 100% decoupled from TMDB's URL scheme, API keys, and attribution rules—and lets KINO transparently slip a Cloudflare/S3 image-optimization proxy (`StoragePort`) in front later without releasing a mobile app update.

---

## Primary Sources Cited

- **TMDB:**
  - API Terms of Use — <https://www.themoviedb.org/api-terms-of-use>
  - Logos & Attribution Guidelines — <https://www.themoviedb.org/about/logos-attribution>
  - Developer FAQ (commercial definition, SLA, `sales@themoviedb.org`) — <https://developer.themoviedb.org/docs/faq>
  - Rate Limiting — <https://developer.themoviedb.org/docs/rate-limiting>
  - Image Basics & `/configuration` — <https://developer.themoviedb.org/docs/image-basics>
  - Daily File Exports (`files.tmdb.org`) — <https://developer.themoviedb.org/docs/daily-id-exports>
  - `append_to_response` (max 20) — <https://developer.themoviedb.org/docs/append-to-response>
  - TV Episode Details (`air_date`, `runtime`) — <https://developer.themoviedb.org/reference/tv-episode-details>
  - TV Series Images (`include_image_language`, `iso_639_1`, `aspect_ratio`) — <https://developer.themoviedb.org/reference/tv-series-images>
  - Movie Release Dates (types 1–6) — <https://developer.themoviedb.org/reference/movie-release-dates>
  - Operational Status — <https://status.themoviedb.org/>
- **TheTVDB:**
  - API Information & Models — <https://thetvdb.com/api-information>
  - Commercial Licensing Revenue Tiers — <https://thetvdb.com/api-information/licensing>
  - Terms of Service — <https://thetvdb.com/terms>
  - API v4 OpenAPI Documentation — <https://thetvdb.github.io/v4-api/>
  - API v4 Repository (`updates`, `remoteIds`, `season-type`, `artwork`) — <https://github.com/thetvdb/v4-api>
- **Trakt:**
  - Developer Portal & Guides (tiers, `apiz.trakt.tv`, `$149/mo`, `X-Ratelimit`, no hotlinking, UTC ISO 8601, `extended=full`) — <https://developer.trakt.tv/guides>
  - Terms / API Use Policy — <https://trakt.tv/terms>
  - Operational Status — <https://status.trakt.tv/>
- **TVmaze:**
  - Public API Documentation (`airstamp`, `runtime`, `externals`, `/updates/shows`, 20 req/10s, CC BY-SA 4.0) — <https://www.tvmaze.com/api>
- **OMDb:**
  - Official API Documentation — <https://www.omdbapi.com/>
  - Patreon Tiers & Poster API Access — <https://www.patreon.com/omdb>
