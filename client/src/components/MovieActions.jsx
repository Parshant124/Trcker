import React from "react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { useMediaActions } from "../hooks/useMediaActions.js";
import { mediaPresentation } from "../utils/mediaPresentation.js";
import { LibraryActionButton } from "./LibraryActionButton.jsx";

export function MovieActions({ media, externalId, compact = false, showMore = false, onSync }) {
  const { findMovie } = useLibrary();
  const model = media ?? mediaPresentation(
    { mediaType: "movie", externalId },
    findMovie(externalId),
  );
  const { saved: movie, inWatchlist, watched } = model;
  const {
    busy, disabled, error, libraryError, toggleWatchlist, toggleWatched, sync, remove,
  } = useMediaActions(model, { onSync });

  const management = movie && (
    <>
      <button disabled={disabled} onClick={sync}>Refresh metadata</button>
      <button className="danger-button" disabled={disabled} onClick={remove}>
        Delete from Library
      </button>
    </>
  );

  return (
    <div
      className={compact ? "movie-actions compact-actions" : "movie-actions"}
    >
      <LibraryActionButton
        compact={compact}
        icon={inWatchlist ? "remove" : "add"}
        label={inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
        className={inWatchlist ? "selected-button" : ""}
        disabled={disabled}
        onClick={toggleWatchlist}
        aria-pressed={inWatchlist}
      />

      <LibraryActionButton
        compact={compact}
        icon={watched ? "unwatched" : "watched"}
        label={watched ? "Mark as Unwatched" : "Mark as Watched"}
        className={watched ? "watched-button" : ""}
        disabled={disabled}
        onClick={toggleWatched}
        aria-pressed={watched}
      />

      {!compact && management}
      {compact && showMore && movie && (
        <details className="library-more-actions">
          <summary>More actions</summary>
          <div>{management}</div>
        </details>
      )}

      {busy && (
        <p role="status" className="muted">
          Saving changes…
        </p>
      )}

      {(error || libraryError) && (
        <p role="alert" className="action-error">
          {error || libraryError}
        </p>
      )}
    </div>
  );
}
