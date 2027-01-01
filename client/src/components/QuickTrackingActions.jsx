import React from "react";
import { useMediaActions } from "../hooks/useMediaActions.js";

export function QuickTrackingActions({ media }) {
  const { inWatchlist, fullyWatched: isFullyWatched, partiallyWatched: isPartiallyWatched } = media;
  const isSeries = !media.isMovie;
  const { busy, error, disabled, canToggle, toggleWatchlist, toggleWatched, modal } =
    useMediaActions(media, { discovery: true });

  const watchedLabel = isFullyWatched
    ? "✓ Watched"
    : isSeries
      ? "Mark all watched"
      : "Mark as watched";

  return (
    <div className="quick-tracking-actions">
      {modal}
      <button
        type="button"
        className={`quick-watchlist ${inWatchlist ? "is-active" : ""}`}
        aria-pressed={inWatchlist}
        disabled={disabled}
        onClick={toggleWatchlist}
        title={inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
      >
        {inWatchlist ? "✓ In Watchlist" : "+ Watchlist"}
      </button>

      <button
        type="button"
        className={`quick-watched ${
          isFullyWatched ? "is-active" : isPartiallyWatched ? "is-partial" : ""
        }`}
        aria-pressed={isFullyWatched}
        disabled={disabled || !canToggle}
        onClick={toggleWatched}
        title={
          isFullyWatched
            ? "Mark as unwatched"
            : isSeries
              ? "Mark all released episodes watched"
              : "Mark movie watched"
        }
      >
        {watchedLabel}
      </button>

      {busy && (
        <small className="quick-action-message" role="status">
          Updating...
        </small>
      )}

      {error && (
        <small className="quick-action-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
