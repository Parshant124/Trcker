import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import "./style.css";
import { Discovery, Search, SearchResults } from "./components/Discovery.jsx";
import { LibraryProvider } from "./context/LibraryContext.jsx";
import { MovieDetails } from "./pages/MovieDetails.jsx";
import { LibraryPage } from "./pages/LibraryPage.jsx";
import { SeriesDetails } from "./pages/SeriesDetails.jsx";

function Home() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/v1/health", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error("API unavailable");
        return r.json();
      })
      .then((r) => setHealth(r.data))
      .catch((e) => {
        if (e.name !== "AbortError") setError(true);
      });
    return () => controller.abort();
  }, []);
  return (
    <>
      <p className="eyebrow">YOUR PERSONAL CINEMA</p>
      <h1>Find your next great watch.</h1>
      <p className="muted">
        Discover movies, track series and keep your watchlist organized.
      </p>
      <section className="panel">
        <h2>System status</h2>
        <p>API: {error ? "Unavailable" : (health?.server ?? "Connecting…")}</p>
        <p>Database: {health?.database ?? "Not checked"}</p>
      </section>
      <Discovery />
    </>
  );
}
function Placeholder({ title }) {
  return (
    <>
      <h1>{title}</h1>
      <section className="panel">
        <p className="muted">
          Personal library integration is not implemented yet.
        </p>
      </section>
    </>
  );
}
function App() {
  return (
    <>
      <header>
        <div className="nav">
          <NavLink to="/" className="brand">
            TR<span>CKER</span>
          </NavLink>
          <nav>
            {[
              ["/", "Home"],
              ["/watchlist", "Watchlist"],
              ["/watched", "Watched"],
            ].map(([to, label]) => (
              <NavLink key={to} to={to} end>
                {label}
              </NavLink>
            ))}
          </nav>
        </div>
      </header>
      <main>
        <Search />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/search" element={<SearchResults />} />
          <Route
            path="/watchlist"
            element={<LibraryPage key="watchlist" view="watchlist" />}
          />
          <Route
            path="/watched"
            element={<LibraryPage key="watched" view="watched" />}
          />
          <Route path="/movie/:externalId" element={<MovieDetails />} />
          <Route path="/tv/:externalId" element={<SeriesDetails />} />
          <Route path="*" element={<Placeholder title="Page not found" />} />
        </Routes>
        <footer>
          This product uses the TMDB API but is not endorsed or certified by
          TMDB. <a href="https://www.themoviedb.org/">TMDB</a>
        </footer>
      </main>
    </>
  );
}

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <LibraryProvider>
      <App />
    </LibraryProvider>
  </BrowserRouter>,
);