import test from "node:test";
import assert from "node:assert/strict";

import {
  calculateLibraryStats,
  hasWatched,
  hasPending,
  getProgressStatus,
  getItemDuration,
  getCompletion,
  getLastWatchedAt,
} from "../src/utils/libraryStats.js";

function duration(minutes, estimatedCount = 0, unknownCount = 0) {
  return {
    minutes,
    estimatedCount,
    unknownCount,
    isEstimated: estimatedCount > 0,
    isIncomplete: unknownCount > 0,
  };
}

const watchedMovie = {
  mediaType: "movie",
  runtimeMinutes: 120,
  isWatched: true,
  inWatchlist: true,
  watchedAt: "2025-01-01T12:00:00Z",
};

const pendingMovie = {
  mediaType: "movie",
  runtimeMinutes: 90,
  isWatched: false,
  inWatchlist: true,
};

const series = {
  mediaType: "tv",
  inWatchlist: true,

  progress: {
    status: "In Progress",

    totalEpisodes: 10,
    watchedEpisodes: 4,
    pendingEpisodes: 6,

    percentage: 40,

    totalDuration: duration(450),
    watchedDuration: duration(180),
    pendingDuration: duration(270),

    lastWatchedAt: "2025-02-01T12:00:00Z",
  },
};

test("empty library returns zero statistics", () => {
  const result = calculateLibraryStats([]);

  assert.equal(result.titleCount, 0);
  assert.equal(result.totalDuration.minutes, 0);
  assert.equal(result.completion, 0);
});

test("combined title counts are correct", () => {
  const result = calculateLibraryStats([watchedMovie, pendingMovie, series]);

  assert.equal(result.titleCount, 3);
  assert.equal(result.movieCount, 2);
  assert.equal(result.seriesCount, 1);
});

test("combined duration is correct", () => {
  const result = calculateLibraryStats([watchedMovie, pendingMovie, series]);

  assert.equal(result.totalDuration.minutes, 660);

  assert.equal(result.watchedDuration.minutes, 300);

  assert.equal(result.pendingDuration.minutes, 360);
});

test("episode counts exclude movies", () => {
  const result = calculateLibraryStats([watchedMovie, pendingMovie, series]);

  assert.equal(result.totalEpisodes, 10);
  assert.equal(result.watchedEpisodes, 4);
  assert.equal(result.pendingEpisodes, 6);
});

test("movie counts exclude series", () => {
  const result = calculateLibraryStats([watchedMovie, pendingMovie, series]);

  assert.equal(result.watchedMovies, 1);
  assert.equal(result.pendingMovies, 1);
});

test("partial series belongs in watched view", () => {
  assert.equal(hasWatched(series), true);
  assert.equal(hasPending(series), true);
});

test("watchlist removal preserves watched membership", () => {
  assert.equal(
    hasWatched({
      ...series,
      inWatchlist: false,
    }),
    true,
  );
});

test("watched duration excludes pending content", () => {
  assert.equal(getItemDuration(series, "watched").minutes, 180);

  assert.equal(getItemDuration(pendingMovie, "watched").minutes, 0);
});

test("pending duration excludes watched movies", () => {
  assert.equal(getItemDuration(watchedMovie, "pending").minutes, 0);
});

test("unknown movie runtime is flagged", () => {
  const result = calculateLibraryStats([
    {
      ...pendingMovie,
      runtimeMinutes: null,
    },
  ]);

  assert.equal(result.totalDuration.unknownCount, 1);

  assert.equal(result.pendingDuration.isIncomplete, true);

  assert.equal(result.watchedDuration.unknownCount, 0);
});

test("estimated and unknown series runtimes are preserved", () => {
  const result = calculateLibraryStats([
    {
      ...series,

      progress: {
        ...series.progress,

        totalDuration: duration(400, 2, 1),

        watchedDuration: duration(180, 1, 0),

        pendingDuration: duration(220, 1, 1),
      },
    },
  ]);

  assert.equal(result.totalDuration.estimatedCount, 2);

  assert.equal(result.totalDuration.unknownCount, 1);

  assert.equal(result.totalDuration.isEstimated, true);

  assert.equal(result.totalDuration.isIncomplete, true);
});

test("movie progress status is derived", () => {
  assert.equal(getProgressStatus(watchedMovie), "Completed");

  assert.equal(getProgressStatus(pendingMovie), "Not Started");
});

test("completion percentage is calculated correctly", () => {
  const result = calculateLibraryStats([watchedMovie, pendingMovie, series]);

  // Five watched units:
  // one movie and four episodes.
  // Twelve total units:
  // two movies and ten episodes.
  assert.equal(result.completion, 42);

  assert.equal(getCompletion(series), 40);
  assert.equal(getCompletion(watchedMovie), 100);
});

test("last watched timestamps support both media types", () => {
  assert.equal(getLastWatchedAt(watchedMovie), watchedMovie.watchedAt);

  assert.equal(getLastWatchedAt(series), series.progress.lastWatchedAt);
});

test("completed and caught-up series remain distinct", () => {
  const result = calculateLibraryStats([
    {
      ...series,
      progress: {
        ...series.progress,
        status: "Completed",
        watchedEpisodes: 10,
        pendingEpisodes: 0,
      },
    },
    {
      ...series,
      progress: {
        ...series.progress,
        status: "Caught Up",
        watchedEpisodes: 10,
        pendingEpisodes: 0,
      },
    },
  ]);

  assert.equal(result.completedSeries, 1);
  assert.equal(result.caughtUpSeries, 1);
  assert.equal(result.pendingSeries, 0);
});

test("filtered statistics do not modify overall statistics", () => {
  const library = [watchedMovie, pendingMovie, series];

  const overall = calculateLibraryStats(library);

  const filtered = calculateLibraryStats(
    library.filter((item) => item.mediaType === "tv"),
  );

  assert.equal(overall.titleCount, 3);
  assert.equal(filtered.titleCount, 1);

  assert.equal(overall.totalDuration.minutes, 660);

  assert.equal(filtered.totalDuration.minutes, 450);
});
