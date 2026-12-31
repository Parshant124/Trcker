import mongoose from "mongoose";

const episodeSchema = new mongoose.Schema(
  {
    seriesId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Media",
      required: true,
    },

    externalEpisodeId: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    seasonNumber: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    episodeNumber: {
      type: Number,
      required: true,
      min: 1,
      validate: Number.isInteger,
    },

    title: {
      type: String,
      required: true,
      trim: true,
    },

    airDate: {
      type: String,
      default: null,
    },

    runtimeMinutes: {
      type: Number,
      min: 1,
      default: null,
      validate: {
        validator: (value) => value === null || Number.isInteger(value),
        message: "Runtime must be a whole number.",
      },
    },

    runtimeSource: {
      type: String,
      enum: ["actual", "series_average", "episode_average", "unknown"],
      default: "unknown",
    },

    isWatched: {
      type: Boolean,
      default: false,
    },

    watchedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "episodes",
  },
);

episodeSchema.index(
  {
    seriesId: 1,
    externalEpisodeId: 1,
  },
  { unique: true },
);

episodeSchema.index({
  seriesId: 1,
  seasonNumber: 1,
  episodeNumber: 1,
});

episodeSchema.index({
  seriesId: 1,
  isWatched: 1,
});

export const Episode = mongoose.model("Episode", episodeSchema);
