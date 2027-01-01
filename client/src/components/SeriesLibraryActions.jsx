import React, { useState, useRef } from "react";

import { Link, useLocation } from "react-router-dom";

import { useLibrary } from "../context/LibraryContext.jsx";

import { episodeCode } from "./SeriesProgress.jsx";
import { LibraryActionButton } from "./LibraryActionButton.jsx";

export function SeriesLibraryActions({ item }) {
  const {
    setSeriesWatchlist,
    setSeriesWatched,
    syncSeries,
    deleteSeries,
    refresh,
  } = useLibrary();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const lock = useRef(false);

  const progress = item.progress;
  const next = progress?.nextEpisode;

  const location = useLocation();

  async function perform(action) {
    if (lock.current) return;

    lock.current = true;
    setBusy(true);
    setError(null);

    try {
      await action();
    } catch (err) {
      setError(err.message);
      await refresh();
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function markAllWatched() {
    if (
      !window.confirm(
        `Mark all released episodes of "${item.title}" as watched?`,
      )
    ) {
      return;
    }

    perform(() => setSeriesWatched(item.externalId, true));
  }

  function resetProgress() {
    if (!window.confirm(`Reset all watched progress for "${item.title}"?`)) {
      return;
    }

    perform(() => setSeriesWatched(item.externalId, false));
  }

  function removeSeries() {
    if (
      !window.confirm(
        `Permanently delete "${item.title}" and all its episode history?`,
      )
    ) {
      return;
    }

    perform(() => deleteSeries(item._id));
  }

  return (
    <div className="movie-actions compact-actions series-card-actions">
      {next && (
        <Link
          className="library-continue-button"
          to={
            `/tv/${item.externalId}` +
            `?season=${next.seasonNumber}` +
            `&episode=${next.episodeNumber}`
          }
          state={{
            from: location.pathname + location.search,
          }}
        >
          Continue Watching
          <small>{episodeCode(next.seasonNumber, next.episodeNumber)}</small>
        </Link>
      )}

      <LibraryActionButton
        icon={item.inWatchlist ? "remove" : "add"}
        label={item.inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
        disabled={busy}
        className={item.inWatchlist ? "selected-button" : ""}
        onClick={() =>
          perform(() => setSeriesWatchlist(item.externalId, !item.inWatchlist))
        }
        aria-pressed={Boolean(item.inWatchlist)}
      />

      <LibraryActionButton
        icon="complete"
        label="Mark all released episodes as watched"
        disabled={busy || !progress?.pendingEpisodes}
        onClick={markAllWatched}
      />

      <LibraryActionButton
        icon="reset"
        label="Reset series progress"
        disabled={busy || !progress?.watchedEpisodes}
        onClick={resetProgress}
      />

      <details className="library-more-actions">
        <summary>More actions</summary>

        <div>
          <button
            disabled={busy}
            onClick={() => perform(() => syncSeries(item._id))}
          >
            Refresh metadata
          </button>

          <button
            disabled={busy}
            className="danger-button"
            onClick={removeSeries}
          >
            Delete from Library
          </button>
        </div>
      </details>

      {busy && <small className="muted">Updating series...</small>}

      {error && <small className="action-error">{error}</small>}
    </div>
  );
}
