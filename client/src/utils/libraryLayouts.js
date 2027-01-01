const legacyKey = "trcker.libraryLayout";
const bothViews = ["watchlist", "watched"];

export const pageSizes = [10, 15, 25, 40, 50];

export function readPageSize(view, storage) {
  try {
    const store = storage ?? window.localStorage;
    const size = Number(store.getItem(`trcker.pageSize.${view}`));
    if (pageSizes.includes(size)) return size;
  } catch {
    // Storage may be blocked.
  }
  return 15;
}

export function savePageSize(view, size, storage) {
  if (!pageSizes.includes(size)) return;
  try {
    (storage ?? window.localStorage).setItem(`trcker.pageSize.${view}`, String(size));
  } catch {
    // The current page still uses the selected size.
  }
}

// Register only implemented layouts. Keep the original IDs for saved preferences and CSS.
const layouts = [
  {
    id: "cards",
    label: "Detailed Grid",
    views: bothViews,
    path: "M3 4h7v16H3z M14 4h7v16h-7z M3 16h7 M14 16h7",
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
    path: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  },
  {
    id: "compact",
    label: "Compact List",
    views: bothViews,
    path: "M3 5h1m4 0h13 M3 12h1m4 0h13 M3 19h1m4 0h13",
  },
  {
    id: "table",
    label: "Advanced Table",
    views: bothViews,
    path: "M3 4h18v16H3z M3 9h18 M3 14h18 M10 9v11",
  },
  {
    id: "kanban",
    label: "Kanban Board",
    views: bothViews,
    path: "M3 4h4v11H3z M10 4h4v16h-4z M17 4h4v7h-4z",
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
