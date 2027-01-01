import React from "react";
import { activeFilters, ranges } from "../utils/libraryFilters.js";
import { sortFields, sortLabels } from "../utils/librarySorting.js";

const flags = {
  membership: "In Watchlist",
  history: "Has watched content",
  pending: "Has pending content",
};

function chip(key, value) {
  if (flags[key]) return flags[key] + (value === "yes" ? " · Yes" : " · No");
  if (key === "type") return value === "movie" ? "Movies" : "Series";
  if (key === "query") return `Search “${value}”`;
  if (key === "genre") return "Genre · " + value;
  if (key === "status") return value;
  return ranges[key.slice(0, -3)].label + (key.endsWith("Min") ? " ≥ " : " ≤ ") + value;
}

export function AdvancedLibraryFilters({ filters, onChange, genres, view, sort, onSort }) {
  const active = activeFilters(filters);
  const statuses = ["In Progress", "Caught Up", "Completed"];
  if (view === "watchlist") statuses.unshift("Not Started", "Not Released");
  const descending = sort.startsWith("-");
  const field = descending ? sort.slice(1) : sort;

  function control(key) {
    return {
      value: filters[key] ?? "",
      onChange: event => onChange({ ...filters, [key]: event.target.value }),
    };
  }

  return (
    <div className="library-query">
      <div className="library-filters">
        <input type="search" placeholder="Search your library..." aria-label="Search your library" {...control("query")} />
        <select aria-label="Filter by media type" {...control("type")}>
          <option value="">All media types</option>
          <option value="movie">Movies</option>
          <option value="tv">Series</option>
        </select>
        <select aria-label="Filter by genre" {...control("genre")}>
          <option value="">All genres</option>
          {genres.map(genre => <option key={genre}>{genre}</option>)}
        </select>
        <select aria-label="Filter by progress" {...control("status")}>
          <option value="">All progress statuses</option>
          {statuses.map(status => <option key={status}>{status}</option>)}
        </select>
        <select aria-label="Sort library" value={field}
          onChange={event => onSort((event.target.value === "title" ? "" : "-") + event.target.value)}>
          {sortFields.map(key => <option key={key} value={key}>{sortLabels[key]}</option>)}
        </select>
        <button type="button" title={descending ? "Sort ascending" : "Sort descending"}
          onClick={() => onSort(descending ? field : "-" + field)}>
          {descending ? "↓ Desc" : "↑ Asc"}
        </button>
      </div>
      <details className="advanced-filters">
        <summary>Advanced filters</summary>
        <div className="range-grid">
          {Object.entries(flags).map(([key, label]) => {
            if (key === "membership" && view === "watchlist") return null;
            if (key === "history" && view === "watched") return null;
            return (
              <label key={key}>{label}
                <select {...control(key)}>
                  <option value="">Any</option>
                  <option value="yes">Yes</option>
                  <option value="no">No</option>
                </select>
              </label>
            );
          })}
          {Object.entries(ranges).map(([key, { label, type = "number", min = 0, max, step }]) => {
            const lower = filters[key + "Min"];
            const upper = filters[key + "Max"];
            const reversed = lower && upper && (type === "date" ? lower > upper : +lower > +upper);
            return (
              <fieldset key={key}>
                <legend>{label}</legend>
                <div>
                  {["Min", "Max"].map(bound => (
                    <input key={bound} type={type} min={type === "date" ? undefined : min}
                      max={max} step={step} aria-label={label + " " + bound}
                      placeholder={bound} {...control(key + bound)} />
                  ))}
                </div>
                {reversed && <small role="alert">Minimum exceeds maximum.</small>}
              </fieldset>
            );
          })}
        </div>
        <small className="muted">Episode completion applies to released series episodes. Remaining time excludes titles with missing pending runtimes.</small>
      </details>
      {active.length > 0 && (
        <div className="filter-chips">
          {active.map(([key, value]) => (
            <button key={key} aria-label={"Remove filter " + chip(key, value)}
              onClick={() => onChange({ ...filters, [key]: "" })}>
              {chip(key, value)} ×
            </button>
          ))}
          <button onClick={() => onChange({})}>Clear All Filters</button>
        </div>
      )}
    </div>
  );
}
