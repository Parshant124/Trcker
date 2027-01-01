# ARCHITECTURE.md — Trcker

Handover date: 2027-01-01. Read with [AGENTS.md](AGENTS.md) and [PROGRESS.md](PROGRESS.md).

## Stage 7.1 — Shared media presentation (current checkout)

The approved layout roadmap places local AI at M13. Earlier M7 references describe the original plan. The following implementation notes supersede the historical card descriptions below.

- `client/src/utils/mediaPresentation.js` prepares one read-only presentation object per card. Discovery supplies fresh metadata and a separate library match by media type and TMDB ID. Library cards use the saved record for both. The object is derived on render and never persisted.
- Membership, status, last watched and durations use the exports of `shared/libraryStats.mjs`. Episode counts, percentage and next episode come from server progress. The duration bar divides watched minutes by total minutes only when the total is positive and complete. Estimated durations retain their marker. Movies have no partial playback state.
- `MediaMetadata.jsx`, `MediaStatus.jsx` and `MediaProgress.jsx` render the existing fields and bars. The detailed grid places episode progress in the media link. Compact layouts place it alongside duration. Continue Watching navigates to the supplied episode without writing progress.
- `client/src/hooks/useMediaActions.js` centralizes button availability, confirmation, pending state, error handling and a per-mounted-control lock. It delegates writes to Library Context. Series marking uses the context's existing sync-before-progress flow. Discovery refreshes after writes and failures. Library series actions refresh on failure. No new API or database fields are required.
- Library loading, retry, layout selection, filtering, statistics and pagination remain page responsibilities.

## Stage 7.2 — Library layout switcher

`client/src/utils/libraryLayouts.js` registers available layouts and supported views. Detailed Grid (`cards`), Wide Row (`list`, previously Compact List) and Poster Grid (`posters`) preserve their existing CSS identifiers. `LibraryLayoutSwitcher.jsx` renders a labeled native radio group. Tab enters the group and arrow keys change the selection.

Each keyed LibraryPage reads `trcker.libraryLayout.watchlist` or `trcker.libraryLayout.watched` on mount. A missing key inherits the original `trcker.libraryLayout` value. Invalid or unavailable preferences default to Detailed Grid. Only explicit changes write the section key. If storage is blocked, selection still works within the mounted page. No layout change issues an API request.

## Stages 7.3–7.5 — Library layouts and display preferences

Wide Row uses a 2:3 thumbnail, metadata, status, progress and actions. On narrow screens those groups wrap into rows. Poster Grid uses a fixed footprint with the title over the poster. The same card reveals metadata and actions on hover or focus. A touch button focuses the details link. Overflow scrolls inside the reveal. Both layouts expose the existing movie and series management actions. The Detailed Grid keeps its original action set.

`LibraryDisplaySettings.jsx` edits layout-specific settings held by LibraryPage. `libraryDisplay.js` validates the stored values under `trcker.display.<view>.<layout>`. Reset clears only the current key. A blocked write leaves settings usable in the mounted page. Automatic column counts for small, medium and large cards are six, five and four respectively. Explicit counts override automatic sizing until card size changes. Responsive CSS caps columns by available width. Wide Row uses thumbnail size instead. Preferences affect presentation only, independently of filtering, pagination, statistics and tracking.

## Stages 8.1–8.3 — Library views, filters and sorting

Compact List (`compact`) and Advanced Table (`table`) share row links, posters and the existing movie and series controls. The table uses native headers, directional sorting, a sticky header row and a local scroll region. Display saves visible columns through the per-section preference mechanism. Title stays visible for navigation.

LibraryPage selects view membership, computes overall statistics, applies `libraryFilters.js`, computes filtered statistics, sorts with `librarySorting.js` and finally paginates. All layouts consume that page. Table headers and the sort toolbar use the same field and direction. Unknown sort values come last in both directions. Clearing filters keeps sorting. Membership filtering is available in Watched and watched-content filtering in Watchlist, since the other view already imposes each condition.

Ranges are inclusive. Last watched uses the browser's local calendar day. Episode completion requires a series with released episodes. Remaining minutes accept estimates but exclude incomplete pending durations when filtering. The table uses shared duration indicators. No new API, tracking or persistence contracts were introduced on the server.

