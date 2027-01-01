import React, { useEffect, useState, useRef } from "react";
import { Link, useParams, useSearchParams, useLocation } from "react-router-dom";
import { api, imageUrl, formatDuration } from "../services/api.js";
import { useLibrary } from "../context/LibraryContext.jsx";
import { SeriesProgress, episodeCode } from "../components/SeriesProgress.jsx";
import { EpisodeCard } from "../components/EpisodeCard.jsx";
import { CumulativeSeasonAction } from "../components/CumulativeSeasonAction.jsx";
import { useMarkConfirmation } from "../components/ConfirmationModal.jsx";
import {
  LoadingState,
  ErrorState,
  EmptyState,
} from "../components/UIState.jsx";
import { DetailBackLink } from "../components/AppNavigation.jsx";

export function SeriesDetails() {
  const { externalId } = useParams();

  // Remount when navigating between series.
  return <SeriesDetailsContent key={externalId} externalId={externalId} />;
}

function SeriesDetailsContent({ externalId }) {
  const { ask, modal } = useMarkConfirmation();
  const [params, setParams] = useSearchParams();
  const location = useLocation();

  const {
    loading: libraryLoading,
    error: libraryError,
    refresh,
    findSeries,
    setSeriesWatchlist,
    setEpisodeWatched,
    setSeasonWatched,
    setSeriesWatched,
    syncSeries,
    deleteSeries,
    syncIfStale,
  } = useLibrary();

  const saved = findSeries(externalId);

  const [seriesState, setSeriesState] = useState({ loading: true });
  const [seasonState, setSeasonState] = useState({ loading: true });
  const [seriesVersion, setSeriesVersion] = useState(0);
  const [seasonVersion, setSeasonVersion] = useState(0);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState(null);
  const [showTrailer, setShowTrailer] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [syncWarning, setSyncWarning] = useState(null);
  const actionLock = useRef(false);

  const series = seriesState.data;

  const requestedSeason = Number(params.get("season"));
  const requestedEpisode = Number(params.get("episode"));

  const selectedSeason =
    series?.seasons.find((season) => season.seasonNumber === requestedSeason)
      ?.seasonNumber ??
    series?.seasons[0]?.seasonNumber ??
    null;

  const season =
    seasonState.data?.seasonNumber === selectedSeason ? seasonState.data : null;

  // Load series metadata.

  useEffect(() => {
    const controller = new AbortController();

    setSeriesState({ loading: true });
    setSyncWarning(null);

    async function loadDetails() {
      if (saved?._id) {
        try {
          const result = await syncIfStale(saved._id, controller.signal);

          const incomplete = result.item?.syncResult?.incompleteSeasons;

          if (!controller.signal.aborted && incomplete?.length) {
            setSyncWarning(
              "TMDB returned incomplete metadata for " +
                `season(s): ${incomplete.join(", ")}. ` +
                "Existing episode records were preserved.",
            );
          }
        } catch (error) {
          if (!controller.signal.aborted) {
            setSyncWarning(
              "Automatic synchronization failed: " + error.message,
            );
          }
        }
      }

      controller.signal.throwIfAborted();

      return api(`/discover/series/${externalId}`, {
        signal: controller.signal,
      });
    }

    loadDetails()
      .then((data) => {
        if (!controller.signal.aborted) {
          setSeriesState({
            loading: false,
            data,
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setSeriesState({
            loading: false,
            error: error.message,
          });
        }
      });

    return () => controller.abort();
  }, [externalId, seriesVersion, saved?._id, syncIfStale]);

  // Load the selected season.
  useEffect(() => {
    if (selectedSeason == null) return;

    const controller = new AbortController();

    setSeasonState({ loading: true });

    api(`/discover/series/${externalId}/season/${selectedSeason}`, {
      signal: controller.signal,
    })
      .then((data) => {
        if (!controller.signal.aborted) {
          setSeasonState({
            loading: false,
            data,
          });
        }
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setSeasonState({
            loading: false,
            error: error.message,
          });
        }
      });

    return () => controller.abort();
  }, [externalId, selectedSeason, seasonVersion, attempt]);

  // Scroll to a requested episode only
  // after its season has finished loading.
  useEffect(() => {
    if (
      !season ||
      !Number.isInteger(requestedEpisode) ||
      requestedEpisode < 1
    ) {
      return;
    }

    const element = document.getElementById(
      `episode-${selectedSeason}-${requestedEpisode}`,
    );

    element?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "center",
    });
  }, [season, selectedSeason, requestedEpisode]);

  function selectSeason(seasonNumber) {
    setParams(
      {
        season: String(seasonNumber),
      },
      {
        state: location.state,
      },
    );
  }

  function continueWatching(episode) {
    setParams(
      {
        season: String(episode.seasonNumber),
        episode: String(episode.episodeNumber),
      },
      {
        state: location.state,
      },
    );

    // Handle clicking Continue Watching
    // when already on the correct episode.
    if (
      episode.seasonNumber === selectedSeason &&
      episode.episodeNumber === requestedEpisode
    ) {
      document
        .getElementById(
          `episode-${episode.seasonNumber}-${episode.episodeNumber}`,
        )
        ?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
          block: "center",
        });
    }
  }

  async function perform(action, refreshMetadata = false) {
    if (actionLock.current) return;

    actionLock.current = true;
    setBusy(true);
    setActionError(null);

    try {
      await action();

      if (refreshMetadata) {
        setSeriesVersion((value) => value + 1);
      }

      setSeasonVersion((value) => value + 1);
    } catch (error) {
      setActionError(error.message);

      // Recover authoritative state if an
      // earlier part of the operation succeeded.
      await refresh();

      setSeasonVersion((value) => value + 1);
    } finally {
      actionLock.current = false;
      setBusy(false);
    }
  }

  function handleEpisodeChange(episode, value) {
    perform(() =>
      setEpisodeWatched(externalId, episode.externalEpisodeId, value),
    );
  }

  function handleSeasonProgress(value) {
    const update = () => perform(() => setSeasonWatched(externalId, selectedSeason, value), value);
    if (value) {
      ask({
        series,
        season: selectedSeason,
        progress: {
          watchedEpisodes: watchedSeasonEpisodes.length,
          totalEpisodes: releasedEpisodes.length,
          percentage: seasonPercentage,
        },
      }, update);
    } else if (window.confirm(`Reset all watched progress in Season ${selectedSeason}?`)) {
      update();
    }
  }

  function handleSeriesProgress(value) {
    const update = () => perform(() => setSeriesWatched(externalId, value), value);
    if (value) {
      ask({ series, progress }, update);
    } else if (window.confirm("Reset all watched progress for this series?")) {
      update();
    }
  }

  function handleDelete() {
    if (!saved) return;

    if (
      !window.confirm(
        "Permanently delete this series and all its watched history from your library?",
      )
    ) {
      return;
    }

    perform(() => deleteSeries(saved._id), true);
  }

  if (seriesState.loading) {
    return <LoadingState message="Loading series details..." />;
  }

  if (seriesState.error) {
    return (
      <ErrorState
        title="Unable to load series"
        message={seriesState.error}
        onRetry={() => setSeriesVersion((value) => value + 1)}
      />
    );
  }

  if (!series) return null;

  const disabled =
    busy ||
    libraryLoading ||
    Boolean(libraryError) ||
    series.databaseAvailable === false;

  const episodeControlsDisabled = disabled || seasonState.loading;

  const progress = saved?.progress;

  const releasedEpisodes =
    season?.episodes.filter((episode) => episode.isReleased) || [];

  const watchedSeasonEpisodes = releasedEpisodes.filter(
    (episode) => episode.isWatched,
  );

  const pendingSeasonEpisodes = releasedEpisodes.filter(
    (episode) => !episode.isWatched,
  );

  const seasonPercentage = releasedEpisodes.length
    ? Math.round((watchedSeasonEpisodes.length / releasedEpisodes.length) * 100)
    : 0;

  const hasSeasonHistory =
    season?.episodes.some((episode) => episode.isWatched) || false;

  const trailerKey =
    series.trailer?.site === "YouTube" &&
    /^[a-zA-Z0-9_-]{11}$/.test(series.trailer.key)
      ? series.trailer.key
      : null;

  return (
    <div className="series-details">
      {modal}
      <DetailBackLink />

      {syncWarning && (
        <div className="metadata-warning" role="status">
          {syncWarning}
        </div>
      )}

      <section
        className="movie-hero"
        style={
          series.backdropPath
            ? {
                backgroundImage: `linear-gradient(
                    rgba(15, 15, 20, .82),
                    rgba(15, 15, 20, .98)
                  ), url(${imageUrl(series.backdropPath, "w1280")})`,
              }
            : undefined
        }
      >
        <div className="detail-poster poster">
          {series.posterPath ? (
            <img
              src={imageUrl(series.posterPath, "w500")}
              alt={`${series.title} poster`}
            />
          ) : (
            <span>Poster unavailable</span>
          )}
        </div>

        <div className="detail-info">
          <p className="eyebrow">TV SERIES</p>

          <h1>{series.title}</h1>

          {series.tagline && <p className="movie-tagline">{series.tagline}</p>}

          <div className="detail-metadata">
            <span>{series.releaseDate?.slice(0, 4) || "Unknown year"}</span>

            <span>
              {series.numberOfSeasons}
              {" season(s)"}
            </span>

            <span>{series.seriesStatus || "Unknown status"}</span>

            <span>
              {series.rating == null
                ? "Not rated"
                : `★ ${series.rating.toFixed(1)} TMDB`}
            </span>
          </div>

          <div className="genre-tags">
            {series.genres.map((genre) => (
              <span key={genre}>{genre}</span>
            ))}
          </div>

          <p className="detail-overview">
            {series.overview || "No description available."}
          </p>

          <p>
            <strong>Created by: </strong>

            {series.creators.map((person) => person.name).join(", ") ||
              "Unknown"}
          </p>

          <p>
            <strong>First aired: </strong>

            {series.releaseDate || "Unknown"}
          </p>

          {series.seriesAverageRuntime != null && (
            <p>
              <strong>Average episode runtime: </strong>

              {formatDuration(series.seriesAverageRuntime)}
            </p>
          )}

          {series.nextEpisodeToAir?.airDate && (
            <p>
              <strong>Next scheduled episode: </strong>

              {episodeCode(
                series.nextEpisodeToAir.seasonNumber,
                series.nextEpisodeToAir.episodeNumber,
              )}

              {" · "}

              {series.nextEpisodeToAir.airDate}
            </p>
          )}

          <div className="movie-actions">
            <button
              disabled={disabled}
              className={saved?.inWatchlist ? "selected-button" : ""}
              onClick={() =>
                perform(() =>
                  setSeriesWatchlist(externalId, !saved?.inWatchlist),
                )
              }
              aria-pressed={Boolean(saved?.inWatchlist)}
            >
              {saved?.inWatchlist
                ? "✓ Remove from Watchlist"
                : "+ Add to Watchlist"}
            </button>

            {saved && (
              <>
                <button
                  disabled={disabled}
                  onClick={() => perform(() => syncSeries(saved._id), true)}
                >
                  Refresh metadata
                </button>

                <button
                  disabled={disabled}
                  className="danger-button"
                  onClick={handleDelete}
                >
                  Delete from Library
                </button>
              </>
            )}

            {trailerKey && (
              <button
                className="trailer-button"
                onClick={() => setShowTrailer((value) => !value)}
              >
                {showTrailer ? "Hide trailer" : "Watch trailer"}
              </button>
            )}
          </div>

          {saved?.lastSyncedAt && (
            <p className="muted sync-label">
              Last synchronized: {new Date(saved.lastSyncedAt).toLocaleString()}
            </p>
          )}
        </div>
      </section>

      {showTrailer && trailerKey && (
        <section className="trailer-panel">
          <h2>Trailer</h2>

          <iframe
            className="trailer-player"
            src={`https://www.youtube-nocookie.com/embed/${trailerKey}`}
            title={`${series.title} trailer`}
            allow="encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />

          <a
            href={`https://www.youtube.com/watch?v=${trailerKey}`}
            target="_blank"
            rel="noreferrer"
          >
            Open trailer on YouTube
          </a>
        </section>
      )}

      <div aria-live="polite">
        {busy && (
          <div className="notice">
            Updating series. Large series may take longer to synchronize...
          </div>
        )}

        {actionError && (
          <div className="notice action-error">{actionError}</div>
        )}

        {libraryError && (
          <div className="notice">
            <p>{libraryError}</p>

            <button onClick={refresh}>Retry library connection</button>
          </div>
        )}

        {series.databaseAvailable === false && (
          <div className="notice">
            Database unavailable. Tracking controls are disabled.
            <button
              onClick={async () => {
                await refresh();
                setSeriesVersion((value) => value + 1);
                setSeasonVersion((value) => value + 1);
              }}
            >
              Retry
            </button>
          </div>
        )}
      </div>

      <SeriesProgress
        progress={progress}
        disabled={disabled}
        onContinue={continueWatching}
      />

      <div className="series-bulk-actions">
        <button
          disabled={disabled || series.seasons.length === 0}
          onClick={() => handleSeriesProgress(true)}
        >
          Mark all released episodes watched
        </button>

        <button
          disabled={disabled || !saved}
          className="danger-button"
          onClick={() => handleSeriesProgress(false)}
        >
          Reset series progress
        </button>
      </div>

      <section className="seasons-section" aria-busy={seasonState.loading}>
        <div className="section-heading">
          <h2>Seasons & Episodes</h2>

          {series.seasons.length > 0 && (
            <select
              aria-label="Select season"
              value={selectedSeason ?? ""}
              disabled={busy}
              onChange={(event) => selectSeason(Number(event.target.value))}
            >
              {series.seasons.map((item) => (
                <option key={item.seasonNumber} value={item.seasonNumber}>
                  Season {item.seasonNumber}
                  {" · "}
                  {item.episodeCount} episodes
                </option>
              ))}
            </select>
          )}
        </div>

        {series.seasons.length === 0 && (
          <p className="muted">No regular seasons available.</p>
        )}

        {selectedSeason != null && seasonState.loading && (
          <LoadingState
            message={`Loading Season ${selectedSeason}...`}
            compact
          />
        )}

        {seasonState.error && (
          <ErrorState
            title="Unable to load episodes"
            message={seasonState.error}
            compact
            onRetry={() => setSeasonVersion((value) => value + 1)}
          />
        )}

        {season && !seasonState.loading && (
          <>
            <div className="season-summary">
              <div>
                <h3>{season.title}</h3>

                <p className="muted">
                  {watchedSeasonEpisodes.length}
                  {" of "}
                  {releasedEpisodes.length}
                  {" released episodes watched"}
                </p>
              </div>

              <strong>{seasonPercentage}%</strong>

              <progress
                aria-label="Season viewing progress"
                value={seasonPercentage}
                max={100}
              />
            </div>

            {season.overview && (
              <p className="detail-overview">{season.overview}</p>
            )}

            <div className="series-bulk-actions">
              <button
                disabled={
                  episodeControlsDisabled || pendingSeasonEpisodes.length === 0
                }
                onClick={() => handleSeasonProgress(true)}
              >
                Mark season watched
              </button>

              <button
                disabled={episodeControlsDisabled || !hasSeasonHistory}
                className="danger-button"
                onClick={() => handleSeasonProgress(false)}
              >
                Reset season progress
              </button>

              <CumulativeSeasonAction
                series={series}
                externalId={externalId}
                seasonNumber={selectedSeason}
                disabled={episodeControlsDisabled}
                onUpdated={() => setAttempt((value) => value + 1)}
              />
            </div>

            {saved && season.episodes.some((episode) => !episode.id) && (
              <p className="metadata-warning">
                New episodes have been found. Refresh metadata to include them
                in your saved series statistics.
              </p>
            )}

            <div className="episode-list">
              {season.episodes.map((episode) => (
                <EpisodeCard
                  key={episode.externalEpisodeId}
                  episode={episode}
                  disabled={episodeControlsDisabled}
                  highlighted={episode.episodeNumber === requestedEpisode}
                  onChange={handleEpisodeChange}
                />
              ))}

              {season.episodes.length === 0 && (
                <EmptyState
                  title="No episodes available"
                  message="Episode information is not available for this season."
                />
              )}
            </div>
          </>
        )}
      </section>

      {series.cast.length > 0 && (
        <section className="cast-section">
          <h2>Cast</h2>

          <div className="cast-grid">
            {series.cast.map((person) => (
              <article className="cast-card" key={person.externalId}>
                <div className="cast-photo">
                  {person.profilePath ? (
                    <img
                      src={imageUrl(person.profilePath, "w185")}
                      alt={person.name}
                      loading="lazy"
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
        </section>
      )}
    </div>
  );
}
