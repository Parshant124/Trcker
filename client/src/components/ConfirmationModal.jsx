import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { imageUrl } from "../services/api.js";

// Keep the pending operation with its triggering card. Unmounting cancels it.
export function useMarkConfirmation() {
  const [request, setRequest] = useState(null);

  function ask(details, onConfirm) {
    setRequest({ ...details, onConfirm });
  }

  const modal = request && (
    <ConfirmationModal {...request} onDismiss={() => setRequest(null)} />
  );
  return { ask, modal };
}

export function ConfirmationModal({
  series, progress, season, through, onConfirm, onDismiss,
}) {
  const dialog = useRef(null);
  const cancel = useRef(null);
  const id = useId();
  const [broken, setBroken] = useState(false);
  const poster = imageUrl(series.posterPath, "w185");
  const scope = through ? `seasons 1–${through}` : season ? `season ${season}` : null;
  const title = scope ? `Mark ${scope} watched?` : "Mark all episodes watched?";

  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    cancel.current.focus({ preventScroll: true });
    return () => element.close();
  }, []);

  function finish(approved) {
    if (!dialog.current?.open) return;
    dialog.current.close();
    onDismiss();
    if (approved) onConfirm();
  }

  return createPortal(
    <dialog
      ref={dialog}
      className="mark-dialog"
      aria-labelledby={id}
      aria-describedby={`${id}-description`}
      onCancel={(event) => {
        event.preventDefault();
        finish(false);
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) finish(false);
      }}
    >
      <div className="mark-panel">
        <button type="button" className="mark-close" aria-label="Close" onClick={() => finish(false)}>
          <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <div className="mark-emblem" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="m2 12 5 5L17 7m-5 9 2 2 8-9" />
          </svg>
        </div>
        <h2 id={id}>{title}</h2>
        <div className="mark-preview">
          {poster && !broken && (
            <img src={poster} alt="" onError={() => setBroken(true)} />
          )}
          <div>
            <h3>{series.title}</h3>
            <p className="muted">Series{series.releaseDate && ` · ${series.releaseDate.slice(0, 4)}`}</p>
            {progress?.totalEpisodes > 0 && (
              <div className="card-series-progress">
                <div className="progress-label">
                  <span>
                    {season ? `Season ${season}` : "Series"} · {progress.watchedEpisodes}/{progress.totalEpisodes} watched
                  </span>
                  <strong>{progress.percentage}%</strong>
                </div>
                <progress aria-label="Current viewing progress" value={progress.percentage} max={100} />
              </div>
            )}
          </div>
        </div>
        <p id={`${id}-description`}>
          All released episodes {scope ? `in ${scope}` : "in this series"} will be marked as watched.
          {" "}Unreleased episodes{through ? " and later seasons" : ""} will stay unchanged.
        </p>
        <div className="mark-buttons">
          <button ref={cancel} type="button" onClick={() => finish(false)}>Cancel</button>
          <button type="button" className="primary-button" onClick={() => finish(true)}>
            {through ? "Mark seasons watched" : season ? "Mark season watched" : "Mark all watched"}
          </button>
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
