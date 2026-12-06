/**
 * i18n foundation tests for @memorize/web (#110): these run in
 * node --test against the i18n module itself — its compiled
 * catalogs loaded through createI18n/loadCatalog (the exact
 * artifacts and code paths the app activates), its locale
 * precedence, and the Vite config object the build consumes.
 */
import assert from "node:assert/strict";
import test from "node:test";

import {
  activateForClient,
  createI18n,
  i18n,
  loadCatalog,
  LOCALE_STORAGE_KEY,
  resolveLocale,
} from "./i18n";

const RETRY = {
  id: "drill.retryFeedback",
  message:
    "Not quite — you peeked {peeks, plural, one {# time} other {# times}} on {blanks, plural, one {# blank} other {# blanks}}. Try the round again.",
};

await test("the en-US compiled catalog renders the migrated strings", () => {
  const instance = createI18n("en-US");
  assert.equal(instance._({ id: "app.title", message: "Memorize" }), "Memorize");
  assert.equal(instance._({ id: "tab.myVerses", message: "My verses" }), "My verses");
  assert.equal(
    instance._({
      id: "verses.nextReview",
      message: "Next review: {date}",
      values: { date: "11/9/2026" },
    }),
    "Next review: 11/9/2026",
  );
});

await test("the ICU plural message renders singular and plural in en-US", () => {
  const instance = createI18n("en-US");
  assert.equal(
    instance._({ ...RETRY, values: { peeks: 1, blanks: 1 } }),
    "Not quite — you peeked 1 time on 1 blank. Try the round again.",
  );
  assert.equal(
    instance._({ ...RETRY, values: { peeks: 4, blanks: 9 } }),
    "Not quite — you peeked 4 times on 9 blanks. Try the round again.",
  );
});

await test("the en-XA pseudo-locale renders the same plurals, pseudo-localized", async () => {
  const instance = createI18n("en-XA", await loadCatalog("en-XA"));
  const one = instance._({ ...RETRY, values: { peeks: 1, blanks: 2 } });
  const many = instance._({ ...RETRY, values: { peeks: 4, blanks: 2 } });
  assert.match(one, /ţĩḿē/);
  assert.doesNotMatch(one, /ţĩḿēś/);
  assert.match(many, /ţĩḿēś/);
  assert.match(instance._({ id: "tab.search", message: "Search" }), /Śēàŕćĥ/);
});

await test("the i18n module keeps the decided precedence: stored, then candidates, then en-US", () => {
  assert.equal(resolveLocale({ stored: "en-XA", candidates: ["en-US"] }), "en-XA");
  assert.equal(resolveLocale({ stored: null, candidates: ["fr-FR", "en-GB"] }), "en-US");
  assert.equal(resolveLocale({ stored: null, candidates: ["en-XA", "en-US"] }), "en-XA");
  assert.equal(resolveLocale({ stored: "de-DE", candidates: ["fr-FR"] }), "en-US");
  assert.equal(resolveLocale({}), "en-US");
});

await test("createI18n activates an explicit locale and loadCatalog caches catalogs", async () => {
  const catalog = await loadCatalog("en-XA");
  assert.equal(await loadCatalog("en-XA"), catalog, "a loaded catalog is served from cache");
  const instance = createI18n("en-XA", catalog);
  assert.equal(instance.locale, "en-XA");
  assert.equal(
    createI18n("en-XA").locale,
    "en-XA",
    "once loaded, the catalog is available to createI18n without being passed in",
  );
});

await test("activateForClient resolves the stored choice before the device candidates", async () => {
  const originalWindow = globalThis.window;
  const originalNavigator = globalThis.navigator;
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: {
      localStorage: {
        getItem: (key: string) => (key === LOCALE_STORAGE_KEY ? "en-XA" : null),
      },
    },
  });
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: { languages: ["en-US"] },
  });
  try {
    assert.equal(await activateForClient(), "en-XA", "the stored choice wins over the device locales");
    assert.equal(i18n.locale, "en-XA", "the resolved locale is activated on the singleton");
  } finally {
    Object.defineProperty(globalThis, "window", { configurable: true, value: originalWindow });
    Object.defineProperty(globalThis, "navigator", { configurable: true, value: originalNavigator });
  }
});

await test("the Vite config wires the Lingui plugin and the Babel macro transform", async () => {
  const viteModule = await import("../../vite.config");
  const viteConfig = viteModule.default as unknown as (
    env: { mode: string; command: string },
  ) => Promise<{ plugins?: unknown[] }>;
  const config = await viteConfig({ mode: "production", command: "build" });
  const names = (config.plugins ?? [])
    .flat(Number.POSITIVE_INFINITY)
    .map((plugin) => (plugin as { name?: string } | null)?.name ?? "");
  assert.ok(
    names.some((name) => name.startsWith("vite-plugin-lingui")),
    "the lingui() Vite plugin is registered",
  );
  assert.ok(
    names.some((name) => name.includes("babel")),
    "the @rolldown/plugin-babel plugin carrying the Lingui macro preset is registered",
  );
});
