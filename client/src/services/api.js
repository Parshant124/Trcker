const BASE_URL = "/api/v1";

export async function api(path, options = {}) {
  const response = await fetch(BASE_URL + path, {
    ...options,
    headers: {
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const body = await response.json().catch(() => null);

  if (!response.ok || !body?.success) {
    throw new Error(
      body?.error?.message || `Request failed (${response.status})`,
    );
  }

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
