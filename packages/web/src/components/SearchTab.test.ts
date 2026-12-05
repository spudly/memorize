/**
 * Behavioral tests for the web SearchTab host (#96): the web
 * mirror of the native SearchScreen host test. The tab renders
 * the DS VerseSearchPage and keeps all state and business logic
 * app-side in searchTabModel, so the transitions are exercised
 * here against store/data-source doubles — the same transitions
 * the native test pins, so the two hosts cannot drift:
 *
 * 1. A failed search clears results and does not mark the search
 *    completed; the error composition (the caught error's
 *    message, or the caller's "Search failed" fallback) is the
 *    app's, and results cross as {id, reference, text, added}
 *    view-models with an add by id resolving back to the full
 *    Verse.
 * 2. Fire-and-forget saves go through a rejection-handled path
 *    that surfaces failures on the page's error channel (#91
 *    made addVerse's persistence awaitable, so it can reject),
 *    and the reconcile loop saves bridge-matched legacy results
 *    through that same handled path.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import type { MemorizeStore, ScriptureDataSource, Verse } from "@memorize/core";

import {
  errorMessageFor,
  findVerseById,
  runSearchFlow,
  saveVerseHandled,
  toSearchPageItems,
} from "./searchTabModel";

const VERSE: Verse = { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world" };
const OTHER: Verse = { id: "alma-32-21", reference: "Alma 32:21", text: "Now as I said concerning faith" };

function storeDouble(saved: Verse[], addVerse?: (verse: Verse) => Promise<void>) {
  const added: Verse[] = [];
  const store = {
    getState: () => ({
      data: {
        verses: saved.map((verse) => ({
          verse,
          status: "learning",
          addedAt: "2026-11-01T00:00:00.000Z",
          drillRound: 0,
          drillPeeks: 0,
          reviewsCompleted: 0,
        })),
        settings: {},
        updatedAt: "",
      },
    }),
    actions: {
      addVerse:
        addVerse ??
        ((verse: Verse) => {
          added.push(verse);
          return Promise.resolve();
        }),
    },
  } as unknown as MemorizeStore;
  return { store, added };
}

function dataSourceDouble(search: (query: string) => Promise<Verse[]>): ScriptureDataSource {
  return { search } as unknown as ScriptureDataSource;
}

/** A promise rejected with an arbitrary (non-Error) reason, for the fallback paths. */
function rejectWith(reason: unknown): Promise<never> {
  return new Promise<never>(() => {
    throw reason;
  });
}

async function flush(): Promise<void> {
  for (let i = 0; i < 10; i++) {
    await Promise.resolve();
  }
}

void test("results map to the page's view-model fields, with added by verse identity", () => {
  const items = toSearchPageItems([VERSE, OTHER], [VERSE]);
  assert.deepEqual(items, [
    { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world", added: true },
    { id: "alma-32-21", reference: "Alma 32:21", text: "Now as I said concerning faith", added: false },
  ]);
});

void test("an add by id resolves back to the full Verse for the store", () => {
  assert.equal(findVerseById([VERSE, OTHER], "alma-32-21"), OTHER);
  assert.equal(findVerseById([VERSE, OTHER], "missing"), undefined);
});

void test("the error composition prefers the caught message and falls back otherwise", () => {
  assert.equal(errorMessageFor(new Error("engine down"), "Search failed"), "engine down");
  assert.equal(errorMessageFor("boom", "Search failed"), "Search failed");
  assert.equal(errorMessageFor(null, "Search failed"), "Search failed");
});

void test("a successful search returns its results as a completed search", async () => {
  const { store } = storeDouble([]);
  const outcome = await runSearchFlow({
    dataSource: dataSourceDouble(() => Promise.resolve([VERSE])),
    store,
    query: "john",
    searchFailedFallback: "Search failed",
    saveVerse: () => null,
  });
  assert.deepEqual(outcome, { results: [VERSE], searched: true, error: null });
});

void test("a failed search clears results and is not a completed search", async () => {
  const { store } = storeDouble([]);
  const outcome = await runSearchFlow({
    dataSource: dataSourceDouble(() => Promise.reject(new Error("engine down"))),
    store,
    query: "john",
    searchFailedFallback: "Search failed",
    saveVerse: () => null,
  });
  assert.deepEqual(outcome, { results: [], searched: false, error: "engine down" });

  const fallbackOutcome = await runSearchFlow({
    dataSource: dataSourceDouble(() => rejectWith("boom")),
    store,
    query: "john",
    searchFailedFallback: "Search failed",
    saveVerse: () => null,
  });
  assert.equal(fallbackOutcome.error, "Search failed");
  assert.equal(fallbackOutcome.searched, false);
});

void test("the reconcile loop saves bridge-matched legacy results through the handled path", async () => {
  // A pre-#79 save: same reference and text as the incoming
  // result, but no chunk identity of its own, while the result
  // carries one — the bridge match the reconcile exists for.
  const legacy: Verse = { id: "legacy-john-3-16", reference: "John 3:16", text: VERSE.text };
  const incoming: Verse = { ...VERSE, chunkKey: "scripture:john-3-16", sourceType: "scripture" };
  const { store } = storeDouble([legacy]);
  const saved: Verse[] = [];
  const outcome = await runSearchFlow({
    dataSource: dataSourceDouble(() => Promise.resolve([incoming, OTHER])),
    store,
    query: "john",
    searchFailedFallback: "Search failed",
    saveVerse: (verse) => {
      saved.push(verse);
    },
  });
  assert.equal(outcome.searched, true);
  assert.deepEqual(saved, [incoming], "only the bridge-matched result is reconciled");
});

void test("fire-and-forget saves handle addVerse rejections on the error channel", async () => {
  const { store } = storeDouble([], () => Promise.reject(new Error("disk full")));
  const errors: string[] = [];
  saveVerseHandled(store, VERSE, "Couldn't save that verse", (message) => {
    errors.push(message);
  });
  await flush();
  assert.deepEqual(errors, ["disk full"]);

  const { store: store2 } = storeDouble([], () => rejectWith("boom"));
  const errors2: string[] = [];
  saveVerseHandled(store2, VERSE, "Couldn't save that verse", (message) => {
    errors2.push(message);
  });
  await flush();
  assert.deepEqual(errors2, ["Couldn't save that verse"]);
});