## Stages 8.4–8.6 — Grouping, selection and Kanban

After sorting, `libraryGrouping.js` groups titles before pagination. Each section remembers its grouping under `trcker.group.<view>`. Added dates use local months and watched periods use local days with a Monday week start. Group summaries cover the full group, including continuations. Genre pagination counts entries and reports unique titles separately. Overall and filtered statistics always use the original distinct titles.

Selection lives in memory above the routes, keyed by library ID in selection order. Reloading or switching between Home, Watchlist and Watched resets the draft. Search, details, filters, sorting, pagination, layout changes and library refresh preserve it. Done pauses selection and Clear selection discards it. The toolbar shows up to three recent posters, the current selection count and how many are hidden by filters.

Bulk actions include eligible selections across filters and pages. The confirmation dialog lists targets for one operation. `runBulk` calls existing LibraryContext operations sequentially, so series completion still syncs metadata first. Each title succeeds or fails independently. After failures the client refreshes. Selected titles still in the section remain selected, and eligibility is recalculated from current library state.

Kanban temporarily replaces grouping with status columns. Pending combines Not Started and Not Released. Column counts cover all matching titles and cards use the current page. The board has no drag mutations. The server and shared statistics remain authoritative.

## 1. Evidence and status conventions

This is a reconstruction of the agreed architecture, not a fresh design or a source audit of the latest checkout. Sources: original user specification (`Pasted text.txt`, 2026-12-29), historical archives `watchlist-v0.1.zip`, `trcker-v0.1.1.zip`, `trcker-v0.2.zip`, `trcker-v0.2.1.zip` (latest available complete source), associated README and milestone discussions through the Milestone 6 bug report. The v0.2.1 archive was inspected for package manifests, routes, components, TMDB service, Vite config and tests. Later work was provided as incremental chat patches and applied/verified by the owner where approved. The latest working tree, exact Git history, lockfile, installed packages, `.env` and Atlas contents are not available here.

- **Archive-confirmed**: present in v0.2.1 source.
- **Owner-approved / implemented as reported**: described in later patches and covered by an explicit milestone approval. Inspect current code for exact implementation.
- **Unverified patch**: proposed after the last approval or not individually confirmed, especially Milestone 6 and some fixes.
- **Planned**: no evidence of implementation. Original preliminary designs do not override newer decisions.

Repository spelling historically `Trcker` / `trcker`. Latest handover wording “Trckr” does not establish a rename. Preserve repository spelling unless requested otherwise.

## 2. Product and stack

Personal, local-first-in-hosting (not offline-only) MERN movie and TV/web series tracker. Discover trending titles, search TMDB, manage a persistent Watchlist and Watched history, track individual episodes and bulk season/series progress, and calculate durations. The app tracks what was watched elsewhere; trailers are optional YouTube embeds, not streaming of films or episodes. External ratings only, no authentication, one owner.

| Layer | Technology / decision |
| --- | --- |
| Runtime / tooling | Node.js >=22.12.0; npm workspaces `client`, `server`; ES modules; Windows/PowerShell development; Git/GitHub intended, current remote/branch unknown; Postman for APIs |
| Frontend | React and React DOM `^19.0.0`, React Router DOM `^7.0.0`, Vite `^6.0.0`, `@vitejs/plugin-react ^4.0.0` (archive manifest versions, not verified installed versions) |
| Styling | Tailwind CSS and `@tailwindcss/vite ^4.0.0` configured; custom dark-theme CSS in `client/src/style.css` used extensively |
| Backend | Express `^5.1.0`, Mongoose `^8.0.0`, Zod `^3.24.0`; native fetch; Node built-in test runner |
| Persistence | MongoDB Atlas (chosen, owner verified connection during M3). Two collections, `media` and `episodes`. Dedicated database user/IP allowlist; database name `trcker` proposed/used in setup guidance, verify actual URI locally. |
| External content | TMDB API v3 using backend Bearer API Read Access Token; TMDB CDN for images; YouTube trailers where available |
| AI (planned M7) | Ollama, `qwen3:8b`, local inference; backend-mediated, read-only library/statistics context and personalized recommendations |

