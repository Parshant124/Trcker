import { Router } from "express";
import { z } from "zod";
import { ApiError } from "../services/tmdb.js";
import { createLibrary } from "../services/library.js";

const addSchema = z
  .object({
    externalId: z.number().int().positive().safe(),
    mediaType: z.literal("movie"),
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

export function createLibraryRouter({ tmdb }) {
  const router = Router();
  const library = createLibrary({ tmdb });

  router.get("/", async (_req, res) => {
    res.json({
      success: true,
      data: await library.list(),
    });
  });

  router.get("/watchlist", async (_req, res) => {
    res.json({
      success: true,
      data: await library.list("watchlist"),
    });
  });

  router.get("/watched", async (_req, res) => {
    res.json({
      success: true,
      data: await library.list("watched"),
    });
  });

  router.post("/", async (req, res) => {
    const body = validate(addSchema, req.body);

    const movie = await library.addMovie(body.externalId, body.inWatchlist);

    res.status(200).json({
      success: true,
      data: movie,
    });
  });

  router.get("/:id", async (req, res) => {
    res.json({
      success: true,
      data: await library.get(req.params.id),
    });
  });

  router.patch("/:id/watchlist", async (req, res) => {
    const body = validate(watchlistSchema, req.body);

    res.json({
      success: true,
      data: await library.setWatchlist(req.params.id, body.inWatchlist),
    });
  });

  router.patch("/:id/watched", async (req, res) => {
    const body = validate(watchedSchema, req.body);

    res.json({
      success: true,
      data: await library.setWatched(req.params.id, body.isWatched),
    });
  });

  router.post("/:id/sync", async (req, res) => {
    res.json({
      success: true,
      data: await library.sync(req.params.id),
    });
  });

  router.delete("/:id", async (req, res) => {
    res.json({
      success: true,
      data: await library.remove(req.params.id),
    });
  });

  return router;
}
