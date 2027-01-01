import mongoose from "mongoose";

import { Media } from "../models/Media.js";
import { Episode } from "../models/Episode.js";
import { ApiError } from "./tmdb.js";
import { prepareEpisodeSnapshot } from "../utils/episodeSnapshot.js";
import {
  todayDate,
  isReleased,
  averageRuntime,
  resolveRuntime,
  calculateProgress,
} from "../utils/episodes.js";

function requireDatabase() {
  if (mongoose.connection.readyState !== 1) {
    throw new ApiError(
      503,
      "DATABASE_UNAVAILABLE",
      "Database is not connected.",
    );
  }
}

function validateId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    throw new ApiError(400, "INVALID_ID", "Invalid library ID.");
  }
}

async function getSeries(id, session = null) {
  requireDatabase();
  validateId(id);

  const series = await Media.findOne({
    _id: id,
    mediaType: "tv",
  }).session(session);

  if (!series) {
    throw new ApiError(
      404,
      "SERIES_NOT_FOUND",
      "Series not found in your library.",
    );
  }

  return series;
}

async function getEpisodes(seriesId, session = null) {
  return Episode.find({ seriesId })
    .sort({
      seasonNumber: 1,
      episodeNumber: 1,
    })
    .session(session)
    .lean();
}

function seriesMetadata(series) {
  return {
    externalId: series.externalId,
    mediaType: "tv",

    title: series.title,
    overview: series.overview,

    posterPath: series.posterPath,
    backdropPath: series.backdropPath,

    genres: series.genres,
    releaseDate: series.releaseDate,

    rating: series.rating,
    voteCount: series.voteCount,

    seriesStatus: series.seriesStatus,
    numberOfSeasons: series.numberOfSeasons,

    lastSyncedAt: new Date(),
  };
}

async function transaction(callback) {
  requireDatabase();

  const session = await mongoose.startSession();

  try {
    return await session.withTransaction(() => callback(session));
  } finally {
    await session.endSession();
  }
}

function seriesResponse(series, episodes, today = todayDate()) {
  const progress = calculateProgress(episodes, series.seriesStatus, today);
  const { watchlistSource, ...item } = series.toObject();

  // Preserve explicit choices, legacy membership and membership on full reset.
  if (watchlistSource === "automatic" && progress.watchedEpisodes > 0) {
    item.inWatchlist = progress.status !== "Completed";
  }
  return { ...item, progress };
}

async function buildResponse(series, session = null) {
  return seriesResponse(series, await getEpisodes(series._id, session));
}

async function reconcileMembership(series, session) {
  const result = await buildResponse(series, session);
  if (series.inWatchlist !== result.inWatchlist) {
    series.inWatchlist = result.inWatchlist;
  }
  if (series.isModified()) await series.save({ session });
  result.updatedAt = series.updatedAt;
  return result;
}

