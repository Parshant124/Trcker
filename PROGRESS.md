# PROGRESS.md — Trcker development handover

**Stages 8.1–8.3 were accepted by the owner. Stages 8.4–8.6 are implemented and ready for owner review.** Historical M7–M9 references below use the previous numbering.

### Stages 8.4–8.6 — Grouping, selection and Kanban

Selection follow-up implemented. The selection survives filter changes, details visits, library refresh and exiting selection mode. The toolbar shows overlapping posters, a count and hidden selections. Mock Chrome checks on both library pages covered all six layouts, selection resume, returning from details, clearing, changing main tabs and browser reload. The production build and 55 server and 54 client tests passed.

Watchlist and Watched support six grouping criteria, collapsible summaries, cross-page selection and confirmed bulk updates. Genre entries can repeat, while statistics and actions count distinct titles. The Kanban board displays derived statuses and retains existing quick actions. Status dragging is disabled. Collection actions remain deferred until collections exist.

Verification covered 55 server tests, 54 client tests, the production build and 72 Chrome layout checks with synthetic titles. Mock interactions covered group collapse, duplicate genre entries, selection across pages and layouts, cancelling a series reset and a partially failed movie update. Live library writes and physical touch remain untested. Pause before Milestone 9 for owner review.

### Stages 8.1–8.3 — Compact List, Advanced Table and filters

Both sections now have five layouts. Table visibility is saved separately for Watchlist and Watched. All layouts share range filters, removable filters, sort direction, counts, statistics and pagination. The existing page-size assertion now matches the configured 10, 15, 25, 40 and 50 options.

Verification passed for 55 server and 47 client tests and the production build. Isolated Chrome checks with synthetic data covered five layouts across both sections at six widths, 73px desktop compact rows, combined filters, sorting across pages, column persistence, cancellation and single confirmed series updates. Live data and physical touch remain for owner review.

### Stage 7.7 — Episode marking confirmation

Series, single-season and cumulative marking use a shared modal dialog. Only explicit approval starts tracking. Reset and deletion confirmations are unchanged. Isolated Chrome checks covered all seven entry points, dismissal, focus restoration and duplicate approval. The build and all 55 server tests passed. Of 43 client tests, 42 passed including the new confirmation test. The separate page-size assertion expects nine choices while the current configuration offers 10, 15, 25, 40 and 50. Live library verification remains pending.

### Stage 7.6 — Pagination preferences

Watchlist and Watched each remember 10–50 titles per page in increments of five, defaulting to 15. Changing size resets only the page number. Search results remain at 15. Chrome checks with 57 mock titles verified all sizes, independent reload preferences, sorting, search and layout switching at desktop and mobile widths. All 55 server and 42 client tests and the production build passed.

### Stages 7.3–7.5

Wide Row retains portrait thumbnails and shows media type and tracking status. Poster Grid reveals scrollable controls without expanding the card. Both expose More actions for movies and series. Display preferences are saved independently for each layout in Watchlist and Watched. Reset affects only the active section and layout.

Verification covered 55 server and 40 client tests, a production build and isolated Chrome checks with synthetic library data. Both sections and three layouts were checked at 1440, 1280, 1024, 768, 390 and 360px. Display controls, reload, scoped reset and poster menu focus were checked at desktop and phone widths. Physical touch and live artwork remain for owner review. Milestone 8 has not started.

### Stage 7.2 — Layout switcher

The toolbar offers Detailed Grid, Wide Row (formerly Compact List) and Poster Grid. Each library view now saves its own preference with the original shared value as fallback. Existing card designs remain unchanged.

Verification passed for 55 server and 36 client tests and the production build. Chrome checks with synthetic data at 1440, 1280, 390 and 360px verified selected layout, control focus, search, descending order, page 2 retention, no switch-triggered fetches and independent selections after reload. Physical touch and keyboard interaction still need manual review.

See [AGENTS.md](AGENTS.md) for agent constraints and [ARCHITECTURE.md](ARCHITECTURE.md) for the agreed design, contracts and expected file tree.

### M6 library layout update

Watchlist and Watched now display 15 titles per page in the five-column desktop grid. Search, filter and sort changes return to page 1. Statistics still use the full view or all filtered matches. The production build and 73 tests passed. Chrome checks with 31 synthetic titles verified both views, including paging, sorting, genre filtering, reset and search. Card orientation controls remain a separate follow-up.