```text
Browser / React (Vite, loopback :5173)
  | /api/v1/... same-origin proxy
  v
Express (loopback :5000)
  |-- routes/validation/errors
  |-- TMDB service ------ HTTPS ------ TMDB API v3
  |-- library / series / stats services ---- Mongoose ---- MongoDB Atlas
  |-- shared pure statistics module (also imported by React)
  `-- [planned] AI service ---- loopback :11434 ---- Ollama / Qwen3

Browser ---- poster/still/profile URLs ---- TMDB image CDN
Browser ---- user-opened trailer ---- YouTube privacy-enhanced embed
```

The browser never receives TMDB credentials or MongoDB access. Backend and Vite bind to loopback. Internet is still required for Atlas, TMDB and online trailers/images. The archive uses same-origin Vite proxy, not a separate CORS package. No production deployment or auth infrastructure.

## 3. Functional requirements and settled rules

### Discovery and navigation

- Home: separate weekly top 10 movie and TV trending grids; global search on all main pages, 350 ms debounce, separate `/search` route; filters `all`, `movie`, `tv`. Search results show title, poster, year, TMDB rating, genres, type and overview. Mixed search excludes people. 15 eligible results per local page, Next based on lookahead, exact/estimated page totals as available.
- Quick Watchlist and Watched buttons on Home/Search movie and series cards (M4.4.2). Series Watched means all released regular episodes watched; partial progress indicated. Confirm series bulk actions and resetting watched flags. Buttons must not trigger detail links. Episode/season actions stay on series details.
- Movie details: poster/backdrop, title, overview, tagline, release date, rating, genres, runtime, director(s), cast, optional trailer, membership and watched controls, manual sync, permanent delete.
- Series details: analogous metadata including creators, season count, production status and next scheduled episode when available; released episode stats, progress, select seasons, per-episode details (thumbnail, title, number, air date, description, rating, runtime, checkbox); mark/reset single episode, whole season, all seasons, and cumulative seasons through selected season. Exclude Season 0. Continue Watching navigates/highlights earliest released unwatched episode. No automatic playback or mark.
- Watchlist and Watched: mixed movies/series; local title search, genre/type/progress filters combined; sorting by added date, watched date, title, rating, release date, total/watched/pending duration and completion as applicable. Display status, episode counts and duration, metadata refresh, membership and progress controls; Continue Watching for series.
- Original requirements mention season posters, per-season total runtime, completed-season counts and toast notifications. Available later patches do not establish all of these as shipped; see PROGRESS.md. Do not invent UI that is not present.

### Persistent membership (later decision supersedes original pending-only Watchlist)

| State | Watchlist | Watched |
| --- | --- | --- |
| Tracked unwatched movie/series | Yes | No |
| Tracked watched movie / series with >=1 released watched episode | Yes | Yes |
| Manually tracked completed or caught-up title | Yes | Yes |
| Directly watched untracked movie | No | Yes |
| Automatically tracked series with released history | Yes for In Progress or Caught Up, no for Completed | Yes |
| Remove Watchlist flag after watching | No | Yes (history preserved) |
| Reset all progress | Preserve Watchlist flag | No (if no eligible watched content left) |
| Permanently delete | No | No; delete associated episodes |

The raw `/library` collection can include records neither tracked nor watched, e.g. created during a failed action or after a reset/removal. Do not confuse raw records with visible library membership. Do not delete records as a side effect of resetting progress or removing membership.

For series, use `progress.watchedEpisodes > 0` for Watched. The owner-approved membership rule supersedes the original first-episode rule. Explicit additions and removals persist across completion, reset and sync until changed manually. Automatic membership follows released progress after writes and on reads, including when an episode reaches its air date. A full reset preserves the saved membership. Existing entries without a source keep their current membership. A legacy nonmember with no history can start automatic tracking on its first watched episode.

### Progress and time semantics

`isReleased`: positive regular season and episode numbers, strictly valid `YYYY-MM-DD` air date, date <= server local `todayDate()`. Unknown or invalid dates and unreleased/future episodes do not count. Today is eligible; no time-of-day release tracking. Use ISO date strings for metadata and actual Date timestamps for viewing/sync events. The user's dev environment is India; code uses host local date, not hard-coded IST.

| Series status | Condition |
| --- | --- |
| Not Released | Zero released regular episodes |
| Not Started | Released episodes exist, none watched |
| In Progress | Some watched, some pending |
| Caught Up | All released episodes watched, series not Ended/Canceled |
| Completed | All released episodes watched, status Ended or Canceled |

`totalEpisodes = watchedEpisodes + pendingEpisodes`; percent rounded to nearest integer, zero for empty. Next episode is lowest season number then episode number among released unwatched episodes (out-of-order viewing supported). `lastWatchedAt` is latest valid watched timestamp among released watched episodes, null if none. A new released episode can move a caught-up/completed series back to In Progress. Bulk true selects released records only; bulk false may clear flags on selected records even if a changed air date makes them ineligible. Watched timestamps are set only when state changes; no rewatch event table.

### Durations and statistics

All durations internally in minutes. Display via `formatDuration`: e.g. `45m`, `2h 15m`, `3d 4h 30m`. Actual movie runtime or unknown. Series episode fallback: valid actual runtime from TMDB, retained previously known actual if missing on refresh, series-level average, average of known actual released episode runtimes (not estimates), unknown/null. Use positive finite whole-minute episode runtimes. Unknown minutes are excluded from numeric sums, not assumed to be zero. Carry `{minutes, estimatedCount, unknownCount, isEstimated, isIncomplete}` for duration aggregates. Display `~` for estimated values, explicit incomplete/unknown notes; all-unknown duration is “Unknown duration”, true empty duration is `0m`.

For each series, total = all released regular episodes, watched = released watched, pending = released unwatched. For each movie, total runtime contributes once, either watched or pending. No inflation from repeated watches. In combined counts, each movie and each released episode count as one viewing unit: `round(100 * (watchedMovies + watchedEpisodes) / (movieCount + totalEpisodes))`, zero if empty. This is count-based, not time-based, so long series influence the result more.

Statistics scopes:
- `watchlist`: tracked titles only, includes completed titles, totals and pending/watched counts and durations.
- `watched`: titles with watched content; UI reports watched duration only, not entire series runtime. API returns full statistics object, including total/pending fields for those titles.
- `library`: union of visible Watchlist/Watched titles, deduplicated by `mediaType:externalId`. Excludes records with neither membership. Do not add the two view totals together.
- `lifetimeWatchedDuration`: current saved watched history, not immutable lifetime/rewatch log.
- `actionablePendingDuration`: pending content only from Watchlist, not untracked partially watched series.
- Overall view statistics ignore filters/sort. Filtered stats calculate from matching titles only, using same shared formulas; show only when actual search/type/genre/progress filter active. Reset filters leaves sort unchanged.

Owner-approved compact statistics (M4.4.1): Watchlist 5 cards (overview with total titles/movie/TV breakdown, movies watched vs pending, series no-pending vs pending, episodes watched vs pending with total in heading, combined total/watched/pending duration) plus overall completion bar. Watched 3 cards (overview, watched episodes with completed/caught-up counts, watched duration). Watched/finished green, pending red, movie/TV overview purple/blue, neutral gray for unclassified/unreleased series. Widths proportional to actual segment values. No redundant per-card ratio bar. Small/zero segments may hide internal count but exact labels remain visible. Series no-pending count = Completed + Caught Up, pending count = series with at least one released pending episode, other = total minus both; not-released series are not falsely green. Duration proportions use known and estimated minutes only, with uncertainty notes. The same design is used for overall and filtered statistics. Preserve this design.

## 4. Database schemas (later M3/M4 implementation as reported)

Original specification's illustrative schema used genre objects, date types, derived counters and flags. The later implemented model uses strings for genres/date-only fields and derives series aggregates from episode documents. Verify actual files in checkout; do not migrate just to match the preliminary spec.

### Media — `server/src/models/Media.js`, collection `media`

| Field | Type / default / constraints |
| --- | --- |
| `_id` | MongoDB ObjectId |
| `externalId` | Number, required, integer >=1, TMDB ID |
| `mediaType` | String enum `movie`, `tv`, required |
| `title` | String required, trimmed |
| `overview` | String, default `''` |
| `posterPath`, `backdropPath` | String or null, default null |
| `genres` | String array, default `[]` (genre names) |
| `releaseDate` | String YYYY-MM-DD or null, default null |
| `rating` | Number 0–10 or null, default null |
| `voteCount` | Number >=0, default 0 |
| `runtimeMinutes` | Number >=1 or null, default null; primarily movie |
| `inWatchlist` | Boolean default false |
| `watchlistSource` | Optional internal series field. `manual`, `automatic` or `removed`. Omitted from API responses. |
| `isWatched` | Boolean default false; movie-specific |
| `watchedAt` | Date or null, default null; movie-specific |
| `seriesStatus` | String or null, default null; TMDB production status |
| `numberOfSeasons` | Number >=0 or null, default null; regular seasons |
| `addedAt`, `lastSyncedAt` | Date, default Date.now |
| `createdAt`, `updatedAt` | Mongoose timestamps |

Options: timestamps true, versionKey false. Indexes: unique `{externalId:1,mediaType:1}`, `{inWatchlist:1,mediaType:1,addedAt:-1}`, `{isWatched:1,watchedAt:-1}`. TMDB movie and TV IDs may be equal without conflict.

### Episode — `server/src/models/Episode.js`, collection `episodes`

| Field | Type / default / constraints |
| --- | --- |
| `_id` | MongoDB ObjectId |
| `seriesId` | Required ObjectId ref `Media` |
| `externalEpisodeId` | Required integer Number >=1, TMDB episode ID |
| `seasonNumber`, `episodeNumber` | Required integer Number >=1 |
| `title` | Required trimmed String |
| `airDate` | String YYYY-MM-DD or null, default null |
| `runtimeMinutes` | Positive integer Number or null, default null |
| `runtimeSource` | Enum `actual`, `series_average`, `episode_average`, `unknown`; default `unknown` |
| `isWatched` | Boolean default false |
| `watchedAt` | Date or null default null |
| `createdAt`, `updatedAt` | Mongoose timestamps |

Options: timestamps true, versionKey false. Indexes: unique `{seriesId:1,externalEpisodeId:1}`, `{seriesId:1,seasonNumber:1,episodeNumber:1}`, `{seriesId:1,isWatched:1}`. The season/episode position index is not unique; M5 reconciliation guards conflicting positions. Overview/still/rating/cast/trailers are fetched on demand, not all stored. No season collection or persisted derived progress totals.

### Database operations

- Media identity uses compound unique index. `Media.init()` and `Episode.init()` after connection were added in M4.2. MongoDB connection uses a 10-second selection timeout, server exits on configured connection failure. Discovery can run without DB; library/stats require DB, should return 503 when unavailable.
- Movies: metadata normalization, add/upsert, explicit flag updates, set watched timestamp only on transition, sync metadata without touching tracking flags, delete by local ID.
- Series: `createSeriesLibrary({tmdb})`, per-external-ID in-process promise queues, transactions using Mongoose sessions / `withTransaction()`. Fetch TMDB snapshot outside transaction. Import regular seasons in batches of 3; bulk upsert by series ID + external episode ID with `$setOnInsert` for progress. Update episode flags and first-watch membership transactionally. Delete series and its episode records transactionally. Lists group episode records per series to calculate derived progress.
- Stable external episode IDs preserve viewing history on renumbering when possible. Missing watched records retained; incomplete season responses retain missing pending records; complete snapshot can remove stale unwatched records. Conflicting positions or empty snapshot with existing records abort reconciliation. No cross-process locking guarantees; app is single-user local. Verify transaction behavior on chosen Atlas tier in integration tests, do not replace with unsafe multi-write sequences.

## 5. API contracts

Base `http://localhost:5000/api/v1`; browser uses `/api/v1` through Vite proxy. Express app factory `createApp({databaseStatus,tmdb})` supports test injection. Success envelope `{success:true,data:...,meta?:...}`; error `{success:false,error:{code,message}}` (`details` was planned, not guaranteed). Express JSON limit 100 KB; validation uses Zod/explicit positive integer checks. Invalid inputs 400, missing IDs/routes 404, unavailable DB/TMDB credentials 503, upstream failures 502, timeout 504, unexpected error 500; check actual error codes. MongoDB IDs must be valid ObjectIds; TMDB and season IDs positive safe integers. Routes below are archive-confirmed for health/trending/search; all library/detail/stats routes are owner-approved later implementation as reported.

