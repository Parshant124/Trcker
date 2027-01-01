# AGENTS.md — Trcker development instructions

## Mission and scope

Maintain and extend the existing personal movie and TV/web series tracker. The user is the project owner and approves milestones; the coding agent implements, explains material trade-offs and tests its work. This supersedes the original learning-only/mentorship workflow. Do not restart the project or require the user to implement the agent's work independently.

The historical project name, package names and UI branding are **Trcker** (`trcker`, `TRCKER`). The handover request uses “Trckr”; keep existing repository names and branding unless the owner explicitly requests a rename.

Read [ARCHITECTURE.md](ARCHITECTURE.md) for contracts and [PROGRESS.md](PROGRESS.md) for current state and next tasks before editing. These documents were prepared on 2027-01-01 from the original specification, available conversation history and older source archives. The latest configured local repository was not available to the handover author. The last inspectable complete archive is v0.2.1, not the current application. Inspect the actual checkout before applying any historical snippets or assuming a file/variable exists.

## Start here (especially for the first Codex session)

1. Inspect the repository root, `git status --short`, existing diffs, package manifests, route definitions, components and tests. Preserve any uncommitted user changes. Do not replace the checkout with an old archive.
2. Reproduce the open Milestone 6 rendering failures described in PROGRESS.md. Get the original exception and stack trace; do not guess at a root cause from the error boundary screen.
3. Make the smallest correct changes, run targeted tests and relevant regression checks, and report the actual results. Do not declare Milestone 6 complete until the owner verifies the affected pages and approves it.
4. Update the progress document when evidence changes. Ask for approval before starting the next milestone or changing settled product behavior.

## Editing and communication rules

- Work incrementally within the existing codebase. Prefer narrowly scoped edits, exact paths and minimal diffs. New modules are fine where justified; full-file replacements only when materially necessary. Never replace the whole project folder to deliver updates.
- Keep the owner's configured files, Atlas data, environment, and working features intact. Do not overwrite `.env`, regenerate unrelated files, reset a database, delete collections, discard changes, or run destructive Git operations without explicit authorization. Never commit or push without authorization.
- Inspect actual function names, exports, hook state and dependency arrays before writing a patch. Earlier chat patches used a few guessed identifiers; do not repeat that mistake. In particular, `SeriesDetailsContent` has `seriesVersion`, `seasonVersion`, and possibly the separately added `attempt` refresh state. Use the real refresh mechanism.
- Explain what was changed, why, files touched, commands run, test results, remaining limitations and any assumptions. Distinguish proposed, implemented, verified by owner, and independently tested. Do not claim a test passed unless it actually ran and passed.
- No needless dependencies, framework swaps, new services, large abstractions or unrelated styling changes. Use existing patterns first. If a breaking contract, schema migration or substantial new dependency is unavoidable, explain it and get approval.
- For future chat-based handoffs, provide only incremental code with exact relative paths; for Codex with workspace access, edit the relevant files directly and summarize diffs.

## Engineering conventions

- JavaScript ES modules, React functional components and JSX; keep existing file extensions and named exports. No TypeScript conversion, Redux/Zustand, Axios or new UI kit unless approved.
- React 19 + Vite + React Router; Tailwind 4 is configured, but existing styling is predominantly CSS in `client/src/style.css`. Preserve the dark theme, purple accents, compact statistics and green/red proportional counters. Do not introduce a new design language without approval.
- Use `useState`, `useEffect`, `useMemo`, `useRef`, `useCallback` and shared Library Context as appropriate. Hooks must be unconditional and declared before dependent JSX/early returns. Cancel superseded reads with AbortController and guard state updates after abort. Avoid stale closures and duplicate mutations.
- Server: Node.js, Express 5 async handlers, Mongoose, Zod, native `fetch`. Keep transport/validation in routes, data and operations in services/models, pure logic in utilities. Existing `ApiError` is the typed application error. Return consistent envelopes (`success`, `data`, optional `meta` or `error`); never return empty successful bodies to callers expecting JSON.
- The database and server are authoritative for stored progress. Use explicit set-to-boolean mutations, not server-side toggles. Preserve idempotence, watched timestamps on repeated identical writes, and transaction/locking semantics for series operations. Refresh context from actual server responses or re-read authoritative state; avoid a second independent store.
- Use TMDB IDs with media type for external identity; use MongoDB `_id` for library/episode mutations. Never confuse a TMDB episode ID with its local MongoDB ID. Use stable React keys with media type where movie/TV ID spaces overlap.
- Keep shared statistics logic in `shared/libraryStats.mjs`; `client/src/utils/libraryStats.js` re-exports it. Do not fork calculations for filtered stats, backend stats or AI. Derive series progress from episode records, not a manually maintained `Media.isWatched` flag.
- Preserve native buttons, links, checkboxes, focus styles, labels, accessible toggle states and reduced-motion support. Buttons must be outside detail navigation links. Handle loading, empty/error/retry states and mobile layouts without compromising approved UI.

## Non-negotiable product invariants

