import React from "react";

export function MediaMetadata({ media, settings }) {
  const { item, year } = media;
  const facts = [];
  if (settings?.year !== false) facts.push(year);
  if (settings?.rating !== false) {
    facts.push(item.rating == null ? "Not rated" : `★ ${item.rating.toFixed(1)}`);
  }
  return (
    <>
      <h3>{item.title}</h3>
      {facts.length > 0 && <p className="muted">{facts.join(" · ")}</p>}
      {settings?.genres !== false && (
        <p className="genres">{item.genres?.join(" · ") || "Genre unavailable"}</p>
      )}
      {settings?.description !== false && (
        <p className="overview">{item.overview || "No description available."}</p>
      )}
    </>
  );
}
