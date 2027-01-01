import React, { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { bulkActions } from "../utils/bulkLibraryActions.js";

const notes = {
  add: "These titles will be added to your Watchlist without changing viewing history.",
  remove: "Viewing history will be kept. Removed series will stay off your Watchlist until added manually.",
  watched: "Only the listed movies will be marked watched.",
  unwatched: "Watched dates for these movies will be cleared.",
  complete: "All released regular episodes of these series will be marked watched after syncing. Unreleased episodes will stay unchanged.",
  reset: "All watched episode progress and watched dates for these series will be cleared. This cannot be undone.",
};

export function BulkConfirmationModal({ selection }) {
  const dialog = useRef(null);
  const { request: { targets, action }, processed, cancel, approve } = selection;
  const running = processed !== null;
  useLayoutEffect(() => {
    const node = dialog.current;
    node.showModal();
    return () => node.close();
  }, []);

  return createPortal(
    <dialog ref={dialog} className="mark-dialog" aria-labelledby="bulk-title"
      aria-describedby="bulk-note"
      onCancel={event => { event.preventDefault(); cancel(); }}
      onClick={event => { if (event.target === dialog.current) cancel(); }}>
      <div className="mark-panel">
        <h2 id="bulk-title">{bulkActions[action].label} ({targets.length})</h2>
        <p id="bulk-note">{notes[action]}</p>
        <ul className="bulk-targets">
          {targets.map(item => <li key={item._id}>{item.title} · {item.mediaType === "tv" ? "Series" : "Movie"} {item.releaseDate?.slice(0, 4)}</li>)}
        </ul>
        {running ? (
          <p role="status">Processed {processed} of {targets.length}</p>
        ) : (
          <div className="mark-buttons">
            <button onClick={cancel}>Cancel</button>
            <button className={action === "reset" ? "danger-button" : "primary-button"} onClick={approve}>
              {bulkActions[action].label}
            </button>
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
