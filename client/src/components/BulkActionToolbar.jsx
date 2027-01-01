import React, { useState } from "react";
import { imageUrl } from "../services/api.js";
import { bulkActions } from "../utils/bulkLibraryActions.js";
import { BulkConfirmationModal } from "./BulkConfirmationModal.jsx";

export function SelectionBox({ item, selection }) {
  if (!selection.enabled) return null;
  return (
    <label className="select-title">
      <input type="checkbox" aria-label={`Select ${item.title} (${item.mediaType === "tv" ? "Series" : "Movie"})`}
        checked={selection.ids.has(item._id)} onChange={() => selection.toggle(item)} />
    </label>
  );
}

function SelectionPoster({ item }) {
  const [broken, setBroken] = useState(false);
  const url = imageUrl(item.posterPath, "w92");
  return (
    <span className="selection-poster">
      {url && !broken
        ? <img src={url} alt="" onError={() => setBroken(true)} />
        : item.title.slice(0, 1)}
    </span>
  );
}

export function BulkActionToolbar({ selection, items, page }) {
  const { selected, result, request } = selection;
  const hidden = selected.length - items.filter(item => selection.ids.has(item._id)).length;
  return (
    <aside className="bulk-toolbar" aria-label="Bulk actions">
      <div>
        <strong role="status" aria-atomic="true">
          {selected.length > 0 && (
            <span className="selection-stack" aria-hidden="true">
              {selected.slice(-3).map(item => <SelectionPoster key={item._id} item={item} />)}
            </span>
          )}
          <span className="selection-count">{selected.length}</span>{" "}selected
          {hidden > 0 && <small> · {hidden} hidden by filters</small>}
        </strong>
        <button onClick={() => selection.select(page)}>Select page</button>
        <button onClick={() => selection.select(items)}>Select all results ({items.length})</button>
        <button onClick={selection.clear}>Clear selection</button>
        <button onClick={selection.toggleMode}>Done</button>
      </div>
      {selected.length > 0 && (
        <div>
          {Object.entries(bulkActions).map(([key, { label, applies }]) => {
            const count = selected.filter(applies).length;
            return count > 0 && (
              <button key={key} onClick={() => selection.ask(key)}>{label} ({count})</button>
            );
          })}
        </div>
      )}
      {result && (
        <div role="status">
          {result.succeeded.length} succeeded · {result.failures.length} failed
          {result.failures.map(({ item, message }) => (
            <span className="action-error" key={item._id}>{item.title} — {message}</span>
          ))}
        </div>
      )}
      {request && <BulkConfirmationModal selection={selection} />}
    </aside>
  );
}
