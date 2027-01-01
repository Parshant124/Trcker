import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, NavLink, Route, Routes } from "react-router-dom";
import "./style.css";
import { Discovery, Search, SearchResults } from "./components/Discovery.jsx";
import { LibraryProvider } from "./context/LibraryContext.jsx";
import { useSelectionDraft } from "./hooks/useBulkSelection.js";
import { MovieDetails } from "./pages/MovieDetails.jsx";
import { LibraryPage } from "./pages/LibraryPage.jsx";
import { SeriesDetails } from "./pages/SeriesDetails.jsx";
import {
  RouteNavigation,
  RouteErrorBoundary,
  NotFound,
} from "./components/AppNavigation.jsx";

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
      <details className="system-status">
        <summary>
          <span
            className={`connection-dot ${
              error
                ? "connection-error"
                : health?.server && health?.database === "connected"
                  ? "connection-online"
                  : "connection-pending"
            }`}
            aria-hidden="true"
          />

          {error
            ? "API unavailable"
            : health?.database === "connected"
              ? "Database connected"
              : "System status"}
        </summary>

        <div className="system-status-details">
          <p>
            API: {error ? "Unavailable" : (health?.server ?? "Connecting…")}
          </p>

          <p>Database: {health?.database ?? "Not checked"}</p>
        </div>
      </details>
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
  const draft = useSelectionDraft();
  return (
    <>
      <RouteNavigation />

      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      <header className="app-header">
        <div className="nav">
          <NavLink to="/" className="brand" aria-label="Trcker home">
            TR<span>CKER</span>
          </NavLink>

          <nav aria-label="Main navigation">
            <NavLink to="/" end>
              Home
            </NavLink>

            <NavLink to="/watchlist" end>
              Watchlist
            </NavLink>

            <NavLink to="/watched" end>
              Watched
            </NavLink>
          </nav>
        </div>
      </header>

      <main id="main-content" tabIndex={-1} className="app-main">
        <Search />

        <RouteErrorBoundary>
          <Routes>
            <Route path="/" element={<Home />} />

            <Route path="/search" element={<SearchResults />} />

            <Route
              path="/watchlist"
              element={<LibraryPage key="watchlist" view="watchlist" draft={draft} />}
            />

            <Route
              path="/watched"
              element={<LibraryPage key="watched" view="watched" draft={draft} />}
            />

            <Route path="/movie/:externalId" element={<MovieDetails />} />

            <Route path="/tv/:externalId" element={<SeriesDetails />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </RouteErrorBoundary>

        <footer className="app-footer">
          This product uses the TMDB API but is not endorsed or certified by
          TMDB.{" "}
          <a
            href="https://www.themoviedb.org/"
            target="_blank"
            rel="noreferrer"
          >
            TMDB
          </a>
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
