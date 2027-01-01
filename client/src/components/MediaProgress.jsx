import React from "react";
import { formatDuration } from "../services/api.js";

export function EpisodeProgress({ title, progress }) {
  return (
    <div className="card-series-progress">
      <div className="progress-label">
        <span>{progress.watchedEpisodes}/{progress.totalEpisodes} episodes</span>
        <span>{progress.percentage}%</span>
      </div>
      <progress
        aria-label={`${title} viewing progress`}
        value={progress.percentage}
        max={100}
      />
    </div>
  );
}

function durationText(duration) {
  if (!duration || (duration.unknownCount && !duration.minutes)) {
    return "Unknown duration";
  }
  return (duration.isEstimated ? "~" : "") + formatDuration(duration.minutes);
}

export function DurationProgress({ media, showPending }) {
  const { watched, total, pending, percentage } = media.duration;

  if (percentage == null) {
    return (
      <div>
        <div>Watched: {durationText(watched)}</div>
        {showPending && <div>Remaining: {durationText(pending)}</div>}
        {total?.unknownCount > 0 && (
          <small>Unknown runtimes excluded: {total.unknownCount}</small>
        )}
      </div>
    );
  }

  return (
    <div className="card-series-progress card-duration-progress">
      <div className="progress-label">
        <span>{durationText(watched)} / {durationText(total)}</span>
        <span>{percentage}%</span>
      </div>
      <progress
        aria-label={`${media.item.title} duration watched`}
        value={watched.minutes}
        max={total.minutes}
      />
      {showPending && pending?.minutes > 0 && (
        <small>{durationText(pending)} remaining</small>
      )}
    </div>
  );
}
