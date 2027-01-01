import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useMediaActions } from "../hooks/useMediaActions.js";
import { episodeCode } from "./SeriesProgress.jsx";
import { LibraryActionButton } from "./LibraryActionButton.jsx";

export function SeriesLibraryActions({ media }) {
  const { inWatchlist, next, continueUrl } = media;
  const location = useLocation();
  const {
    busy, disabled, error, canMarkAll, canReset, toggleWatchlist,
    markAllWatched, resetProgress, sync, remove, modal,
  } = useMediaActions(media);

  return (
    <div className="movie-actions compact-actions series-card-actions">
      {modal}
      {next && (
        <Link
          className="library-continue-button"
          to={continueUrl}
          state={{
            from: location.pathname + location.search,
          }}
        >
          Continue Watching
          <small>{episodeCode(next.seasonNumber, next.episodeNumber)}</small>
        </Link>
      )}

      <LibraryActionButton
        icon={inWatchlist ? "remove" : "add"}
        label={inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
        disabled={disabled}
        className={inWatchlist ? "selected-button" : ""}
        onClick={toggleWatchlist}
        aria-pressed={inWatchlist}
      />

      <LibraryActionButton
        icon="complete"
        label="Mark all released episodes as watched"
        disabled={disabled || !canMarkAll}
        onClick={markAllWatched}
      />

      <LibraryActionButton
        icon="reset"
        label="Reset series progress"
        disabled={disabled || !canReset}
        onClick={resetProgress}
      />

      <details className="library-more-actions">
        <summary>More actions</summary>

        <div>
          <button
            disabled={disabled}
            onClick={sync}
          >
            Refresh metadata
          </button>

          <button
            disabled={disabled}
            className="danger-button"
            onClick={remove}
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
