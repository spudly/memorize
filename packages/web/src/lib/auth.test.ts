/**
 * Web auth lib tests (#149 T2), in the web package's node:test
 * style. The module reads Vite's `import.meta.env` at load —
 * which Vite substitutes at build time and a plain Node process
 * leaves undefined — so this suite registers a module load hook
 * that rewrites exactly that one expression in this module's
 * already-transpiled source to read a test-controlled global,
 * the same substitution Vite performs. Everything else runs
 * unmodified: the real `parseAuthEnv` key mapping, the real
 * `createSupabaseClient` / `createAuthStore` wiring, and the
 * real webStorage (behind an in-memory localStorage on a stubbed
 * window global, as in storage.test.ts).
 *
 * The contract pinned here: AUTH_HREFS names the five auth
 * destinations; with neither Supabase value set the exported
 * store is created with no client — settled signed out, not
 * loading — and every action resolves the not-configured error;
 * with both values set the store is created against a real
 * Supabase client — loading while the session restore runs,
 * then settled signed out once `ready` resolves (the stubbed
 * storage holds no session). The configured load is a second
 * import of the module under a query-suffixed specifier, so
 * both load-time branches run in this one process.
 */
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

type TestGlobals = {
  emindrayTestEnv?: Record<string, string | undefined>;
  window?: unknown;
};

const globals = globalThis as unknown as TestGlobals;

registerHooks({
  load(url, context, nextLoad) {
    const cleanUrl = url.split("?")[0] ?? url;
    const result = nextLoad(cleanUrl, context);
    if (cleanUrl.endsWith("/src/lib/auth.ts") && typeof result.source === "string") {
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

globals.emindrayTestEnv = {};
const { AUTH_HREFS, authStore } = await import("./auth");

await test("AUTH_HREFS names each auth destination", () => {
  assert.deepEqual(AUTH_HREFS, {
    signIn: "/sign-in",
    signUp: "/sign-up",
    forgotPassword: "/forgot-password",
    resetPassword: "/reset-password",
    settings: "/",
  });
});

await test("with no Supabase env the store is settled signed out and not loading", async () => {
  await authStore.ready;
  assert.deepEqual(authStore.getState(), { session: null, isLoading: false });
});

await test("with no Supabase env every action resolves the not-configured error", async () => {
  const expected = { error: "Accounts are not configured in this build." };
  assert.deepEqual(await authStore.signIn("ada@example.com", "pw"), expected);
  assert.deepEqual(await authStore.signUp("ada@example.com", "pw", "Ada"), expected);
  assert.deepEqual(await authStore.signOut(), expected);
  assert.deepEqual(await authStore.resetPassword("ada@example.com"), expected);
  assert.deepEqual(await authStore.updatePassword("new-pw"), expected);
  assert.deepEqual(
    authStore.getState(),
    { session: null, isLoading: false },
    "the failed actions leave the store signed out",
  );
});

await test("with both Supabase values set the store restores against a real client and settles signed out", async () => {
  globals.emindrayTestEnv = {
    VITE_SUPABASE_URL: "https://example.supabase.co",
    VITE_SUPABASE_ANON_KEY: "anon-key",
  };
  const configured = await import("./auth?configured=1");
  assert.deepEqual(configured.AUTH_HREFS, AUTH_HREFS, "the hrefs are the same in both branches");
  assert.notEqual(configured.authStore, authStore, "the configured load builds its own store");
  assert.equal(
    configured.authStore.getState().isLoading,
    true,
    "a client-backed store loads while the session restore runs",
  );
  await configured.authStore.ready;
  assert.deepEqual(
    configured.authStore.getState(),
    { session: null, isLoading: false },
    "the restore settles signed out — the stubbed storage holds no session",
  );
});
