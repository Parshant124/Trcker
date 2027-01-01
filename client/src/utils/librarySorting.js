import { columns } from "./libraryColumns.js";
import {
  getCompletion, getItemDuration, getLastWatchedAt, getProgressStatus, hasWatched,
} from "./libraryStats.js";

function timestamp(date) {
  const value = Date.parse(date);
  return Number.isFinite(value) ? value : null;
}

function minutes(item, mode) {
  const duration = getItemDuration(item, mode);
  if (!duration || (duration.unknownCount && !duration.minutes)) return null;
  return duration.minutes;
}

const values = {
  added: item => timestamp(item.addedAt),
  lastWatched: item => timestamp(getLastWatchedAt(item)),
  title: item => item.title,
  rating: item => item.rating,
  year: item => timestamp(item.releaseDate),
  completion: getCompletion,
  total: item => minutes(item, "total"),
  duration: item => minutes(item, "watched"),
  remaining: item => minutes(item, "pending"),
  episodes: item => item.progress?.totalEpisodes,
  viewed: item => item.progress?.watchedEpisodes,
  type: item => item.mediaType,
  status: getProgressStatus,
  membership: item => Number(item.inWatchlist),
  watched: item => Number(hasWatched(item)),
  genres: item => item.genres?.join(", ") || null,
};

export const sortFields = Object.keys(values);
export const sortLabels = { ...columns, added: "Date added", year: "Release date" };

export function sortLibrary(items, sort) {
  const descending = sort.startsWith("-");
  const value = values[descending ? sort.slice(1) : sort];
  const rows = items.map(item => ({ item, key: value(item) }));
  rows.sort(({ item: a, key: x }, { item: b, key: y }) => {
    if (x == null && y != null) return 1;
    if (y == null && x != null) return -1;
    const order = x == null ? 0 : typeof x === "string" ? x.localeCompare(y) : x - y;
    return (descending ? -order : order) ||
      a.title.localeCompare(b.title) || String(a._id).localeCompare(String(b._id));
  });
  return rows.map(row => row.item);
}
