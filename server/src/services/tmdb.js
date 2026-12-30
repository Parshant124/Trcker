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
      const [data, names] = await Promise.all([
        request(`/search/${type === "all" ? "multi" : type}`, {
          query: q,
          page,
          include_adult: "false",
        }),
        genres(),
      ]);
      return {
        items: data.results
          .filter(
            (i) => type !== "all" || ["movie", "tv"].includes(i.media_type),
          )
          .map((i) =>
            normalize(i, type === "all" ? i.media_type : type, names),
          ),
        page: data.page,
        totalPages: Math.min(data.total_pages, 500),
        totalResults: data.total_results,
      };
    },
  };
}
