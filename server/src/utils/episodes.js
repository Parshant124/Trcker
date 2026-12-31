export function todayDate() {
  const now = new Date();

  const year = now.getFullYear();

  const month = String(now.getMonth() + 1).padStart(2, "0");

  const day = String(now.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isValidDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export function isReleased(episode, today = todayDate()) {
  return (
    Number.isInteger(episode.seasonNumber) &&
    episode.seasonNumber > 0 &&
    Number.isInteger(episode.episodeNumber) &&
    episode.episodeNumber > 0 &&
    isValidDate(episode.airDate) &&
    episode.airDate <= today
  );
}

export function isValidRuntime(value) {
  return Number.isFinite(value) && Number.isInteger(value) && value > 0;
}

export function averageRuntime(values) {
  const valid = values.filter(isValidRuntime);

  if (!valid.length) return null;

  return Math.round(
    valid.reduce((sum, value) => sum + value, 0) / valid.length,
  );
}

export function resolveRuntime({
  actualRuntime,
  seriesAverage,
  episodeAverage,
}) {
  if (isValidRuntime(actualRuntime)) {
    return {
      runtimeMinutes: actualRuntime,
      runtimeSource: "actual",
    };
  }

  if (isValidRuntime(seriesAverage)) {
    return {
      runtimeMinutes: seriesAverage,
      runtimeSource: "series_average",
    };
  }

  if (isValidRuntime(episodeAverage)) {
    return {
      runtimeMinutes: episodeAverage,
      runtimeSource: "episode_average",
    };
  }

  return {
    runtimeMinutes: null,
    runtimeSource: "unknown",
  };
}

export function summarizeDuration(episodes) {
  let minutes = 0;
  let estimatedCount = 0;
  let unknownCount = 0;

  for (const episode of episodes) {
    if (!isValidRuntime(episode.runtimeMinutes)) {
      unknownCount++;
      continue;
    }

    minutes += episode.runtimeMinutes;

    if (
      episode.runtimeSource === "series_average" ||
      episode.runtimeSource === "episode_average"
    ) {
      estimatedCount++;
    }
  }

  return {
    minutes,
    estimatedCount,
    unknownCount,
    isEstimated: estimatedCount > 0,
    isIncomplete: unknownCount > 0,
  };
}

export function calculateProgress(episodes, seriesStatus, today = todayDate()) {
  const released = episodes
    .filter((episode) => isReleased(episode, today))
    .sort(
      (a, b) =>
        a.seasonNumber - b.seasonNumber || a.episodeNumber - b.episodeNumber,
    );

  const watched = released.filter((episode) => episode.isWatched);

  const pending = released.filter((episode) => !episode.isWatched);

  const totalEpisodes = released.length;
  const watchedEpisodes = watched.length;
  const pendingEpisodes = pending.length;

  const watchedTimestamps = watched
    .map((episode) =>
      episode.watchedAt ? new Date(episode.watchedAt).getTime() : NaN,
    )
    .filter(Number.isFinite);

  const lastWatchedAt = watchedTimestamps.length
    ? new Date(
        watchedTimestamps.reduce(
          (latest, timestamp) => Math.max(latest, timestamp),
          0,
        ),
      ).toISOString()
    : null;

  const ended = ["Ended", "Canceled"].includes(seriesStatus);

  let status;

  if (totalEpisodes === 0) {
    status = "Not Released";
  } else if (watchedEpisodes === 0) {
    status = "Not Started";
  } else if (pendingEpisodes > 0) {
    status = "In Progress";
  } else {
    status = ended ? "Completed" : "Caught Up";
  }

  return {
    status,

    totalEpisodes,
    watchedEpisodes,
    pendingEpisodes,

    lastWatchedAt,

    percentage: totalEpisodes
      ? Math.round((watchedEpisodes / totalEpisodes) * 100)
      : 0,

    totalDuration: summarizeDuration(released),

    watchedDuration: summarizeDuration(watched),

    pendingDuration: summarizeDuration(pending),

    nextEpisode: pending.length ? pending[0] : null,
  };
}
