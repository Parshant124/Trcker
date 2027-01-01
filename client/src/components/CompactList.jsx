import React, { useState } from "react";
import { SelectionBox } from "./BulkActionToolbar.jsx";
import { Link, useLocation } from "react-router-dom";
import { mediaPresentation } from "../utils/mediaPresentation.js";
import { MovieActions } from "./MovieActions.jsx";
import { SeriesLibraryActions } from "./SeriesLibraryActions.jsx";
import { EpisodeProgress, DurationProgress } from "./MediaProgress.jsx";

export function RowPoster({ media }) {
  const [failed, setFailed] = useState(false);
  return media.posterUrl && !failed
    ? <img className="row-poster" loading="lazy" src={media.posterUrl} alt="" onError={() => setFailed(true)} />
    : <span className="row-poster" aria-hidden="true">{media.item.title.slice(0, 1)}</span>;
}

export function RowLink({ media, children }) {
  const location = useLocation();
  return (
    <Link className="row-link" to={media.detailsUrl} state={{ from: location.pathname + location.search }}>
      {children ?? media.item.title}
    </Link>
  );
}

export function RowActions({ media }) {
  return (
    <div className="row-actions" role="group" aria-label={media.item.title + " actions"}>
      {media.isMovie
        ? <MovieActions media={media} compact showMore />
        : <SeriesLibraryActions media={media} />}
    </div>
  );
}

export function CompactList({ items, settings, selection }) {
  return (
    <ul className="compact-library" data-spacing={settings.spacing}>
      {items.map(item => {
        const media = mediaPresentation(item, item);
        const facts = [media.isMovie ? "Movie" : "Series"];
        if (settings.year) facts.push(media.year);
        if (settings.rating && item.rating != null) facts.push("★ " + item.rating.toFixed(1));
        return (
          <li key={item._id}>
            <SelectionBox item={item} selection={selection} />
            <RowLink media={media}>
              <RowPoster media={media} />
              <span><strong>{item.title}</strong><small>{facts.join(" · ")}</small></span>
            </RowLink>
            {settings.status && <span className="row-status">{media.status}</span>}
            <div className="row-progress">
              {media.progress && settings.episodes
                ? <EpisodeProgress title={item.title} progress={media.progress} />
                : settings.duration && <DurationProgress media={media} />}
            </div>
            {settings.lastWatched && (
              <small className="row-date">
                Last watched<br />
                {media.lastWatchedAt ? new Date(media.lastWatchedAt).toLocaleDateString() : "—"}
              </small>
            )}
            {!selection.enabled && <RowActions media={media} />}
          </li>
        );
      })}
    </ul>
  );
}
