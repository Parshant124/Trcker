import {
  todayDate,
  isReleased,
  isValidRuntime,
  averageRuntime,
  resolveRuntime,
} from "./episodes.js";

export function prepareEpisodeSnapshot({
  incoming,
  existing,
  seriesAverage,
  incompleteSeasons = [],
  seasonCount,
  today = todayDate(),
}) {
  if (existing.length > 0 && (seasonCount === 0 || incoming.length === 0)) {
    throw new Error(
      "Unexpected empty series metadata. Existing episodes were preserved.",
    );
  }

  const existingById = new Map(
    existing.map((episode) => [episode.externalEpisodeId, episode]),
  );

  const incomingIds = new Set();

  const incomplete = new Set(incompleteSeasons);

  const fresh = incoming.map((episode) => {
    const id = episode.externalEpisodeId;

    if (!Number.isSafeInteger(id) || id < 1 || incomingIds.has(id)) {
      throw new Error("Invalid or duplicate episode metadata.");
    }

    incomingIds.add(id);

    const previous = existingById.get(id);

    const actualRuntime =
      episode.runtimeSource === "actual" &&
      isValidRuntime(episode.runtimeMinutes)
        ? episode.runtimeMinutes
        : previous?.runtimeSource === "actual" &&
            isValidRuntime(previous.runtimeMinutes)
          ? previous.runtimeMinutes
          : null;

    return {
      ...episode,
      actualRuntime,
    };
  });

  const missing = existing.filter(
    (episode) => !incomingIds.has(episode.externalEpisodeId),
  );

  // Preserve watched history and avoid removing
  // episodes from incomplete season responses.
  const retained = missing.filter(
    (episode) => episode.isWatched || incomplete.has(episode.seasonNumber),
  );

  const retainedIds = new Set(
    retained.map((episode) => episode.externalEpisodeId),
  );

  const removed = missing.filter(
    (episode) => !retainedIds.has(episode.externalEpisodeId),
  );

  const candidates = [
    ...fresh,

    ...retained.map((episode) => ({
      ...episode,

      actualRuntime:
        episode.runtimeSource === "actual" &&
        isValidRuntime(episode.runtimeMinutes)
          ? episode.runtimeMinutes
          : null,
    })),
  ];

  // Prevent two different episode IDs from
  // occupying the same season/episode slot.
  const positions = new Set();

  for (const episode of candidates) {
    const position = `${episode.seasonNumber}:` + `${episode.episodeNumber}`;

    if (positions.has(position)) {
      throw new Error(
        `Conflicting episode metadata at ${position}. ` +
          "Existing progress was preserved.",
      );
    }

    positions.add(position);
  }

  // Estimates must never be used to calculate
  // the known-episode average.
  const episodeAverage = averageRuntime(
    candidates
      .filter((episode) => isReleased(episode, today))
      .map((episode) => episode.actualRuntime),
  );

  const episodes = candidates.map((episode) => {
    const { actualRuntime, ...metadata } = episode;

    return {
      ...metadata,

      ...resolveRuntime({
        actualRuntime,
        seriesAverage,
        episodeAverage,
      }),
    };
  });

  return {
    episodes,

    removedIds: removed.map((episode) => episode._id),

    retainedWatchedEpisodes: retained.filter((episode) => episode.isWatched)
      .length,

    retainedIncompleteEpisodes: retained.filter((episode) => !episode.isWatched)
      .length,

    episodeAverage,
  };
}
