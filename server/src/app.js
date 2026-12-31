import express from "express";
import { createTmdb, ApiError } from "./services/tmdb.js";
import { createLibraryRouter } from "./routes/library.js";
import { createLibrary } from "./services/library.js";
import { isReleased } from "./utils/episodes.js";
import { createSeriesLibrary } from "./services/seriesLibrary.js";
import { createStats } from "./services/stats.js";

export function createApp({
  databaseStatus = () => "not configured",
  tmdb = createTmdb({ token: process.env.TMDB_READ_ACCESS_TOKEN }),
} = {}) {
  const stats = createStats({ tmdb });
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "100kb" }));
  app.get("/api/v1/health", (_req, res) =>
    res.json({
      success: true,
      data: { server: "online", database: databaseStatus() },
    }),
  );
  app.get("/api/v1/discover/trending/:type", async (req, res) => {
    const type = { movies: "movie", series: "tv" }[req.params.type];
    if (!["movie", "tv"].includes(type))
      throw new ApiError(400, "INVALID_TYPE", "Use movies or series.");
    res.json({ success: true, data: await tmdb.trending(type) });
  });
  app.get("/api/v1/discover/search", async (req, res) => {
    const { q, type = "all", page = "1" } = req.query;
    if (
      typeof q !== "string" ||
      !q.trim() ||
      q.length > 200 ||
      !["all", "movie", "tv"].includes(type) ||
      typeof page !== "string" ||
      !/^\d+$/.test(page) ||
      Number(page) < 1 ||
      Number(page) > 667
    )
      throw new ApiError(
        400,
        "INVALID_QUERY",
        "Provide a search query, valid type and page (1–667).",
      );
    const { items, ...meta } = await tmdb.search(q.trim(), type, Number(page));
    res.json({ success: true, data: items, meta });
  });

  const library = createLibrary({ tmdb });
  const seriesLibrary = createSeriesLibrary({ tmdb });

  app.get("/api/v1/discover/movie/:externalId", async (req, res) => {
    const externalId = Number(req.params.externalId);

    if (
      !/^\d+$/.test(req.params.externalId) ||
      !Number.isSafeInteger(externalId) ||
      externalId < 1
    ) {
      throw new ApiError(400, "INVALID_ID", "Invalid TMDB movie ID.");
    }

    const movie = await tmdb.movieDetails(externalId);

    const saved =
      databaseStatus() === "connected"
        ? await library.findByExternalId(externalId)
        : null;

    res.json({
      success: true,
      data: {
        ...movie,
        runtimeMinutes: saved 
          ? saved.runtimeMinutes 
          : movie.runtimeMinutes,
        library: saved
          ? {
              id: saved._id,
              inWatchlist: saved.inWatchlist,
              isWatched: saved.isWatched,
              watchedAt: saved.watchedAt,
            }
          : null,
      },
    });
  });

  function parsePositiveInteger(value, label) {
    const number = Number(value);

    if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < 1) {
      throw new ApiError(
        400,
        "INVALID_PARAMETER",
        `${label} must be a positive integer.`,
      );
    }

    return number;
  }

  app.get("/api/v1/discover/series/:externalId", async (req, res) => {
    const externalId = parsePositiveInteger(
      req.params.externalId,
      "TMDB series ID",
    );

    const series = await tmdb.seriesDetails(externalId);

    const databaseAvailable = databaseStatus() === "connected";

    const saved = databaseAvailable
      ? await seriesLibrary.findByExternalId(externalId)
      : null;

    res.json({
      success: true,

      data: {
        ...series,

        databaseAvailable,

        library: saved
          ? {
              id: saved._id,

              inWatchlist: saved.inWatchlist,

              lastSyncedAt: saved.lastSyncedAt,

              progress: saved.progress,
            }
          : null,
      },
    });
  });

  app.get(
    "/api/v1/discover/series/:externalId/season/:seasonNumber",
    async (req, res) => {
      const externalId = parsePositiveInteger(
        req.params.externalId,
        "TMDB series ID",
      );

      const seasonNumber = parsePositiveInteger(
        req.params.seasonNumber,
        "Season number",
      );

      const season = await tmdb.seasonDetails(externalId, seasonNumber);

      const databaseAvailable = databaseStatus() === "connected";

      const saved = databaseAvailable
        ? await seriesLibrary.findByExternalId(externalId)
        : null;

      const storedEpisodes = saved
        ? await seriesLibrary.episodes(saved._id, seasonNumber)
        : [];

      const storedByExternalId = new Map(
        storedEpisodes.map((episode) => [episode.externalEpisodeId, episode]),
      );

      const freshIds = new Set(
        season.episodes.map((episode) => episode.externalEpisodeId),
      );

      const mergedEpisodes = season.episodes.map((episode) => {
        const stored = storedByExternalId.get(episode.externalEpisodeId);

        return {
          ...episode,

          id: stored?._id || null,

          seasonNumber: stored?.seasonNumber ?? episode.seasonNumber,

          episodeNumber: stored?.episodeNumber ?? episode.episodeNumber,

          airDate: stored ? stored.airDate : episode.airDate,

          runtimeMinutes: stored
            ? stored.runtimeMinutes
            : episode.runtimeMinutes,

          runtimeSource: stored ? stored.runtimeSource : episode.runtimeSource,

          isReleased: isReleased(stored || episode),

          isWatched: stored?.isWatched || false,

          watchedAt: stored?.watchedAt || null,

          metadataMissing: false,
        };
      });

      // Include saved historical records that are
      // currently missing from TMDB's season response.
      for (const stored of storedEpisodes) {
        if (freshIds.has(stored.externalEpisodeId)) {
          continue;
        }

        mergedEpisodes.push({
          ...stored,

          id: stored._id,

          overview: "",
          stillPath: null,
          rating: null,

          metadataMissing: true,
        });
      }

      mergedEpisodes.sort((a, b) => a.episodeNumber - b.episodeNumber);

      res.json({
        success: true,

        data: {
          ...season,

          databaseAvailable,

          libraryId: saved?._id || null,

          episodes: mergedEpisodes,
        },
      });
    },
  );

  app.use("/api/v1/library", createLibraryRouter({ tmdb }));

  app.get(
    '/api/v1/stats/overview',
    async (_req, res) => {
      res.json({
        success: true,
        data: await stats.overview()
      });
    }
  );

  app.get(
    '/api/v1/stats/watchlist',
    async (_req, res) => {
      res.json({
        success: true,
        data: await stats.watchlist()
      });
    }
  );

  app.get(
    '/api/v1/stats/watched',
      async (_req, res) => {
      res.json({
        success: true,
        data: await stats.watched()
      });
    }
  );

  app.use((_req, res) =>
    res.status(404).json({
      success: false,
      error: { code: "NOT_FOUND", message: "Route not found" },
    }),
  );

  app.use((err, _req, res, _next) => {
    if (err instanceof ApiError)
      return res.status(err.status).json({
        success: false,
        error: { code: err.code, message: err.message },
      });
    const status =
      err.type === "entity.parse.failed"
        ? 400
        : err.type === "entity.too.large"
          ? 413
          : 500;
    res.status(status).json({
      success: false,
      error: {
        code: status === 500 ? "INTERNAL_ERROR" : "INVALID_REQUEST",
        message:
          status === 500 ? "Unexpected server error" : "Invalid request body",
      },
    });
  });
  return app;
}
