import React from "react";
import { displayOptions } from "../utils/libraryDisplay.js";
import { columns } from "../utils/libraryColumns.js";

const choices = {
  size: "Card size", density: "Grid density", columns: "Cards per row",
  spacing: "Spacing", ratio: "Poster ratio",
};

const fields = {
  description: "Description", genres: "Genres", rating: "Rating",
  year: "Release year", episodes: "Episode progress", duration: "Duration progress",
  lastWatched: "Last watched", status: "Status",
};

export function LibraryDisplaySettings({ layout, settings, onChange }) {
  function update(field, value) {
    const next = { ...settings, [field]: value };
    if (field === "size") next.columns = "Auto";
    onChange(next);
  }

  return (
    <div className="display-settings" id="library-display" role="group" aria-label="Display settings">
      {layout === "table" ? <strong>Visible columns</strong> : <div className="display-choices">
        {Object.entries(choices).map(([field, label]) => {
          if (["compact", "kanban"].includes(layout) && field !== "spacing") return null;
          if (layout === "list" && ["columns", "density", "ratio"].includes(field)) return null;
          return (
            <label key={field}>
              {label}
              <select value={settings[field]} onChange={(event) => update(field, event.target.value)}>
                {displayOptions[field].map((value) => <option key={value}>{value}</option>)}
              </select>
            </label>
          );
        })}
      </div>}
      <div className="display-fields">
        {Object.entries(layout === "table" ? columns : fields).map(([field, label]) => {
          if (field === "title") return null;
          if (["compact", "kanban"].includes(layout) && ["description", "genres"].includes(field)) return null;
          if (field === "description" && layout === "posters") return null;
          return (
            <label key={field}>
              <input
                type="checkbox"
                checked={settings[field]}
                onChange={(event) => update(field, event.target.checked)}
              />
              {label}
            </label>
          );
        })}
        <button type="button" onClick={() => onChange(null)}>Reset to Defaults</button>
      </div>
      {["cards", "posters"].includes(layout) && (
        <small className="muted">
          Card size sets the automatic column count. Choose a number to override it when space permits.
        </small>
      )}
    </div>
  );
}
