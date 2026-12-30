import test from "node:test";
import assert from "node:assert/strict";
import { createTmdb } from "../src/services/tmdb.js";
const fixture = { id: 1, title: "Example", genre_ids: [28], vote_count: 0 };
const fetcher = async (url, opts) => {
  assert.equal(opts.headers.Authorization, "Bearer test");
  return {
    ok: true,
    json: async () =>
      url.pathname.includes("/genre/")
        ? { genres: [{ id: 28, name: "Action" }] }
        : {
            results: url.pathname.includes("/multi")
              ? [
                  { ...fixture, media_type: "movie" },
                  { id: 2, media_type: "person" },
                ]
              : Array(12).fill(fixture),
            page: 1,
            total_pages: 700,
            total_results: 1000,
          },
  };
};
test("trending limits and normalizes results", async () => {
  const result = await createTmdb({ token: "test", fetcher }).trending("movie");
  assert.equal(result.length, 10);
  assert.equal(result[0].rating, null);
  assert.deepEqual(result[0].genres, ["Action"]);
});
test("search repaginates across upstream pages without losing results", async () => {
  const fetcher = async (url) => ({
    ok: true,
    json: async () => {
      if (url.pathname.includes("/genre/")) {
        return { genres: [] };
      }

      const p = Number(url.searchParams.get("page"));

      return {
        total_pages: 3,
        results: Array.from({ length: 20 }, (_, i) => ({
          id: (p - 1) * 20 + i,
          media_type: i < 3 ? "person" : "movie",
          title: "Example",
        })),
      };
    },
  });

  const service = createTmdb({
    token: "test",
    fetcher,
  });

  const pages = [];

  for (let p = 1; p <= 4; p++) {
    pages.push(await service.search("example", "all", p));
  }

  assert.deepEqual(
    pages.map((p) => p.items.length),
    [15, 15, 15, 6],
  );

  assert.equal(
    new Set(pages.flatMap((p) => p.items.map((i) => i.externalId))).size,
    51,
  );

  assert.equal(pages[3].hasNext, false);
  assert.equal(pages[3].totalPages, 4);

  assert.deepEqual(
    (await service.search("example", "all", 1)).items,
    pages[0].items,
  );
});
test("missing credentials are explicit", async () => {
  await assert.rejects(createTmdb().trending("movie"), { status: 503 });
});
test("upstream rate limit handled", async () => {
  await assert.rejects(
    createTmdb({
      token: "test",
      fetcher: async () => ({ ok: false, status: 429 }),
    }).trending("movie"),
    { status: 503 },
  );
});
