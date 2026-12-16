/**
 * Web sync lib tests (#149 T3), in the web package's node:test
 * style. The module reads Vite's `import.meta.env` on each call
 * — which Vite substitutes at build time and a plain Node
 * process leaves undefined — so this suite registers a module
 * load hook that rewrites exactly that one expression in the
 * already-transpiled source of this module and of its `./auth`
 * dependency (which reads the env at load and would otherwise
 * fail to parse it) to read a test-controlled global, the same
 * substitution Vite performs. Everything else runs unmodified:
 * the real `createSyncController` / `createHttpSyncClient`
 * wiring in `@emindray/client`, the real (unconfigured, signed-
 * out) auth store, and the real webStorage behind an in-memory
 * localStorage on a stubbed window global, as in
 * storage.test.ts. The memorize store is a minimal fake — the
 * controller's construction and signed-out behaviour are what
 * this module's wiring decides.
 *
 * The contract pinned here: with VITE_SERVER_URL unset the app
 * has no sync controller at all (null); with it set, each call
 * builds a fresh controller whose initial state is untouched
 * (never synced, not syncing, no error), and while signed out
 * `syncNow()` is a no-op resolving false.
 */
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

import type { MemorizeStore } from "@emindray/client";

type TestGlobals = {
  emindrayTestEnv?: Record<string, string | undefined>;
  window?: unknown;
};

const globals = globalThis as unknown as TestGlobals;

registerHooks({
  load(url, context, nextLoad) {
    const result = nextLoad(url, context);
    if (
      (url.endsWith("/src/lib/sync.ts") || url.endsWith("/src/lib/auth.ts")) &&
      typeof result.source === "string"
    ) {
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

const backing = new Map<string, string>();
globals.window = {
  localStorage: {
    getItem: (key: string) => backing.get(key) ?? null,
    setItem: (key: string, value: string) => {
      backing.set(key, value);
    },
    removeItem: (key: string) => {
      backing.delete(key);
    },
  },
};

// No Supabase values either: the auth dependency loads
// unconfigured, so the controller's session is permanently null.
globals.emindrayTestEnv = {};

const { createWebSyncController } = await import("./sync");

const fakeStore = {
  getState: () => ({ data: { verses: [] } }),
  subscribe: () => () => {},
  actions: {},
} as unknown as MemorizeStore;

await test("with VITE_SERVER_URL unset there is no sync controller", () => {
  globals.emindrayTestEnv = {};
  assert.equal(createWebSyncController(fakeStore), null);
});

await test("with VITE_SERVER_URL set a controller with an untouched initial state is built", () => {
  globals.emindrayTestEnv = { VITE_SERVER_URL: "https://sync.example.test" };
  const controller = createWebSyncController(fakeStore);
  assert.ok(controller, "a controller is built");
  assert.deepEqual(controller.getState(), {
    lastSyncedAt: null,
    isSyncing: false,
    error: null,
  });
  controller.dispose();
});

await test("each call builds a fresh controller", () => {
  globals.emindrayTestEnv = { VITE_SERVER_URL: "https://sync.example.test" };
  const first = createWebSyncController(fakeStore);
  const second = createWebSyncController(fakeStore);
  assert.ok(first && second);
  assert.notEqual(first, second);
  first.dispose();
  second.dispose();
});

await test("while signed out syncNow is a no-op resolving false and leaving the state untouched", async () => {
  globals.emindrayTestEnv = { VITE_SERVER_URL: "https://sync.example.test" };
  const controller = createWebSyncController(fakeStore);
  assert.ok(controller);
  assert.equal(await controller.syncNow(), false);
  assert.deepEqual(controller.getState(), {
    lastSyncedAt: null,
    isSyncing: false,
    error: null,
  });
  controller.dispose();
});
