const BASE_URL = "/api/v1";

export async function apiResponse(path, options = {}) {
  let response;

  try {
    response = await fetch(BASE_URL + path, {
      ...options,

      headers: {
        ...(options.body
          ? {
              "Content-Type": "application/json",
            }
          : {}),

        ...options.headers,
      },
    });
  } catch (error) {
    if (error.name === "AbortError" || options.signal?.aborted) {
      throw error;
    }

    throw new Error(
      "Unable to connect to Trcker. " + "Check that the backend is running.",
    );
  }

  const raw = await response.text();

  let body;

  try {
    body = raw.trim() ? JSON.parse(raw) : null;
  } catch {
    throw new Error(
      `The server returned invalid JSON ` + `(HTTP ${response.status}).`,
    );
  }

  if (!response.ok) {
    throw new Error(
      body?.error?.message || `Request failed (HTTP ${response.status}).`,
    );
  }

  if (!body) {
    throw new Error("The server returned an empty response.");
  }

  if (
    body.success !== true ||
    !Object.prototype.hasOwnProperty.call(body, "data")
  ) {
    throw new Error(
      body.error?.message || "The server returned an unexpected response.",
    );
  }

  return body;
}

export async function api(path, options = {}) {
  const body = await apiResponse(path, options);

  return body.data;
}

export function formatDuration(minutes) {
  if (minutes == null) {
    return "Unknown duration";
  }

  const days = Math.floor(minutes / 1440);
  const hours = Math.floor((minutes % 1440) / 60);
  const mins = minutes % 60;

  return (
    [days ? `${days}d` : "", hours ? `${hours}h` : "", mins ? `${mins}m` : ""]
      .filter(Boolean)
      .join(" ") || "0m"
  );
}

export function imageUrl(path, size = "w342") {
  return path ? `https://image.tmdb.org/t/p/${size}${path}` : null;
}
