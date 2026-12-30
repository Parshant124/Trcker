import React, { useEffect, useState } from "react";
export async function getData(path, signal) {
  const res = await fetch("/api/v1/discover/" + path, { signal });
  const body = await res.json();
  if (!res.ok) throw Error(body.error?.message || "Request failed");
  return body;
}
function MediaCard({ item }) {
  const [broken, setBroken] = useState(false);
  return (
    <article className="media-card">
      <div className="poster">
        {item.posterPath && !broken ? (
          <img
            loading="lazy"
            src={"https://image.tmdb.org/t/p/w342" + item.posterPath}
            alt={`${item.title} poster`}
            onError={() => setBroken(true)}
          />
        ) : (
          <span>Poster unavailable</span>
        )}
      </div>
      <div className="media-info">
        <span className="tag">
          {item.mediaType === "movie" ? "Movie" : "Series"}
        </span>
        <h3>{item.title}</h3>
        <p className="muted">
          {item.releaseDate?.slice(0, 4) || "Unknown year"} ·{" "}
          {item.rating == null ? "Not rated" : `★ ${item.rating.toFixed(1)}`}
        </p>
        <p className="genres">
          {item.genres.join(" · ") || "Genre unavailable"}
        </p>
        <p className="overview">
          {item.overview || "No description available."}
        </p>
      </div>
    </article>
  );
}
function Results({ state, retry }) {
  if (state.loading)
    return (
      <p role="status" className="muted">
        Loading content…
      </p>
    );
  if (state.error)
    return (
      <div role="alert" className="notice">
        {state.error} <button onClick={retry}>Retry</button>
      </div>
    );
  if (!state.items.length)
    return <p className="muted">No movies or series found on this page.</p>;
  return (
    <div className="media-grid">
      {state.items.map((item) => (
        <MediaCard key={`${item.mediaType}-${item.externalId}`} item={item} />
      ))}
    </div>
  );
}
function useDiscovery(path) {
  const [state, setState] = useState({ loading: true, items: [] });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    setState({ loading: true, items: [] });
    getData(path, controller.signal)
      .then((body) => {
        if (!controller.signal.aborted)
          setState({ items: body.data, meta: body.meta, loading: false });
      })
      .catch((e) => {
        if (!controller.signal.aborted)
          setState({ items: [], error: e.message, loading: false });
      });
    return () => controller.abort();
  }, [path, attempt]);
  return [state, () => setAttempt((n) => n + 1)];
}
function Trending({ type, title }) {
  const [state, retry] = useDiscovery("trending/" + type);
  return (
    <section className="discovery-section">
      <h2>{title}</h2>
      <Results state={state} retry={retry} />
    </section>
  );
}
export function Search() {
  const [input, setInput] = useState("");
  const [type, setType] = useState("all");
  const [search, setSearch] = useState({ q: "", page: 1, type: "all" });
  useEffect(() => {
    const timer = setTimeout(
      () => setSearch({ q: input.trim(), page: 1, type }),
      350,
    );
    return () => clearTimeout(timer);
  }, [input, type]);
  const path = search.q
    ? "search?" +
      new URLSearchParams({ q: search.q, type: search.type, page: search.page })
    : null;
  const [state, retry] = useDiscovery(path);
  const pending = input.trim() !== search.q || type !== search.type;
  return (
    <section className="search-section">
      <div className="search-controls">
        <input
          aria-label="Search movies and series"
          placeholder="Search movies and series…"
          maxLength={200}
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <select
          aria-label="Content type"
          value={type}
          onChange={(e) => setType(e.target.value)}
        >
          <option value="all">All content</option>
          <option value="movie">Movies</option>
          <option value="tv">Series</option>
        </select>
      </div>
      {input.trim() && (
        <div className="discovery-section">
          <h2>Search results</h2>
          {pending ? (
            <p role="status">Searching…</p>
          ) : (
            <>
              <Results state={state} retry={retry} />
              {!state.loading && !state.error && state.meta?.totalPages > 0 && (
                <div className="pagination">
                  <button
                    disabled={search.page <= 1}
                    onClick={() =>
                      setSearch((s) => ({ ...s, page: s.page - 1 }))
                    }
                  >
                    Previous
                  </button>
                  <span>
                    Page {search.page} of {state.meta.totalPages}
                  </span>
                  <button
                    disabled={search.page >= state.meta.totalPages}
                    onClick={() =>
                      setSearch((s) => ({ ...s, page: s.page + 1 }))
                    }
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </section>
  );
}
export function Discovery() {
  return (
    <>
      <Trending type="movies" title="Trending movies this week" />
      <Trending type="series" title="Trending series this week" />
    </>
  );
}
