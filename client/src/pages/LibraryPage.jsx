import React, { useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useLibrary } from "../context/LibraryContext.jsx";
import { EpisodeProgress, DurationProgress } from "../components/MediaProgress.jsx";
import { MediaCard } from "../components/Discovery.jsx";
import { MovieActions } from "../components/MovieActions.jsx";
import { SeriesLibraryActions } from "../components/SeriesLibraryActions.jsx";
import { LibraryStatistics } from "../components/LibraryStatistics.jsx";
import { mediaPresentation } from "../utils/mediaPresentation.js";
import { calculateLibraryStats, hasWatched } from "../utils/libraryStats.js";
import { filterLibrary, activeFilters } from "../utils/libraryFilters.js";
import { sortLibrary } from "../utils/librarySorting.js";
import { CompactList } from "../components/CompactList.jsx";
import { LibraryTable } from "../components/LibraryTable.jsx";
import { AdvancedLibraryFilters } from "../components/AdvancedLibraryFilters.jsx";
import {
  LoadingState,
  ErrorState,
  EmptyState,
} from "../components/UIState.jsx";

import { LibraryLayoutSwitcher } from "../components/LibraryLayoutSwitcher.jsx";
import {
  pageSizes, readLayout, readPageSize, saveLayout, savePageSize,
} from "../utils/libraryLayouts.js";
import { LibraryDisplaySettings } from "../components/LibraryDisplaySettings.jsx";
import { displayDefaults, displayStyle, readDisplay, saveDisplay } from "../utils/libraryDisplay.js";

import { tableDefaults } from "../utils/libraryColumns.js";

import { groupLibrary, groupingOptions, pageGroups, readGrouping, saveGrouping } from "../utils/libraryGrouping.js";
import { LibraryGroup } from "../components/LibraryGroup.jsx";
import { KanbanBoard } from "../components/KanbanBoard.jsx";
import { useBulkSelection } from "../hooks/useBulkSelection.js";
import { BulkActionToolbar, SelectionBox } from "../components/BulkActionToolbar.jsx";

function LibraryCard({ item, view, layout, settings, selection }) {
  const media = mediaPresentation(item, item);
  const { isMovie, progress, lastWatchedAt } = media;
  const isWatchedView = view === "watched";
  const compact = layout !== "cards";
  const card = useRef(null);
  const showEpisodes = settings.episodes && progress;
  const showDate = settings.lastWatched && lastWatchedAt;
  const showMeta = (compact && showEpisodes) || settings.duration || showDate;

  return (
    <div className="library-item" ref={card}>
      <SelectionBox item={item} selection={selection} />
      {layout === "posters" && (
        <button
          className="poster-reveal"
          type="button"
          aria-label={`Show actions for ${item.title}`}
          onClick={() => card.current.querySelector(".media-link").focus()}
        >
          •••
        </button>
      )}
      <div className="library-content">
        <MediaCard
          media={media}
          settings={settings}
          showProgress={!compact && settings.episodes}
        />
        {showMeta && (
          <div className="library-card-meta combined-card-meta">
            {compact && showEpisodes && (
              <EpisodeProgress title={item.title} progress={progress} />
            )}
            {settings.duration && (
              <DurationProgress media={media} showPending={!isWatchedView && !compact} />
            )}
            {showDate && (
              <small className="muted">
                Last watched: {new Date(lastWatchedAt).toLocaleDateString()}
              </small>
            )}
          </div>
        )}
        {selection.enabled ? null : isMovie ? (
          <MovieActions media={media} compact showMore={compact} />
        ) : (
          <SeriesLibraryActions media={media} />
        )}
      </div>
    </div>
  );
}

