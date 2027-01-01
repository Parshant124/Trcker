import React from "react";
import { boardColumns } from "../utils/libraryGrouping.js";
import { mediaPresentation } from "../utils/mediaPresentation.js";
import { RowActions, RowLink, RowPoster } from "./CompactList.jsx";
import { EpisodeProgress, DurationProgress } from "./MediaProgress.jsx";
import { SelectionBox } from "./BulkActionToolbar.jsx";

export function KanbanBoard({ items, all, selection, settings }) {
  const totals = boardColumns(all);
  const page = boardColumns(items);
  return (
    <div className="kanban" data-spacing={settings.spacing} tabIndex={0} role="region" aria-label="Library by tracking status">
      {[...totals].map(([label, titles]) => {
        const entries = page.get(label) ?? [];
        return (
          <section key={label}>
            <h3>{label}<span>{titles.length}</span></h3>
            {!entries.length && <small className="muted">{titles.length ? "No titles on this page" : "No titles"}</small>}
            {entries.map(item => {
              const media = mediaPresentation(item, item);
              return (
                <article key={item._id}>
                  <SelectionBox item={item} selection={selection} />
                  <RowLink media={media}>
                    <RowPoster media={media} />
                    <span>{item.title}
                      <small>
                        {media.isMovie ? "Movie" : "Series"}
                        {settings.year && " · " + media.year}
                        {settings.rating && item.rating != null && " · ★ " + item.rating.toFixed(1)}
                      </small>
                    </span>
                  </RowLink>
                  {settings.status && <small className="row-status">{media.status}</small>}
                  {settings.episodes && media.progress && <EpisodeProgress title={item.title} progress={media.progress} />}
                  {settings.duration && <DurationProgress media={media} />}
                  {settings.lastWatched && media.lastWatchedAt && (
                    <small className="muted">Last watched {new Date(media.lastWatchedAt).toLocaleDateString()}</small>
                  )}
                  {!selection.enabled && <RowActions media={media} />}
                </article>
              );
            })}
          </section>
        );
      })}
    </div>
  );
}
