import { useRef, useState } from "react";
import { useLibrary } from "../context/LibraryContext.jsx";

// Keep confirmation and availability checks next to the operations they guard.
export function createMediaActions(media, library, {
  discovery = false, onSync, lock, setState, confirm = (text) => window.confirm(text),
}) {
  const { item, saved, isMovie, inWatchlist, fullyWatched, progress } = media;
  const id = Number(item.externalId);
  const disabled = library.loading || Boolean(library.error);
  const canMarkAll = !isMovie && progress?.pendingEpisodes > 0;
  const canReset = !isMovie && progress?.watchedEpisodes > 0;
  const canToggle = isMovie || (discovery && progress?.totalEpisodes !== 0);

  async function perform(action, message) {
    if (disabled || lock.current || (message && !confirm(message))) return;
    lock.current = true;
    setState({ busy: true, error: null });
    let error = null;
    try {
      await action();
      if (discovery) await library.refresh();
    } catch (err) {
      error = err.message;
      // A sync or creation may have succeeded before the final write failed.
      if (discovery || !isMovie) await library.refresh();
    } finally {
      lock.current = false;
      setState({ busy: false, error });
    }
  }

  function setSeriesProgress(value) {
    const markMessage = discovery
      ? "Mark all released regular episodes of this series as watched?"
      : `Mark all released episodes of "${item.title}" as watched?`;
    const resetMessage = discovery
      ? "Reset all watched episode progress for this series?"
      : `Reset all watched progress for "${item.title}"?`;
    return perform(
      () => library.setSeriesWatched(id, value),
      value ? markMessage : resetMessage,
    );
  }

  return {
    disabled,
    canMarkAll,
    canReset,
    canToggle,
    toggleWatchlist() {
      const update = isMovie ? library.setWatchlist : library.setSeriesWatchlist;
      return perform(() => update(id, !inWatchlist));
    },
    toggleWatched() {
      if (!canToggle) return;
      if (!isMovie) return setSeriesProgress(!fullyWatched);
      return perform(
        () => library.setWatched(id, !fullyWatched),
        fullyWatched && "Mark this movie as unwatched?",
      );
    },
    markAllWatched() {
      if (canMarkAll) return setSeriesProgress(true);
    },
    resetProgress() {
      if (canReset) return setSeriesProgress(false);
    },
    sync() {
      if (!saved) return;
      return perform(async () => {
        if (isMovie) await library.syncMovie(saved._id);
        else await library.syncSeries(saved._id);
        await onSync?.();
      });
    },
    remove() {
      if (!saved) return;
      const message = isMovie
        ? `Permanently delete "${saved.title}" from your library? This also removes its watched history.`
        : `Permanently delete "${saved.title}" and all its episode history?`;
      const remove = isMovie ? library.deleteMovie : library.deleteSeries;
      return perform(() => remove(saved._id), message);
    },
  };
}

export function useMediaActions(media, options) {
  const library = useLibrary();
  const lock = useRef(false);
  const [state, setState] = useState({ busy: false, error: null });
  const actions = createMediaActions(media, library, { ...options, lock, setState });
  return {
    ...actions,
    ...state,
    disabled: state.busy || actions.disabled,
    libraryError: library.error,
  };
}
