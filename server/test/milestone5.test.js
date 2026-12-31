import test from "node:test";
import assert from "node:assert/strict";

import { getSyncInterval, isMetadataStale } from "../src/utils/syncPolicy.js";

import { prepareEpisodeSnapshot } from "../src/utils/episodeSnapshot.js";

import { calculateProgress } from "../src/utils/episodes.js";

import { buildStatsSnapshot } from "../../shared/libraryStats.mjs";

const DAY = 24 * 60 * 60 * 1000;

const TODAY = "2025-06-01";

function episode(id, number, overrides = {}) {
  return {
    _id: `episode-${id}`,
    externalEpisodeId: id,
    seasonNumber: 1,
    episodeNumber: number,
    title: `Episode ${number}`,
    airDate: "2025-01-01",
    runtimeMinutes: 45,
    runtimeSource: "actual",
    isWatched: false,
    watchedAt: null,
    ...overrides,
  };
}

function prepare(options = {}) {
  return prepareEpisodeSnapshot({
    incoming: [],
    existing: [],
    seriesAverage: null,
    seasonCount: 1,
    today: TODAY,
    ...options,
  });
}

/* Synchronization policy */

test("movies refresh after seven days", () => {
  assert.equal(
    getSyncInterval({
      mediaType: "movie",
    }),
    7 * DAY,
  );
});

test("ongoing series refresh after one day", () => {
  assert.equal(
    getSyncInterval({
      mediaType: "tv",
      seriesStatus: "Returning Series",
    }),
    DAY,
  );
});

test("ended series refresh after seven days", () => {
  assert.equal(
    getSyncInterval({
      mediaType: "tv",
      seriesStatus: "Ended",
    }),
    7 * DAY,
  );
});

test("fresh metadata does not require sync", () => {
  const now = Date.now();

  assert.equal(
    isMetadataStale(
      {
        mediaType: "movie",
        lastSyncedAt: new Date(now - DAY),
      },
      now,
    ),
    false,
  );
});

test("stale metadata requires sync", () => {
  const now = Date.now();

  assert.equal(
    isMetadataStale(
      {
        mediaType: "tv",
        seriesStatus: "Returning Series",
        lastSyncedAt: new Date(now - DAY),
      },
      now,
    ),
    true,
  );
});

test("missing or invalid timestamps are stale", () => {
  assert.equal(
    isMetadataStale({
      mediaType: "movie",
    }),
    true,
  );

  assert.equal(
    isMetadataStale({
      mediaType: "movie",
      lastSyncedAt: "invalid",
    }),
    true,
  );
});

test("future synchronization timestamp is stale", () => {
  const now = Date.now();

  assert.equal(
    isMetadataStale(
      {
        mediaType: "movie",
        lastSyncedAt: new Date(now + DAY),
      },
      now,
    ),
    true,
  );
});

/* Episode synchronization */

test("new actual runtime replaces old runtime", () => {
  const result = prepare({
    existing: [episode(1, 1)],

    incoming: [
      episode(1, 1, {
        runtimeMinutes: 50,
      }),
    ],
  });

  assert.equal(result.episodes[0].runtimeMinutes, 50);
});

test("previous actual runtime survives missing metadata", () => {
  const result = prepare({
    existing: [episode(1, 1)],

    incoming: [
      episode(1, 1, {
        runtimeMinutes: null,
        runtimeSource: "unknown",
      }),
    ],
  });

  assert.equal(result.episodes[0].runtimeMinutes, 45);

  assert.equal(result.episodes[0].runtimeSource, "actual");
});

test("series average takes priority over episode average", () => {
  const result = prepare({
    seriesAverage: 50,

    incoming: [
      episode(1, 1),

      episode(2, 2, {
        runtimeMinutes: null,
        runtimeSource: "unknown",
      }),
    ],
  });

  assert.equal(result.episodes[1].runtimeMinutes, 50);

  assert.equal(result.episodes[1].runtimeSource, "series_average");
});

test("estimates are excluded from known-episode average", () => {
  const result = prepare({
    incoming: [
      episode(1, 1, {
        runtimeMinutes: 40,
      }),

      episode(2, 2, {
        runtimeMinutes: 90,
        runtimeSource: "series_average",
      }),

      episode(3, 3, {
        runtimeMinutes: null,
        runtimeSource: "unknown",
      }),
    ],
  });

  assert.equal(result.episodeAverage, 40);

  assert.equal(result.episodes[1].runtimeMinutes, 40);

  assert.equal(result.episodes[2].runtimeMinutes, 40);
});

test("unreleased episodes do not influence episode average", () => {
  const result = prepare({
    incoming: [
      episode(1, 1, {
        runtimeMinutes: 40,
      }),

      episode(2, 2, {
        runtimeMinutes: 100,
        airDate: "2027-01-01",
      }),

      episode(3, 3, {
        runtimeMinutes: null,
        runtimeSource: "unknown",
      }),
    ],
  });

  assert.equal(result.episodeAverage, 40);

  assert.equal(result.episodes[2].runtimeMinutes, 40);
});

