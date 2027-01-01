import React from "react";

export function MediaMetadata({ media }) {
  const { item, year } = media;
  return (
    <>
      <h3>{item.title}</h3>
      <p className="muted">
        {year} · {item.rating == null ? "Not rated" : `★ ${item.rating.toFixed(1)}`}
      </p>
      <p className="genres">{item.genres?.join(" · ") || "Genre unavailable"}</p>
      <p className="overview">{item.overview || "No description available."}</p>
    </>
  );
}
