import React from "react";

export function LoadingState({ message = "Loading...", compact = false }) {
  return (
    <div
      className={`app-state loading-state ${compact ? "state-compact" : ""}`}
      role="status"
      aria-live="polite"
    >
      <span className="loading-spinner" aria-hidden="true" />

      <p className="muted">{message}</p>
    </div>
  );
}

export function MediaGridSkeleton({ count = 10 }) {
  return (
    <div className="skeleton-container" aria-busy="true" role="status">
      <span className="sr-only">Loading movies and series</span>

      <div className="media-grid" aria-hidden="true">
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="skeleton-media-card">
            <div
              className="
                skeleton-block
                skeleton-poster
              "
            />

            <div className="skeleton-info">
              <div
                className="
                  skeleton-block
                  skeleton-line
                  skeleton-line-short
                "
              />

              <div
                className="
                  skeleton-block
                  skeleton-line
                "
              />

              <div
                className="
                  skeleton-block
                  skeleton-line
                  skeleton-line-medium
                "
              />

              <div
                className="
                  skeleton-block
                  skeleton-action
                "
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  message,
  title = "Unable to load content",
  onRetry,
  compact = false,
}) {
  return (
    <section
      className={`app-state app-state-error ${compact ? "state-compact" : ""}`}
      role="alert"
    >
      <div className="state-symbol error-symbol" aria-hidden="true">
        !
      </div>

      <h2>{title}</h2>

      <p className="muted">{message || "An unexpected error occurred."}</p>

      {onRetry && (
        <button type="button" onClick={onRetry} className="state-action">
          Try again
        </button>
      )}
    </section>
  );
}

export function EmptyState({ title, message, children }) {
  return (
    <section className="app-state">
      <div className="state-symbol" aria-hidden="true">
        ▷
      </div>

      <h2>{title}</h2>

      {message && <p className="muted">{message}</p>}

      {children}
    </section>
  );
}
