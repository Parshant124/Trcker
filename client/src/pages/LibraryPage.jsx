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

  const library = useMemo(
    () =>
      items.filter(
        (item) =>
          item.mediaType === "movie" &&
          (isWatchedView
            ? item.isWatched
            : item.inWatchlist && !item.isWatched),
      ),
    [items, isWatchedView],
  );

  const genres = useMemo(
    () => [...new Set(library.flatMap((item) => item.genres || []))].sort(),
    [library],
  );

  const statistics = useMemo(
    () => ({
      count: library.length,

      minutes: library.reduce(
        (sum, item) => sum + (item.runtimeMinutes || 0),
        0,
      ),

      unknown: library.filter((item) => item.runtimeMinutes == null).length,
    }),
    [library],
  );

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();

    const result = library.filter(
      (item) =>
        item.title.toLowerCase().includes(normalized) &&
        (genre === "all" || item.genres.includes(genre)),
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
  }, [library, query, genre, sort, isWatchedView]);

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
          : "Movies waiting to be watched."}
      </p>

      <div className="library-stats">
        <div className="stat-card">
          <p className="muted">
            {isWatchedView ? "Movies watched" : "Movies remaining"}
          </p>

          <strong>{statistics.count}</strong>
        </div>

        <div className="stat-card">
          <p className="muted">
            {isWatchedView ? "Total watched duration" : "Remaining duration"}
          </p>

          <strong>{formatDuration(statistics.minutes)}</strong>

          {statistics.unknown > 0 && (
            <small className="muted">
              Excludes {statistics.unknown}
              {" unknown runtime(s)"}
            </small>
          )}
        </div>
      </div>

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
          }}
        >
          Reset filters
        </button>
      </div>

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
