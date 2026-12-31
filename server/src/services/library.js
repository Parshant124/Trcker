import mongoose from "mongoose";
import { Media } from "../models/Media.js";
import { ApiError } from "./tmdb.js";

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

function movieMetadata(movie) {
  return {
    externalId: movie.externalId,
    mediaType: "movie",
    title: movie.title,
    overview: movie.overview,
    posterPath: movie.posterPath,
    backdropPath: movie.backdropPath,
    genres: movie.genres,
    releaseDate: movie.releaseDate,
    runtimeMinutes: movie.runtimeMinutes,
    rating: movie.rating,
    voteCount: movie.voteCount,
    lastSyncedAt: new Date(),
  };
}

async function getMovie(id) {
  requireDatabase();
  validateId(id);

  const movie = await Media.findOne({
    _id: id,
    mediaType: "movie",
  });

  if (!movie) {
    throw new ApiError(
      404,
      "LIBRARY_NOT_FOUND",
      "Movie not found in your library.",
    );
  }

  return movie;
}

export function createLibrary({ tmdb }) {
  return {
    async list(view = "all") {
      requireDatabase();

      const filter = {
        mediaType: "movie",
      };

      if (view === "watchlist") {
        filter.inWatchlist = true;
      }

      if (view === "watched") {
        filter.isWatched = true;
      }

      const sort =
        view === "watched"
          ? { watchedAt: -1, _id: -1 }
          : { addedAt: -1, _id: -1 };

      return Media.find(filter).sort(sort).lean();
    },

    async get(id) {
      return getMovie(id);
    },

    async findByExternalId(externalId) {
      requireDatabase();

      return Media.findOne({
        externalId,
        mediaType: "movie",
      }).lean();
    },

    async addMovie(externalId, inWatchlist = true) {
      requireDatabase();

      const existing = await Media.findOne({
        externalId,
        mediaType: "movie",
      });

      if (existing) {
        if (inWatchlist) {
          return Media.findByIdAndUpdate(
            existing._id,
            { $set: { inWatchlist: true } },
            { new: true, runValidators: true },
          );
        }

        return existing;
      }

      const movie = await tmdb.movieDetails(externalId);

      return Media.findOneAndUpdate(
        {
          externalId,
          mediaType: "movie",
        },
        {
          $setOnInsert: {
            ...movieMetadata(movie),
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
        },
      );
    },

    async setWatchlist(id, value) {
      const movie = await getMovie(id);

      return Media.findByIdAndUpdate(
        movie._id,
        {
          $set: { inWatchlist: value },
        },
        {
          new: true,
          runValidators: true,
        },
      );
    },

    async setWatched(id, value) {
      const movie = await getMovie(id);

      // Repeated requests must not change watchedAt.
      if (movie.isWatched === value) {
        return movie;
      }

      const updated = await Media.findOneAndUpdate(
        {
          _id: movie._id,
          isWatched: !value,
        },
        {
          $set: {
            isWatched: value,
            watchedAt: value ? new Date() : null,
          },
        },
        {
          new: true,
          runValidators: true,
        },
      );

      return updated || getMovie(id);
    },

    async sync(id) {
      const movie = await getMovie(id);

      const fresh = await tmdb.movieDetails(movie.externalId);

      const metadata = movieMetadata(fresh);

      if (
        metadata.runtimeMinutes == null &&
        Number.isFinite(movie.runtimeMinutes) &&
        movie.runtimeMinutes > 0
      ) {
        metadata.runtimeMinutes = movie.runtimeMinutes;
      }

      const updated = await Media.findByIdAndUpdate(
        movie._id,

        {
          $set: metadata,
        },

        {
          new: true,
          runValidators: true,
        },
      );

      if (!updated) {
        throw new ApiError(
          404,
          "LIBRARY_NOT_FOUND",
          "Movie no longer exists in your library.",
        );
      }

      return updated;
    },

    async remove(id) {
      const movie = await getMovie(id);

      await Media.deleteOne({
        _id: movie._id,
        mediaType: "movie",
      });

      return { deleted: true, id };
    },
  };
}
