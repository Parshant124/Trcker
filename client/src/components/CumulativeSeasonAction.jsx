import React, { useState } from "react";

import { api } from "../services/api.js";

import { useLibrary } from "../context/LibraryContext.jsx";

export function CumulativeSeasonAction({
  externalId,
  seasonNumber,
  onUpdated,
  disabled = false,
}) {
  const { items, refresh, loading, error: libraryError } = useLibrary();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const selectedSeason = Number(seasonNumber);

  const saved = items.find(
    (item) => item.mediaType === "tv" && item.externalId === Number(externalId),
  );

  if (!Number.isSafeInteger(selectedSeason) || selectedSeason <= 1) {
    return null;
  }

  async function markPreviousSeasons() {
    if (busy || disabled || loading || libraryError) return;

    const confirmed = window.confirm(
      `Mark all released episodes from seasons ` +
        `1 through ${selectedSeason} as watched?\n\n` +
        `Later seasons will remain unchanged.`,
    );

    if (!confirmed) return;

    setBusy(true);
    setError(null);

    try {
      const media =
        saved ||
        (await api("/library", {
          method: "POST",
          body: JSON.stringify({
            externalId: Number(externalId),
            mediaType: "tv",
            inWatchlist: false,
          }),
        }));

      // Ensure newly released episodes are included.
      if (saved) {
        await api(`/library/${media._id}/sync`, { method: "POST" });
      }

      const updated = await api(
        `/library/${media._id}/seasons/` + `${selectedSeason}/progress-through`,
        {
          method: "PATCH",
        },
      );

      await refresh();

      if (onUpdated) {
        await onUpdated(updated);
      }
    } catch (err) {
      setError(err.message);
      await refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="cumulative-season-action">
      <button
        type="button"
        className="cumulative-season-button"
        disabled={busy || disabled || loading || Boolean(libraryError)}
        onClick={markPreviousSeasons}
      >
        {busy
          ? "Updating seasons..."
          : `✓ Mark seasons 1–${selectedSeason} as watched`}
      </button>

      {error && (
        <small className="quick-action-error" role="alert">
          {error}
        </small>
      )}
    </div>
  );
}
