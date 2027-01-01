import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { mediaPresentation } from "../src/utils/mediaPresentation.js";

const series = {
  mediaType: "tv", externalId: 5, _id: "local", title: "Series",
  progress: { totalEpisodes: 2, watchedEpisodes: 1, pendingEpisodes: 1 },
};
const movie = { mediaType: "movie", externalId: 8, _id: "local", isWatched: true };

test("shared media actions", async (t) => {
  const vite = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false,
    server: { middlewareMode: true, hmr: false, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());
  const { createMediaActions } = await vite.ssrLoadModule("/src/hooks/useMediaActions.js");

  function setup(item, overrides = {}, options = {}) {
    const calls = [];
    const states = [];
    const record = (name) => (...args) => calls.push([name, ...args]);
    const library = {
      setSeriesWatched: record("series"), setWatched: record("movie"),
      setWatchlist: record("list"), setSeriesWatchlist: record("seriesList"),
      refresh: record("refresh"), syncMovie: record("sync"), deleteSeries: record("delete"),
      ...overrides,
    };
    const media = mediaPresentation(item, item._id ? item : null);
    const actions = createMediaActions(media, library, {
      confirm: () => true, confirmMark: (_, approve) => approve(), lock: { current: false },
      setState: ({ busy, error }) => states.push([busy, error]), ...options,
    });
    return { actions, calls, states };
  }

  await t.test("cancelled confirmations and unavailable actions never write", async () => {
    const cancel = { confirm: () => false, confirmMark: () => {} };
    const tv = setup(series, {}, cancel);
    await tv.actions.markAllWatched();
    await tv.actions.resetProgress();
    await tv.actions.remove();
    assert.deepEqual(tv.calls, []);
    const film = setup(movie, {}, cancel);
    await film.actions.toggleWatched();
    assert.deepEqual(film.calls, []);
    const empty = setup({ ...series, progress: { totalEpisodes: 0 } }, {}, { discovery: true });
    await empty.actions.toggleWatched();
    await empty.actions.markAllWatched();
    await empty.actions.resetProgress();
    assert.deepEqual(empty.calls, []);
    for (const overrides of [{ loading: true }, { error: "offline" }]) {
      const blocked = setup(movie, overrides);
      await blocked.actions.toggleWatchlist();
      assert.deepEqual(blocked.calls, []);
    }
  });

  await t.test("series and discovery marking wait for overlay approval", async () => {
    for (const discovery of [true, false]) {
      let approve;
      const { actions, calls } = setup(series, {}, {
        discovery,
        confirm: () => assert.fail("Unexpected browser confirmation"),
        confirmMark(details, callback) {
          assert.equal(details.series.title, series.title);
          assert.equal(details.progress, series.progress);
          approve = callback;
        },
      });
      if (discovery) actions.toggleWatched();
      else actions.markAllWatched();
      assert.deepEqual(calls, []);
      await approve();
      assert.deepEqual(calls[0], ["series", 5, true]);
    }
  });

  await t.test("explicit writes, local deletion ID and duplicate protection", async () => {
    const { actions, calls, states } = setup(series);
    await Promise.all([actions.markAllWatched(), actions.markAllWatched()]);
    assert.deepEqual(states, [[true, null], [false, null]]);
    await actions.resetProgress();
    await actions.toggleWatchlist();
    await actions.remove();
    assert.deepEqual(calls, [
      ["series", 5, true], ["series", 5, false], ["seriesList", 5, true], ["delete", "local"],
    ]);
  });

  await t.test("discovery reconciles successful writes and partial failures", async () => {
    const fresh = setup({ mediaType: "movie", externalId: 8 }, {}, { discovery: true });
    await fresh.actions.toggleWatched();
    assert.deepEqual(fresh.calls, [["movie", 8, true], ["refresh"]]);
    const failed = setup(series, {
      setSeriesWatched: async () => { throw new Error("sync failed"); },
    }, { discovery: true });
    await failed.actions.toggleWatched();
    assert.deepEqual(failed.calls, [["refresh"]]);
    assert.deepEqual(failed.states.at(-1), [false, "sync failed"]);
  });
});
