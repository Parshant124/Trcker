import React from "react";

export function MediaStatus({ media }) {
  const { isMovie, inWatchlist, watched, pending, progress, status } = media;
  return (
    <div className="card-status-group">
      {inWatchlist && <span className="card-status">✓ Watchlist</span>}
      {watched && (
        <span className="card-status watched-status">
          {isMovie ? "✓ Watched" : "✓ Has watched episodes"}
        </span>
      )}
      {inWatchlist && pending && (
        <span className="card-status pending-status">Pending</span>
      )}
      {progress && <span className="card-status">{status}</span>}
    </div>
  );
}