- Single user, no authentication, locally hosted app/backend; MongoDB Atlas is the chosen datastore. TMDB metadata requires internet. No streaming or downloading media. TMDB ratings, not IMDb ratings or personal ratings.
- Watchlist is persistent and independent of viewing status. Completing a title never automatically removes it. Watched includes watched movies and TV series with at least one **released regular episode** watched. A title may appear in both views; no duplicate database record is created.
- First watched episode of a series automatically enables its Watchlist membership (existing rule). Explicit removal from Watchlist preserves viewing history. Directly marking an untracked movie watched does not force it into Watchlist. Reset viewing progress does not delete the title or remove Watchlist membership. Permanent deletion requires confirmation and removes associated records.
- No rewatch history/count inflation. A movie or episode contributes duration once if watched, regardless of repeat marks or real-life rewatches. Reset removes its contribution. The so-called lifetime watch duration is current saved history, not an immutable lifetime log.
- Only regular seasons (`seasonNumber > 0`) and positive episode numbers are eligible. A valid date-only air date on/before the server's local date is released. Unknown/invalid/future dates are excluded. No specials (Season 0). Zero released episodes must be safe; no divide-by-zero. Individual/bulk mark-as-watched must exclude unreleased episodes; resetting may clear an existing watched flag even if metadata later changed its release date.
- Continue Watching identifies earliest released unwatched regular episode in season/episode order. It navigates to information and tracking controls, never playback or an automatic watched mutation. Out-of-order watching is supported.
- Bulk season/series actions require confirmation. Cumulative action marks released episodes from Season 1 through selected season, leaves later seasons untouched and preserves previously watched timestamps. Metadata sync before marking is used to include newly released content.
- Preserve existing progress and membership during metadata sync. Use stable external episode IDs; guard incomplete/conflicting snapshots and actual known runtimes. A newly released episode becomes pending, not automatically watched.
- Duration in integer minutes. Use current or retained actual episode runtime first, then series average, then average of actual known released episodes, then unknown. Never include estimated runtimes in the known-episode average. Track estimated and unknown counts; unknown is not zero. Movie runtime is actual or unknown; retain known runtime when omitted in a refresh.
- Overall stats describe full current view regardless of search/filter. Filtered stats appear only with active query/type/genre/progress filters; sorting alone is not a filter. Filtered statistics use identical rules. Reset filters preserves sorting. Deduplicate overlapping views for combined totals.
- Keep the owner-approved 5-card Watchlist / 3-card Watched compact statistics layout, including proportional watched/pending counters (not equal-width blocks with separate ratio bars). See architecture for exact semantics.

## Configuration and privacy

- Preserve loopback-only bindings (`127.0.0.1`) and Vite proxy. Do not expose an unauthenticated app or Ollama to LAN/public internet. CORS was an original requirement but a separate CORS dependency is not in the inspected baseline; same-origin Vite proxy is used. Do not add permissive CORS unnecessarily.
- `.env` belongs in `server/`, ignored by Git. Only `.env.example` with empty secrets is committed. Never print or embed MongoDB URI credentials, TMDB token, or other secrets in code, reports, frontend bundles, tests, screenshots or logs.
- Use a dedicated Atlas database user and narrow network allowlist; do not weaken Atlas access to solve connectivity. Do not run live destructive tests against the user's real library. Use mocks or a disposable test record/database with permission.
- Planned AI is local Qwen3 8B via Ollama, read-only curated context from backend. Never give it direct MongoDB access, secrets, arbitrary shell/tool execution, mutation tools or uncontrolled access to the filesystem. No external AI provider unless explicitly approved. Compute statistics deterministically in application code, not in model output.

## Development and verification commands

Known root scripts from the latest inspectable archive (confirm against local package.json): Node.js >=22.12.0, npm workspaces `client` and `server`.

```powershell
# From repository root; install only if dependencies are missing/changed.
npm install
# Separate terminals for backend and frontend.
npm run dev:server
npm run dev:client
# Server tests (root npm test delegates to server workspace).
npm test
# Frontend unit tests (run explicitly, not covered by root npm test in baseline).
node --test client/test/*.test.js
# Production client build.
npm run build --workspace=client
```

If no environment file exists, copy `server/.env.example` to `server/.env` once, then configure credentials locally. Never copy over an existing `.env`. Frontend usually `http://localhost:5173`, backend `http://localhost:5000/api/v1`. Verify actual ports if changed. Use Postman or local HTTP requests for route checks. For the current crash, a successful Vite build alone is insufficient: exercise live rendering of Home, Search, Watchlist, Watched, movie details, and series details with saved and unsaved titles.

## Completion and scope gates

Milestones 1–5 were approved by the owner. Milestone 6 was proposed/applied at least in part but is **not approved**; the last user report is a rendering crash on four page types. Milestones 7–9 are not implemented in the available evidence. Fix the current regression before starting AI work.

The original out-of-scope list remains in force: authentication, multiple users, personal ratings/reviews, custom lists/favorites, rewatch history/calendar, broader analytics dashboard, notifications, deployment, export/backup feature and native mobile app. The planned local AI recommendations milestone is a later explicit exception to the original recommendations exclusion. Do not silently expand scope.
