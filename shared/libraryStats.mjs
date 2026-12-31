export function hasWatched(item) {
  return item.mediaType === "movie"
    ? Boolean(item.isWatched)
    : (item.progress?.watchedEpisodes || 0) > 0;
}

export function getProgressStatus(item) {
  if (item.mediaType === "movie") {
    return item.isWatched ? "Completed" : "Not Started";
  }

  return item.progress?.status || "Unknown";
}

export function hasPending(item) {
  return item.mediaType === "movie"
    ? !item.isWatched
    : (item.progress?.pendingEpisodes || 0) > 0;
}

function emptyDuration() {
  return {
    minutes: 0,
    estimatedCount: 0,
    unknownCount: 0,
    isEstimated: false,
    isIncomplete: false,
  };
}

function addDuration(target, source) {
  if (!source) {
    target.unknownCount++;
    target.isIncomplete = true;
    return;
  }

  target.minutes += source.minutes || 0;

  target.estimatedCount += source.estimatedCount || 0;

  target.unknownCount += source.unknownCount || 0;

  target.isEstimated = target.estimatedCount > 0;

  target.isIncomplete = target.unknownCount > 0;
}

function movieDuration(item) {
  const known = Number.isFinite(item.runtimeMinutes) && item.runtimeMinutes > 0;

  return {
    minutes: known ? item.runtimeMinutes : 0,

    estimatedCount: 0,
    unknownCount: known ? 0 : 1,
    isEstimated: false,
    isIncomplete: !known,
  };
}

export function getItemDuration(item, mode) {
  if (item.mediaType === "movie") {
    if (mode === "watched" && !item.isWatched) {
      return emptyDuration();
    }

    if (mode === "pending" && item.isWatched) {
      return emptyDuration();
    }

    return movieDuration(item);
  }

  const key = {
    total: "totalDuration",
    watched: "watchedDuration",
    pending: "pendingDuration",
  }[mode];

  return item.progress?.[key] || null;
}

export function getCompletion(item) {
  if (item.mediaType === "movie") {
    return item.isWatched ? 100 : 0;
  }

  return item.progress?.percentage || 0;
}

export function getLastWatchedAt(item) {
  if (item.mediaType === "movie") {
    return item.watchedAt || null;
  }

  return item.progress?.lastWatchedAt || null;
}

export function calculateLibraryStats(items) {
  const stats = {
    titleCount: items.length,

    movieCount: 0,
    seriesCount: 0,

    watchedMovies: 0,
    pendingMovies: 0,

    startedSeries: 0,
    pendingSeries: 0,
    completedSeries: 0,
    caughtUpSeries: 0,

    totalEpisodes: 0,
    watchedEpisodes: 0,
    pendingEpisodes: 0,

    totalDuration: emptyDuration(),
    watchedDuration: emptyDuration(),
    pendingDuration: emptyDuration(),

    completion: 0,
  };

  for (const item of items) {
    if (item.mediaType === "movie") {
      stats.movieCount++;

      if (item.isWatched) {
        stats.watchedMovies++;
      } else {
        stats.pendingMovies++;
      }
    }

    if (item.mediaType === "tv") {
      stats.seriesCount++;

      const progress = item.progress;

      if (progress) {
        stats.totalEpisodes += progress.totalEpisodes || 0;

        stats.watchedEpisodes += progress.watchedEpisodes || 0;

        stats.pendingEpisodes += progress.pendingEpisodes || 0;

        if (progress.watchedEpisodes > 0) {
          stats.startedSeries++;
        }

        if (progress.pendingEpisodes > 0) {
          stats.pendingSeries++;
        }

        if (progress.status === "Completed") {
          stats.completedSeries++;
        }

        if (progress.status === "Caught Up") {
          stats.caughtUpSeries++;
        }
      }
    }

    addDuration(stats.totalDuration, getItemDuration(item, "total"));

    addDuration(stats.watchedDuration, getItemDuration(item, "watched"));

    addDuration(stats.pendingDuration, getItemDuration(item, "pending"));
  }

  const totalUnits = stats.movieCount + stats.totalEpisodes;

  const watchedUnits = stats.watchedMovies + stats.watchedEpisodes;

  stats.completion = totalUnits
    ? Math.round((watchedUnits / totalUnits) * 100)
    : 0;

  return stats;
}

function summarizeWithBreakdown(items) {
  return {
    ...calculateLibraryStats(items),

    byMediaType: {
      movies: calculateLibraryStats(
        items.filter((item) => item.mediaType === "movie"),
      ),

      series: calculateLibraryStats(
        items.filter((item) => item.mediaType === "tv"),
      ),
    },
  };
}

export function buildStatsSnapshot(items) {
  // Ensure each media title is counted
  // only once in the combined library.
  const unique = new Map();

  for (const item of items) {
    if (item.mediaType !== "movie" && item.mediaType !== "tv") {
      continue;
    }

    const key = `${item.mediaType}:${item.externalId}`;

    unique.set(key, item);
  }

  const all = [...unique.values()];

  const watchlistItems = all.filter((item) => item.inWatchlist);

  const watchedItems = all.filter((item) => hasWatched(item));

  const visibleLibrary = all.filter(
    (item) => item.inWatchlist || hasWatched(item),
  );

  const library = summarizeWithBreakdown(visibleLibrary);

  const watchlist = summarizeWithBreakdown(watchlistItems);

  const watched = summarizeWithBreakdown(watchedItems);

  return {
    library,
    watchlist,
    watched,

    lifetimeWatchedDuration: watched.watchedDuration,

    actionablePendingDuration: watchlist.pendingDuration,
  };
}