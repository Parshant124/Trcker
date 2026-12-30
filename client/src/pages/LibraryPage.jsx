import React, { useMemo, useState } from "react";

import { Link } from "react-router-dom";

import { useLibrary } from "../context/LibraryContext.jsx";

import { formatDuration } from "../services/api.js";

import { MediaCard } from "../components/Discovery.jsx";

import { MovieActions } from "../components/MovieActions.jsx";

export function LibraryPage({ view }) {
  const { items, loading, error, refresh } = useLibrary();

  const isWatchedView = view === "watched";

  const [query, setQuery] = useState("");
  const [genre, setGenre] = useState("all");
  const [sort, setSort] = useState("recent");
  const [status, setStatus] = useState("all");

  const hasActiveFilters =
    query.trim() !== "" ||
    genre !== "all" ||
    (!isWatchedView && status !== "all");

  const library = useMemo(
    () =>
      items.filter(
        (item) =>
          item.mediaType === "movie" &&
          (isWatchedView ? item.isWatched : item.inWatchlist),
      ),
    [items, isWatchedView],
  );

  const genres = useMemo(
    () => [...new Set(library.flatMap((item) => item.genres || []))].sort(),
    [library],
  );

  const statistics = useMemo(() => {
    const pending = library.filter((item) => !item.isWatched);

    const completed = library.filter((item) => item.isWatched);

    const sumRuntime = (items) =>
      items.reduce((sum, item) => sum + (item.runtimeMinutes || 0), 0);

    return {
      count: library.length,
      minutes: sumRuntime(library),
      pendingCount: pending.length,
      pendingMinutes: sumRuntime(pending),
      watchedCount: completed.length,
      watchedMinutes: sumRuntime(completed),
      unknown: library.filter((item) => item.runtimeMinutes == null).length,
      pendingUnknown: pending.filter((item) => item.runtimeMinutes == null)
        .length,
      completion: library.length
        ? Math.round((completed.length / library.length) * 100)
        : 0,
    };
  }, [library]);

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    const result = library.filter(
      (item) =>
        item.title.toLowerCase().includes(normalized) &&
        (genre === "all" || item.genres.includes(genre)) &&
        (isWatchedView ||
          status === "all" ||
          (status === "watched" && item.isWatched) ||
          (status === "pending" && !item.isWatched)),
    );

    function compareNullable(a, b) {
      if (a == null && b == null) return 0;
      if (a == null) return 1;
      if (b == null) return -1;
      return b - a;
    }

    return result.sort((a, b) => {
      switch (sort) {
        case "title":
          return a.title.localeCompare(b.title);

        case "rating":
          return compareNullable(a.rating, b.rating);

        case "runtime":
          return compareNullable(a.runtimeMinutes, b.runtimeMinutes);

        case "release":
          return (b.releaseDate || "").localeCompare(a.releaseDate || "");

        default: {
          const field = isWatchedView ? "watchedAt" : "addedAt";

          return new Date(b[field] || 0) - new Date(a[field] || 0);
        }
      }
    });
  }, [library, query, genre, sort, status, isWatchedView]);

  const filteredStatistics = useMemo(() => {
    const pending = visible.filter((item) => !item.isWatched);

    const sumRuntime = (items) =>
      items.reduce((sum, item) => sum + (item.runtimeMinutes || 0), 0);

    return {
      count: visible.length,

      minutes: sumRuntime(visible),

      pendingCount: pending.length,

      pendingMinutes: sumRuntime(pending),

      unknown: visible.filter((item) => item.runtimeMinutes == null).length,

      pendingUnknown: pending.filter((item) => item.runtimeMinutes == null)
        .length,
    };
  }, [visible]);

  const title = isWatchedView ? "Watched" : "Watchlist";

  if (loading) {
    return (
      <>
        <h1>{title}</h1>
        <p className="muted" role="status">
          Loading your library…
        </p>
      </>
    );
  }

  if (error) {
    return (
      <>
        <h1>{title}</h1>
        <div className="notice" role="alert">
          {error}
          <button onClick={refresh}>Retry</button>
        </div>
      </>
    );
  }

  return (
    <section className="library-page">
      <p className="eyebrow">YOUR PERSONAL LIBRARY</p>

      <h1>{title}</h1>

      <p className="muted">
        {isWatchedView
          ? "Movies you have completed."
          : "Your tracked movies, including completed and pending titles."}
      </p>

      <h2 className="stats-heading">Overall Statistics</h2>

      <div className="library-stats">
        <div className="stat-card">
          <p className="muted">
            {isWatchedView ? "Movies watched" : "Total movies"}
          </p>

          <strong>{statistics.count}</strong>
        </div>

        <div className="stat-card">
          <p className="muted">
            {isWatchedView ? "Total watched duration" : "Total duration"}
          </p>

          <strong>{formatDuration(statistics.minutes)}</strong>

          {statistics.unknown > 0 && (
            <small className="muted">
              Excludes {statistics.unknown}
              {" unknown runtime(s)"}
            </small>
          )}
        </div>

        {!isWatchedView && (
          <>
            <div className="stat-card pending-stat">
              <p className="muted">Pending movies</p>

              <strong>{statistics.pendingCount}</strong>
            </div>

            <div className="stat-card pending-stat">
              <p className="muted">Pending duration</p>

              <strong>{formatDuration(statistics.pendingMinutes)}</strong>

              {statistics.pendingUnknown > 0 && (
                <small className="muted">
                  Excludes {statistics.pendingUnknown}
                  {" unknown runtime(s)"}
                </small>
              )}
            </div>
          </>
        )}
      </div>

      {!isWatchedView && (
        <div className="library-progress">
          <div className="progress-label">
            <span>Watchlist completion</span>

            <span>
              {statistics.watchedCount} of {statistics.count} watched
              {" · "}
              {statistics.completion}%
            </span>
          </div>

          <progress
            aria-label="Watchlist completion"
            value={statistics.completion}
            max={100}
          />
        </div>
      )}

      <div className="library-filters">
        <input
          aria-label={`Search ${title}`}
          placeholder={`Search your ${title.toLowerCase()}…`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />

        <select
          aria-label="Filter by genre"
          value={genre}
          onChange={(e) => setGenre(e.target.value)}
        >
          <option value="all">All genres</option>

          {genres.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>

        {!isWatchedView && (
          <select
            aria-label="Filter by watched status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            <option value="all">All statuses</option>

            <option value="pending">Pending</option>

            <option value="watched">Watched</option>
          </select>
        )}

        <select
          aria-label="Sort library"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="recent">
            Recently {isWatchedView ? "watched" : "added"}
          </option>

          <option value="title">Title (A–Z)</option>

          <option value="rating">Highest rated</option>

          <option value="runtime">Longest runtime</option>

          <option value="release">Newest release</option>
        </select>

        <button
          onClick={() => {
            setQuery("");
            setGenre("all");
            setSort("recent");
            setStatus("all");
          }}
        >
          Reset filters
        </button>
      </div>

      {hasActiveFilters && (
        <section className="filtered-statistics">
          <h2 className="stats-heading">Filtered Statistics</h2>

          <p className="muted">Based on your current search and filters.</p>

          <div className="library-stats filtered-stats">
            <div className="stat-card">
              <p className="muted">
                {isWatchedView ? "Matching watched movies" : "Matching movies"}
              </p>

              <strong>{filteredStatistics.count}</strong>
            </div>

            <div className="stat-card">
              <p className="muted">
                {isWatchedView
                  ? "Matching watched duration"
                  : "Matching total duration"}
              </p>

              <strong>{formatDuration(filteredStatistics.minutes)}</strong>

              {filteredStatistics.unknown > 0 && (
                <small className="muted">
                  Excludes {filteredStatistics.unknown}
                  {" unknown runtime(s)"}
                </small>
              )}
            </div>

            {!isWatchedView && (
              <>
                <div className="stat-card pending-stat">
                  <p className="muted">Matching pending movies</p>

                  <strong>{filteredStatistics.pendingCount}</strong>
                </div>

                <div className="stat-card pending-stat">
                  <p className="muted">Matching pending duration</p>

                  <strong>
                    {formatDuration(filteredStatistics.pendingMinutes)}
                  </strong>

                  {filteredStatistics.pendingUnknown > 0 && (
                    <small className="muted">
                      Excludes {filteredStatistics.pendingUnknown}
                      {" unknown runtime(s)"}
                    </small>
                  )}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <p className="muted result-count">
        Showing {visible.length} of {library.length}
        {" movies"}
      </p>

      {visible.length ? (
        <div className="media-grid">
          {visible.map((item) => (
            <div className="library-item" key={item._id}>
              <MediaCard item={item} />

              <div className="library-card-meta">
                {formatDuration(item.runtimeMinutes)}
              </div>

              <MovieActions externalId={item.externalId} compact />
            </div>
          ))}
        </div>
      ) : (
        <div className="panel empty-library">
          <h2>
            {library.length ? "No matching movies" : `Your ${title} is empty`}
          </h2>

          <p className="muted">
            {library.length
              ? "Try changing your filters."
              : "Discover movies and start building your library."}
          </p>

          {!library.length && (
            <Link className="back-link" to="/">
              Discover movies →
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
