import React from "react";

import { imageUrl, formatDuration } from "../services/api.js";

import { episodeCode } from "./SeriesProgress.jsx";

export function EpisodeCard({ episode, disabled, highlighted, onChange }) {
  const released = episode.isReleased;
  const watched = episode.isWatched;

  const code = episodeCode(episode.seasonNumber, episode.episodeNumber);

  const estimated =
    episode.runtimeSource === "series_average" ||
    episode.runtimeSource === "episode_average";

  return (
    <article
      id={`episode-${episode.seasonNumber}-${episode.episodeNumber}`}
      className={[
        "episode-card",
        watched ? "episode-watched" : "",
        highlighted ? "episode-highlighted" : "",
        !released ? "episode-unreleased" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      <div className="episode-thumbnail">
        {episode.stillPath ? (
          <img
            src={imageUrl(episode.stillPath, "w300")}
            alt={`${code} thumbnail`}
            loading="lazy"
          />
        ) : (
          <span>No preview available</span>
        )}
      </div>

      <div className="episode-info">
        <p className="eyebrow">{code}</p>

        <h3>{episode.title}</h3>

        {episode.metadataMissing && (
          <small className="muted">
            Saved episode record. Current TMDB metadata is unavailable.
          </small>
        )}

        <div className="episode-metadata">
          <span>{episode.airDate || "Release date unknown"}</span>

          <span>
            {episode.runtimeMinutes == null
              ? "Unknown duration"
              : (estimated ? "~" : "") + formatDuration(episode.runtimeMinutes)}
          </span>

          {episode.rating != null && <span>★ {episode.rating.toFixed(1)}</span>}
        </div>

        {estimated && <small className="muted">Estimated runtime</small>}

        <p className="episode-overview">
          {episode.overview || "No description available."}
        </p>

        {watched && episode.watchedAt && (
          <small className="watched-status">
            Watched on {new Date(episode.watchedAt).toLocaleDateString()}
          </small>
        )}
      </div>

      <div className="episode-controls">
        {!released && (
          <span className="unreleased-label">
            {episode.airDate ? "Not released" : "Release date unknown"}
          </span>
        )}

        {(released || watched) && (
          <label className="episode-checkbox">
            <input
              type="checkbox"
              checked={Boolean(watched)}
              disabled={disabled || (!released && !watched)}
              onChange={(event) => onChange(episode, event.target.checked)}
              aria-label={`Mark ${code} ${watched ? "unwatched" : "watched"}`}
            />

            <span>{watched ? "Watched" : "Mark watched"}</span>
          </label>
        )}
      </div>
    </article>
  );
}