Watchlist shows watched and pending times inside the proportional bar without a 25% cutoff. Watched shows only watched time in a single green block. Chrome verified overall and filtered statistics in both views with synthetic data. The build and 73 tests passed.

Watchlist and Watched cards now group two movie actions or three series actions in one row with titled, accessible SVG buttons. Continue Watching and More actions remain separate. Chrome checked both views at 360px and 1440px with mock data. The build and 73 tests passed.

The library layout picker offers a poster grid, compact list and existing detailed cards (default). A shared localStorage preference applies to Watchlist and Watched. Chrome checks with mock data at 360, 768, 1100 and 1440px verified switching, keyboard reveal, and page and search retention. Physical touch interaction and live posters still need owner review. The build and 73 tests passed.

### Approved series membership correction after Stage 7.1

Option B supersedes the historical first-episode rule. Completed series leave Watchlist only when automatically tracked. In Progress and Caught Up series with watched episodes qualify automatically unless explicitly removed. Manual choices persist. Existing Watchlist entries are protected without a backfill, so previously auto-added entries need manual removal if unwanted. No tracking history is deleted.

Seven isolated service tests cover progress, sync, newly released episodes, legacy membership and explicit choices. All 55 server and 32 client tests passed. Live Atlas verification remains pending. Stage 7.2 has not started.

### Stage 7.1 — Shared media presentation

The three library layouts share metadata, status, episode and duration components and a derived card model. Discovery and library controls now use a common action hook and Library Context. Adding an unsaved series to Watchlist from discovery uses the existing context create-with-membership operation. This replaces the previous create-then-patch sequence. No server, schema, CSS, dependency or preference changes.

Verification passed for 48 server tests, 32 client tests and the production build. Isolated Chrome checks with mock data covered Home, Search, both library views, saved and unsaved details, all three layouts at six widths, Continue Watching destinations, filtered totals, empty/error recovery, cancellation and sync-before-marking. Live Atlas, TMDB and physical touch were not tested. Owner review and separate approval are required before proceeding.

## 1. Evidence / verification boundary

The owner has the configured, later-stage project on a local machine. The latest complete source archive available for this handover is `trcker-v0.2.1.zip`; all subsequent implementation was delivered as incremental code in chat. The original spec (`Pasted text.txt`), old archives, later implementation messages, approval messages, screenshots and bug reports were reviewed. No access to the current VS Code checkout, Git state, database or running local application was available. No new application code was changed or executed during this handover.

Use the following statuses carefully:
- **Approved**: owner explicitly verified/approved the milestone; functionality is implemented as reported, not independently re-audited against current source.
- **In verification**: code proposed and at least partially applied, but regression or remaining verification prevents completion.
- **Planned**: not implemented in the available evidence.
- **Open concern**: specific potential issue in prior code, not a confirmed observed defect unless noted.

Do not reconstruct the whole project from the old archive. Compare these notes against the live repository. A successful build does not establish successful rendering.

## 2. Approved roadmap

| Milestone | Current status |
| --- | --- |
| 1–5 — Foundation through synchronization | Approved |
| 6 — UI refinement | Confirmed movie rendering error fixed. Final owner verification not recorded |
| 7 — Layout customization | Implemented, awaiting owner review |
| 8 — Advanced library management | 8.1–8.3 accepted, 8.4–8.6 implemented and awaiting review |
| 9 — Faster media interactions | Planned |
| 10 — Cinematic experience and watching insights | Planned |
| 11 — Collections and personalization | Planned, schema changes require separate approval |
| 12 — Integration, optimization and QA | Planned |
| 13 — Local AI integration | Deferred |

### Original handover roadmap (historical)

| Milestone | Status | Summary |
| --- | --- | --- |
| 1 — Foundation | Approved | MERN workspaces, local server, router, health, env, Git ignore, initial docs |
| 2 — TMDB discovery | Approved | Weekly trending, search, repagination, type filter, API handling |
| 3 — Movie tracking | Approved | Atlas, Media schema, movie detail/actions, Watchlist/Watched and stats |
| 4 — Series and episode tracking | Approved | Episode model, transactional progress, series UI, combined library, compact stats, quick/cumulative actions |
| 5 — Synchronization/statistics | Approved | Reconcile metadata/runtime, stale checks, shared stats and backend endpoints |
| 6 — UI refinement | **In verification / blocked** | Navigation, responsiveness, loading/errors/accessibility patches; render failures reported on library and details pages |
| 7 — Local Qwen3 AI | Planned | Ollama, read-only library context, deterministic stats, recommendations, dedicated UI |
| 8 — Testing and optimization | Planned | Broader regression/integration coverage, performance/reliability |
| 9 — Final documentation | Planned | Updated README, setup, API/schema and known limitations |