### Health / discovery

| Method | Path relative to base | Contract |
| --- | --- | --- |
| GET | `/health` | `data:{server:'online',database:'connected'|'disconnected'|'not configured'}` |
| GET | `/discover/trending/movies` | 10 normalized weekly movies |
| GET | `/discover/trending/series` | 10 normalized weekly TV series |
| GET | `/discover/search?q=dark&type=tv&page=1` | q nonblank <=200 chars, type all/movie/tv, page 1–667; data array + meta `{page,pageSize:15,hasNext,totalResults,totalPages,estimatedTotalPages?}` |
| GET | `/discover/movie/:externalId` | Detailed movie with optional saved `library` state |
| GET | `/discover/series/:externalId` | Detailed TV metadata, seasons, `databaseAvailable`, saved `library` or null |
| GET | `/discover/series/:externalId/season/:seasonNumber` | Positive regular season, merged episodes + databaseAvailable/libraryId |

Normalized discovery item: `externalId, mediaType, title, releaseDate, posterPath, rating, genres, overview`. Movie details add `originalTitle, tagline, backdropPath, runtimeMinutes, voteCount, status, originalLanguage, directors, cast, trailer`. TV details add `originalTitle, tagline, backdropPath, lastAirDate, seriesStatus, inProduction, numberOfSeasons, seriesAverageRuntime, voteCount, originalLanguage, creators, cast, seasons, nextEpisodeToAir, trailer`. Cast/creators/directors use externalId/name/profilePath and character for cast. Trailer object has key/name/site/official, validated YouTube ID in frontend. Regular season object includes externalId, seasonNumber, title, overview, posterPath, airDate, episodeCount. Episode discovery adds externalEpisodeId, seasonNumber, episodeNumber, title, overview, airDate, runtimeMinutes/source, stillPath, rating, voteCount, local id (or null), isReleased, isWatched, watchedAt, metadataMissing. Saved data governs saved runtime/release for consistency; fresh unsaved episodes may appear before import. Historical records missing from TMDB may be merged into a currently visible season.

