import { createLibrary } from "./library.js";

import { createSeriesLibrary } from "./seriesLibrary.js";

import { buildStatsSnapshot } from "../../../shared/libraryStats.mjs";

export function createStats({ tmdb }) {
  const movies = createLibrary({ tmdb });
  const series = createSeriesLibrary({ tmdb });

  async function getSnapshot() {
    const [movieItems, seriesItems] = await Promise.all([
      movies.list("all"),
      series.list("all"),
    ]);

    return buildStatsSnapshot([...movieItems, ...seriesItems]);
  }

  return {
    async overview() {
      return getSnapshot();
    },

    async watchlist() {
      const snapshot = await getSnapshot();

      return snapshot.watchlist;
    },

    async watched() {
      const snapshot = await getSnapshot();

      return snapshot.watched;
    },
  };
}