Five of nine milestones approved. This is a count of milestones, not an estimate of total effort or completion percentage.

## 3. Implemented features by milestone

### M1: Foundation (approved; archive-confirmed)

- Node/npm workspaces `client`, `server`; Vite, React, Tailwind setup, React Router; Express app factory and server bootstrap, Mongoose optional connection, JSON errors, Zod env validation, loopback bindings, Vite proxy, graceful shutdown.
- Home/Watchlist/Watched navigation, initial placeholders, health and unknown-route test, env example, `.gitignore`, root scripts.
- Original Watchlist project renamed Trcker; old archive sequence `watchlist-v0.1.zip` -> `trcker-v0.1.1.zip`.
- Qwen3 env placeholders present only; AI not implemented.

### M2: TMDB (approved; v0.2.1 archive-confirmed baseline)

- Weekly top 10 movie and TV results, normalized metadata and cached genre mapping, mixed search excluding people, type filtering and debounce.
- Search has separate `/search` route; brand returns Home. 15 eligible results per page using upstream lookahead, 5-minute per-query cache, maximum 30 entries and upstream 500-page cap. Exact page totals when exhausted; estimated/exact totals refinement in M3.2.
- Live TMDB network issue was resolved by the owner; see bug history below. Archive tests include four TMDB mocked tests and a health/404 test. Four mocked TMDB tests were previously reported passed; no fresh run in this handover.

### M3: Movie tracking (approved; later chat implementation)

- 3.1: MongoDB Atlas connected, Media schema and compound unique identity. Dedicated DB user/IP access configured by owner.
- 3.2: Movie details backend, movie library services/routes, estimated mixed search totals and exact single-type totals, explicit watched/membership flags, manual metadata refresh, delete and duplicate prevention.
- 3.3: Shared Library Context and API helpers; MovieDetails, MovieActions, clickable cards and library views; local query/genre/status/sort; stats independent of filters. Later user decision: persistent Watchlist even after completion, Watchlist total and pending metrics, filtered stats only shown with an active filter. These supersede original pending-only Watchlist.

### M4: Series and combined library (approved)

- 4.1: Episode model, TMDB series/season details, release/date/runtime/progress utilities and 20 unit tests supplied. Season 0 and unreleased/unknown dates excluded.
- 4.2: Series import in batches, per-title lock, transactions, episode/season/series explicit mark/reset, sync preserving watched flags and delete cascade; combined API lists. Owner verified and approved.
- 4.3: Series details UI, season dropdown, individual checkboxes, cast/trailer, progress and durations, bulk confirmation, Continue Watching via query parameters and scroll/highlight. Shared context updated with series operations. The then-movie-only library UI was a known temporary limitation, not a backend error.
- 4.4: Combined Watchlist/Watched frontend, media/genre/progress/search filters, sorting including derived `lastWatchedAt`, mixed title/episode counts and duration totals, series card controls. Persistent membership and conditional filtered stats. 16 frontend stats tests supplied.
- 4.4.1: Compact stats redesign explicitly owner-verified and approved. Replaced 14 Watchlist cards with 5 combined cards (plus overall completion), 7 Watched cards with 3. Proportional colored counters themselves represent ratios; no separate per-card progress bar. Green watched, red pending, neutral unclassified series; accurate labels/uncertainty; layout also used for filtered stats.
- 4.4.2: Quick Watchlist/Watched actions on Home trending and search (movies and series). Partial series indicator, confirmations for bulk mark/reset, preserve membership. New cumulative endpoint/button `progress-through` to mark selected season and all earlier regular released episodes in one operation; later seasons unaffected. `setAttempt` error reported and a fix supplied. M4 overall approved afterward; inspect actual fix.

### M5: Synchronization and statistics (owner explicitly verified and approved)

