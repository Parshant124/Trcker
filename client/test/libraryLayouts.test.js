import test from "node:test";
import assert from "node:assert/strict";
import {
  layoutsFor, readLayout, saveLayout, pageSizes, readPageSize, savePageSize,
} from "../src/utils/libraryLayouts.js";

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  };
}

test("page sizes persist by section independently of layout", () => {
  const store = memoryStorage();
  assert.deepEqual(pageSizes, [10, 15, 25, 40, 50]);
  assert.equal(readPageSize("watchlist", store), 15);
  savePageSize("watchlist", 50, store);
  savePageSize("watched", 10, store);
  saveLayout("watchlist", "list", store);
  assert.equal(readPageSize("watchlist", store), 50);
  assert.equal(readPageSize("watched", store), 10);
});

test("invalid or blocked page size preferences use the default safely", () => {
  const store = memoryStorage();
  store.setItem("trcker.pageSize.watched", "51");
  assert.equal(readPageSize("watched", store), 15);
  const fail = () => { throw new Error("blocked"); };
  assert.equal(readPageSize("watched", { getItem: fail }), 15);
  savePageSize("watched", 20, { setItem: fail });
});

test("both sections offer the six implemented layouts", () => {
  for (const view of ["watchlist", "watched"]) {
    assert.deepEqual(layoutsFor(view).map(({ label }) => label), [
      "Detailed Grid", "Wide Row", "Poster Grid", "Compact List", "Advanced Table", "Kanban Board",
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
  store.setItem("trcker.libraryLayout", "timeline");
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