### Library

`:id` is MongoDB Media ID. `:episodeId` is MongoDB Episode ID (not TMDB externalEpisodeId).

| Method | Path | Body / result |
| --- | --- | --- |
| GET | `/library` | Raw saved movies and series, including records with neither visible membership |
| GET | `/library/watchlist` | Tracked titles |
| GET | `/library/watched` | Watched movies and series with watched released episode(s) |
| POST | `/library` | `{externalId:number,mediaType:'movie'|'tv',inWatchlist?:boolean}` default true; add/import idempotently; data saved media |
| GET | `/library/:id` | Saved movie or series with progress |
| PATCH | `/library/:id/watchlist` | `{inWatchlist:boolean}` |
| PATCH | `/library/:id/watched` | `{isWatched:boolean}`, movies only |
| GET | `/library/:id/episodes?season=1` | Series episodes, optional positive season query, includes isReleased |
| PATCH | `/library/:id/episodes/:episodeId` | `{isWatched:boolean}`, one episode |
| PATCH | `/library/:id/seasons/:seasonNumber/progress` | `{isWatched:boolean}`, one season |
| PATCH | `/library/:id/seasons/:seasonNumber/progress-through` | No body; mark released seasons 1 through selected season watched (M4.4.2) |
| PATCH | `/library/:id/progress` | `{isWatched:boolean}`, whole series |
| POST | `/library/:id/sync` | No body, manual metadata refresh; updated media / series progress + syncResult |
| POST | `/library/:id/sync-if-stale` | No body; `{synced:boolean,reason:string,item:media}` |
| DELETE | `/library/:id` | Permanent removal; `{deleted:true,id,...}` (series includes deletedEpisodes) |