- `syncPolicy.js`, `episodeSnapshot.js`, series reconciliation and movie runtime preservation. Existing actual runtime retained if TMDB omits it; genuine new actual runtime overrides; estimates from valid series avg or known actual released episodes only; all-unknown duration explicitly displayed. Preserve missing watched records, preserve missing pending records in incomplete season responses, reject unsafe empty/conflicting snapshots.
- New conditional `POST /library/:id/sync-if-stale`, per-ID coalescing, 24h ongoing series / 7d movies and ended/canceled, manual refresh remains; automatic checks when saved details opened. No background polling or entire-library TMDB refresh.
- Context sync method, warnings, saved runtime consistency in movie and episode details. Retained records merged into visible season response; warning for newly discovered but unsaved episodes.
- Shared statistics module `shared/libraryStats.mjs` copied from approved frontend logic, frontend utility re-exports; backend stats service and `/stats/overview`, `/stats/watchlist`, `/stats/watched` routes with media breakdown and deduplicated scope. Same calculations for UI and backend; stats endpoints don't fetch TMDB.
- 23 M5 tests supplied, covering freshness, safe snapshot reconciliation, estimates, new-release status, stats deduplication and pending scope. Milestone approved by owner; individual test runner output not attached here.

### M6: UI refinement (patches supplied, NOT approved)

The previous assistant provided the following changes. They may be in the local repository; verify actual application rather than assuming every patch was applied:

| File | M6 change |
| --- | --- |
| `client/src/components/AppNavigation.jsx` (new) | Route titles/scroll, NotFound, `PageErrorBoundary` / `RouteErrorBoundary`, `DetailBackLink` |
| `client/src/main.jsx` | App shell/nav/skip link, global Search, error boundary around Routes, collapsed system health panel, footer |
| `client/src/components/Discovery.jsx` | Search draft/location key and debounced replace, submit button, `apiResponse`, skeleton/error/empty states, result cards with quick actions, originating route state, pagination accessibility |
| `client/src/services/api.js` | Read raw text safely, parse JSON, validate envelope and preserve meta, explicit connection/empty/malformed/unexpected errors, preserve abort behavior |
| `client/src/components/UIState.jsx` (new) | LoadingState, MediaGridSkeleton, ErrorState, EmptyState |
| `client/src/pages/LibraryPage.jsx` | Shared loading/error/empty states, result count aria-live; preserve calculations and cards |
| `client/src/pages/MovieDetails.jsx` | Shared loading/error components, contextual back link; preserve M5 stale sync |
| `client/src/pages/SeriesDetails.jsx` | Shared series/season states, contextual back link, preserve location state when choosing season/Continue Watching, aria-busy, reduced-motion scrolling, cumulative action disabled prop |
| `client/src/components/MovieActions.jsx` | aria-pressed for two toggles (actual saved/movie identifier must match) |
| `client/src/components/SeriesLibraryActions.jsx` | originating route state on Continue Watching and aria-pressed |
| `client/src/style.css` | Append responsive layout up to 1440px, navigation/search, skeletons, focus states, mobile grid/detail styles, reduced motion, pagination override |
| `client/test/api.test.js` (new) | Eight mock-fetch API-response tests |

The owner subsequently reported `Something went wrong` error-boundary screen when opening **Watchlist, Watched, movie details, and series details**. The screenshot confirms the fallback appeared, not the underlying exception. Home/Search functioning is not explicitly confirmed by the report; verify them too. Milestone 6 remains blocked.

## 4. M6 frontend rendering crash

**Checkout verification, 2027-01-01.** React rendering reproduced `ReferenceError: saved is not defined` at `MovieActions.jsx:45` in both library views and movie details. Both toggle attributes now read the existing `movie` binding. Added `client/test/movieActions.test.js` for compact and full controls. All 73 tests and the production build passed.

Headless Chrome rendered Home, Search, Watchlist, Watched and saved and unsaved movie and series details using synthetic API responses. The reported series crash did not reproduce with these fixtures. The checkout already declares `attempt` and includes it in the season effect. Verify with the owner's library and capture the browser exception if the series issue recurs. No live Atlas or TMDB checks were performed.

### Historical report and original diagnostic plan

**Observed:** Generic React fallback shows “Something went wrong / This page could not be displayed. Try loading it again.” with Try again and Back to Home. Reported 2027-01-01. Multiple routes affected. This is the exact fallback from `PageErrorBoundary` in the M6 patch. The boundary itself is performing its job; the root render exception is unknown. No actual console exception or stack trace has been supplied yet. Do not assume backend failure or that a specific identifier is definitely responsible.

