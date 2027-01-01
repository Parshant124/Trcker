import { imageUrl } from "../services/api.js";
import {
  getItemDuration, getLastWatchedAt, getProgressStatus, hasPending, hasWatched,
} from "./libraryStats.js";

// Discovery supplies fresh metadata separately from the saved tracking record.
export function mediaPresentation(item, saved) {
  const isMovie = item.mediaType === "movie";
  const progress = isMovie ? null : saved?.progress;
  const watched = Boolean(saved && hasWatched(saved));
  const pending = Boolean(saved && hasPending(saved));
  const fullyWatched = isMovie
    ? watched
    : Boolean(progress?.totalEpisodes > 0 && progress.pendingEpisodes === 0);
  const next = progress?.nextEpisode;
  const detailsUrl = `/${item.mediaType}/${item.externalId}`;
  const source = saved ?? item;
  const total = getItemDuration(source, "total");
  const viewed = getItemDuration(source, "watched");
  const remaining = getItemDuration(source, "pending");

  return {
    item,
    saved,
    isMovie,
    inWatchlist: Boolean(saved?.inWatchlist),
    watched,
    pending,
    fullyWatched,
    partiallyWatched: !isMovie && watched && !fullyWatched,
    status: saved ? getProgressStatus(saved) : null,
    progress,
    next,
    detailsUrl,
    continueUrl: next
      ? `${detailsUrl}?season=${next.seasonNumber}&episode=${next.episodeNumber}`
      : null,
    posterUrl: imageUrl(item.posterPath),
    backdropUrl: imageUrl(item.backdropPath, "w1280"),
    year: item.releaseDate?.slice(0, 4) || "Unknown year",
    lastWatchedAt: saved ? getLastWatchedAt(saved) : null,
    duration: {
      total,
      watched: viewed,
      pending: remaining,
      percentage: total?.minutes && viewed && !total.unknownCount
        ? Math.round((viewed.minutes / total.minutes) * 100)
        : null,
    },
  };
}
