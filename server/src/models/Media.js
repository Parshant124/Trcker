import mongoose from "mongoose";

const mediaSchema = new mongoose.Schema(
  {
    externalId: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    mediaType: {
      type: String,
      enum: ["movie", "tv"],
      required: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    overview: {
      type: String,
      default: "",
    },

    posterPath: {
      type: String,
      default: null,
    },

    backdropPath: {
      type: String,
      default: null,
    },

    genres: {
      type: [String],
      default: [],
    },

    releaseDate: {
      type: String,
      default: null,
    },

    rating: {
      type: Number,
      min: 0,
      max: 10,
      default: null,
    },

    voteCount: {
      type: Number,
      min: 0,
      default: 0,
    },

    runtimeMinutes: {
      type: Number,
      min: 1,
      default: null,
    },

    inWatchlist: {
      type: Boolean,
      default: false,
    },

    // Series only. Missing on legacy records and movies.
    watchlistSource: {
      type: String,
      enum: ["manual", "automatic", "removed"],
    },

    isWatched: {
      type: Boolean,
      default: false,
    },

    watchedAt: {
      type: Date,
      default: null,
    },

    seriesStatus: {
      type: String,
      default: null,
    },

    numberOfSeasons: {
      type: Number,
      min: 0,
      default: null,
    },

    addedAt: {
      type: Date,
      default: Date.now,
    },

    lastSyncedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "media",
  },
);

// Prevent duplicate movies or series.
mediaSchema.index({ externalId: 1, mediaType: 1 }, { unique: true });

// Support Watchlist queries.
mediaSchema.index({
  inWatchlist: 1,
  mediaType: 1,
  addedAt: -1,
});

// Support Watched queries.
mediaSchema.index({
  isWatched: 1,
  watchedAt: -1,
});

export const Media = mongoose.model("Media", mediaSchema);
