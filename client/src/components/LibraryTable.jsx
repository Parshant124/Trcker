import React from "react";
import { SelectionBox } from "./BulkActionToolbar.jsx";
import { columns, visibleColumns } from "../utils/libraryColumns.js";
import { mediaPresentation } from "../utils/mediaPresentation.js";
import { getCompletion } from "../utils/libraryStats.js";
import { DurationValue } from "./SeriesProgress.jsx";
import { RowActions, RowLink, RowPoster } from "./CompactList.jsx";

function cell(key, media) {
  const { item, progress, duration } = media;
  switch (key) {
    case "poster": return <RowPoster media={media} />;
    case "title": return <RowLink media={media} />;
    case "type": return media.isMovie ? "Movie" : "Series";
    case "year": return media.year;
    case "rating": return item.rating?.toFixed(1) ?? "—";
    case "genres": return item.genres?.join(", ") || "—";
    case "membership": return media.inWatchlist ? "Yes" : "No";
    case "watched": return media.partiallyWatched ? "Partial" : media.watched ? "Yes" : "No";
    case "status": return <span className="row-status">{media.status}</span>;
    case "viewed": return progress?.watchedEpisodes ?? "—";
    case "episodes": return progress?.totalEpisodes ?? "—";
    case "completion": return !media.isMovie && !progress ? "—" : (
      <span className="table-progress">
        <progress aria-label={item.title + " completion"} value={getCompletion(item)} max={100} />
        {getCompletion(item)}%
      </span>
    );
    case "total": return <DurationValue duration={duration.total} />;
    case "duration": return <DurationValue duration={duration.watched} />;
    case "remaining": return <DurationValue duration={duration.pending} />;
    case "lastWatched": return media.lastWatchedAt ? new Date(media.lastWatchedAt).toLocaleDateString() : "—";
    case "actions": return <RowActions media={media} />;
  }
}

export function LibraryTable({ items, settings, sort, onSort, selection }) {
  const keys = visibleColumns(settings).filter(key => key !== "actions" || !selection.enabled);
  return (
    <div className="library-table-wrap" role="region" aria-label="Scrollable library table" tabIndex={0}>
      <table className="library-table" aria-label="Library titles">
        <thead>
          <tr>
            {selection.enabled && <th scope="col">Select</th>}
            {keys.map(key => {
              const direction = sort === key ? "ascending" : sort === "-" + key ? "descending" : undefined;
              return (
                <th key={key} scope="col" aria-sort={direction}>
                  {key === "poster" || key === "actions" ? columns[key] : (
                    <button onClick={() => onSort(direction === "ascending" ? "-" + key : key)}>
                      {columns[key]} <span aria-hidden="true">{direction === "ascending" ? "↑" : direction ? "↓" : "↕"}</span>
                    </button>
                  )}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {items.map(item => {
            const media = mediaPresentation(item, item);
            return (
              <tr key={item._id}>
                {selection.enabled && <td><SelectionBox item={item} selection={selection} /></td>}
                {keys.map(key => <td key={key} className={"cell-" + key}>{cell(key, media)}</td>)}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
