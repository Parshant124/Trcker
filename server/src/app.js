import express from "express";
import { createTmdb, ApiError } from "./services/tmdb.js";
export function createApp({
  databaseStatus = () => "not configured",
  tmdb = createTmdb({ token: process.env.TMDB_READ_ACCESS_TOKEN }),
} = {}) {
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
      Number(page) > 500
    )
      throw new ApiError(
        400,
        "INVALID_QUERY",
        "Provide a search query, valid type and page (1–500).",
      );
    const { items, ...meta } = await tmdb.search(q.trim(), type, Number(page));
    res.json({ success: true, data: items, meta });
  });
  app.use((_req, res) =>
    res
      .status(404)
      .json({
        success: false,
        error: { code: "NOT_FOUND", message: "Route not found" },
      }),
  );
  app.use((err, _req, res, _next) => {
    if (err instanceof ApiError)
      return res
        .status(err.status)
        .json({
          success: false,
          error: { code: err.code, message: err.message },
        });
    const status =
      err.type === "entity.parse.failed"
        ? 400
        : err.type === "entity.too.large"
          ? 413
          : 500;
    res
      .status(status)
      .json({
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