export function LibraryPage({ view, draft }) {
  const { items, loading, error, refresh } = useLibrary();
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => readPageSize(view));
  const [layout, setLayout] = useState(() => readLayout(view));
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preferences, setPreferences] = useState(() => ({
    [layout]: readDisplay(view, layout),
  }));
  const settings = preferences[layout];
  const resultsRef = useRef(null);
  const [grouping, setGrouping] = useState(() => readGrouping(view));
  const [collapsed, setCollapsed] = useState(new Set());
  const board = layout === "kanban";
  const mode = board ? "none" : grouping;

  function changeGrouping(next) {
    setGrouping(next);
    saveGrouping(view, next);
    setCollapsed(new Set());
    setPage(1);
  }

  function toggleGroup(key) {
    const next = new Set(collapsed);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setCollapsed(next);
  }

  function changeLayout(next) {
    if (!preferences[next]) {
      setPreferences({ ...preferences, [next]: readDisplay(view, next) });
    }
    if (grouping !== "none" && board !== (next === "kanban")) setPage(1);
    setLayout(next);
    saveLayout(view, next);
  }

  function changeDisplay(next) {
    const defaults = layout === "table" ? tableDefaults : displayDefaults;
    setPreferences({ ...preferences, [layout]: next ?? defaults });
    saveDisplay(view, layout, next);
  }

  const isWatchedView = view === "watched";
  const [filters, setFilters] = useState({});
  const [sort, setSort] = useState(isWatchedView ? "-lastWatched" : "-added");
  const hasActiveFilters = activeFilters(filters).length > 0;

  function changeFilters(next) {
    setFilters(next);
    setPage(1);
  }

  function changeSort(next) {
    setSort(next);
    setPage(1);
  }

  // Determine membership independently
  // of search, filters and sorting.
  const library = useMemo(() => {
    return items.filter((item) => {
      if (item.mediaType !== "movie" && item.mediaType !== "tv") {
        return false;
      }

      return isWatchedView ? hasWatched(item) : item.inWatchlist;
    });
  }, [items, isWatchedView]);

  const genres = useMemo(() => {
    return [...new Set(library.flatMap((item) => item.genres || []))].sort(
      (a, b) => a.localeCompare(b),
    );
  }, [library]);

  // Overall statistics ignore all filters.
  const statistics = useMemo(() => calculateLibraryStats(library), [library]);

  const filtered = useMemo(() => filterLibrary(library, filters), [library, filters]);
  const filteredStatistics = useMemo(() => calculateLibraryStats(filtered), [filtered]);
  const sorted = useMemo(() => sortLibrary(filtered, sort), [filtered, sort]);

  const selection = useBulkSelection(library, draft);
  const groups = useMemo(() => groupLibrary(sorted, mode), [sorted, mode]);
  const count = groups.reduce((sum, group) => sum + group.items.length, 0);
  const totalPages = Math.max(1, Math.ceil(count / pageSize));
  const currentPage = Math.min(page, totalPages);
  const start = (currentPage - 1) * pageSize;
  const sections = pageGroups(groups, start, pageSize);
  const visible = sections.flatMap(group => group.visible);

  function renderItems(entries) {
    const props = { items: entries, settings, selection };
    if (board) return <KanbanBoard {...props} all={sorted} />;
    if (layout === "compact") return <CompactList {...props} />;
    if (layout === "table") return <LibraryTable {...props} sort={sort} onSort={changeSort} />;
    return (
      <div className={`media-grid library-${layout}`} style={displayStyle(settings)}
        data-size={settings.size} data-spacing={settings.spacing} data-density={settings.density}>
        {entries.map(item => (
          <LibraryCard key={item._id} item={item} view={view} layout={layout}
            settings={settings} selection={selection} />
        ))}
      </div>
    );
  }

  function changePageSize(event) {
    const size = Number(event.target.value);
    setPageSize(size);
    setPage(1);
    savePageSize(view, size);
  }

  function goToPage(next) {
    setPage(next);
    resultsRef.current.focus({ preventScroll: true });
    resultsRef.current.scrollIntoView({ block: "start" });
  }

  function resetFilters() {
    changeFilters({});
  }

  if (loading) {
    return (
      <LoadingState
        message={
          isWatchedView
            ? "Loading your watched history..."
            : "Loading your Watchlist..."
        }
      />
    );
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load your library"
        message={error}
        onRetry={refresh}
      />
    );
  }

  return (
    <div className="combined-library">
      <div className="library-heading">
        <div>
          <h1>{isWatchedView ? "Watched" : "Watchlist"}</h1>

          <p className="muted">
            {isWatchedView
              ? "Movies and series you have watched."
              : "Your tracked movies and series, including completed and pending titles."}
          </p>
        </div>

        <button onClick={refresh}>Refresh library</button>
      </div>

      <LibraryStatistics stats={statistics} view={view} />

      <AdvancedLibraryFilters
        view={view}
        genres={genres}
        filters={filters}
        onChange={changeFilters}
        sort={sort}
        onSort={changeSort}
      />

      {hasActiveFilters && (
        <LibraryStatistics stats={filteredStatistics} view={view} filtered />
      )}

      <div className="group-tools">
        {board ? (
          <small className="muted">Columns show totals across all matching pages.</small>
        ) : (
          <label>Group by
            <select value={grouping} onChange={event => changeGrouping(event.target.value)}>
              {Object.entries(groupingOptions).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
          </label>
        )}
        {mode !== "none" && (
          <>
            <button onClick={() => setCollapsed(new Set())}>Expand all</button>
            <button onClick={() => setCollapsed(new Set(groups.map(group => group.key)))}>Collapse all</button>
          </>
        )}
        <button aria-pressed={selection.enabled} onClick={selection.toggleMode}
          disabled={!selection.enabled && !sorted.length && !selection.selected.length}>
          {selection.enabled ? "Exit selection" : selection.selected.length
            ? `Resume selection (${selection.selected.length})` : "Select"}
        </button>
      </div>
      {selection.enabled && <BulkActionToolbar selection={selection} page={visible} items={sorted} />}

      <div className="library-results-toolbar">
        <p
          className="muted result-count"
          role="status"
          aria-live="polite"
          ref={resultsRef}
          tabIndex={-1}
        >
          {visible.length > 0
            ? mode === "genre"
              ? `Entries ${start + 1}–${start + visible.length} of ${count} · ${sorted.length} unique`
              : `Showing ${start + 1}–${start + visible.length} of ${sorted.length}`
            : "0"}{" "}
          {hasActiveFilters && "matching "}{sorted.length === 1 ? "title" : "titles"}
        </p>

        <div className="library-display-tools">
          <label className="library-page-size">
            Titles per page
            <select value={pageSize} onChange={changePageSize}>
              {pageSizes.map((size) => <option key={size}>{size}</option>)}
            </select>
          </label>
          <button
            type="button"
            aria-expanded={settingsOpen}
            aria-controls={settingsOpen ? "library-display" : undefined}
            onClick={() => setSettingsOpen(!settingsOpen)}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M3 7h4m6 0h8M3 17h8m6 0h4" />
              <circle cx="10" cy="7" r="3" /><circle cx="14" cy="17" r="3" />
            </svg>
            Display
          </button>
          <LibraryLayoutSwitcher view={view} layout={layout} onChange={changeLayout} />
        </div>
      </div>

      {settingsOpen && (
        <LibraryDisplaySettings layout={layout} settings={settings} onChange={changeDisplay} />
      )}

      {visible.length > 0 ? (
        mode === "none" ? renderItems(visible) : sections.map(group => (
          <LibraryGroup key={group.key} group={group} view={view} collapsed={collapsed.has(group.key)}
            onToggle={() => toggleGroup(group.key)}>
            {renderItems(group.visible)}
          </LibraryGroup>
        ))
      ) : (
        <EmptyState
          title={
            library.length
              ? "No matching titles"
              : isWatchedView
                ? "Nothing watched yet"
                : "Your Watchlist is empty"
          }
          message={
            library.length
              ? "Try changing your search or filters."
              : "Discover movies and series to start building your library."
          }
        >
          {library.length ? (
            <button type="button" onClick={resetFilters}>
              Reset filters
            </button>
          ) : (
            <Link className="state-action" to="/">
              Discover movies and series
            </Link>
          )}
        </EmptyState>
      )}
      {totalPages > 1 && (
        <nav
          className="pagination"
          aria-label={isWatchedView ? "Watched pages" : "Watchlist pages"}
        >
          <button
            disabled={currentPage === 1}
            onClick={() => goToPage(currentPage - 1)}
          >
            Previous
          </button>
          <span aria-live="polite" aria-atomic="true">
            Page {currentPage} of {totalPages}
          </span>
          <button
            disabled={currentPage === totalPages}
            onClick={() => goToPage(currentPage + 1)}
          >
            Next
          </button>
        </nav>
      )}
    </div>
  );
}
