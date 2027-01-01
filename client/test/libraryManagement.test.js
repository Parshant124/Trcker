import test from "node:test";
import assert from "node:assert/strict";
import { filterLibrary, activeFilters } from "../src/utils/libraryFilters.js";
import { sortLibrary, sortFields } from "../src/utils/librarySorting.js";
import { visibleColumns, columns } from "../src/utils/libraryColumns.js";
import { readDisplay, saveDisplay } from "../src/utils/libraryDisplay.js";

const film = {
  mediaType: "movie", _id: "a", title: "Alpha", genres: ["Drama"],
  releaseDate: "2020-05-01", rating: 0, runtimeMinutes: 115, inWatchlist: true,
};
const tv = {
  mediaType: "tv", _id: "b", title: "Beta", genres: ["Drama", "Comedy"],
  releaseDate: "2023-12-31", rating: 8.5, inWatchlist: false,
  progress: {
    totalEpisodes: 4, watchedEpisodes: 1, pendingEpisodes: 3,
    percentage: 25, status: "In Progress",
    pendingDuration: { minutes: 120, isEstimated: true },
    lastWatchedAt: new Date(2026, 9, 5, 23, 30).toISOString(),
  },
};
const missing = { _id: "c", title: "Missing", mediaType: "movie", inWatchlist: true };
const items = [film, tv, missing];

test("combined filters include exact boundaries, local calendar dates and estimates", () => {
  const filters = {
    query: " beTA ", type: "tv", genre: "Drama", status: "In Progress",
    membership: "no", history: "yes", pending: "yes",
    yearMin: "2023", yearMax: "2023", ratingMin: "8.5", ratingMax: "8.5",
    completionMin: "25", completionMax: "25", remainingMax: "120",
    dateMin: "2026-10-05", dateMax: "2026-10-05",
  };
  assert.deepEqual(filterLibrary(items, filters), [tv]);
  for (const change of [
    { membership: "yes" }, { history: "no" }, { pending: "no" },
    { remainingMin: "121" }, { completionMin: "26" }, { dateMax: "2026-10-04" },
  ]) assert.deepEqual(filterLibrary(items, { ...filters, ...change }), []);
  assert.deepEqual(activeFilters({ query: " ", ratingMax: "0" }), [["ratingMax", "0"]]);
});

test("missing data is distinct from zero and incomplete durations are excluded", () => {
  assert.deepEqual(filterLibrary(items, { ratingMax: "0" }), [film]);
  assert.deepEqual(filterLibrary(items, { completionMin: "0" }), [tv]);
  assert.deepEqual(filterLibrary(items, { yearMax: "2021" }), [film]);
  const partial = { ...tv, progress: { pendingDuration: { minutes: 20, unknownCount: 1 } } };
  assert.deepEqual(filterLibrary([...items, partial], { remainingMin: "0" }), [film, tv]);
  assert.deepEqual(filterLibrary(items, {}), items);
});

test("both directions keep missing values last and preserve input order", () => {
  assert.deepEqual(sortLibrary(items, "rating"), [film, tv, missing]);
  assert.deepEqual(sortLibrary(items, "-rating"), [tv, film, missing]);
  assert.deepEqual(sortLibrary(items, "-remaining"), [tv, film, missing]);
  assert.deepEqual(sortLibrary(items, "-episodes"), [tv, film, missing]);
  assert.deepEqual(sortLibrary(items, "-title"), [missing, tv, film]);
  assert.deepEqual(items, [film, tv, missing]);
  for (const key of Object.keys(columns)) {
    if (!["poster", "actions"].includes(key)) assert.ok(sortFields.includes(key));
  }
});

test("table preferences persist independently and title navigation stays available", () => {
  const map = new Map();
  const storage = {
    getItem: key => map.get(key), setItem: (key, value) => map.set(key, value),
    removeItem: key => map.delete(key),
  };
  saveDisplay("watched", "table", { rating: false, title: false, remaining: true }, storage);
  const keys = visibleColumns(readDisplay("watched", "table", storage));
  assert.ok(keys.includes("title") && keys.includes("remaining") && !keys.includes("rating"));
  assert.equal(readDisplay("watchlist", "table", storage).rating, true);
  saveDisplay("watched", "table", null, storage);
  assert.equal(readDisplay("watched", "table", storage).rating, true);
});
