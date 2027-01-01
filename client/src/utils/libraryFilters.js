import {
  getItemDuration, getLastWatchedAt, getProgressStatus, hasPending, hasWatched,
} from "./libraryStats.js";

function localDate(item) {
  const value = getLastWatchedAt(item);
  if (!value) return null;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return null;
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map(part => String(part).padStart(2, "0")).join("-");
}

function remainingMinutes(item) {
  const duration = getItemDuration(item, "pending");
  return duration && !duration.unknownCount ? duration.minutes : null;
}

export const ranges = {
  year: { label: "Release year", min: 1, max: 9999, value: item => Number(item.releaseDate?.slice(0, 4)) || null },
  rating: { label: "TMDB rating", max: 10, step: 0.1, value: item => item.rating },
  completion: {
    label: "Episode completion (%)", max: 100,
    value: item => item.progress?.totalEpisodes ? item.progress.percentage : null,
  },
  remaining: { label: "Remaining (min)", value: remainingMinutes },
  date: { label: "Last watched", type: "date", value: localDate },
};

export function activeFilters(filters) {
  return Object.entries(filters).filter(([, value]) => value.trim() !== "");
}

export function filterLibrary(items, filters) {
  const query = filters.query?.trim().toLowerCase();
  const activeRanges = Object.entries(ranges).filter(([key]) =>
    filters[key + "Min"] || filters[key + "Max"],
  );
  return items.filter(item => {
    if (query && !item.title.toLowerCase().includes(query)) return false;
    if (filters.type && filters.type !== item.mediaType) return false;
    if (filters.genre && !item.genres?.includes(filters.genre)) return false;
    if (filters.status && filters.status !== getProgressStatus(item)) return false;
    if (filters.membership && item.inWatchlist !== (filters.membership === "yes")) return false;
    if (filters.history && hasWatched(item) !== (filters.history === "yes")) return false;
    if (filters.pending && hasPending(item) !== (filters.pending === "yes")) return false;

    return activeRanges.every(([key, range]) => {
      const value = range.value(item);
      const min = filters[key + "Min"];
      const max = filters[key + "Max"];
      return value != null && (!min || value >= min) && (!max || value <= max);
    });
  });
}
