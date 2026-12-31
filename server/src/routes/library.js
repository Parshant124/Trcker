import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { Media } from "../models/Media.js";
import { ApiError } from "../services/tmdb.js";
import { createLibrary } from "../services/library.js";
import { createSeriesLibrary } from "../services/seriesLibrary.js";
import { isMetadataStale } from "../utils/syncPolicy.js";

const addSchema = z
  .object({
    externalId: z.number().int().positive().safe(),

    mediaType: z.enum(["movie", "tv"]),

    inWatchlist: z.boolean().default(true),
  })
  .strict();

const watchlistSchema = z
  .object({
    inWatchlist: z.boolean(),
  })
  .strict();

const watchedSchema = z
  .object({
    isWatched: z.boolean(),
  })
  .strict();

function validate(schema, body) {
  const result = schema.safeParse(body);

  if (!result.success) {
    throw new ApiError(
      400,
      "INVALID_BODY",
      result.error.issues.map((issue) => issue.message).join("; "),
    );
  }

  return result.data;
}

function parseSeason(value) {
  const number = Number(value);

  if (!/^\d+$/.test(value) || !Number.isSafeInteger(number) || number < 1) {
    throw new ApiError(
      400,
      "INVALID_SEASON",
      "Season number must be a positive integer.",
    );
  }

  return number;
}

async function getMediaType(id) {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      "DATABASE_UNAVAILABLE",
      "Database is not connected.",
    );
  }

  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(400, "INVALID_ID", "Invalid library ID.");
  }

  const item = await Media.findById(id).select("mediaType").lean();

  if (!item) {
    throw new ApiError(
      404,
      "LIBRARY_NOT_FOUND",
      "Title not found in your library.",
    );
  }

  return item.mediaType;
}

export function createLibraryRouter({ tmdb }) {
  const router = Router();

  const movies = createLibrary({ tmdb });
  const series = createSeriesLibrary({ tmdb });
  const staleChecks = new Map();

  async function serviceFor(id) {
    const type = await getMediaType(id);

    return type === "tv" ? series : movies;
  }

  async function combinedList(view = "all") {
    const [movieItems, seriesItems] = await Promise.all([
      movies.list(view),
      series.list(view),
    ]);

    return [...movieItems, ...seriesItems].sort(
      (a, b) => new Date(b.addedAt || 0) - new Date(a.addedAt || 0),
    );
  }

  router.get("/", async (_req, res) => {
    res.json({
      success: true,
      data: await combinedList(),
    });
  });

  router.get("/watchlist", async (_req, res) => {
    res.json({
      success: true,
      data: await combinedList("watchlist"),
    });
  });

  router.get("/watched", async (_req, res) => {
    res.json({
      success: true,
      data: await combinedList("watched"),
    });
  });

  router.post("/", async (req, res) => {
    const body = validate(addSchema, req.body);

    const item =
      body.mediaType === "tv"
        ? await series.addSeries(body.externalId, body.inWatchlist)
        : await movies.addMovie(body.externalId, body.inWatchlist);

    res.status(200).json({
      success: true,
      data: item,
    });
  });

  router.get("/:id", async (req, res) => {
    const service = await serviceFor(req.params.id);

    res.json({
      success: true,
      data: await service.get(req.params.id),
    });
  });

  router.patch("/:id/watchlist", async (req, res) => {
    const body = validate(watchlistSchema, req.body);

    const service = await serviceFor(req.params.id);

    res.json({
      success: true,

      data: await service.setWatchlist(req.params.id, body.inWatchlist),
    });
  });

  // Existing movie-only watched endpoint.
  router.patch("/:id/watched", async (req, res) => {
    const body = validate(watchedSchema, req.body);

    if ((await getMediaType(req.params.id)) !== "movie") {
      throw new ApiError(
        400,
        "INVALID_MEDIA_TYPE",
        "Use the series progress endpoint.",
      );
    }

    res.json({
      success: true,

      data: await movies.setWatched(req.params.id, body.isWatched),
    });
  });

  router.get("/:id/episodes", async (req, res) => {
    const seasonNumber =
      req.query.season == null ? null : parseSeason(req.query.season);

    res.json({
      success: true,

      data: await series.episodes(req.params.id, seasonNumber),
    });
  });

  router.patch("/:id/episodes/:episodeId", async (req, res) => {
    const body = validate(watchedSchema, req.body);

    res.json({
      success: true,

      data: await series.setEpisodeWatched(
        req.params.id,
        req.params.episodeId,
        body.isWatched,
      ),
    });
  });

  router.patch("/:id/seasons/:seasonNumber/progress", async (req, res) => {
    const body = validate(watchedSchema, req.body);

    const seasonNumber = parseSeason(req.params.seasonNumber);

    res.json({
      success: true,

      data: await series.setSeasonWatched(
        req.params.id,
        seasonNumber,
        body.isWatched,
      ),
    });
  });

  router.patch(
    "/:id/seasons/:seasonNumber/progress-through",
    async (req, res) => {
      const seasonNumber = parseSeason(req.params.seasonNumber);

      const data = await series.setSeasonsThroughWatched(
        req.params.id,
        seasonNumber,
      );

      res.json({
        success: true,
        data,
      });
    },
  );

  router.patch("/:id/progress", async (req, res) => {
    const body = validate(watchedSchema, req.body);

    res.json({
      success: true,

      data: await series.setSeriesWatched(req.params.id, body.isWatched),
    });
  });

  router.post("/:id/sync", async (req, res) => {
    const service = await serviceFor(req.params.id);

    res.json({
      success: true,

      data: await service.sync(req.params.id),
    });
  });

  router.post("/:id/sync-if-stale", async (req, res) => {
    const id = req.params.id;

    let pending = staleChecks.get(id);

    if (!pending) {
      pending = (async () => {
        const service = await serviceFor(id);

        const current = await service.get(id);

        if (!isMetadataStale(current)) {
          return {
            synced: false,
            reason: "Metadata is current",
            item: current,
          };
        }

        const updated = await service.sync(id);

        return {
          synced: true,
          reason: "Stale metadata refreshed",
          item: updated,
        };
      })();

      staleChecks.set(id, pending);
    }

    try {
      const data = await pending;

      res.json({
        success: true,
        data,
      });
    } finally {
      if (staleChecks.get(id) === pending) {
        staleChecks.delete(id);
      }
    }
  });

  router.delete("/:id", async (req, res) => {
    const service = await serviceFor(req.params.id);

    res.json({
      success: true,

      data: await service.remove(req.params.id),
    });
  });

  return router;
}
