import test from "node:test";
import assert from "node:assert/strict";
import { layoutsFor, readLayout, saveLayout } from "../src/utils/libraryLayouts.js";

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

test("both sections offer only the three implemented layouts", () => {
  for (const view of ["watchlist", "watched"]) {
    assert.deepEqual(layoutsFor(view).map(({ label }) => label), [
      "Detailed Grid", "Wide Row", "Poster Grid",
    ]);
    assert.equal(readLayout(view, memoryStorage()), "cards");
  }
});

test("legacy preference initializes each section until it has its own choice", () => {
  const store = memoryStorage();
  store.setItem("trcker.libraryLayout", "list");
  assert.equal(readLayout("watchlist", store), "list");
  saveLayout("watchlist", "posters", store);
  assert.equal(readLayout("watched", store), "list");
  saveLayout("watched", "cards", store);
  assert.equal(readLayout("watchlist", store), "posters");
  assert.equal(readLayout("watched", store), "cards");
  assert.equal(store.getItem("trcker.libraryLayout"), "list");
});

test("unavailable layouts are ignored and invalid selections fall back safely", () => {
  const store = memoryStorage();
  store.setItem("trcker.libraryLayout", "table");
  assert.equal(readLayout("watched", store), "cards");
  saveLayout("watched", "list", store);
  saveLayout("watched", "timeline", store);
  assert.equal(readLayout("watched", store), "list");
  store.setItem("trcker.libraryLayout.watched", "unsupported");
  assert.equal(readLayout("watched", store), "cards");
});

test("storage access failures do not prevent rendering or switching", () => {
  const blocked = () => { throw new Error("Storage disabled"); };
  const store = { getItem: blocked, setItem: blocked };
  assert.equal(readLayout("watchlist", store), "cards");
  assert.doesNotThrow(() => saveLayout("watched", "list", store));
});
