import React, { useState } from "react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { LibraryActionButton } from "./LibraryActionButton.jsx";

export function MovieActions({ externalId, compact = false, onSync }) {
  const {
    findMovie,
    setWatchlist,
    setWatched,
    syncMovie,
    deleteMovie,
    loading,
    error: libraryError,
  } = useLibrary();

  const movie = findMovie(externalId);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function perform(action) {
    setBusy(true);
    setError(null);

    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const disabled = busy || loading || Boolean(libraryError);

  return (
    <div
      className={compact ? "movie-actions compact-actions" : "movie-actions"}
    >
      <LibraryActionButton
        compact={compact}
        icon={movie?.inWatchlist ? "remove" : "add"}
        label={movie?.inWatchlist ? "Remove from Watchlist" : "Add to Watchlist"}
        className={movie?.inWatchlist ? "selected-button" : ""}
        disabled={disabled}
        onClick={() =>
          perform(() => setWatchlist(externalId, !movie?.inWatchlist))
        }
        aria-pressed={Boolean(movie?.inWatchlist)}
      />

      <LibraryActionButton
        compact={compact}
        icon={movie?.isWatched ? "unwatched" : "watched"}
        label={movie?.isWatched ? "Mark as Unwatched" : "Mark as Watched"}
        className={movie?.isWatched ? "watched-button" : ""}
        disabled={disabled}
        onClick={() => {
          if (
            movie?.isWatched &&
            !window.confirm("Mark this movie as unwatched?")
          )
            return;

          perform(() => setWatched(externalId, !movie?.isWatched));
        }}
        aria-pressed={Boolean(movie?.isWatched)}
      />

      {movie && !compact && (
        <>
          <button
            disabled={disabled}
            onClick={() =>
              perform(async () => {
                await syncMovie(movie._id);
                if (onSync) await onSync();
              })
            }
          >
            Refresh metadata
          </button>

          <button
            className="danger-button"
            disabled={disabled}
            onClick={() => {
              const confirmed = window.confirm(
                `Permanently delete "${movie.title}" ` +
                  "from your library? This also removes " +
                  "its watched history.",
              );

              if (confirmed) {
                perform(() => deleteMovie(movie._id));
              }
            }}
          >
            Delete from Library
          </button>
        </>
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
