import test from "node:test";
import assert from "node:assert/strict";

import {
  isReleased,
  isValidDate,
  averageRuntime,
  resolveRuntime,
  summarizeDuration,
  calculateProgress,
} from "../src/utils/episodes.js";

const TODAY = "2026-06-01";

function episode(overrides = {}) {
  return {
    seasonNumber: 1,
    episodeNumber: 1,
    airDate: "2025-01-01",
    runtimeMinutes: 45,
    runtimeSource: "actual",
    isWatched: false,
    ...overrides,
  };
}

test("released regular episodes are eligible", () => {
  assert.equal(isReleased(episode(), TODAY), true);

  assert.equal(isReleased(episode({ airDate: TODAY }), TODAY), true);
});

test("future episodes are excluded", () => {
  assert.equal(isReleased(episode({ airDate: "2027-01-01" }), TODAY), false);
});

test("unknown release dates are excluded", () => {
  assert.equal(isReleased(episode({ airDate: null }), TODAY), false);
});

test("specials are excluded", () => {
  assert.equal(isReleased(episode({ seasonNumber: 0 }), TODAY), false);
});

test("invalid calendar dates are rejected", () => {
  assert.equal(isValidDate("2025-02-30"), false);

  assert.equal(isValidDate("2024-02-29"), true);
});

test("runtime average ignores invalid values", () => {
  assert.equal(averageRuntime([40, 50, null, 0, -1]), 45);

  assert.equal(averageRuntime([null, 0]), null);
});

test("actual runtime has highest priority", () => {
  assert.deepEqual(
    resolveRuntime({
      actualRuntime: 42,
      seriesAverage: 45,
      episodeAverage: 50,
    }),
    {
      runtimeMinutes: 42,
      runtimeSource: "actual",
    },
  );
});

test("series average is preferred over episode average", () => {
  assert.deepEqual(
    resolveRuntime({
      actualRuntime: null,
      seriesAverage: 45,
      episodeAverage: 50,
    }),
    {
      runtimeMinutes: 45,
      runtimeSource: "series_average",
    },
  );
});

test("known episode average is third priority", () => {
  assert.deepEqual(
    resolveRuntime({
      actualRuntime: null,
      seriesAverage: null,
      episodeAverage: 50,
    }),
    {
      runtimeMinutes: 50,
      runtimeSource: "episode_average",
    },
  );
});

test("missing runtime remains unknown", () => {
  assert.deepEqual(resolveRuntime({}), {
    runtimeMinutes: null,
    runtimeSource: "unknown",
  });
});

test("duration tracks estimated and unknown runtimes", () => {
  const result = summarizeDuration([
    episode(),
    episode({
      runtimeMinutes: 50,
      runtimeSource: "series_average",
    }),
    episode({
      runtimeMinutes: null,
      runtimeSource: "unknown",
    }),
  ]);

  assert.deepEqual(result, {
    minutes: 95,
    estimatedCount: 1,
    unknownCount: 1,
    isEstimated: true,
    isIncomplete: true,
  });
});

test("empty series is not released", () => {
  const result = calculateProgress([], "Returning Series", TODAY);

  assert.equal(result.status, "Not Released");
  assert.equal(result.percentage, 0);
  assert.equal(result.nextEpisode, null);
});

test("unwatched released series is not started", () => {
  const result = calculateProgress([episode()], "Returning Series", TODAY);

  assert.equal(result.status, "Not Started");
  assert.equal(result.pendingEpisodes, 1);
});

test("partial progress calculates correct durations", () => {
  const result = calculateProgress(
    [
      episode({
        episodeNumber: 1,
        isWatched: true,
      }),
      episode({
        episodeNumber: 2,
        runtimeMinutes: 50,
      }),
      episode({
        episodeNumber: 3,
        runtimeMinutes: 55,
      }),
    ],
    "Returning Series",
    TODAY,
  );

  assert.equal(result.status, "In Progress");
  assert.equal(result.totalEpisodes, 3);
  assert.equal(result.watchedEpisodes, 1);
  assert.equal(result.pendingEpisodes, 2);
  assert.equal(result.percentage, 33);

  assert.equal(result.totalDuration.minutes, 150);

  assert.equal(result.watchedDuration.minutes, 45);

  assert.equal(result.pendingDuration.minutes, 105);

  assert.equal(result.nextEpisode.episodeNumber, 2);
});

test("next episode supports out-of-order watching", () => {
  const result = calculateProgress(
    [
      episode({
        episodeNumber: 3,
        isWatched: true,
      }),
      episode({
        episodeNumber: 2,
      }),
      episode({
        episodeNumber: 1,
      }),
    ],
    "Returning Series",
    TODAY,
  );

  assert.equal(result.nextEpisode.episodeNumber, 1);
});

test("ongoing series becomes caught up", () => {
  const result = calculateProgress(
    [episode({ isWatched: true })],
    "Returning Series",
    TODAY,
  );

  assert.equal(result.status, "Caught Up");
  assert.equal(result.percentage, 100);
  assert.equal(result.nextEpisode, null);
});

test("ended series becomes completed", () => {
  const result = calculateProgress(
    [episode({ isWatched: true })],
    "Ended",
    TODAY,
  );

  assert.equal(result.status, "Completed");
});

test("canceled series can be completed", () => {
  const result = calculateProgress(
    [episode({ isWatched: true })],
    "Canceled",
    TODAY,
  );

  assert.equal(result.status, "Completed");
});

test("new released episodes restore pending progress", () => {
  const result = calculateProgress(
    [
      episode({
        episodeNumber: 1,
        isWatched: true,
      }),
      episode({
        episodeNumber: 2,
        airDate: TODAY,
      }),
    ],
    "Returning Series",
    TODAY,
  );

  assert.equal(result.status, "In Progress");
  assert.equal(result.percentage, 50);
  assert.equal(result.pendingEpisodes, 1);
});

test("future episodes and specials do not affect totals", () => {
  const result = calculateProgress(
    [
      episode({ isWatched: true }),
      episode({
        episodeNumber: 2,
        airDate: "2027-01-01",
      }),
      episode({
        seasonNumber: 0,
      }),
      episode({
        episodeNumber: 3,
        airDate: null,
      }),
    ],
    "Returning Series",
    TODAY,
  );

  assert.equal(result.totalEpisodes, 1);
  assert.equal(result.totalDuration.minutes, 45);
  assert.equal(result.pendingEpisodes, 0);
  assert.equal(result.status, "Caught Up");
});