test("missing watched episodes are preserved", () => {
  const result = prepare({
    existing: [
      episode(1, 1, {
        isWatched: true,
        watchedAt: "2025-02-01T12:00:00Z",
      }),

      episode(2, 2),
    ],

    incoming: [episode(2, 2)],
  });

  assert.equal(result.retainedWatchedEpisodes, 1);

  assert.equal(result.episodes.length, 2);

  assert.equal(result.removedIds.length, 0);
});

test("incomplete seasons preserve missing pending episodes", () => {
  const result = prepare({
    incompleteSeasons: [1],

    existing: [episode(1, 1), episode(2, 2)],

    incoming: [episode(1, 1)],
  });

  assert.equal(result.retainedIncompleteEpisodes, 1);

  assert.equal(result.removedIds.length, 0);
});

test("complete snapshot can remove stale unwatched episodes", () => {
  const result = prepare({
    existing: [episode(1, 1), episode(2, 2)],

    incoming: [episode(1, 1)],
  });

  assert.deepEqual(result.removedIds, ["episode-2"]);
});

test("empty snapshot cannot erase existing episode records", () => {
  assert.throws(
    () =>
      prepare({
        existing: [episode(1, 1)],

        incoming: [],
      }),
    /empty series metadata/,
  );
});

test("conflicting episode positions are rejected", () => {
  assert.throws(
    () =>
      prepare({
        existing: [
          episode(1, 1, {
            isWatched: true,
          }),
        ],

        incoming: [episode(2, 1)],
      }),
    /Conflicting episode metadata/,
  );
});

test("duplicate external episode IDs are rejected", () => {
  assert.throws(
    () =>
      prepare({
        incoming: [episode(1, 1), episode(1, 2)],
      }),
    /duplicate episode metadata/,
  );
});

/* Release and progress accuracy */

test("new episode changes caught-up status to in progress", () => {
  const episodes = [
    episode(1, 1, {
      isWatched: true,
    }),

    episode(2, 2, {
      airDate: "2025-06-02",
    }),
  ];

  const before = calculateProgress(episodes, "Returning Series", "2025-06-01");

  const after = calculateProgress(episodes, "Returning Series", "2025-06-02");

  assert.equal(before.status, "Caught Up");

  assert.equal(after.status, "In Progress");

  assert.equal(after.watchedEpisodes, 1);

  assert.equal(after.pendingEpisodes, 1);

  assert.equal(after.nextEpisode.externalEpisodeId, 2);
});

test("unknown duration remains explicitly flagged", () => {
  const result = prepare({
    incoming: [
      episode(1, 1, {
        runtimeMinutes: null,
        runtimeSource: "unknown",
      }),
    ],
  });

  const progress = calculateProgress(result.episodes, "Ended", TODAY);

  assert.equal(progress.totalDuration.unknownCount, 1);

  assert.equal(progress.totalDuration.isIncomplete, true);
});

/* Combined statistics */

test("overview does not double-count tracked watched movies", () => {
  const movie = {
    externalId: 101,
    mediaType: "movie",
    runtimeMinutes: 120,
    inWatchlist: true,
    isWatched: true,
  };

  const result = buildStatsSnapshot([movie, movie]);

  assert.equal(result.library.titleCount, 1);

  assert.equal(result.watchlist.titleCount, 1);

  assert.equal(result.watched.titleCount, 1);

  assert.equal(result.lifetimeWatchedDuration.minutes, 120);
});

test("untracked pending content is excluded from actionable pending duration", () => {
  const series = {
    externalId: 202,
    mediaType: "tv",
    inWatchlist: false,

    progress: calculateProgress(
      [
        episode(1, 1, {
          isWatched: true,
        }),

        episode(2, 2),
      ],
      "Returning Series",
      TODAY,
    ),
  };

  const result = buildStatsSnapshot([series]);

  assert.equal(result.library.titleCount, 1);

  assert.equal(result.watched.titleCount, 1);

  assert.equal(result.watchlist.titleCount, 0);

  assert.equal(result.lifetimeWatchedDuration.minutes, 45);

  assert.equal(result.actionablePendingDuration.minutes, 0);
});

test("movie and series duration breakdowns are independent", () => {
  const movie = {
    externalId: 10,
    mediaType: "movie",
    runtimeMinutes: 120,
    inWatchlist: true,
    isWatched: true,
  };

  const series = {
    externalId: 10,
    mediaType: "tv",
    inWatchlist: true,

    progress: calculateProgress(
      [
        episode(1, 1, {
          isWatched: true,
        }),

        episode(2, 2),
      ],
      "Ended",
      TODAY,
    ),
  };

  const result = buildStatsSnapshot([movie, series]);

  assert.equal(result.library.titleCount, 2);

  assert.equal(result.watched.byMediaType.movies.watchedDuration.minutes, 120);

  assert.equal(result.watched.byMediaType.series.watchedDuration.minutes, 45);

  assert.equal(result.lifetimeWatchedDuration.minutes, 165);

  assert.equal(result.actionablePendingDuration.minutes, 45);
});
