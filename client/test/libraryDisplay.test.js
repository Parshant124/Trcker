import test from "node:test";
import assert from "node:assert/strict";
import {
  displayDefaults, displayStyle, readDisplay, saveDisplay,
} from "../src/utils/libraryDisplay.js";

test("settings and resets are scoped to one view and layout", () => {
  const values = new Map();
  const store = {
    getItem: key => values.get(key),
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  };
  const settings = { ...displayDefaults, rating: false, columns: "4" };
  saveDisplay("watchlist", "cards", settings, store);
  assert.deepEqual(readDisplay("watchlist", "cards", store), settings);
  assert.deepEqual(readDisplay("watched", "cards", store), displayDefaults);
  assert.deepEqual(readDisplay("watchlist", "list", store), displayDefaults);
  saveDisplay("watchlist", "cards", null, store);
  assert.deepEqual(readDisplay("watchlist", "cards", store), displayDefaults);
});

test("invalid stored options cannot inject layout styles", () => {
  const store = { getItem: () => JSON.stringify({ columns: "99", ratio: "x", year: 0, status: false }) };
  assert.deepEqual(readDisplay("watched", "cards", store), { ...displayDefaults, status: false });
  store.getItem = () => "invalid";
  assert.deepEqual(readDisplay("watched", "cards", store), displayDefaults);
});

test("storage failures are safe", () => {
  const fail = () => { throw Error("disabled"); };
  const store = { getItem: fail, setItem: fail, removeItem: fail };
  assert.deepEqual(readDisplay("watched", "list", store), displayDefaults);
  saveDisplay("watched", "list", displayDefaults, store);
  saveDisplay("watched", "list", null, store);
});

test("automatic sizes, column override and ratio", () => {
  for (const [size, count] of [["Small", 6], ["Medium", 5], ["Large", 4]]) {
    const style = displayStyle({ ...displayDefaults, size });
    assert.equal(style["--library-columns"], count);
  }
  const custom = displayStyle({ ...displayDefaults, columns: "3", ratio: "3:4" });
  assert.equal(custom["--library-columns"], "3");
  assert.equal(custom["--poster-ratio"], "3 / 4");
});
