import React, { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLibrary } from "../context/LibraryContext.jsx";
import { EpisodeProgress, DurationProgress } from "../components/MediaProgress.jsx";
import { MediaCard } from "../components/Discovery.jsx";
import { MovieActions } from "../components/MovieActions.jsx";
import { SeriesLibraryActions } from "../components/SeriesLibraryActions.jsx";
import { LibraryStatistics } from "../components/LibraryStatistics.jsx";
import { mediaPresentation } from "../utils/mediaPresentation.js";
import {
  calculateLibraryStats,
  hasWatched,
  hasPending,
  getProgressStatus,
  getItemDuration,
  getCompletion,
  getLastWatchedAt,
} from "../utils/libraryStats.js";
import {
  LoadingState,
  ErrorState,
  EmptyState,
} from "../components/UIState.jsx";

import { LibraryLayoutSwitcher } from "../components/LibraryLayoutSwitcher.jsx";
import {
  pageSizes, readLayout, readPageSize, saveLayout, savePageSize,
} from "../utils/libraryLayouts.js";
import { LibraryDisplaySettings } from "../components/LibraryDisplaySettings.jsx";
import { displayDefaults, displayStyle, readDisplay, saveDisplay } from "../utils/libraryDisplay.js";

function timestamp(value) {
  if (!value) return 0;

  const result = new Date(value).getTime();

  return Number.isFinite(result) ? result : 0;
}

function compareDuration(a, b, mode) {
  const first = getItemDuration(a, mode);
  const second = getItemDuration(b, mode);

  const firstUnknown =
    !first || (first.unknownCount > 0 && first.minutes === 0);

  const secondUnknown =
    !second || (second.unknownCount > 0 && second.minutes === 0);

  if (firstUnknown && !secondUnknown) {
    return 1;
  }

  if (!firstUnknown && secondUnknown) {
    return -1;
  }

  return (second?.minutes || 0) - (first?.minutes || 0);
}

function matchesProgress(item, status) {
  if (status === "all") return true;

  if (status === "pending") {
    return hasPending(item);
  }

  if (status === "watched") {
    return hasWatched(item);
  }

  const progressStatus = getProgressStatus(item);

  const statuses = {
    not_started: "Not Started",
    in_progress: "In Progress",
    caught_up: "Caught Up",
    completed: "Completed",
    not_released: "Not Released",
  };

  return progressStatus === statuses[status];
}

function LibraryCard({ item, view, layout, settings }) {
  const media = mediaPresentation(item, item);
  const { isMovie, progress, lastWatchedAt } = media;
  const isWatchedView = view === "watched";
  const compact = layout !== "cards";
  const card = useRef(null);
  const showEpisodes = settings.episodes && progress;
  const showDate = settings.lastWatched && lastWatchedAt;
  const showMeta = (compact && showEpisodes) || settings.duration || showDate;

  return (
    <div className="library-item" ref={card}>
      {layout === "posters" && (
        <button
          className="poster-reveal"
          type="button"
          aria-label={`Show actions for ${item.title}`}
          onClick={() => card.current.querySelector(".media-link").focus()}
        >
          •••
        </button>
      )}
      <div className="library-content">
        <MediaCard
          media={media}
          settings={settings}
          showProgress={!compact && settings.episodes}
        />
        {showMeta && (
          <div className="library-card-meta combined-card-meta">
            {compact && showEpisodes && (
              <EpisodeProgress title={item.title} progress={progress} />
            )}
            {settings.duration && (
              <DurationProgress media={media} showPending={!isWatchedView && !compact} />
            )}
            {showDate && (
              <small className="muted">
                Last watched: {new Date(lastWatchedAt).toLocaleDateString()}
              </small>
            )}
          </div>
        )}
        {isMovie ? (
          <MovieActions media={media} compact showMore={compact} />
        ) : (
          <SeriesLibraryActions media={media} />
        )}
      </div>
    </div>
  );
}

