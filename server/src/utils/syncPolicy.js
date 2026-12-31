const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

export function getSyncInterval(media) {
  if (media.mediaType === "movie") {
    return 7 * DAY;
  }

  const ended = ["Ended", "Canceled"].includes(media.seriesStatus);

  return ended ? 7 * DAY : DAY;
}

export function isMetadataStale(media, now = Date.now()) {
  if (!media.lastSyncedAt) return true;

  const lastSyncedAt = new Date(media.lastSyncedAt).getTime();

  if (!Number.isFinite(lastSyncedAt)) {
    return true;
  }

  if (lastSyncedAt > now) {
    return true;
  }

  return now - lastSyncedAt >= getSyncInterval(media);
}