Generic `PATCH /library/:id` appeared only in the initial spec, not the later route implementation. Use explicit subroutes. Series service validates release eligibility and selected record membership; progress mutations return updated media/progress and `updatedEpisodes`. Series response extends Media with `progress:{status,totalEpisodes,watchedEpisodes,pendingEpisodes,percentage,lastWatchedAt,totalDuration,watchedDuration,pendingDuration,nextEpisode}`. Durations have the aggregate shape above. `nextEpisode` is stored episode or null. Some routes return Mongoose documents; serialized `_id` strings are expected by frontend.

### Statistics (M5)

| GET path | Data |
| --- | --- |
| `/stats/overview` | `{library,watchlist,watched,lifetimeWatchedDuration,actionablePendingDuration}` |
| `/stats/watchlist` | Full stats for tracked titles |
| `/stats/watched` | Full stats for titles with watched content |

Every scope includes `byMediaType:{movies,series}`. Shared calculator returns `titleCount,movieCount,seriesCount,watchedMovies,pendingMovies,startedSeries,pendingSeries,completedSeries,caughtUpSeries,totalEpisodes,watchedEpisodes,pendingEpisodes,totalDuration,watchedDuration,pendingDuration,completion`. Endpoints read saved DB records; no TMDB fetch/mutation. Filtered UI stats stay local (not a separate API query). No AI route implemented or finalized.