**First Codex task:** inspect current local code and reproduce. No broad reimplementation.

1. Check `git status --short`, existing diffs and actual changed source. Start existing servers and check `/api/v1/health`, `/api/v1/library` (do not print secrets or dump private history unnecessarily). Open affected routes with browser DevTools Console and Network; look for the first exception and `Trcker rendering error:` stack/component stack from `componentDidCatch(error, info)`. If browser tooling unavailable, ask owner for actual console output or use local reproduction with available tooling; do not make up stack traces. Test both saved/unsaved details and populated/empty library as practical.
2. Identify and fix actual cause(s). Review shared components invoked by all failing pages, especially `MovieActions`, `useLibrary`, `LibraryStatistics`, `UIState`, `MediaCard`, and detail-specific components. Verify exports/imports, variables in scope, hook placement and shape of returned API/context data. Some M6 instructions explicitly guessed names (`saved` vs `movie`, `state`, `setAttempt`); a wrong `aria-pressed` reference can itself cause a rendering ReferenceError. This is a hypothesis, not a confirmed root cause. Series details uses `SeriesDetailsContent`, not the route wrapper for state declarations; refresh uses `seriesVersion`/`seasonVersion` and possibly `attempt` from M4.4.2. Verify exact local code. Check that Link replacements and JSX closing tags were applied correctly; Vite compile can pass despite a runtime ReferenceError.
3. The previous reply suggested an optional dev-only error message in `AppNavigation.jsx` (`getDerivedStateFromError(error)` returns `{hasError:true,errorMessage:error.message}`, render message inside `<pre>` under `import.meta.env.DEV`). No evidence owner applied it. Existing console logging is sufficient for most diagnosis; use a temporary dev-only display if useful. Avoid exposing stack traces to non-dev users or removing the error boundary to conceal the issue.
4. Make targeted fixes, preserve compact stats, tracking, navigation and database semantics. Test actual affected page rendering and all existing features; run root backend tests, client unit tests and Vite build. Record the verified root cause, diff and actual results here. Obtain owner approval before M7.

Do not treat a fallback screen as proof of a JSON error. React error boundaries catch render/lifecycle failures, not ordinary async rejections or all event handler failures. A rejected API request is supposed to render the shared ErrorState, not crash the route.

## 5. Earlier reported bugs and resolutions

| Issue | History / status |
| --- | --- |
| TMDB inaccessible (M2) | Both trending requests failed; TCP tests failed on Wi-Fi and hotspot. DNS resolver returned different addresses from public DNS. Owner changed Windows DNS to Google IPv4 `8.8.8.8` / `8.8.4.4` and IPv6 `2001:4860:4860::8888` / `2001:4860:4860::8844`, enabled DoH, flushed/restarted; owner reported working. Historical solution, not a mandatory configuration for everyone. Don't weaken security or change network settings unless needed/approved. |
| Series marked watched not appearing in Watched (4.3) | Frontend LibraryPage still filtered `mediaType === 'movie'`. Fixed by approved Stage 4.4 combined library, not by changing backend membership. |
| `Unexpected end of JSON input` (4.4) | Owner reported then explicitly said resolved. Root cause/fix not documented. M6 proposes robust `apiResponse` handling; do not claim M6 fixed the original issue. |
| `setAttempt not defined` under cumulative season action (4.4.2) | Mutation succeeded, post-success callback referenced nonexistent setter. Previous assistant supplied new attempt state and dependency fix in SeriesDetails; M4 later approved. Verify actual code and consider using existing `seasonVersion` setter if appropriate rather than adding more redundant state. Do not repeat undefined setter in M6. |
| M6 Something went wrong | Open blocking bug above, root cause unknown. |

## 6. Known limitations / review candidates

These are either documented limitations or concerns identifiable from historical patches. They are not all reproduced bugs. Prioritize the current regression; avoid scope creep.

### Data/synchronization

