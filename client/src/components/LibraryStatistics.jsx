import React from "react";

import { formatDuration } from "../services/api.js";

/* Reusable proportional counter */

function ProportionalBar({ segments }) {
  const total = segments.reduce((sum, segment) => sum + segment.value, 0);

  return (
    <div
      className="proportional-stat"
      role="img"
      aria-label={segments
        .map(
          (segment) => `${segment.label}: ${segment.display ?? segment.value}`,
        )
        .join(", ")}
    >
      {total > 0 ? (
        segments
          .filter((segment) => segment.value > 0)
          .map((segment) => {
            const percentage = (segment.value / total) * 100;

            return (
              <div
                key={segment.label}
                className={`proportional-segment ${segment.className}`}
                style={{
                  width: `${percentage}%`,
                }}
                title={`${segment.label}: ${segment.display ?? segment.value}`}
              >
                {percentage >= 12 && (
                  <strong>{segment.display ?? segment.value}</strong>
                )}
              </div>
            );
          })
      ) : (
        <div className="proportional-empty">0</div>
      )}
    </div>
  );
}

/* Watched and pending count card */

function SplitCard({
  title,
  watched,
  pending,
  total,
  watchedLabel = "Watched",
  pendingLabel = "Pending",
  other = 0,
  extra,
}) {
  const segments = [
    {
      label: watchedLabel,
      value: watched,
      className: "segment-watched",
    },
    {
      label: pendingLabel,
      value: pending,
      className: "segment-pending",
    },
  ];

  if (other > 0) {
    segments.push({
      label: "Other",
      value: other,
      className: "segment-neutral",
    });
  }

  return (
    <article className="compact-stat-card">
      <div className="compact-stat-heading">
        <h3>{title}</h3>

        <span className="compact-card-total">
          {total ?? watched + pending + other}
        </span>
      </div>

      <ProportionalBar segments={segments} />

      <div className="proportional-labels">
        <span className="label-watched">
          {watchedLabel}: {watched}
        </span>

        <span className="label-pending">
          {pendingLabel}: {pending}
        </span>

        {other > 0 && <span className="label-neutral">Other: {other}</span>}
      </div>

      {extra && <div className="compact-stat-extra">{extra}</div>}
    </article>
  );
}

/* Combined title, movie and series counts */

function OverviewCard({ stats }) {
  return (
    <article className="compact-stat-card">
      <div className="compact-stat-heading">
        <h3>Total titles</h3>

        <strong className="overview-total">{stats.titleCount}</strong>
      </div>

      <ProportionalBar
        segments={[
          {
            label: "Movies",
            value: stats.movieCount,
            className: "segment-movies",
          },
          {
            label: "Series",
            value: stats.seriesCount,
            className: "segment-series",
          },
        ]}
      />

      <div className="proportional-labels">
        <span className="label-movies">Movies: {stats.movieCount}</span>

        <span className="label-series">Series: {stats.seriesCount}</span>
      </div>
    </article>
  );
}

/* Duration formatting and accuracy indicators */

function durationText(duration) {
  if (!duration) {
    return "Unknown";
  }

  if (duration.minutes === 0 && duration.unknownCount > 0) {
    return "Unknown";
  }

  return (duration.isEstimated ? "~" : "") + formatDuration(duration.minutes);
}

function DurationNotes({ duration }) {
  if (!duration) return null;

  if (!duration.estimatedCount && !duration.unknownCount) {
    return null;
  }

  return (
    <div className="compact-duration-notes">
      {duration.estimatedCount > 0 && (
        <span>
          {duration.estimatedCount}
          {" estimated runtime(s)"}
        </span>
      )}

      {duration.unknownCount > 0 && (
        <span>
          {duration.unknownCount}
          {" unknown runtime(s) excluded"}
        </span>
      )}
    </div>
  );
}

/* Combined duration card */