export function createSeriesLibrary({ tmdb }) {
  // Serialize operations on the same series
  // within this local backend process.
  const queues = new Map();

  async function withSeriesLock(externalId, callback) {
    const previous = queues.get(externalId) || Promise.resolve();

    const current = previous.catch(() => {}).then(callback);

    queues.set(externalId, current);

    try {
      return await current;
    } finally {
      if (queues.get(externalId) === current) {
        queues.delete(externalId);
      }
    }
  }

  async function withIdLock(id, callback) {
    const series = await getSeries(id);

    return withSeriesLock(series.externalId, callback);
  }

  async function fetchSnapshot(externalId) {
    const series = await tmdb.seriesDetails(externalId);

    const episodes = [];
    const incompleteSeasons = [];

    const batchSize = 3;

    for (let index = 0; index < series.seasons.length; index += batchSize) {
      const batch = series.seasons.slice(index, index + batchSize);

      const results = await Promise.all(
        batch.map((season) =>
          tmdb.seasonDetails(externalId, season.seasonNumber),
        ),
      );

      results.forEach((result, position) => {
        const expected = batch[position];

        if (
          result.seasonNumber !== expected.seasonNumber ||
          !Array.isArray(result.episodes)
        ) {
          throw new ApiError(
            502,
            "INVALID_SEASON_METADATA",
            "TMDB returned invalid season metadata.",
          );
        }

        if (result.episodes.length < expected.episodeCount) {
          incompleteSeasons.push(expected.seasonNumber);
        }

        episodes.push(...result.episodes);
      });
    }

    return {
      series,
      episodes,
      incompleteSeasons,
    };
  }

  async function saveSnapshot(snapshot, seriesId, session) {
    const { series, episodes, incompleteSeasons } = snapshot;

    const existing = await getEpisodes(seriesId, session);

    let prepared;

    try {
      prepared = prepareEpisodeSnapshot({
        incoming: episodes,
        existing,

        seriesAverage: series.seriesAverageRuntime,

        incompleteSeasons,

        seasonCount: series.seasons.length,
      });
    } catch (error) {
      throw new ApiError(502, "UNSAFE_METADATA_SNAPSHOT", error.message);
    }

    const operations = prepared.episodes.map((episode) => ({
      updateOne: {
        filter: {
          seriesId,

          externalEpisodeId: episode.externalEpisodeId,
        },

        update: {
          $set: {
            seasonNumber: episode.seasonNumber,

            episodeNumber: episode.episodeNumber,

            title: episode.title,

            airDate: episode.airDate,

            runtimeMinutes: episode.runtimeMinutes,

            runtimeSource: episode.runtimeSource,
          },

          $setOnInsert: {
            isWatched: false,
            watchedAt: null,
          },
        },

        upsert: true,
      },
    }));

    if (operations.length > 0) {
      await Episode.bulkWrite(operations, {
        ordered: true,
        session,
      });
    }

    let removedStaleEpisodes = 0;

    if (prepared.removedIds.length > 0) {
      const result = await Episode.deleteMany(
        {
          seriesId,

          _id: {
            $in: prepared.removedIds,
          },

          isWatched: false,
        },
        { session },
      );

      removedStaleEpisodes = result.deletedCount;
    }

    return {
      fetchedEpisodes: episodes.length,

      retainedWatchedEpisodes: prepared.retainedWatchedEpisodes,

      retainedIncompleteEpisodes: prepared.retainedIncompleteEpisodes,

      removedStaleEpisodes,

      incompleteSeasons: incompleteSeasons || [],

      episodeAverage: prepared.episodeAverage,
    };
  }

  async function updateProgress(id, value, selector = {}) {
    return withIdLock(id, () =>
      transaction(async (session) => {
        const series = await getSeries(id, session);

        const episodes = await getEpisodes(series._id, session);

        const today = todayDate();

        const selected = episodes.filter(
          (episode) =>
            (selector.seasonNumber === undefined ||
              episode.seasonNumber === selector.seasonNumber) &&
            (selector.episodeId === undefined ||
              String(episode._id) === selector.episodeId) &&
            (selector.throughSeason === undefined ||
              episode.seasonNumber <= selector.throughSeason),
        );

        if (selector.episodeId != null && !selected.length) {
          throw new ApiError(
            404,
            "EPISODE_NOT_FOUND",
            "Episode not found in this series.",
          );
        }

        if (selector.seasonNumber != null && !selected.length) {
          throw new ApiError(
            404,
            "SEASON_NOT_FOUND",
            "Season not found in this series.",
          );
        }

        // Marking watched requires a released
        // episode. Resetting can also clear
        // previously watched, re-dated episodes.
        const eligible = value
          ? selected.filter((episode) => isReleased(episode, today))
          : selected;

        if (value && selector.episodeId != null && !eligible.length) {
          throw new ApiError(
            400,
            "EPISODE_NOT_RELEASED",
            "This episode has not been released.",
          );
        }

        const changed = eligible.filter(
          (episode) => episode.isWatched !== value,
        );

        if (changed.length) {
          await Episode.updateMany(
            {
              seriesId: series._id,

              _id: {
                $in: changed.map((episode) => episode._id),
              },

              isWatched: !value,
            },
            {
              $set: {
                isWatched: value,

                watchedAt: value ? new Date() : null,
              },
            },
            { session },
          );
        }

        // Legacy records outside Watchlist with history may have been removed.
        if (
          value && changed.length && !series.watchlistSource &&
          !series.inWatchlist && !episodes.some((episode) => episode.isWatched)
        ) {
          series.watchlistSource = "automatic";
        }

        return {
          ...(await reconcileMembership(series, session)),

          updatedEpisodes: changed.length,
        };
      }),
    );
  }

  return {
    async addSeries(externalId, inWatchlist = true) {
      requireDatabase();

      return withSeriesLock(externalId, async () => {
        const existing = await Media.findOne({
          externalId,
          mediaType: "tv",
        });

        if (existing) {
          if (inWatchlist && existing.watchlistSource !== "manual") {
            existing.inWatchlist = true;
            existing.watchlistSource = "manual";
            await existing.save();
          }

          return buildResponse(existing);
        }

        // Finish all external requests
        // before opening a transaction.
        const snapshot = await fetchSnapshot(externalId);

        return transaction(async (session) => {
          const series = await Media.findOneAndUpdate(
            {
              externalId,
              mediaType: "tv",
            },
            {
              $setOnInsert: {
                ...seriesMetadata(snapshot.series),

                inWatchlist,
                watchlistSource: inWatchlist ? "manual" : "automatic",
                isWatched: false,
                watchedAt: null,
                addedAt: new Date(),
              },
            },
            {
              upsert: true,
              new: true,
              runValidators: true,
              setDefaultsOnInsert: true,
              session,
            },
          );

          await saveSnapshot(snapshot, series._id, session);

          return buildResponse(series, session);
        });
      });
    },

    async get(id) {
      const series = await getSeries(id);
      return buildResponse(series);
    },

    async findByExternalId(externalId) {
      requireDatabase();

      const series = await Media.findOne({
        externalId,
        mediaType: "tv",
      });

      return series ? buildResponse(series) : null;
    },

    async list(view = "all") {
      requireDatabase();

      const filter = {
        mediaType: "tv",
      };

      if (view === "watchlist") {
        // A stored future episode can become eligible without another write.
        filter.$or = [{ inWatchlist: true }, { watchlistSource: "automatic" }];
      }

      const series = await Media.find(filter).sort({
        addedAt: -1,
        _id: -1,
      });

      if (!series.length) return [];

      // One episode query for the entire
      // series library, not one per series.
      const episodes = await Episode.find({
        seriesId: {
          $in: series.map((item) => item._id),
        },
      }).lean();

      const grouped = new Map();

      for (const episode of episodes) {
        const key = String(episode.seriesId);

        if (!grouped.has(key)) {
          grouped.set(key, []);
        }

        grouped.get(key).push(episode);
      }

      const today = todayDate();

      const results = series.map((item) =>
        seriesResponse(item, grouped.get(String(item._id)) || [], today),
      );

      if (view === "watchlist") return results.filter((item) => item.inWatchlist);

      if (view === "watched") {
        return results.filter((item) => item.progress.watchedEpisodes > 0);
      }

      return results;
    },

    async setWatchlist(id, value) {
      return withIdLock(id, async () => {
        const series = await getSeries(id);

        series.inWatchlist = value;
        series.watchlistSource = value ? "manual" : "removed";
        await series.save();

        return buildResponse(series);
      });
    },

    async episodes(id, seasonNumber = null) {
      const series = await getSeries(id);

      const episodes = await getEpisodes(series._id);

      const today = todayDate();

      return episodes
        .filter(
          (episode) =>
            seasonNumber == null || episode.seasonNumber === seasonNumber,
        )
        .map((episode) => ({
          ...episode,

          isReleased: isReleased(episode, today),
        }));
    },

    async setEpisodeWatched(id, episodeId, value) {
      validateId(episodeId);

      return updateProgress(id, value, { episodeId });
    },

    async setSeasonWatched(id, seasonNumber, value) {
      return updateProgress(id, value, { seasonNumber });
    },

    async setSeasonsThroughWatched(id, seasonNumber) {
      if (!Number.isSafeInteger(seasonNumber) || seasonNumber < 1) {
        throw new ApiError(
          400,
          "INVALID_SEASON",
          "Season number must be a positive integer.",
        );
      }

      return updateProgress(id, true, {
        throughSeason: seasonNumber,
      });
    },

    async setSeriesWatched(id, value) {
      return updateProgress(id, value);
    },

    async sync(id) {
      return withIdLock(id, async () => {
        const existing = await getSeries(id);

        const snapshot = await fetchSnapshot(existing.externalId);

        return transaction(async (session) => {
          const series = await getSeries(id, session);

          series.set(seriesMetadata(snapshot.series));

          const syncResult = await saveSnapshot(snapshot, series._id, session);

          return {
            ...(await reconcileMembership(series, session)),

            syncResult,
          };
        });
      });
    },

    async remove(id) {
      return withIdLock(id, () =>
        transaction(async (session) => {
          const series = await getSeries(id, session);

          const result = await Episode.deleteMany(
            { seriesId: series._id },
            { session },
          );

          await Media.deleteOne({ _id: series._id }, { session });

          return {
            deleted: true,
            id,
            deletedEpisodes: result.deletedCount,
          };
        }),
      );
    },
  };
}