## 6. TMDB integration and synchronization

Archive-confirmed `server/src/services/tmdb.js` exposes `createTmdb({token,fetcher})`, `ApiError`. Upstream root `https://api.themoviedb.org/3`. Authorization Bearer token backend only, Accept JSON, timeout 12s per request, upstream rate limits mapped to service-unavailable error, malformed JSON handled, 404 mapping added for details later. Genre cache one hour; normalized names from `/genre/movie/list`, `/genre/tv/list`. `/trending/movie/week`, `/trending/tv/week`; `/search/multi`, `/search/movie`, `/search/tv` with include_adult false. People filtered in mixed results. Search cache keyed by query/type, 5 min TTL, max 30 entries (insertion-order eviction), serialized queue per entry, progressive upstream pages (cap 500) until `page*15+1` eligible items. M3.2 added upstream result totals and estimated mixed totals; exact total available when exhausted, single-type upstream total capped at 10,000. Approximate totals should be labelled, not treated as guaranteed. `/movie/{id}` and `/tv/{id}` append credits/videos; `/tv/{id}/season/{number}` fetches episodes in one request rather than per episode. TMDB ratings reflect TMDB, not IMDb. CDN base `https://image.tmdb.org/t/p/` sizes w342/w500/w1280/w185/w300 as needed. Attribution text in footer; official logo attribution outstanding for any future public release. Docs: https://developer.themoviedb.org/reference/getting-started and token setup https://www.themoviedb.org/settings/api.

M5 sync policy: movies 7 days, ongoing/upcoming series 24h, ended/canceled series 7 days; invalid/missing/future lastSyncedAt considered stale. Automatic check on saved details opening (also dependency-triggered reloads). Manual refresh always available. No periodic polling or background full-library sync. `sync-if-stale` coalesces concurrent checks by local ID and returns current progress even if no metadata fetch needed. Normal detail request still contacts TMDB for on-demand metadata. Metadata and progress operations remain separate; bulk actions may sync first. `episodeSnapshot.js` reconciles runtime and missing/conflicting episodes, partial snapshot detected by advertised season episodeCount vs returned count. Existing actual movie/episode runtime preserved if omitted. New actual values replace old. Unknown release dates excluded. Fresh metadata can change prior estimates and totals. If sync fails, report warning and preserve saved state. Some current edge cases remain in PROGRESS.md.

## 7. Frontend structure and state

BrowserRouter routes: `/`, `/search?q=...&type=...&page=...`, `/watchlist`, `/watched`, `/movie/:externalId`, `/tv/:externalId`, `/tv/:externalId?season=2&episode=4`, wildcard NotFound. Library pages keyed by view. `LibraryProvider` wraps App; list fetched from `/library`; `findMovie`/`findSeries` lookups and shared save/refresh methods keep cards, details and stats consistent. Context functions setWatchlist/setWatched for movies, setSeriesWatchlist/setEpisodeWatched/setSeasonWatched/setSeriesWatched for series, sync/delete and syncIfStale. Episode action resolves local ID from saved episodes, synchronizes if missing. Quick/cumulative components added separate calls through shared api and refresh context; this is existing implementation, not a recommendation to add more independent write paths. Review races if needed.