function DurationCard({ stats }) {
  const total = stats.totalDuration;
  const watched = stats.watchedDuration;
  const pending = stats.pendingDuration;
  const minutes = watched.minutes + pending.minutes;
  const split = minutes ? (100 * watched.minutes) / minutes : 0;

  return (
    <article
      className="
        compact-stat-card
        compact-duration-card
      "
    >
      <div className="compact-stat-heading">
        <h3>Total duration</h3>

        <strong className="overview-total">
          {durationText(total)}
        </strong>
      </div>

      <div className="proportional-stat" aria-hidden="true">
        {minutes > 0 ? (
          <div className="duration-split" style={{ "--watched": `${split}%` }}>
            {watched.minutes > 0 && (
              <strong className="label-watched">{durationText(watched)}</strong>
            )}
            {pending.minutes > 0 && (
              <strong className="label-pending">{durationText(pending)}</strong>
            )}
          </div>
        ) : (
          <div className="proportional-empty">{durationText(total)}</div>
        )}
      </div>

      <div className="proportional-labels">
        <div className="duration-legend label-watched">
          <span>Watched: {durationText(watched)}</span>

          <DurationNotes duration={watched} />
        </div>

        <div className="duration-legend label-pending">
          <span>Pending: {durationText(pending)}</span>

          <DurationNotes duration={pending} />
        </div>
      </div>

      {(total.isEstimated || total.isIncomplete) && (
        <small className="muted">
          Duration proportions are based on known and estimated runtimes.
        </small>
      )}
    </article>
  );
}

/* Compact Watched page statistics */

function WatchedStatistics({ stats }) {
  return (
    <div className="compact-watched-grid">
      <OverviewCard stats={stats} />

      <article className="compact-stat-card">
        <div className="compact-stat-heading">
          <h3>Watched episodes</h3>
        </div>

        <div className="single-watched-stat">
          <strong>{stats.watchedEpisodes}</strong>
        </div>

        <div className="compact-stat-extra">
          <span>Completed series: {stats.completedSeries}</span>

          <span>Caught up: {stats.caughtUpSeries}</span>
        </div>
      </article>

      <article className="compact-stat-card">
        <div className="compact-stat-heading">
          <h3>Watched duration</h3>
        </div>

        <div className="single-watched-stat">
          <strong>{durationText(stats.watchedDuration)}</strong>
        </div>

        <DurationNotes duration={stats.watchedDuration} />
      </article>
    </div>
  );
}

/* Main statistics component */

export function LibraryStatistics({ stats, view, filtered = false }) {
  const isWatchedView = view === "watched";

  const finishedSeries = stats.completedSeries + stats.caughtUpSeries;

  const otherSeries = Math.max(
    0,
    stats.seriesCount - finishedSeries - stats.pendingSeries,
  );

  return (
    <section
      className={
        filtered
          ? "compact-statistics filtered-statistics"
          : "compact-statistics"
      }
    >
      <h2 className="stats-heading">
        {filtered ? "Filtered Statistics" : "Overall Statistics"}
      </h2>

      {filtered && (
        <p className="muted compact-filter-description">
          Based on your current search and filters.
        </p>
      )}

      {isWatchedView ? (
        <WatchedStatistics stats={stats} />
      ) : (
        <>
          <div className="compact-stats-grid">
            <OverviewCard stats={stats} />

            <SplitCard
              title="Movies"
              watched={stats.watchedMovies}
              pending={stats.pendingMovies}
              total={stats.movieCount}
            />

            <SplitCard
              title="Series"
              watched={finishedSeries}
              pending={stats.pendingSeries}
              total={stats.seriesCount}
              watchedLabel="No pending"
              other={otherSeries}
              extra={
                <>
                  <span>Completed: {stats.completedSeries}</span>

                  <span>Caught up: {stats.caughtUpSeries}</span>
                </>
              }
            />

            <SplitCard
              title="Episodes"
              watched={stats.watchedEpisodes}
              pending={stats.pendingEpisodes}
              total={stats.totalEpisodes}
            />

            <DurationCard stats={stats} />
          </div>

          <div
            className="
            library-progress
            compact-completion
          "
          >
            <div className="progress-label">
              <span>Viewing completion</span>

              <strong>{stats.completion}%</strong>
            </div>

            <progress
              aria-label={
                filtered
                  ? "Filtered viewing completion"
                  : "Overall viewing completion"
              }
              value={stats.completion}
              max={100}
            />
          </div>
        </>
      )}
    </section>
  );
}
