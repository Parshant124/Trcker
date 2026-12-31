import {
  averageRuntime,
  isValidRuntime,
  isValidDate,
} from "../utils/episodes.js";

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    Object.assign(this, { status, code });
  }
}
export function createTmdb({ token = "", fetcher = fetch } = {}) {
  let genresCache;
  const searches = new Map();
  async function request(path, params = {}) {
    if (!token.trim())
      throw new ApiError(
        503,
        "TMDB_NOT_CONFIGURED",
        "Set TMDB_READ_ACCESS_TOKEN in server/.env and restart the server.",
      );
    const url = new URL("https://api.themoviedb.org/3" + path);
    for (const [key, value] of Object.entries(params))
      url.searchParams.set(key, value);
    let response;
    try {
      response = await fetcher(url, {
        headers: {
          Authorization: `Bearer ${token.trim()}`,
          Accept: "application/json",
        },
        signal: AbortSignal.timeout(12000),
      });
    } catch (e) {
      throw new ApiError(
        e.name === "TimeoutError" ? 504 : 502,
        "TMDB_UNAVAILABLE",
        "TMDB could not be reached. Try again.",
      );
    }
    if (response.status === 404) {
      throw new ApiError(
        404,
        "TMDB_NOT_FOUND",
        "The requested content was not found.",
      );
    }
    if (!response.ok)
      throw new ApiError(
        response.status === 429 ? 503 : 502,
        "TMDB_ERROR",
        response.status === 401 || response.status === 403
          ? "TMDB rejected the server credentials."
          : "TMDB request failed. Try again.",
      );
    try {
      return await response.json();
    } catch {
      throw new ApiError(502, "TMDB_RESPONSE", "Invalid response from TMDB.");
    }
  }
  async function genres() {
    if (genresCache && genresCache.expires > Date.now())
      return genresCache.value;
    const [movie, tv] = await Promise.all([
      request("/genre/movie/list"),
      request("/genre/tv/list"),
    ]);
    const value = Object.fromEntries(
      [
        ["movie", movie],
        ["tv", tv],
      ].map(([type, data]) => [
        type,
        Object.fromEntries(data.genres.map((g) => [g.id, g.name])),
      ]),
    );
    genresCache = { value, expires: Date.now() + 3600000 };
    return value;
  }
  function normalize(item, type, names) {
    return {
      externalId: item.id,
      mediaType: type,
      title: (type === "movie" ? item.title : item.name) || "Untitled",
      releaseDate:
        (type === "movie" ? item.release_date : item.first_air_date) || null,
      posterPath: item.poster_path || null,
      rating: item.vote_count > 0 ? item.vote_average : null,
      genres: (item.genre_ids || [])
        .map((id) => names[type][id])
        .filter(Boolean),
      overview: item.overview || "",
    };
  }
  return {
    async seriesDetails(externalId) {
      const series = await request(`/tv/${externalId}`, {
        append_to_response: "credits,videos",
      });

      const cast = series.credits?.cast || [];

      const videos = series.videos?.results || [];

      const trailers = videos.filter(
        (video) => video.site === "YouTube" && video.type === "Trailer",
      );

      const trailer =
        trailers.find((video) => video.official) || trailers[0] || null;

      const seasons = (series.seasons || [])
        .filter((season) => season.season_number > 0)
        .sort((a, b) => a.season_number - b.season_number)
        .map((season) => ({
          externalId: season.id,
          seasonNumber: season.season_number,
          title: season.name,
          overview: season.overview || "",
          posterPath: season.poster_path || null,
          airDate: isValidDate(season.air_date) ? season.air_date : null,
          episodeCount: season.episode_count || 0,
        }));

      return {
        externalId: series.id,
        mediaType: "tv",

        title: series.name || "Untitled",
        originalTitle: series.original_name || "",

        overview: series.overview || "",
        tagline: series.tagline || "",

        posterPath: series.poster_path || null,
        backdropPath: series.backdrop_path || null,

        releaseDate: series.first_air_date || null,

        lastAirDate: series.last_air_date || null,

        seriesStatus: series.status || null,

        inProduction: Boolean(series.in_production),

        numberOfSeasons: seasons.length,

        seriesAverageRuntime: averageRuntime(series.episode_run_time || []),

        genres: (series.genres || []).map((genre) => genre.name),

        rating: series.vote_count > 0 ? series.vote_average : null,

        voteCount: series.vote_count || 0,

        originalLanguage: series.original_language || null,

        creators: (series.created_by || []).map((person) => ({
          externalId: person.id,
          name: person.name,
          profilePath: person.profile_path || null,
        })),

        cast: cast.slice(0, 15).map((person) => ({
          externalId: person.id,
          name: person.name,
          character: person.character || "",
          profilePath: person.profile_path || null,
        })),

        seasons,

        nextEpisodeToAir: series.next_episode_to_air
          ? {
              seasonNumber: series.next_episode_to_air.season_number,

              episodeNumber: series.next_episode_to_air.episode_number,

              title: series.next_episode_to_air.name,

              airDate: series.next_episode_to_air.air_date || null,
            }
          : null,

        trailer: trailer
          ? {
              key: trailer.key,
              name: trailer.name,
              site: trailer.site,
              official: Boolean(trailer.official),
            }
          : null,
      };
    },

    async seasonDetails(externalId, seasonNumber) {
      if (!Number.isSafeInteger(seasonNumber) || seasonNumber < 1) {
        throw new ApiError(
          400,
          "INVALID_SEASON",
          "Season number must be a positive integer.",
        );
      }

      const season = await request(`/tv/${externalId}/season/${seasonNumber}`);

      const episodes = (season.episodes || [])
        .filter(
          (episode) =>
            episode.season_number === seasonNumber &&
            Number.isInteger(episode.episode_number) &&
            episode.episode_number > 0,
        )
        .sort((a, b) => a.episode_number - b.episode_number)
        .map((episode) => ({
          externalEpisodeId: episode.id,

          seasonNumber: episode.season_number,

          episodeNumber: episode.episode_number,

          title: episode.name || `Episode ${episode.episode_number}`,

          overview: episode.overview || "",

          airDate: isValidDate(episode.air_date) ? episode.air_date : null,

          runtimeMinutes: isValidRuntime(episode.runtime)
            ? episode.runtime
            : null,

          runtimeSource: isValidRuntime(episode.runtime) ? "actual" : "unknown",

          stillPath: episode.still_path || null,

          rating: episode.vote_count > 0 ? episode.vote_average : null,

          voteCount: episode.vote_count || 0,
        }));

      return {
        externalId: season.id,
        seriesExternalId: externalId,
        seasonNumber,

        title: season.name || `Season ${seasonNumber}`,

        overview: season.overview || "",

        posterPath: season.poster_path || null,

        airDate: isValidDate(season.air_date) ? season.air_date : null,

        episodes,
      };
    },

    async movieDetails(externalId) {
      const movie = await request(`/movie/${externalId}`, {
        append_to_response: "credits,videos",
      });

      const crew = movie.credits?.crew || [];
      const cast = movie.credits?.cast || [];
      const videos = movie.videos?.results || [];

      const trailers = videos.filter(
        (video) => video.site === "YouTube" && video.type === "Trailer",
      );

      const trailer =
        trailers.find((video) => video.official) || trailers[0] || null;

      return {
        externalId: movie.id,
        mediaType: "movie",
        title: movie.title || "Untitled",
        originalTitle: movie.original_title || "",
        overview: movie.overview || "",
        tagline: movie.tagline || "",

        posterPath: movie.poster_path || null,
        backdropPath: movie.backdrop_path || null,

        releaseDate: movie.release_date || null,

        runtimeMinutes: movie.runtime > 0 ? movie.runtime : null,

        genres: (movie.genres || []).map((genre) => genre.name),

        rating: movie.vote_count > 0 ? movie.vote_average : null,

        voteCount: movie.vote_count || 0,

        status: movie.status || null,

        originalLanguage: movie.original_language || null,

        directors: crew
          .filter((person) => person.job === "Director")
          .map((person) => ({
            externalId: person.id,
            name: person.name,
            profilePath: person.profile_path || null,
          })),

        cast: cast.slice(0, 15).map((person) => ({
          externalId: person.id,
          name: person.name,
          character: person.character || "",
          profilePath: person.profile_path || null,
        })),

        trailer: trailer
          ? {
              key: trailer.key,
              name: trailer.name,
              site: trailer.site,
              official: trailer.official || false,
            }
          : null,
      };
    },
    async trending(type) {
      const [data, names] = await Promise.all([
        request(`/trending/${type}/week`),
        genres(),
      ]);
      return data.results
        .slice(0, 10)
        .map((item) => normalize(item, type, names));
    },
    async search(q, type, page) {
      const key = JSON.stringify([q, type]);
      let entry = searches.get(key);

      if (!entry || entry.expires < Date.now()) {
        entry = {
          items: [],
          next: 1,
          end: 500,
          expires: Date.now() + 300000,
          queue: Promise.resolve(),
        };

        searches.delete(key);
        searches.set(key, entry);

        if (searches.size > 30) {
          searches.delete(searches.keys().next().value);
        }
      }

      const work = entry.queue.then(async () => {
        const names = await genres();

        while (entry.items.length < page * 15 + 1 && entry.next <= entry.end) {
          const data = await request(
            `/search/${type === "all" ? "multi" : type}`,
            {
              query: q,
              page: entry.next,
              include_adult: "false",
            },
          );

          entry.end = Math.min(data.total_pages, 500);

          entry.items.push(
            ...data.results
              .filter(
                (i) => type !== "all" || ["movie", "tv"].includes(i.media_type),
              )
              .map((i) =>
                normalize(i, type === "all" ? i.media_type : type, names),
              ),
          );

          entry.upstreamTotal = Math.min(
            data.total_results ?? entry.end * 20,
            10000,
          );

          entry.scanned = (entry.scanned || 0) + data.results.length;

          entry.next++;
        }

        const exhausted = entry.next > entry.end;

        const ratio = entry.scanned ? entry.items.length / entry.scanned : 0;

        const estimatedResults = Math.max(
          entry.items.length,
          Math.round((entry.upstreamTotal || 0) * ratio),
        );

        const totalResults = exhausted
          ? entry.items.length
          : type !== "all"
            ? entry.upstreamTotal
            : null;

        return {
          items: entry.items.slice((page - 1) * 15, page * 15),
          page,
          pageSize: 15,
          hasNext: entry.items.length > page * 15,
          totalResults,
          totalPages:
            totalResults !== null ? Math.ceil(totalResults / 15) : null,
          estimatedTotalPages:
            totalResults === null ? Math.ceil(estimatedResults / 15) : null,
        };
      });

      entry.queue = work.catch(() => {});
      return work;
    },
  };
}
