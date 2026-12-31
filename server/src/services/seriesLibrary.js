import mongoose from "mongoose";

import { Media } from "../models/Media.js";
import { Episode } from "../models/Episode.js";
import { ApiError } from "./tmdb.js";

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

async function buildResponse(series, session = null) {
  const episodes = await getEpisodes(series._id, session);

  return {
    ...series.toObject(),

    progress: calculateProgress(episodes, series.seriesStatus),
  };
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
    const seen = new Set();

    // Fetch up to three seasons concurrently.
    const batchSize = 3;

    for (let i = 0; i < series.seasons.length; i += batchSize) {
      const batch = series.seasons.slice(i, i + batchSize);

      const seasons = await Promise.all(
        batch.map((season) =>
          tmdb.seasonDetails(externalId, season.seasonNumber),
        ),
      );

      for (const season of seasons) {
        for (const episode of season.episodes) {
          if (
            !Number.isSafeInteger(episode.externalEpisodeId) ||
            episode.externalEpisodeId < 1 ||
            seen.has(episode.externalEpisodeId)
          ) {
            continue;
          }

          seen.add(episode.externalEpisodeId);
          episodes.push(episode);
        }
      }
    }

    return { series, episodes };
  }

  async function saveSnapshot(snapshot, seriesId, session) {
    const { series, episodes } = snapshot;

    const existing = await getEpisodes(seriesId, session);

    const incomingIds = new Set(
      episodes.map((episode) => episode.externalEpisodeId),
    );

    // Preserve previously watched episodes
    // even if TMDB stops returning them.
    const retained = existing.filter(
      (episode) =>
        episode.isWatched && !incomingIds.has(episode.externalEpisodeId),
    );

    const today = todayDate();

    const actualRuntimes = [...episodes, ...retained]
      .filter(
        (episode) =>
          isReleased(episode, today) && episode.runtimeSource === "actual",
      )
      .map((episode) => episode.runtimeMinutes);

    const episodeAverage = averageRuntime(actualRuntimes);

    const operations = episodes.map((episode) => {
      const runtime = resolveRuntime({
        actualRuntime: episode.runtimeMinutes,

        seriesAverage: series.seriesAverageRuntime,

        episodeAverage,
      });

      return {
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

              ...runtime,
            },

            $setOnInsert: {
              isWatched: false,
              watchedAt: null,
            },
          },

          upsert: true,
        },
      };
    });

    if (operations.length) {
      await Episode.bulkWrite(operations, {
        ordered: true,
        session,
      });
    }

    // Remove stale metadata only when no
    // watched history would be lost.
    const staleIds = existing
      .filter(
        (episode) =>
          !episode.isWatched && !incomingIds.has(episode.externalEpisodeId),
      )
      .map((episode) => episode._id);

    if (staleIds.length) {
      await Episode.deleteMany(
        {
          _id: { $in: staleIds },
          isWatched: false,
        },
        { session },
      );
    }

    return {
      fetchedEpisodes: episodes.length,
      retainedWatchedEpisodes: retained.length,
      removedStaleEpisodes: staleIds.length,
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

        // Automatically track a series when
        // its first episode is marked watched.
        const previouslyWatched = episodes.some((episode) => episode.isWatched);

        if (
          value &&
          changed.length &&
          !previouslyWatched &&
          !series.inWatchlist
        ) {
          series.inWatchlist = true;
          await series.save({ session });
        }

        return {
          ...(await buildResponse(series, session)),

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
          if (inWatchlist && !existing.inWatchlist) {
            existing.inWatchlist = true;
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
        filter.inWatchlist = true;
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

      const results = series.map((item) => ({
        ...item.toObject(),

        progress: calculateProgress(
          grouped.get(String(item._id)) || [],
          item.seriesStatus,
          today,
        ),
      }));

      if (view === "watched") {
        return results.filter((item) => item.progress.watchedEpisodes > 0);
      }

      return results;
    },

    async setWatchlist(id, value) {
      return withIdLock(id, async () => {
        const series = await getSeries(id);

        series.inWatchlist = value;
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

          await series.save({ session });

          const syncResult = await saveSnapshot(snapshot, series._id, session);

          return {
            ...(await buildResponse(series, session)),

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
