import React from "react";

import { formatDuration } from "../services/api.js";

export function DurationValue({ duration }) {
  if (!duration) {
    return <span>Unknown duration</span>;
  }

  return (
    <div className="duration-value">
      <strong>
        {duration.minutes === 0 && duration.unknownCount > 0
          ? "Unknown duration"
          : (duration.isEstimated ? "~" : "") +
            formatDuration(duration.minutes)}
      </strong>

      {duration.estimatedCount > 0 && (
        <small className="muted">
          {duration.estimatedCount}
          {" estimated runtime(s)"}
        </small>
      )}

      {duration.unknownCount > 0 && (
        <small className="muted">
          Excludes {duration.unknownCount}
          {" unknown runtime(s)"}
        </small>
      )}
    </div>
  );
}

export function episodeCode(seasonNumber, episodeNumber) {
  return (
    `S${String(seasonNumber).padStart(2, "0")}` +
    `E${String(episodeNumber).padStart(2, "0")}`
  );
}

export function SeriesProgress({ progress, onContinue, disabled = false }) {
  if (!progress) {
    return (
      <div className="series-progress-panel">
        <h2>Viewing Progress</h2>

        <p className="muted">
          Start tracking this series to view episode counts, durations and
          viewing progress.
        </p>
      </div>
    );
  }

  const next = progress.nextEpisode;

  return (
    <section className="series-progress-panel">
      <div className="section-heading">
        <h2>Viewing Progress</h2>

        <span
          className={`series-status status-${progress.status
            .toLowerCase()
            .replaceAll(" ", "-")}`}
        >
          {progress.status}
        </span>
      </div>

      <div className="series-progress-stats">
        <div className="stat-card">
          <p className="muted">Total episodes</p>
          <strong>{progress.totalEpisodes}</strong>
        </div>

        <div className="stat-card watched-stat">
          <p className="muted">Watched episodes</p>
          <strong>{progress.watchedEpisodes}</strong>
        </div>

        <div className="stat-card pending-stat">
          <p className="muted">Pending episodes</p>
          <strong>{progress.pendingEpisodes}</strong>
        </div>

        <div className="stat-card">
          <p className="muted">Total duration</p>

          <DurationValue duration={progress.totalDuration} />
        </div>

        <div className="stat-card watched-stat">
          <p className="muted">Watched duration</p>

          <DurationValue duration={progress.watchedDuration} />
        </div>

        <div className="stat-card pending-stat">
          <p className="muted">Pending duration</p>

          <DurationValue duration={progress.pendingDuration} />
        </div>
      </div>

      <div className="library-progress">
        <div className="progress-label">
          <span>
            {progress.watchedEpisodes} of {progress.totalEpisodes}
            {" episodes watched"}
          </span>

          <strong>{progress.percentage}%</strong>
        </div>

        <progress
          aria-label="Series viewing progress"
          value={progress.percentage}
          max={100}
        />
      </div>

      {next && (
        <div className="continue-watching">
          <div>
            <p className="eyebrow">NEXT EPISODE</p>

            <h3>
              {episodeCode(next.seasonNumber, next.episodeNumber)}
              {" · "}
              {next.title}
            </h3>

            <p className="muted">
              {next.runtimeMinutes == null
                ? "Unknown duration"
                : (next.runtimeSource !== "actual" ? "~" : "") +
                  formatDuration(next.runtimeMinutes)}
            </p>
          </div>

          <button
            className="primary-button"
            disabled={disabled}
            onClick={() => onContinue(next)}
          >
            Continue Watching
          </button>
        </div>
      )}

      {!next && progress.totalEpisodes > 0 && (
        <p className="muted">
          {progress.status === "Completed"
            ? "You have completed this series."
            : "You are caught up with all released episodes."}
        </p>
      )}

      {progress.totalEpisodes === 0 && (
        <p className="muted">No released regular episodes available.</p>
      )}
    </section>
  );
}
