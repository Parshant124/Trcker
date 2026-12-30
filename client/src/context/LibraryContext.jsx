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
