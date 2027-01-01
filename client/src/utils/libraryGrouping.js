import { getLastWatchedAt, getProgressStatus } from "./libraryStats.js";

export const groupingOptions = {
  none: "No grouping", status: "Tracking status", type: "Media type",
  genre: "Genre", year: "Release year", added: "Date added", watched: "Last watched",
};

export function readGrouping(view) {
  try {
    const key = localStorage.getItem("trcker.group." + view);
    if (Object.hasOwn(groupingOptions, key)) return key;
  } catch {
    // Use the default when storage is blocked.
  }
  return "none";
}

export function saveGrouping(view, key) {
  try {
    localStorage.setItem("trcker.group." + view, key);
  } catch {
    // The current page still retains the choice.
  }
}

const statusOrder = ["Not Released", "Not Started", "In Progress", "Caught Up", "Completed", "Unknown"];
const periods = ["Today", "Yesterday", "This week", "This month", "Earlier", "Never watched"];

function dateOf(value) {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function period(value, now) {
  const date = dateOf(value);
  if (!date) return periods[5];
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const day = offset => new Date(start.getFullYear(), start.getMonth(), start.getDate() - offset);
  if (date >= start) return periods[0];
  if (date >= day(1)) return periods[1];
  if (date >= day((start.getDay() + 6) % 7)) return periods[2];
  if (date >= new Date(start.getFullYear(), start.getMonth(), 1)) return periods[3];
  return periods[4];
}

function labels(item, mode, now) {
  switch (mode) {
    case "type": return [item.mediaType === "movie" ? "Movies" : "Series"];
    case "status": return [getProgressStatus(item)];
    case "genre": {
      const genres = new Set(item.genres?.filter(Boolean));
      return genres.size ? genres : ["Unknown genre"];
    }
    case "year": return [item.releaseDate?.slice(0, 4) || "Unknown year"];
    case "watched": return [period(getLastWatchedAt(item), now)];
    case "added": {
      const date = dateOf(item.addedAt);
      return [date ? date.getFullYear() + "-" + String(date.getMonth() + 1).padStart(2, "0") : "Unknown date"];
    }
    default: return ["All"];
  }
}

export function groupLibrary(sorted, mode, now = new Date()) {
  const groups = new Map();
  for (const item of sorted) {
    for (const key of labels(item, mode, now)) {
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(item);
    }
  }
  const order = mode === "status" ? statusOrder : mode === "watched" ? periods : null;
  return [...groups.keys()].sort((a, b) => {
    if (order) return order.indexOf(a) - order.indexOf(b);
    if (mode === "year" || mode === "added") {
      if (a.startsWith("Unknown")) return 1;
      if (b.startsWith("Unknown")) return -1;
      return b.localeCompare(a);
    }
    return a.localeCompare(b);
  }).map(key => ({
    key,
    label: mode === "added" && !key.startsWith("Unknown")
      ? new Date(key + "-01T12:00:00").toLocaleDateString(undefined, { month: "long", year: "numeric" })
      : key,
    items: groups.get(key),
  }));
}

// Keep group totals intact while limiting rendered entries per page.
export function pageGroups(groups, start, size) {
  let offset = 0;
  const page = [];
  for (const group of groups) {
    const from = Math.max(0, start - offset);
    const to = start + size - offset;
    if (to <= 0) break;
    if (from < group.items.length) {
      page.push({ ...group, continued: from > 0, visible: group.items.slice(from, to) });
    }
    offset += group.items.length;
  }
  return page;
}

export function boardColumns(items) {
  const columns = new Map(["Pending", "In Progress", "Caught Up", "Completed"].map(key => [key, []]));
  for (const item of items) {
    const status = getProgressStatus(item);
    const key = status === "Not Started" || status === "Not Released" ? "Pending" : status;
    if (!columns.has(key)) columns.set(key, []);
    columns.get(key).push(item);
  }
  return columns;
}