- Snapshot completeness inferred from TMDB season advertised counts. Missing entire seasons or conflicting external IDs/positions can still cause stale information or rejected sync. Historical watched records in a completely removed season may not be accessible in normal season navigation, although retained in DB. Need safe handling before any destructive cleanup.
- An ended/canceled series with an upcoming episode is not explicitly checked by the shown `getSyncInterval` implementation (status-only 7-day rule); original stated policy was 24h for upcoming content. Verify expectations and actual data before adjusting. Incomplete snapshots update `lastSyncedAt` in shown service, which can delay a retry until normal expiry.
- Fresh discovery episodes may appear before sync/import and thus before series-wide counts update. Saved episode release/runtime are authoritative in M5; a user can manually refresh or mark missing episode to trigger sync. If stored metadata moves an episode between seasons, investigate consistency with fresh discovery response. An air-date change can temporarily exclude a previously watched episode from released-only totals without erasing its stored flag.
- No continuous background sync; opening library alone does not contact TMDB for every saved title. Date-dependent summaries update on a fresh read; a long-open page may need refresh after midnight. Metadata checks currently block initial saved detail fetch until sync/check returns. Normal TMDB detail requests still run afterward.
- Multiple service instances are created in routes, app and stats; in-process queue only serializes writes made through the same instance. Current intended writes use router service. Concurrent reads and manual/automatic sync may still race; no cross-process guarantee. Preserve transaction boundaries. Verify model indexes and transaction compatibility in the actual Atlas setup.
- Cumulative route validates positive season number but shown service does not require that selected season actually exists. UI picks real seasons; direct API out-of-range behavior needs validation review. Bulk actions may trigger full sync repeatedly; avoid unnecessary calls after correctness is established.
- New series imports followed by no eligible episodes / failed mark can leave a saved but untracked/unwatched record. Raw list may include such records; stats union correctly excludes them. Do not delete user records without agreement.

### Frontend and experience

- QuickTrackingActions and CumulativeSeasonAction use separate direct API calls + `refresh()` rather than exclusively context mutation helpers. Potential stale context or racing duplicate updates; local busy state does not necessarily lock all related controls. Full refresh may temporarily unmount library page and reset filters; check actual behavior. A follow-up API failure after successful mutation can make UI error messaging misleading, as previously seen with cumulative refresh callback.
- Contextual M6 back link preserves search URL, not library filter state or previous scroll. Browser back/forward and season query state need regression testing. Search invalid/empty URL parameters may need explicit handling; current user-approved behavior must be preserved.
- M6 API hardening covers shared handler and Discovery; baseline Home health request uses separate direct parsing. Response body read failures and cancellation should be tested. Some mocks may not reflect real upstream errors.
- Search mixed result page totals estimated until upstream exhausted; TMDB cap prevents exhaustive search for huge result sets. Cache is memory-only; no upstream guarantees of stable results during concurrent catalog changes.
- Unknown runtime should never be presented as actual zero. Verify all relevant UI surfaces, including compact Watched duration, and retained old estimates. Watchlist and Watched counts must not inflate when titles overlap.
- Original spec requested season posters, total season runtime and completed-season counts, per-media duration breakdown in UI, toast notifications, genre filter tags; available implementation shows dropdowns, inline states/native confirmations, series-wide stats and backend per-media breakdown. Exact coverage of the original extra display fields is **not established**. Inspect repository and prioritize only gaps still wanted by owner. Do not falsely list them as completed. Official TMDB logo attribution was noted as outstanding for public release (local attribution text present).

## 7. Existing test inventory and next verification

| File | Evidence / intended coverage |
| --- | --- |
| `server/test/health.test.js` | Archive-confirmed health and unknown route |
| `server/test/tmdb.test.js` | Archive-confirmed 4 mocked tests: trending limit/normalization, search repagination, credentials, rate limit |
| `server/test/episodes.test.js` | M4.1 20 tests supplied, dates, runtime fallback, status and duration |
| `client/test/libraryStats.test.js` | M4.4 16 tests supplied, membership predicates/counts/durations/flags/completion/filter calculations |
| `server/test/milestone5.test.js` | 23 tests supplied, policy/reconciliation/new releases/stats union |
| `client/test/api.test.js` | M6 8 proposed tests, full envelope/data, empty/malformed JSON, error handling, network/abort, unexpected response |

Prior messages gave expected test counts, not captured output for later stages. Owner milestone approvals are the verification evidence, not an independently measured passing test count. Check test paths/current scripts in actual repository. From root:

```powershell
npm test
node --test client/test/*.test.js
npm run build --workspace=client
```

Run targeted unit tests while fixing regressions. The server root script does not run client tests in the baseline. Manual/API/browser regression checklist (especially before approving M6):

