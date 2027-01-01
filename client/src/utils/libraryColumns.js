export const columns = {
  poster: "Poster",
  title: "Title",
  type: "Type",
  year: "Year",
  rating: "Rating",
  genres: "Genres",
  membership: "Watchlist",
  watched: "Watched",
  status: "Status",
  viewed: "Episodes watched",
  episodes: "Released episodes",
  completion: "Progress",
  total: "Total duration",
  duration: "Watched duration",
  remaining: "Remaining",
  lastWatched: "Last watched",
  actions: "Actions",
};

export const tableDefaults = Object.fromEntries(
  Object.keys(columns).map(key => [
    key, !["genres", "membership", "watched", "viewed", "episodes", "total", "remaining"].includes(key),
  ]),
);

export function visibleColumns(settings) {
  return Object.keys(columns).filter(key => key === "title" || settings[key]);
}
