import React, { useId, useMemo } from "react";
import { calculateLibraryStats } from "../utils/libraryStats.js";
import { DurationValue } from "./SeriesProgress.jsx";

export function LibraryGroup({ group, view, collapsed, onToggle, children }) {
  const id = useId();
  const stats = useMemo(() => calculateLibraryStats(group.items), [group.items]);
  const pending = view === "watchlist" && (stats.pendingMovies > 0 || stats.pendingEpisodes > 0);
  return (
    <section className="library-group">
      <h3>
        <button aria-expanded={!collapsed} aria-controls={id} onClick={onToggle}>
          <span aria-hidden="true">{collapsed ? "▸" : "▾"}</span>
          {group.label} ({group.items.length}){group.continued && " · continued"}
          <span className="group-summary">{stats.completion}% watched</span>
        </button>
      </h3>
      <div className="group-duration">
        {pending ? "Remaining" : "Watched"}
        <DurationValue duration={pending ? stats.pendingDuration : stats.watchedDuration} />
      </div>
      <div id={id} hidden={collapsed}>{!collapsed && children}</div>
    </section>
  );
}