`api(path,options)` returns body.data; M6 `apiResponse` proposed for full envelope including `meta`, validates empty/malformed responses and preserves abort errors. Discovery's `getData` uses `/discover/` prefix and full envelope. Home health fetch in baseline uses direct fetch and JSON; M6 did not explicitly migrate it. `formatDuration` and `imageUrl` shared helpers. Details render saved state from context, independent loading/error states for metadata and season, reload counters and abortable reads. Season query selection maintained in URL; Continue Watching scroll/highlight, no auto-mark. M6 contextual back links pass `location.state.from`, preserve search URL and season navigation state; library filters/scroll are not persisted. M6 route boundary catches render errors; pending verification.

## 8. Expected repository layout

`[A]` = archive-confirmed file existed; `+` = later chat implementation, owner-approved through M5; `?` = M6 patch/unverified. Existing `[A]` files may have been extensively modified later. This is not an exact inventory of the owner's current working tree.

```text
trcker/
  package.json                         [A] workspaces/root scripts
  .gitignore                           [A]
  README.md                            [A] older docs
  shared/
    libraryStats.mjs                   + M5 shared aggregation
  client/
    package.json                       [A]
    index.html                         [A]
    vite.config.js                     [A]
    src/
      main.jsx                         [A] App/Home/routes/provider; M6 changes
      style.css                        [A] cumulative dark theme styles; M6 changes
      components/
        Discovery.jsx                  [A] Search, SearchResults, Trending, MediaCard
        MovieActions.jsx               +
        SeriesProgress.jsx             + DurationValue, episodeCode, SeriesProgress
        EpisodeCard.jsx                +
        LibraryStatistics.jsx          + approved compact cards
        SeriesLibraryActions.jsx       +
        QuickTrackingActions.jsx       +
        CumulativeSeasonAction.jsx     +
        AppNavigation.jsx              ? M6 boundary, navigation, back links
        UIState.jsx                    ? M6 loading/error/empty components
      context/
        LibraryContext.jsx             +
      pages/
        MovieDetails.jsx               +
        SeriesDetails.jsx              + SeriesDetailsContent wrapper
        LibraryPage.jsx                + combined views
      services/
        api.js                         +
      utils/
        libraryStats.js                + re-export from shared
    test/
      libraryStats.test.js             +
      api.test.js                      ? M6
  server/
    package.json                       [A]
    .env.example                       [A]
    .env                               local only, not included
    src/
      server.js                        [A] bootstrap/Atlas/bind/shutdown
      app.js                           [A] app factory + discovery/stats routes
      models/
        Media.js                       +
        Episode.js                     +
      routes/
        library.js                     +
      services/
        tmdb.js                        [A]
        library.js                     + movie tracking
        seriesLibrary.js               +
        stats.js                       +
      utils/
        episodes.js                    + release/runtime/progress
        syncPolicy.js                  +
        episodeSnapshot.js             +
    test/
      health.test.js                   [A]
      tmdb.test.js                     [A]
      episodes.test.js                 +
      milestone5.test.js               +
```

Environment template keys (values for secrets are intentionally blank):

```dotenv
PORT=5000
MONGODB_URI=
TMDB_READ_ACCESS_TOKEN=
OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=qwen3:8b
```

Vite proxy `/api` -> `http://127.0.0.1:5000`, host loopback. `server.js` uses Node `--env-file-if-exists=.env` via workspace scripts, not a separate dotenv dependency. Changing backend port requires updating proxy. See AGENTS.md for commands.

## 9. Planned AI architecture (original M7, deferred to M13)

Owner chose Ollama + Qwen3 8B for personalized recommendations and read-only library context. Hardware discussed: Windows laptop, Intel i7-13620H, RTX 4060 laptop GPU, 16 GB RAM; 8 GB VRAM was assumed, verify before choosing context size/quantization. `OLLAMA_BASE_URL` and `OLLAMA_MODEL` already exist in old env template but do not imply running Ollama or an installed model. Dedicated AI interface planned. Backend selects/minimizes library context and deterministic stats; no direct model database access or writes, no rewatch inference, no secrets. Local inference is not equivalent to full offline app because Atlas/TMDB remain online. Optional Gemini was discussed for later, not selected for current implementation. AI endpoint schemas, prompt design, model installation state, streaming behavior, recommendation validation and final UI are not yet established. Do not invent them as current contracts. Check local machine and current official Ollama docs when actually implementing M7, not during M6 recovery.
