import test from "node:test";
import assert from "node:assert/strict";

import { api, apiResponse } from "../src/services/api.js";

test("api returns response data", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: {
            title: "Test movie",
          },
        }),
      ),
  );

  const result = await api("/test");

  assert.deepEqual(result, {
    title: "Test movie",
  });
});

test("apiResponse preserves pagination metadata", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        JSON.stringify({
          success: true,
          data: [],
          meta: {
            page: 1,
            hasNext: true,
          },
        }),
      ),
  );

  const result = await apiResponse("/test");

  assert.equal(result.meta.page, 1);
  assert.equal(result.meta.hasNext, true);
});

test("empty responses produce a clear error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response(""));

  await assert.rejects(api("/test"), /empty response/);
});

test("invalid JSON produces a clear error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response('{"success":'));

  await assert.rejects(api("/test"), /invalid JSON/);
});

test("backend error messages are preserved", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        JSON.stringify({
          success: false,

          error: {
            message: "Database unavailable",
          },
        }),
        {
          status: 503,
        },
      ),
  );

  await assert.rejects(api("/test"), /Database unavailable/);
});

test("network failures produce a connection error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new TypeError("Failed to fetch");
  });

  await assert.rejects(api("/test"), /Unable to connect to Trcker/);
});

test("aborted requests preserve their original error", async (t) => {
  t.mock.method(globalThis, "fetch", async () => {
    throw new DOMException("Aborted", "AbortError");
  });

  await assert.rejects(api("/test"), {
    name: "AbortError",
  });
});

test("unexpected response structures are rejected", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(
        JSON.stringify({
          success: true,
        }),
      ),
  );

  await assert.rejects(api("/test"), /unexpected response/);
});
