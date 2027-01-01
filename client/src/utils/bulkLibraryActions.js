import { hasWatched } from "./libraryStats.js";

export const bulkActions = {
  add: { label: "Add to Watchlist", applies: item => !item.inWatchlist },
  remove: { label: "Remove from Watchlist", applies: item => item.inWatchlist },
  watched: { label: "Mark movies watched", applies: item => item.mediaType === "movie" && !hasWatched(item) },
  unwatched: { label: "Mark movies unwatched", applies: item => item.mediaType === "movie" && hasWatched(item) },
  complete: { label: "Mark series watched", applies: item => item.mediaType === "tv" && item.progress?.pendingEpisodes > 0 },
  reset: { label: "Reset series progress", applies: item => item.mediaType === "tv" && hasWatched(item) },
};

export function targetsFor(items, action) {
  const unique = new Map(items.map(item => [item._id, item]));
  return [...unique.values()].filter(bulkActions[action].applies);
}

function update(library, item, action) {
  const id = item.externalId;
  switch (action) {
    case "add":
    case "remove":
      return item.mediaType === "tv"
        ? library.setSeriesWatchlist(id, action === "add")
        : library.setWatchlist(id, action === "add");
    case "watched":
    case "unwatched":
      return library.setWatched(id, action === "watched");
    case "complete":
    case "reset":
      return library.setSeriesWatched(id, action === "complete");
    default: throw new Error("Unsupported bulk action");
  }
}

// Use the existing context operations sequentially, including sync before series marking.
export async function runBulk(library, items, action, report) {
  const targets = targetsFor(items, action);
  const failures = [];
  const succeeded = [];
  for (const item of targets) {
    try {
      await update(library, item, action);
      succeeded.push(item._id);
    } catch (error) {
      failures.push({ item, message: error.message });
    }
    report(succeeded.length + failures.length);
  }
  return { succeeded, failures };
}