export function LibraryPage({ view }) {
  const { items, loading, error, refresh } = useLibrary();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => readPageSize(view));
  const [layout, setLayout] = useState(() => readLayout(view));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preferences, setPreferences] = useState(() => ({
    [layout]: readDisplay(view, layout),
  }));
  const settings = preferences[layout];
  const resultsRef = useRef(null);

  function changeLayout(next) {
    if (!preferences[next]) {
      setPreferences({ ...preferences, [next]: readDisplay(view, next) });
    }
    setLayout(next);
    saveLayout(view, next);
  }

  function changeDisplay(next) {
    setPreferences({ ...preferences, [layout]: next ?? displayDefaults });
    saveDisplay(view, layout, next);
  }

  const isWatchedView = view === "watched";

  const [query, setQuery] = useState("");
  const [mediaType, setMediaType] = useState("all");

  const [genre, setGenre] = useState("all");
  const [status, setStatus] = useState("all");

  const [sort, setSort] = useState(
    isWatchedView ? "recently_watched" : "recent",
  );

  const hasActiveFilters =
    query.trim() !== "" ||
    mediaType !== "all" ||
    genre !== "all" ||
    status !== "all";

  // Determine membership independently
  // of search, filters and sorting.
  const library = useMemo(() => {
    return items.filter((item) => {
      if (item.mediaType !== "movie" && item.mediaType !== "tv") {
        return false;
      }

      return isWatchedView ? hasWatched(item) : item.inWatchlist;
    });
  }, [items, isWatchedView]);

  const genres = useMemo(() => {
    return [...new Set(library.flatMap((item) => item.genres || []))].sort(
      (a, b) => a.localeCompare(b),
    );
  }, [library]);

  // Overall statistics ignore all filters.
  const statistics = useMemo(() => calculateLibraryStats(library), [library]);

  // Apply search and filters together.
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();

    return library.filter((item) => {
      const matchesQuery = item.title.toLowerCase().includes(search);

      const matchesType = mediaType === "all" || item.mediaType === mediaType;

      const matchesGenre = genre === "all" || item.genres?.includes(genre);

      return (
        matchesQuery &&
        matchesType &&
        matchesGenre &&
        matchesProgress(item, status)
      );
    });
  }, [library, query, mediaType, genre, status]);

  // Filtered statistics are independent
  // of the selected sorting order.
  const filteredStatistics = useMemo(
    () => calculateLibraryStats(filtered),
    [filtered],
  );

  const sorted = useMemo(() => {
    return [...filtered].sort((a, b) => {
      let result = 0;

      switch (sort) {
        case "title":
          result = a.title.localeCompare(b.title);
          break;

        case "title_desc":
          result = b.title.localeCompare(a.title);
          break;

        case "rating":
          result = (b.rating ?? -1) - (a.rating ?? -1);
          break;

        case "runtime":
          result = compareDuration(a, b, isWatchedView ? "watched" : "total");
          break;

        case "pending_runtime":
          result = compareDuration(a, b, "pending");
          break;

        case "watched_runtime":
          result = compareDuration(a, b, "watched");
          break;

        case "completion":
          result = getCompletion(b) - getCompletion(a);
          break;

        case "release":
          result = timestamp(b.releaseDate) - timestamp(a.releaseDate);
          break;

        case "recently_watched":
          result =
            timestamp(getLastWatchedAt(b)) - timestamp(getLastWatchedAt(a));
          break;

        case "oldest":
          result = timestamp(a.addedAt) - timestamp(b.addedAt);
          break;

        case "recent":
        default:
          result = timestamp(b.addedAt) - timestamp(a.addedAt);
      }

      return (
        result ||
        a.title.localeCompare(b.title) ||
        String(a._id).localeCompare(String(b._id))
      );
    });
  }, [filtered, sort, isWatchedView]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const visible = sorted.slice(start, start + pageSize);

  function changePageSize(event) {
    const size = Number(event.target.value);
    setPageSize(size);
    setPage(1);
    savePageSize(view, size);
  }

  function goToPage(next) {
    setPage(next);
    resultsRef.current.focus({ preventScroll: true });
    resultsRef.current.scrollIntoView({ block: "start" });
  }

  function resetFilters() {
    setPage(1);
    setQuery("");
    setMediaType("all");
    setGenre("all");
    setStatus("all");
  }

  if (loading) {
    return (
      <LoadingState
        message={
          isWatchedView
            ? "Loading your watched history..."
            : "Loading your Watchlist..."
        }
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load your library"
        message={error}
        onRetry={refresh}
      />
    );
  }

  return (
    <div className="combined-library">
      <div className="library-heading">
        <div>
          <h1>{isWatchedView ? "Watched" : "Watchlist"}</h1>

          <p className="muted">
            {isWatchedView
              ? "Movies and series you have watched."
              : "Your tracked movies and series, including completed and pending titles."}
          </p>
        </div>

        <button onClick={refresh}>Refresh library</button>
      </div>

      <LibraryStatistics stats={statistics} view={view} />

      <div className="library-filters" onChange={() => setPage(1)}>
        <input
          type="search"
          placeholder="Search your library..."
          aria-label="Search your library"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />

        <select
          aria-label="Filter by media type"
          value={mediaType}
          onChange={(event) => setMediaType(event.target.value)}
        >
          <option value="all">All media types</option>

          <option value="movie">Movies</option>

          <option value="tv">Series</option>
        </select>

        <select
          aria-label="Filter by genre"
          value={genre}
          onChange={(event) => setGenre(event.target.value)}
        >
          <option value="all">All genres</option>

          {genres.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by progress"
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="all">All progress statuses</option>

          {!isWatchedView && (
            <>
              <option value="pending">Has pending content</option>

              <option value="watched">Has watched content</option>

              <option value="not_started">Not Started</option>

              <option value="not_released">Not Released</option>
            </>
          )}

          <option value="in_progress">In Progress</option>

          <option value="caught_up">Caught Up</option>

          <option value="completed">Completed</option>
        </select>

        <select
          aria-label="Sort library"
          value={sort}
          onChange={(event) => setSort(event.target.value)}
        >
          <option value="recent">Recently added</option>

          <option value="recently_watched">Recently watched</option>

          <option value="oldest">Oldest added</option>

          <option value="title">Title A-Z</option>

          <option value="title_desc">Title Z-A</option>

          <option value="rating">Highest rated</option>

          <option value="runtime">
            {isWatchedView
              ? "Longest watched duration"
              : "Longest total duration"}
          </option>

          {!isWatchedView && (
            <>
              <option value="pending_runtime">Longest pending duration</option>

              <option value="watched_runtime">Longest watched duration</option>
            </>
          )}

          <option value="completion">Highest completion</option>

          <option value="release">Newest release</option>
        </select>

        <button disabled={!hasActiveFilters} onClick={resetFilters}>
          Reset filters
        </button>
      </div>

      {hasActiveFilters && (
        <LibraryStatistics stats={filteredStatistics} view={view} filtered />
      )}

      <div className="library-results-toolbar">
        <p
          className="muted result-count"
          role="status"
          aria-live="polite"
          ref={resultsRef}
          tabIndex={-1}
        >
          {visible.length > 0
            ? `Showing ${start + 1}–${start + visible.length} of ${sorted.length}`
            : "0"}{" "}
          {hasActiveFilters && "matching "}{sorted.length === 1 ? "title" : "titles"}
        </p>

        <div className="library-display-tools">
          <label className="library-page-size">
            Titles per page
            <select value={pageSize} onChange={changePageSize}>
              {pageSizes.map((size) => <option key={size}>{size}</option>)}
            </select>
          </label>
          <button
            type="button"
            aria-expanded={settingsOpen}
            aria-controls={settingsOpen ? "library-display" : undefined}
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M3 7h4m6 0h8M3 17h8m6 0h4" />
              <circle cx="10" cy="7" r="3" /><circle cx="14" cy="17" r="3" />
            </svg>
            Display
          </button>
          <LibraryLayoutSwitcher view={view} layout={layout} onChange={changeLayout} />
        </div>
      </div>

      {settingsOpen && (
        <LibraryDisplaySettings layout={layout} settings={settings} onChange={changeDisplay} />
      )}

      {visible.length > 0 ? (
        <div
          className={`media-grid library-${layout}`}
          style={displayStyle(settings)}
          data-size={settings.size}
          data-spacing={settings.spacing}
          data-density={settings.density}
        >
          {visible.map((item) => (
            <LibraryCard key={item._id} item={item} view={view} layout={layout} settings={settings} />
          ))}
        </div>
      ) : (
        <EmptyState
          title={
            library.length
              ? "No matching titles"
              : isWatchedView
                ? "Nothing watched yet"
                : "Your Watchlist is empty"
          }
          message={
            library.length
              ? "Try changing your search or filters."
              : "Discover movies and series to start building your library."
          }
        >
          {library.length ? (
            <button type="button" onClick={resetFilters}>
              Reset filters
            </button>
          ) : (
            <Link className="state-action" to="/">
              Discover movies and series
            </Link>
          )}
        </EmptyState>
      )}
      {totalPages > 1 && (
        <nav
          className="pagination"
          aria-label={isWatchedView ? "Watched pages" : "Watchlist pages"}
        >
          <button
            disabled={currentPage === 1}
            onClick={() => goToPage(currentPage - 1)}
          >
            Previous
          </button>
          <span aria-live="polite" aria-atomic="true">
            Page {currentPage} of {totalPages}
          </span>
          <button
            disabled={currentPage === totalPages}
            onClick={() => goToPage(currentPage + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
