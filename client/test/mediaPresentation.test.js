import test from "node:test";
import assert from "node:assert/strict";
import { mediaPresentation } from "../src/utils/mediaPresentation.js";

const movie = { mediaType: "movie", externalId: 7, title: "Movie" };
const series = { mediaType: "tv", externalId: 7, title: "Series" };

test("metadata is independent from saved progress, including overlapping TMDB IDs", () => {
  const fresh = mediaPresentation(movie, null);
  assert.equal(fresh.posterUrl, null);
  assert.equal(fresh.backdropUrl, null);
  assert.equal(fresh.year, "Unknown year");
  assert.equal(fresh.status, null);
  assert.equal(fresh.detailsUrl, "/movie/7");
  assert.equal(mediaPresentation(series, null).detailsUrl, "/tv/7");
  for (const inWatchlist of [true, false]) {
    for (const isWatched of [true, false]) {
      const saved = { ...movie, inWatchlist, isWatched, runtimeMinutes: 95 };
      const model = mediaPresentation({ ...movie, releaseDate: "2025-03-01" }, saved);
      assert.equal(model.year, "2025");
      assert.equal(model.inWatchlist, inWatchlist);
      assert.equal(model.watched, isWatched);
      assert.equal(model.pending, !isWatched);
      assert.equal(model.duration.percentage, isWatched ? 100 : 0);
    }
  }
});

test("missing and incomplete runtimes never produce a percentage", () => {
  assert.equal(mediaPresentation(movie, movie).duration.percentage, null);
  const missing = mediaPresentation(series, series);
  assert.equal(missing.duration.percentage, null);
  assert.equal(missing.continueUrl, null);
  const progress = {
    totalDuration: { minutes: 45, unknownCount: 1 },
    watchedDuration: { minutes: 45 },
  };
  assert.equal(mediaPresentation(series, { ...series, progress }).duration.percentage, null);
});

test("series status and continuation follow released progress independently of duration", () => {
  for (const [status, watchedEpisodes, pendingEpisodes, full] of [
    ["Not Started", 0, 2, false], ["Not Released", 0, 0, false],
    ["In Progress", 1, 1, false], ["Caught Up", 2, 0, true],
    ["Completed", 2, 0, true],
  ]) {
    const progress = {
      status, watchedEpisodes, pendingEpisodes,
      totalEpisodes: watchedEpisodes + pendingEpisodes,
    };
    const model = mediaPresentation(series, { ...series, progress });
    assert.equal(model.status, status);
    assert.equal(model.fullyWatched, full);
    assert.equal(model.partiallyWatched, status === "In Progress");
    assert.equal(model.watched, watchedEpisodes > 0);
    assert.equal(model.pending, pendingEpisodes > 0);
  }
  const progress = {
    nextEpisode: { seasonNumber: 3, episodeNumber: 5 },
    lastWatchedAt: "2026-01-01", percentage: 50,
    totalDuration: { minutes: 120, isEstimated: true },
    watchedDuration: { minutes: 30 },
  };
  const model = mediaPresentation(series, { ...series, progress });
  assert.equal(model.continueUrl, "/tv/7?season=3&episode=5");
  assert.equal(model.lastWatchedAt, progress.lastWatchedAt);
  assert.equal(model.duration.percentage, 25);
  assert.equal(model.duration.total.isEstimated, true);
  assert.equal(model.progress.percentage, 50);
});
