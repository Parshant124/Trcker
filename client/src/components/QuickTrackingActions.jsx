import React, { useState } from "react";

import { useLibrary } from "../context/LibraryContext.jsx";

import { api } from "../services/api.js";

export function QuickTrackingActions({ item }) {
  const { items, loading, error: libraryError, refresh } = useLibrary();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const isSeries = item.mediaType === "tv";

  const saved = items.find(
    (entry) =>
      entry.externalId === Number(item.externalId) &&
      entry.mediaType === item.mediaType,
  );

  const inWatchlist = Boolean(saved?.inWatchlist);

  const progress = saved?.progress;

  const isFullyWatched = isSeries
    ? Boolean(progress?.totalEpisodes > 0 && progress?.pendingEpisodes === 0)
    : Boolean(saved?.isWatched);

  const isPartiallyWatched =
    isSeries && progress?.watchedEpisodes > 0 && !isFullyWatched;

  const disabled = busy || loading || Boolean(libraryError);

  async function ensureMedia() {
    if (saved) return saved;

    return api("/library", {
      method: "POST",
      body: JSON.stringify({
        externalId: Number(item.externalId),
        mediaType: item.mediaType,
        inWatchlist: false,
      }),
    });
  }

  async function perform(action) {
    if (disabled) return;

    setBusy(true);
    setError(null);

    try {
      await action();
      await refresh();
    } catch (err) {
      setError(err.message);

      // Reconcile any successfully saved changes.
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  function toggleWatchlist() {
    return perform(async () => {
      const media = await ensureMedia();

      await api(`/library/${media._id}/watchlist`, {
        method: "PATCH",
        body: JSON.stringify({
          inWatchlist: !inWatchlist,
        }),
      });
    });
  }

  function toggleWatched() {
    if (isSeries) {
      const message = isFullyWatched
        ? "Reset all watched episode progress for this series?"
        : "Mark all released regular episodes of this series as watched?";

      if (!window.confirm(message)) return;
    } else if (isFullyWatched) {
      if (!window.confirm("Mark this movie as unwatched?")) return;
    }

    return perform(async () => {
      const media = await ensureMedia();

      if (isSeries && !isFullyWatched) {
        // Include newly released episodes.
        await api(`/library/${media._id}/sync`, { method: "POST" });
      }

      const endpoint = isSeries ? "progress" : "watched";

      await api(`/library/${media._id}/${endpoint}`, {
        method: "PATCH",
        body: JSON.stringify({
          isWatched: !isFullyWatched,
        }),
      });
    });
  }

  const watchedLabel = isFullyWatched
    ? "✓ Watched"
    : isSeries
      ? "Mark all watched"
      : "Mark as watched";

  return (
    <div className="quick-tracking-actions">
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
        disabled={disabled || (isSeries && progress?.totalEpisodes === 0)}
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
