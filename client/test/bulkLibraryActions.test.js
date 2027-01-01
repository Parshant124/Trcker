import test from "node:test";
import assert from "node:assert/strict";
import { runBulk, targetsFor } from "../src/utils/bulkLibraryActions.js";

const movie = { _id: "a", externalId: 7, mediaType: "movie", inWatchlist: true };
const series = { _id: "b", externalId: 7, mediaType: "tv", progress: { pendingEpisodes: 1, watchedEpisodes: 2 } };
const selection = [movie, series, { ...movie }];

test("mixed selection deduplicates by library ID and separates every action", () => {
  assert.deepEqual(targetsFor(selection, "add"), [series]);
  assert.deepEqual(targetsFor(selection, "remove"), [movie]);
  assert.deepEqual(targetsFor(selection, "watched"), [movie]);
  assert.deepEqual(targetsFor(selection, "unwatched"), []);
  assert.deepEqual(targetsFor(selection, "complete"), [series]);
  assert.deepEqual(targetsFor(selection, "reset"), [series]);
});

test("series progress only changes on explicit series operations", async () => {
  const calls = [];
  const library = {
    setSeriesWatchlist: (...args) => calls.push(["list", ...args]),
    setWatched: (...args) => calls.push(["movie", ...args]),
    setSeriesWatched: (...args) => calls.push(["series", ...args]),
  };
  for (const action of ["add", "watched", "complete", "reset"]) {
    await runBulk(library, selection, action, () => {});
  }
  assert.deepEqual(calls, [["list", 7, true], ["movie", 7, true], ["series", 7, true], ["series", 7, false]]);
});

test("reports individual failures, continues updates and counts each title once", async () => {
  const progress = [];
  const library = {
    async setWatchlist() { throw new Error("offline"); },
    async setSeriesWatchlist() {},
  };
  const result = await runBulk(library, [movie, { ...series, inWatchlist: true }, movie],
    "remove", count => progress.push(count));
  assert.deepEqual(progress, [1, 2]);
  assert.deepEqual(result, { succeeded: ["b"], failures: [{ item: movie, message: "offline" }] });
});
