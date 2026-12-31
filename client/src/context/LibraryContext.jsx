import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";

import { api } from "../services/api.js";

const LibraryContext = createContext(null);

export function LibraryProvider({ children }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const data = await api("/library");
      setItems(data);
      return data;
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function findMovie(externalId) {
    return (
      items.find(
        (item) =>
          item.mediaType === "movie" && item.externalId === Number(externalId),
      ) || null
    );
  }

  function findSeries(externalId) {
    return items.find(
      (item) =>
        item.mediaType === "tv" && item.externalId === Number(externalId),
    );
  }

  function saveLocal(movie) {
    setItems((previous) => [
      movie,
      ...previous.filter((item) => item._id !== movie._id),
    ]);

    return movie;
  }

  async function ensureMovie(externalId) {
    const existing = findMovie(externalId);

    if (existing) return existing;

    const movie = await api("/library", {
      method: "POST",
      body: JSON.stringify({
        externalId: Number(externalId),
        mediaType: "movie",
        inWatchlist: false,
      }),
    });

    return saveLocal(movie);
  }

  async function setWatchlist(externalId, value) {
    const movie = await ensureMovie(externalId);

    const updated = await api(`/library/${movie._id}/watchlist`, {
      method: "PATCH",
      body: JSON.stringify({
        inWatchlist: value,
      }),
    });

    return saveLocal(updated);
  }

  async function setWatched(externalId, value) {
    const movie = await ensureMovie(externalId);

    const updated = await api(`/library/${movie._id}/watched`, {
      method: "PATCH",
      body: JSON.stringify({
        isWatched: value,
      }),
    });

    return saveLocal(updated);
  }

  async function syncMovie(id) {
    const movie = await api(`/library/${id}/sync`, { method: "POST" });

    return saveLocal(movie);
  }

  async function deleteMovie(id) {
    await api(`/library/${id}`, {
      method: "DELETE",
    });

    setItems((previous) => previous.filter((item) => item._id !== id));
  }

  async function ensureSeries(externalId) {
    const existing = findSeries(externalId);

    if (existing) return existing;

    const series = await api("/library", {
      method: "POST",
      body: JSON.stringify({
        externalId: Number(externalId),
        mediaType: "tv",
        inWatchlist: false,
      }),
    });

    return saveLocal(series);
  }

  async function setSeriesWatchlist(externalId, value) {
    const existing = findSeries(externalId);

    if (!existing && !value) return null;

    if (!existing) {
      const series = await api("/library", {
        method: "POST",
        body: JSON.stringify({
          externalId: Number(externalId),
          mediaType: "tv",
          inWatchlist: true,
        }),
      });

      return saveLocal(series);
    }

    const updated = await api(`/library/${existing._id}/watchlist`, {
      method: "PATCH",
      body: JSON.stringify({
        inWatchlist: value,
      }),
    });

    return saveLocal(updated);
  }

  async function setEpisodeWatched(externalId, externalEpisodeId, value) {
    const series = await ensureSeries(externalId);

    let episodes = await api(`/library/${series._id}/episodes`);

    let episode = episodes.find(
      (item) => item.externalEpisodeId === Number(externalEpisodeId),
    );

    // A newly released episode may not
    // exist in the local database yet.
    if (!episode || (value && !episode.isReleased)) {
      await syncSeries(series._id);

      episodes = await api(`/library/${series._id}/episodes`);

      episode = episodes.find(
        (item) => item.externalEpisodeId === Number(externalEpisodeId),
      );
    }

    if (!episode) {
      throw new Error("Episode not found after synchronization.");
    }

    if (value && !episode.isReleased) {
      throw new Error("This episode has not been released.");
    }

    const updated = await api(
      `/library/${series._id}/episodes/${episode._id}`,
      {
        method: "PATCH",
        body: JSON.stringify({
          isWatched: value,
        }),
      },
    );

    return saveLocal(updated);
  }

  async function setSeasonWatched(externalId, seasonNumber, value) {
    let series = await ensureSeries(externalId);

    if (value) {
      series = await syncSeries(series._id);
    }

    const updated = await api(
      `/library/${series._id}/seasons/${seasonNumber}/progress`,
      {
        method: "PATCH",
        body: JSON.stringify({
          isWatched: value,
        }),
      },
    );

    return saveLocal(updated);
  }

  async function setSeriesWatched(externalId, value) {
    let series = await ensureSeries(externalId);

    if (value) {
      series = await syncSeries(series._id);
    }

    const updated = await api(`/library/${series._id}/progress`, {
      method: "PATCH",
      body: JSON.stringify({
        isWatched: value,
      }),
    });

    return saveLocal(updated);
  }

  async function syncSeries(id) {
    const updated = await api(`/library/${id}/sync`, { method: "POST" });

    return saveLocal(updated);
  }

  async function deleteSeries(id) {
    await api(`/library/${id}`, {
      method: "DELETE",
    });

    setItems((previous) => previous.filter((item) => item._id !== id));
  }

  const syncIfStale = useCallback(async (id, signal) => {
    const result = await api(`/library/${id}/sync-if-stale`, {
      method: "POST",
      signal,
    });

    if (!signal?.aborted && result.item) {
      setItems((previous) =>
        previous.map((item) => (item._id === id ? result.item : item)),
      );
    }

    return result;
  }, []);

  return (
    <LibraryContext.Provider
      value={{
        items,
        loading,
        error,
        refresh,
        findMovie,
        setWatchlist,
        setWatched,
        syncMovie,
        deleteMovie,
        findSeries,
        setSeriesWatchlist,
        setEpisodeWatched,
        setSeasonWatched,
        setSeriesWatched,
        syncSeries,
        deleteSeries,
        syncIfStale,
      }}
    >
      {children}
    </LibraryContext.Provider>
  );
}

export function useLibrary() {
  const context = useContext(LibraryContext);

  if (!context) {
    throw new Error("useLibrary requires LibraryProvider");
  }

  return context;
}
