import test from "node:test";
import assert from "node:assert/strict";
import { boardColumns, groupLibrary, pageGroups } from "../src/utils/libraryGrouping.js";

const movie = { mediaType: "movie", genres: ["Drama", "Action", "Drama"], releaseDate: "2025-08-02" };
const series = { mediaType: "tv", genres: ["Drama"], progress: { status: "In Progress" } };

test("genre grouping retains sorted order and paginates occurrences without duplicating group totals", () => {
  const groups = groupLibrary([series, movie], "genre");
  assert.deepEqual(groups.map(group => group.items), [[movie], [series, movie]]);
  assert.deepEqual(pageGroups(groups, 0, 2).flatMap(group => group.visible), [movie, series]);
  const [last] = pageGroups(groups, 2, 2);
  assert.equal(last.continued, true);
  assert.equal(last.items.length, 2);
  assert.deepEqual(last.visible, [movie]);
});

test("type, year and added month retain titles with missing metadata", () => {
  const items = [series, { ...movie, addedAt: new Date(2026, 0, 3) }];
  const keys = mode => groupLibrary(items, mode).map(group => group.key);
  assert.deepEqual(keys("type"), ["Movies", "Series"]);
  assert.deepEqual(keys("year"), ["2025", "Unknown year"]);
  assert.deepEqual(keys("added"), ["2026-01", "Unknown date"]);
});

test("last watched uses local calendar boundaries and series progress", () => {
  const items = [movie, { ...series, progress: { lastWatchedAt: new Date(2026, 0, 14, 23) } },
    ...[15, 12, 5].map(day => ({ ...movie, watchedAt: new Date(2026, 0, day) }))];
  assert.deepEqual(groupLibrary(items, "watched", new Date(2026, 0, 15)).map(group => group.key),
    ["Today", "Yesterday", "This week", "This month", "Never watched"]);
});

test("board groups pending titles without changing underlying status", () => {
  const items = [movie, series, { ...series, progress: { status: "Not Released" } },
    { ...series, progress: { status: "Caught Up" } }, { ...movie, isWatched: true }];
  const board = boardColumns(items);
  assert.deepEqual([...board.keys()], ["Pending", "In Progress", "Caught Up", "Completed"]);
  assert.deepEqual(board.get("Pending"), [movie, items[2]]);
  assert.deepEqual(groupLibrary(items, "status").map(group => group.key),
    ["Not Released", "Not Started", "In Progress", "Caught Up", "Completed"]);
});