- [ ] Health, trending and search respond; mixed search pagination and filters; quick actions don't navigate.
- [ ] Home, Search, Watchlist, Watched, saved/unsaved movie and TV details render without React fallback; invalid path NotFound works.
- [ ] Tracking both types, direct untracked movie watched, first series watch auto-tracking, membership removal/reset/delete preserve intended history and counts. Use disposable records/mocks for destructive actions.
- [ ] Episode/season/whole-series/cumulative progress, confirm/cancel, repeat marks idempotent, later seasons unaffected, future/unknown dates and specials excluded, Continue Watching points to earliest eligible episode.
- [ ] Movie/series stale and manual refresh preserve flags/timestamps; fresh metadata skips sync; new released episodes pending; runtime flags correct; no duplicate duration.
- [ ] All three stats endpoints agree with UI for matching scope; overall independent of filters, filtered only when active; proportional counts accurately represent values; compact Watchlist 5 and Watched 3 cards remain unchanged.
- [ ] Search contextual back restores query/page; season selection retains origin; browser history works; loading/error/empty/retry states recover after backend restart.
- [ ] Desktop/tablet/phone widths (1920, 1440, 1024, 768, 430, 390, 360 px); no overflow, inaccessible controls or overlapping stats; keyboard focus, skip link, checkbox/button labels, reduced motion.
- [ ] Actual automated test output and build result recorded; owner confirms fix and approves M6.

Broader M8 test coverage should add route-level validation, database integration using isolated fixtures, concurrent/idempotent writes, incomplete metadata failures, API error and recovery scenarios, and frontend render/navigation regression tests where justified. Do not add an extensive framework before evaluating current dependencies and testing needs.

## 8. Original handover plans (historical numbering)

### M7: Local AI integration — after M6 approval

Goal: Ollama Qwen3 8B, personalized movie/TV recommendations, read-only library context, deterministic stats, dedicated AI interface. Existing env keys are placeholders. Confirm actual Ollama install/model availability and hardware (RTX 4060 laptop, 8 GB VRAM assumed, 16 GB system RAM, i7-13620H) before choosing model options. Follow current official docs at implementation time. Backend should fetch only needed library metadata and authoritative statistics; model has no direct database connection or mutation capabilities. Validate recommendations against TMDB where appropriate to avoid invented titles/metadata; handle model unavailable, timeout and malformed output. These validation/error-handling details are implementation requirements/recommendations for future work, not shipped features. Endpoints, UI and prompt contracts have not been finalized; decide incrementally with owner. Optional Gemini was discussed later only, not selected. No assumption of offline Atlas/TMDB.

### M8: Testing and optimization

Complete systematic regressions across data, API and frontend. Review performance of full series synchronization, search cache and repeated library reads, request cancellation, stale async responses, concurrent writes, error behavior and accessibility. Profile before optimization. Preserve correctness and user-visible semantics. Do not change algorithms or dependencies without clear reason. Original planned testing includes duplicates, zero/unknown runtimes, out-of-order/partial/completed series, season/series resets, releases, missing params, database/API failures, empty library and duration consistency.

### M9: Final documentation

Update actual README to current commands and requirements (archive README is stale milestone 1/2 documentation). Document environment setup and secret handling, Atlas network configuration, current APIs/schema, app workflows, Ollama setup once implemented, test commands and known limitations. Verify docs against actual code. These handover files are context for continued development, not evidence that M9 is complete.

### Explicitly deferred scope

No authentication/multiple users, personal ratings/reviews, custom lists/favorites, rewatch history/calendar, broader watch-time analytics dashboard, notifications, public deployment, app-level data export/backup, native mobile app. Local recommendations are a subsequently agreed M7 exception to the original future list. Future ideas require owner approval. Do not confuse responsive web UI with a native mobile app or Atlas hosting with public deployment.

## 9. Owner handoff and first-session outcome

Place these three files at the **existing repository root**, alongside its package.json and README. Open that folder in VS Code with Codex. Preserve current working files and local credentials. Ask Codex to read AGENTS.md, ARCHITECTURE.md and PROGRESS.md, inspect the actual source and reproduce the Milestone 6 rendering crash. Have it report the actual exception, minimal correction and regression tests before continuing to AI work.

Update this section after the first Codex session with actual findings:

- Current checkout / branch / commit: not yet inspected.
- Root cause of M6 crash: unknown.
- Files changed for fix: none by handover author.
- Test execution: not run in handover.
- Owner approval of M6: pending.
