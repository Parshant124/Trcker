import { tableDefaults } from "./libraryColumns.js";

export const displayDefaults = {
  size: "Medium",
  density: "Standard",
  columns: "Auto",
  spacing: "Comfortable",
  ratio: "2:3",
  description: true,
  genres: true,
  rating: true,
  year: true,
  episodes: true,
  duration: true,
  lastWatched: true,
  status: true,
};

export const displayOptions = {
  size: ["Small", "Medium", "Large"],
  density: ["Dense", "Standard", "Airy"],
  columns: ["Auto", "2", "3", "4", "5", "6"],
  spacing: ["Compact", "Comfortable"],
  ratio: ["2:3", "3:4", "1:1"],
};

function key(view, layout) {
  return `trcker.display.${view}.${layout}`;
}

export function readDisplay(view, layout, storage) {
  const result = { ...(layout === "table" ? tableDefaults : displayDefaults) };
  try {
    const saved = JSON.parse((storage ?? window.localStorage).getItem(key(view, layout)));
    for (const field of Object.keys(result)) {
      const value = saved?.[field];
      const choices = displayOptions[field];
      if (choices ? choices.includes(value) : typeof value === "boolean") {
        result[field] = value;
      }
    }
  } catch {
    // Invalid JSON and blocked storage both fall back to the original layout.
  }
  return result;
}

export function saveDisplay(view, layout, settings, storage) {
  try {
    const store = storage ?? window.localStorage;
    if (settings) store.setItem(key(view, layout), JSON.stringify(settings));
    else store.removeItem(key(view, layout));
  } catch {
    // The page keeps its in-memory preferences.
  }
}

export function displayStyle(settings) {
  const sizes = { Small: 6, Medium: 5, Large: 4 };
  return {
    "--library-columns": settings.columns === "Auto" ? sizes[settings.size] : settings.columns,
    "--poster-ratio": settings.ratio.replace(":", " / "),
  };
}
