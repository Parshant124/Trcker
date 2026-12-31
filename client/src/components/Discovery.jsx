import React, { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { useLibrary } from "../context/LibraryContext.jsx";
import { QuickTrackingActions } from "./QuickTrackingActions.jsx";

export async function getData(path, signal) {
  const res = await fetch("/api/v1/discover/" + path, { signal });
  const body = await res.json();
  if (!res.ok) throw Error(body.error?.message || "Request failed");
  return body;
}

export function MediaCard({ item, showQuickActions = false }) {
  const [broken, setBroken] = useState(false);

  const { findMovie, findSeries } = useLibrary();

  const isMovie = item.mediaType === "movie";

  const saved = isMovie
    ? findMovie(item.externalId)
    : findSeries(item.externalId);

  const hasWatched = isMovie
    ? Boolean(saved?.isWatched)
    : (saved?.progress?.watchedEpisodes || 0) > 0;

  const hasPending = isMovie
    ? !saved?.isWatched
    : (saved?.progress?.pendingEpisodes || 0) > 0;

  const content = (
    <>
      <div className="poster">
        {item.posterPath && !broken ? (
          <img
            loading="lazy"
            src={"https://image.tmdb.org/t/p/w342" + item.posterPath}
            alt={`${item.title} poster`}
            onError={() => setBroken(true)}
          />
        ) : (
          <span>Poster unavailable</span>
        )}
      </div>

      <div className="media-info">
        <span className="tag">{isMovie ? "Movie" : "Series"}</span>

        <div className="card-status-group">
          {saved?.inWatchlist && (
            <span className="card-status">✓ Watchlist</span>
          )}

          {hasWatched && (
            <span className="card-status watched-status">
              {isMovie ? "✓ Watched" : "✓ Has watched episodes"}
            </span>
          )}

          {saved?.inWatchlist && hasPending && (
            <span className="card-status pending-status">Pending</span>
          )}

          {!isMovie && saved?.progress && (
            <span className="card-status">{saved.progress.status}</span>
          )}
        </div>

        {!isMovie && saved?.progress && (
          <div className="card-series-progress">
            <div className="progress-label">
              <span>
                {saved.progress.watchedEpisodes}/{saved.progress.totalEpisodes}
                {" episodes"}
              </span>

              <span>{saved.progress.percentage}%</span>
            </div>

            <progress
              aria-label={`${item.title} viewing progress`}
              value={saved.progress.percentage}
              max={100}
            />
          </div>
        )}

        <h3>{item.title}</h3>

        <p className="muted">
          {item.releaseDate?.slice(0, 4) || "Unknown year"}
          {" · "}
          {item.rating == null ? "Not rated" : `★ ${item.rating.toFixed(1)}`}
        </p>

        <p className="genres">
          {item.genres?.join(" · ") || "Genre unavailable"}
        </p>

        <p className="overview">
          {item.overview || "No description available."}
        </p>
      </div>
    </>
  );

  return (
    <article className="media-card">
      <Link
        className="media-link"
        to={`/${isMovie ? "movie" : "tv"}/${item.externalId}`}
        aria-label={`View ${item.title} details`}
      >
        {content}
      </Link>
      {showQuickActions && (
        <QuickTrackingActions
          key={`${item.mediaType}-${item.externalId}`}
          item={item}
        />
      )}
    </article>
  );
}

function Results({ state, retry }) {
  if (state.loading)
    return (
      <p role="status" className="muted">
        Loading content…
      </p>
    );
  if (state.error)
    return (
      <div role="alert" className="notice">
        {state.error} <button onClick={retry}>Retry</button>
      </div>
    );
  if (!state.items.length)
    return <p className="muted">No movies or series found on this page.</p>;
  return (
    <div className="media-grid">
      {state.items.map((item) => (
        <MediaCard
          key={`${item.mediaType}-${item.externalId}`}
          item={item}
          showQuickActions
        />
      ))}
    </div>
  );
}
function useDiscovery(path) {
  const [state, setState] = useState({ loading: true, items: [] });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    setState({ loading: true, items: [] });
    getData(path, controller.signal)
      .then((body) => {
        if (!controller.signal.aborted)
          setState({ items: body.data, meta: body.meta, loading: false });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setState({ items: [], error: e.message, loading: false });
      });
    return () => controller.abort();
  }, [path, attempt]);
  return [state, () => setAttempt((n) => n + 1)];
}
function Trending({ type, title }) {
  const [state, retry] = useDiscovery("trending/" + type);
  return (
    <section className="discovery-section">
      <h2>{title}</h2>
      <Results state={state} retry={retry} />
    </section>
  );
}
export function Search() {
  const location = useLocation();
  const navigate = useNavigate();

  const params = new URLSearchParams(location.search);

  const q = location.pathname === "/search" ? params.get("q") || "" : "";

  const selected =
    location.pathname === "/search" ? params.get("type") || "all" : "all";

  const [input, setInput] = useState(q);
  const [type, setType] = useState(selected);

  useEffect(() => {
    setInput(q);
    setType(selected);
  }, [location.key]);

  useEffect(() => {
    if (input.trim() === q && type === selected) {
      return;
    }

    const timer = setTimeout(() => {
      if (input.trim()) {
        navigate(
          "/search?" +
            new URLSearchParams({
              q: input.trim(),
              type,
              page: 1,
            }),
        );
      } else if (location.pathname === "/search") {
        navigate("/");
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [input, type, q, selected, location.key, navigate]);

  return (
    <section className="search-section">
      <div className="search-controls">
        <input
          aria-label="Search movies and series"
          placeholder="Search movies and series…"
          maxLength={200}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />

        <select
          aria-label="Content type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="all">All content</option>
          <option value="movie">Movies</option>
          <option value="tv">Series</option>
        </select>
      </div>
    </section>
  );
}
export function SearchResults() {
  const [params, setParams] = useSearchParams();

  const q = params.get("q") || "";
  const type = params.get("type") || "all";
  const page = Math.max(1, Number(params.get("page")) || 1);

  const path = q ? "search?" + new URLSearchParams({ q, type, page }) : null;

  const [state, retry] = useDiscovery(path);

  function go(next) {
    setParams({ q, type, page: next });
    window.scrollTo(0, 0);
  }

  return (
    <section className="discovery-section">
      <h1>Search results</h1>

      {q ? (
        <>
          <p className="muted">Results for “{q}”</p>

          <Results state={state} retry={retry} />

          {!state.loading && !state.error && state.meta && (
            <div className="pagination">
              <button disabled={page <= 1} onClick={() => go(page - 1)}>
                Previous
              </button>

              <span>
                Page {page}
                {state.meta.totalPages != null
                  ? ` of ${Math.max(1, state.meta.totalPages)}`
                  : state.meta.estimatedTotalPages != null
                    ? ` of ~${state.meta.estimatedTotalPages}`
                    : ""}
              </span>

              <button
                disabled={!state.meta.hasNext}
                onClick={() => go(page + 1)}
              >
                Next
              </button>
            </div>
          )}
        </>
      ) : (
        <p className="muted">Enter a title to search.</p>
      )}
    </section>
  );
}
export function Discovery() {
  return (
    <>
      <Trending type="movies" title="Trending movies this week" />
      <Trending type="series" title="Trending series this week" />
    </>
  );
}
