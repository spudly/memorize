/**
 * Web gospel lib tests (#101), in the web package's node:test
 * style. The module reads Vite's `import.meta.env` inside each
 * function — which Vite substitutes at build time and a plain
 * Node process leaves undefined — so this suite registers a
 * module load hook that rewrites exactly that one expression
 * in this module's already-transpiled source to read a
 * test-controlled global, the same substitution Vite performs.
 * Everything else runs unmodified, including the real
 * `@emindray/client` data-source classes the functions return.
 *
 * The contract pinned here: demo mode is purely the build-time
 * proxy flag — `isDemoDataSource()` is true unless
 * VITE_USE_GOSPEL_PROXY is exactly "1" — and `dataSourceFor()`
 * follows it, returning the offline DemoDataSource in demo
 * builds and the GospelEngineDataSource on proxy builds.
 */
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

import { DemoDataSource, GospelEngineDataSource } from "@emindray/client";

type TestGlobals = {
  emindrayTestEnv?: Record<string, string | undefined>;
};

const globals = globalThis as unknown as TestGlobals;

registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (url.endsWith("/src/lib/gospel.ts") && typeof result.source === "string") {
      return {
        ...result,
        source: result.source.replaceAll(
          "import.meta.env",
          "(globalThis.emindrayTestEnv ?? {})",
        ),
      };
    }
    return result;
  },
});

const { dataSourceFor, isDemoDataSource } = await import("./gospel");

await test("with the proxy flag unset the demo source is active", () => {
  globals.emindrayTestEnv = {};
  assert.equal(isDemoDataSource(), true);
  const source = dataSourceFor();
  assert.ok(source instanceof DemoDataSource, "dataSourceFor returns the offline demo set");
  assert.ok(!(source instanceof GospelEngineDataSource));
});

await test("any proxy flag value other than exactly \"1\" keeps the demo source", () => {
  globals.emindrayTestEnv = { VITE_USE_GOSPEL_PROXY: "0" };
  assert.equal(isDemoDataSource(), true);
  assert.ok(dataSourceFor() instanceof DemoDataSource);
  globals.emindrayTestEnv = { VITE_USE_GOSPEL_PROXY: "true" };
  assert.equal(isDemoDataSource(), true);
  assert.ok(dataSourceFor() instanceof DemoDataSource);
});

await test("with the proxy flag set to \"1\" the gospel-engine source is active", () => {
  globals.emindrayTestEnv = { VITE_USE_GOSPEL_PROXY: "1" };
  assert.equal(isDemoDataSource(), false);
  const source = dataSourceFor();
  assert.ok(
    source instanceof GospelEngineDataSource,
    "dataSourceFor returns the proxied full library",
  );
  assert.ok(!(source instanceof DemoDataSource));
});

await test("each dataSourceFor call builds a fresh source", () => {
  globals.emindrayTestEnv = {};
  assert.notEqual(dataSourceFor(), dataSourceFor());
});
