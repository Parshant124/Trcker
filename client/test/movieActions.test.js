import assert from "node:assert/strict";
import test from "node:test";
import { fileURLToPath } from "node:url";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer } from "vite";

test("movie controls render before the library loads in both layouts", async (t) => {
  const vite = await createServer({
    root: fileURLToPath(new URL("../", import.meta.url)),
    configFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => vite.close());

  const { LibraryProvider } = await vite.ssrLoadModule("/src/context/LibraryContext.jsx");
  const { MovieActions } = await vite.ssrLoadModule("/src/components/MovieActions.jsx");

  for (const compact of [true, false]) {
    const controls = createElement(MovieActions, { externalId: 1, compact });
    const html = renderToStaticMarkup(createElement(LibraryProvider, null, controls));
    assert.equal(html.match(/aria-pressed="false"/g)?.length, 2);
  }
});
