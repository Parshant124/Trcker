import React, { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api, formatDuration, imageUrl } from "../services/api.js";
import { MovieActions } from "../components/MovieActions.jsx";
import { useLibrary } from "../context/LibraryContext.jsx";
import { LoadingState, ErrorState } from "../components/UIState.jsx";
import { DetailBackLink } from "../components/AppNavigation.jsx";

export function MovieDetails() {
  const { externalId } = useParams();

  const [state, setState] = useState({
    loading: true,
  });

  const [attempt, setAttempt] = useState(0);
  const [showTrailer, setShowTrailer] = useState(false);

  const { findMovie, syncIfStale } = useLibrary();
  const [syncWarning, setSyncWarning] = useState(null);
  const saved = findMovie(externalId);

  useEffect(() => {
    const controller = new AbortController();

    setSyncWarning(null);

    async function loadDetails() {
      if (saved?._id) {
        try {
          await syncIfStale(saved._id, controller.signal);
        } catch (error) {
          if (!controller.signal.aborted) {
            setSyncWarning(
              "Automatic synchronization failed: " + error.message,
            );
          }
        }
      }

      controller.signal.throwIfAborted();

      return api(`/discover/movie/${externalId}`, {
        signal: controller.signal,
      });
    }

    setState({ loading: true });
    setShowTrailer(false);
    window.scrollTo(0, 0);

    loadDetails()
      .then((movie) => {
        if (!controller.signal.aborted) {
          setState({
            loading: false,
            movie,
          });
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setState({
            loading: false,
            error: err.message,
          });
        }
      });

    return () => controller.abort();
  }, [externalId, attempt, saved?._id, syncIfStale]);

  if (state.loading) {
    return <LoadingState message="Loading movie details..." />;
  }

  if (state.error) {
    return (
      <ErrorState
        title="Unable to load movie"
        message={state.error}
        onRetry={() => setAttempt((value) => value + 1)}
      />
    );
  }

  const movie = state.movie;

  const trailerKey =
    movie.trailer?.site === "YouTube" &&
    /^[a-zA-Z0-9_-]{11}$/.test(movie.trailer.key)
      ? movie.trailer.key
      : null;

  return (
    <div className="movie-details">
      <DetailBackLink />

      {syncWarning && (
        <div className="metadata-warning" role="status">
          {syncWarning}
        </div>
      )}

      <section
        className="movie-hero"
        style={{
          backgroundImage: movie.backdropPath
            ? `linear-gradient(
                rgba(16,17,20,.72),
                #101114
              ), url("${imageUrl(movie.backdropPath, "w1280")}")`
            : undefined,
        }}
      >
        <div className="detail-poster poster">
          {movie.posterPath ? (
            <img
              src={imageUrl(movie.posterPath, "w500")}
              alt={`${movie.title} poster`}
            />
          ) : (
            <span>Poster unavailable</span>
          )}
        </div>

        <div className="detail-info">
          <p className="eyebrow">MOVIE</p>

          <h1>{movie.title}</h1>

          {movie.tagline && <p className="movie-tagline">{movie.tagline}</p>}

          <div className="detail-metadata">
            <span>{movie.releaseDate?.slice(0, 4) || "Unknown year"}</span>

            <span>{formatDuration(movie.runtimeMinutes)}</span>

            <span>
              {movie.rating == null
                ? "Not rated"
                : `★ ${movie.rating.toFixed(1)}`}
              {" · TMDB"}
            </span>
          </div>

          <div className="genre-tags">
            {movie.genres.map((genre) => (
              <span key={genre}>{genre}</span>
            ))}
          </div>

          <p className="detail-overview">
            {movie.overview || "No description available."}
          </p>

          <p>
            <strong>Director: </strong>
            {movie.directors.map((person) => person.name).join(", ") ||
              "Unknown"}
          </p>

          <p className="muted">
            Release date: {movie.releaseDate || "Unknown"}
          </p>

          {saved?.isWatched && (
            <p className="watched-status">
              ✓ Watched
              {saved.watchedAt &&
                ` on ${new Date(saved.watchedAt).toLocaleDateString()}`}
            </p>
          )}

          <MovieActions
            key={externalId}
            externalId={externalId}
            onSync={() => setAttempt((n) => n + 1)}
          />

          {trailerKey && (
            <button
              className="trailer-button"
              onClick={() => setShowTrailer((value) => !value)}
            >
              {showTrailer ? "Hide Trailer" : "▶ Watch Trailer"}
            </button>
          )}
        </div>
      </section>

      {showTrailer && trailerKey && (
        <section className="panel">
          <h2>Trailer</h2>

          <iframe
            className="trailer-player"
            src={"https://www.youtube-nocookie.com/embed/" + trailerKey}
            title={`${movie.title} trailer`}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />

          <a
            className="back-link"
            href={"https://www.youtube.com/watch?v=" + trailerKey}
            target="_blank"
            rel="noopener noreferrer"
          >
            Open trailer on YouTube
          </a>
        </section>
      )}

      <section className="cast-section">
        <h2>Top Cast</h2>

        {movie.cast.length ? (
          <div className="cast-grid">
            {movie.cast.map((person) => (
              <article className="cast-card" key={person.externalId}>
                <div className="cast-photo">
                  {person.profilePath ? (
                    <img
                      loading="lazy"
                      src={imageUrl(person.profilePath, "w185")}
                      alt={person.name}
                    />
                  ) : (
                    <span>No photo</span>
                  )}
                </div>

                <strong>{person.name}</strong>

                <p className="muted">{person.character}</p>
              </article>
            ))}
          </div>
        ) : (
          <p className="muted">Cast information unavailable.</p>
        )}
      </section>
    </div>
  );
}
