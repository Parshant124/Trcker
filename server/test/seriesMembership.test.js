import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { Media } from "../src/models/Media.js";
import { Episode } from "../src/models/Episode.js";
import { createSeriesLibrary } from "../src/services/seriesLibrary.js";

// Exercise the actual transaction callbacks against isolated in-memory records.
function fixture(t, status = "Ended", source = "automatic") {
  const series = new Media({
    externalId: 42, mediaType: "tv", title: "Example", seriesStatus: status,
    watchlistSource: source || undefined, inWatchlist: source === "manual",
  });
  const id = String(series._id);
  const episode = (n) => ({
    _id: new mongoose.Types.ObjectId(), seriesId: series._id,
    externalEpisodeId: n, seasonNumber: 1, episodeNumber: n,
    title: String(n), airDate: "2020-01-01", isWatched: false,
  });
  const episodes = [episode(1), episode(2)];
  const incoming = [...episodes];
  const metadata = {
    externalId: 42, title: series.title, seriesStatus: status,
    seasons: [{ seasonNumber: 1, episodeCount: 2 }],
  };
  const connection = mongoose.connection;
  Object.defineProperty(connection, "readyState", { configurable: true, value: 1 });
  t.after(() => { delete connection.readyState; });
  t.mock.method(mongoose, "startSession", async () => ({
    withTransaction: (run) => run(), endSession: async () => {},
  }));
  t.mock.method(Media, "findOne", () => ({ session: async () => series }));
  t.mock.method(Media, "find", () => ({ sort: async () => [series] }));
  series.save = async () => series;
  t.mock.method(Episode, "find", () => ({
    sort() { return this; }, session() { return this; },
    lean: async () => episodes.map((item) => ({ ...item })),
  }));
  t.mock.method(Episode, "updateMany", async (filter, update) => {
    for (const item of episodes) {
      if (filter._id.$in.includes(item._id)) Object.assign(item, update.$set);
    }
  });
  t.mock.method(Episode, "bulkWrite", async (operations) => {
    for (const { updateOne } of operations) {
      const n = updateOne.filter.externalEpisodeId;
      if (!episodes.some((item) => item.externalEpisodeId === n)) episodes.push(episode(n));
    }
  });
  const library = createSeriesLibrary({ tmdb: {
    seriesDetails: async () => metadata,
    seasonDetails: async () => ({ seasonNumber: 1, episodes: incoming }),
  } });
  return { library, id, series, episodes, metadata, incoming, episode };
}

for (const status of ["Ended", "Canceled", "Returning Series"]) {
  test(`direct mark-all for ${status}`, async (t) => {
    const { library, id, episodes } = fixture(t, status);
    const result = await library.setSeriesWatched(id, true);
    assert.equal(result.inWatchlist, status === "Returning Series");
    assert.equal(result.progress.watchedEpisodes, 2);
    assert.equal("watchlistSource" in result, false);
    const stamp = episodes[0].watchedAt;
    assert.equal((await library.setSeriesWatched(id, true)).updatedEpisodes, 0);
    assert.equal(episodes[0].watchedAt, stamp);
    assert.equal((await library.list("watched")).length, 1);
  });
}

test("automatic membership follows partial progress, completion and new releases", async (t) => {
  const { library, id, episodes, incoming, episode, series } = fixture(t, "Ended", null);
  const first = await library.setEpisodeWatched(id, String(episodes[0]._id), true);
  assert.equal(first.inWatchlist, true);
  assert.equal(series.watchlistSource, "automatic");
  assert.equal((await library.setSeasonsThroughWatched(id, 1)).inWatchlist, false);
  assert.equal(series.inWatchlist, false);
  incoming.push(episode(3));
  const synced = await library.sync(id);
  assert.equal(synced.inWatchlist, true);
  assert.equal(synced.progress.pendingEpisodes, 1);
  assert.equal((await library.setSeasonWatched(id, 1, true)).inWatchlist, false);
  episodes.push({ ...episode(4), airDate: "2999-01-01" });
  assert.equal((await library.list("watchlist")).length, 0);
  episodes[3].airDate = "2020-02-01";
  assert.equal((await library.list("watchlist")).length, 1);
  assert.equal((await library.get(id)).inWatchlist, true);
});

test("sync removes only automatic membership when a caught-up series ends", async (t) => {
  const { library, id, metadata } = fixture(t, "Returning Series");
  await library.setSeriesWatched(id, true);
  metadata.seriesStatus = "Ended";
  const result = await library.sync(id);
  assert.equal(result.inWatchlist, false);
  assert.equal(result.progress.status, "Completed");
});

test("legacy and explicit membership survive completion and reset", async (t) => {
  const { library, id, series } = fixture(t, "Ended", null);
  series.inWatchlist = true;
  assert.equal((await library.setSeriesWatched(id, true)).inWatchlist, true);
  await library.setWatchlist(id, true);
  assert.equal((await library.setSeriesWatched(id, false)).inWatchlist, true);
  assert.equal((await library.setSeriesWatched(id, true)).inWatchlist, true);
  assert.equal((await library.sync(id)).inWatchlist, true);
});

test("explicit removal survives progress, reset and sync until manual re-add", async (t) => {
  const { library, id, episodes } = fixture(t, "Returning Series");
  await library.setEpisodeWatched(id, String(episodes[0]._id), true);
  const removed = await library.setWatchlist(id, false);
  assert.equal(removed.progress.watchedEpisodes, 1);
  assert.equal((await library.setSeriesWatched(id, true)).inWatchlist, false);
  await library.setSeriesWatched(id, false);
  assert.equal((await library.setSeriesWatched(id, true)).inWatchlist, false);
  assert.equal((await library.sync(id)).inWatchlist, false);
  assert.equal((await library.setWatchlist(id, true)).inWatchlist, true);
});
