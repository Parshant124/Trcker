import React, { useEffect, useState } from "react";
import {
  Link,
  useLocation,
  useNavigate,
  useSearchParams,
} from "react-router-dom";
import { MediaStatus } from "./MediaStatus.jsx";
import { MediaMetadata } from "./MediaMetadata.jsx";
import { EpisodeProgress } from "./MediaProgress.jsx";
import { mediaPresentation } from "../utils/mediaPresentation.js";
import { useLibrary } from "../context/LibraryContext.jsx";
import { QuickTrackingActions } from "./QuickTrackingActions.jsx";
import { apiResponse } from "../services/api.js";
import { MediaGridSkeleton, ErrorState, EmptyState } from "./UIState.jsx";

export async function getData(path, signal) {
  return apiResponse("/discover/" + path, { signal });
}

export { EpisodeProgress };

export function MediaCard({ item, media, settings, showQuickActions = false, showProgress = true }) {
  const [broken, setBroken] = useState(false);
  const { findMovie, findSeries } = useLibrary();
  const location = useLocation();

  const model = media ?? mediaPresentation(
    item,
    item.mediaType === "movie"
      ? findMovie(item.externalId)
      : findSeries(item.externalId),
  );
  const { isMovie, progress, posterUrl } = model;

  const content = (
    <>
      <div className="poster">
        {posterUrl && !broken ? (
          <img
            loading="lazy"
            src={posterUrl}
            alt={`${model.item.title} poster`}
            onError={() => setBroken(true)}
          />
        ) : (
          <span>Poster unavailable</span>
        )}
      </div>

      <div className="media-info">
        <span className="tag">{isMovie ? "Movie" : "Series"}</span>

        {settings?.status !== false && <MediaStatus media={model} />}
        {showProgress && progress && (
          <EpisodeProgress title={model.item.title} progress={progress} />
        )}
        <MediaMetadata media={model} settings={settings} />
      </div>
    </>
  );

  return (
    <article className="media-card">
      <Link
        className="media-link"
        to={model.detailsUrl}
        state={{
          from: location.pathname + location.search,
        }}
        aria-label={`View ${model.item.title} details`}
      >
        {content}
      </Link>
      {showQuickActions && (
        <QuickTrackingActions media={model} />
      )}
    </article>
  );
}

function Results({ state, retry, skeletonCount = 10 }) {
  if (state.loading) {
    return <MediaGridSkeleton count={skeletonCount} />;
  }

  if (state.error) {
    return <ErrorState message={state.error} onRetry={retry} />;
  }

  if (!state.items.length) {
    return (
      <EmptyState
        title="No results found"
        message="Try a different title or content type."
      />
    );
  }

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

  const isSearchPage = location.pathname === "/search";

  const q = isSearchPage ? params.get("q") || "" : "";

  const selected = isSearchPage ? params.get("type") || "all" : "all";

  const [draft, setDraft] = useState({
    key: location.key,
    input: q,
    type: selected,
  });

  const current =
    draft.key === location.key
      ? draft
      : {
          key: location.key,
          input: q,
          type: selected,
        };

  const { input, type } = current;

  useEffect(() => {
    if (input.trim() === q && type === selected) {
      return;
    }

    if (!input.trim() && !isSearchPage) {
      return;
    }

    const timer = setTimeout(() => {
      const search = input.trim();

      if (search) {
        navigate(
          "/search?" +
            new URLSearchParams({
              q: search,
              type,
              page: "1",
            }),
          {
            replace: isSearchPage,
          },
        );
      } else if (isSearchPage) {
        navigate("/", {
          replace: true,
        });
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [input, type, q, selected, isSearchPage, location.key, navigate]);

  function submitSearch(event) {
    event.preventDefault();

    const search = input.trim();

    if (!search) return;

    if (isSearchPage && search === q && type === selected) {
      return;
    }

    navigate(
      "/search?" +
        new URLSearchParams({
          q: search,
          type,
          page: "1",
        }),
      {
        replace: isSearchPage,
      },
    );
  }

  return (
    <section className="search-section" aria-label="Global search">
      <form className="search-controls" role="search" onSubmit={submitSearch}>
        <div className="search-input-wrap">
          <input
            type="search"
            aria-label="Search movies and series"
            placeholder="Search movies and series…"
            maxLength={200}
            autoComplete="off"
            value={input}
            onChange={(event) =>
              setDraft({
                ...current,
                input: event.target.value,
              })
            }
          />
        </div>

        <select
          aria-label="Search content type"
          value={type}
          onChange={(event) =>
            setDraft({
              ...current,
              type: event.target.value,
            })
          }
        >
          <option value="all">All content</option>

          <option value="movie">Movies</option>

          <option value="tv">Series</option>
        </select>

        <button
          type="submit"
          className="search-submit"
          disabled={!input.trim()}
        >
          Search
        </button>
      </form>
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

          <Results state={state} retry={retry} skeletonCount={15} />

          {!state.loading && !state.error && state.meta && (
            <nav className="pagination" aria-label="Search result pages">
              <button
                disabled={page <= 1}
                onClick={() => go(page - 1)}
                aria-label="Go to previous search results page"
              >
                Previous
              </button>

              <span aria-live="polite" aria-atomic="true">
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
                aria-label="Go to next search results page"
              >
                Next
              </button>
            </nav>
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
