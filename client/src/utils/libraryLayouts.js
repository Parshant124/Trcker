const legacyKey = "trcker.libraryLayout";
const bothViews = ["watchlist", "watched"];

// Register only implemented layouts. Keep the original IDs for saved preferences and CSS.
const layouts = [
  {
    id: "cards",
    label: "Detailed Grid",
    views: bothViews,
    path: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  },
  {
    id: "list",
    label: "Wide Row",
    views: bothViews,
    path: "M3 4h18v6H3z M3 14h18v6H3z M8 4v6 M8 14v6",
  },
  {
    id: "posters",
    label: "Poster Grid",
    views: bothViews,
    path: "M3 4h7v16H3z M14 4h7v16h-7z M3 16h7 M14 16h7",
  },
];

export function layoutsFor(view) {
  return layouts.filter((layout) => layout.views.includes(view));
}

function supported(view, id) {
  return layoutsFor(view).some((layout) => layout.id === id);
}

export function readLayout(view, storage) {
  try {
    const store = storage ?? window.localStorage;
    const id = store.getItem(`${legacyKey}.${view}`) ?? store.getItem(legacyKey);
    if (supported(view, id)) return id;
  } catch {
    // Access to local storage can be blocked by browser settings.
  }
  return "cards";
}

export function saveLayout(view, id, storage) {
  if (!supported(view, id)) return;
  try {
    (storage ?? window.localStorage).setItem(`${legacyKey}.${view}`, id);
  } catch {
    // React state still holds the selection for this page.
  }
}
