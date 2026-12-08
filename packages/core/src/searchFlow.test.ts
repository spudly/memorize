import type { Verse } from "@emindray/types";

import type { ScriptureDataSource } from "./scripture";
import {
  errorMessageFor,
  findVerseById,
  runSearchFlow,
  saveVerseHandled,
  toSearchResultItems,
} from "./searchFlow";
import type { MemorizeStore } from "./storeTypes";

const VERSE: Verse = { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world" };
const OTHER: Verse = {
  id: "alma-32-21",
  reference: "Alma 32:21",
  text: "Now as I said concerning faith",
};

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

describe("toSearchResultItems", () => {
  test("results map to the page's view-model fields, with added by verse identity", () => {
    expect(toSearchResultItems([VERSE, OTHER], [VERSE])).toEqual([
      { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world", added: true },
      {
        id: "alma-32-21",
        reference: "Alma 32:21",
        text: "Now as I said concerning faith",
        added: false,
      },
    ]);
  });
});

describe("findVerseById", () => {
  test("an add by id resolves back to the full Verse for the store", () => {
    expect(findVerseById([VERSE, OTHER], "alma-32-21")).toBe(OTHER);
    expect(findVerseById([VERSE, OTHER], "missing")).toBeUndefined();
  });
});

describe("errorMessageFor", () => {
  test("prefers the caught message and falls back otherwise", () => {
    expect(errorMessageFor(new Error("engine down"), "Search failed")).toBe("engine down");
    expect(errorMessageFor("boom", "Search failed")).toBe("Search failed");
    expect(errorMessageFor(null, "Search failed")).toBe("Search failed");
  });
});

describe("runSearchFlow", () => {
  test("a successful search returns its results as a completed search", async () => {
    const { store } = storeDouble([]);
    const outcome = await runSearchFlow({
      dataSource: dataSourceDouble(() => Promise.resolve([VERSE])),
      store,
      query: "john",
      searchFailedFallback: "Search failed",
      saveVerse: () => null,
    });
    expect(outcome).toEqual({ results: [VERSE], searched: true, error: null });
  });

  test("a failed search clears results and is not a completed search", async () => {
    const { store } = storeDouble([]);
    const outcome = await runSearchFlow({
      dataSource: dataSourceDouble(() => Promise.reject(new Error("engine down"))),
      store,
      query: "john",
      searchFailedFallback: "Search failed",
      saveVerse: () => null,
    });
    expect(outcome).toEqual({ results: [], searched: false, error: "engine down" });

    const fallbackOutcome = await runSearchFlow({
      dataSource: dataSourceDouble(() => rejectWith("boom")),
      store,
      query: "john",
      searchFailedFallback: "Search failed",
      saveVerse: () => null,
    });
    expect(fallbackOutcome.error).toBe("Search failed");
    expect(fallbackOutcome.searched).toBe(false);
  });

  test("the reconcile loop saves bridge-matched legacy results through the handled path", async () => {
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
    expect(outcome.searched).toBe(true);
    expect(saved).toEqual([incoming]);
  });
});

describe("saveVerseHandled", () => {
  test("addVerse rejections surface on the error channel", async () => {
    const { store } = storeDouble([], () => Promise.reject(new Error("disk full")));
    const errors: string[] = [];
    saveVerseHandled(store, VERSE, "Couldn't save that verse", (message) => {
      errors.push(message);
    });
    await flush();
    expect(errors).toEqual(["disk full"]);

    const { store: store2 } = storeDouble([], () => rejectWith("boom"));
    const errors2: string[] = [];
    saveVerseHandled(store2, VERSE, "Couldn't save that verse", (message) => {
      errors2.push(message);
    });
    await flush();
    expect(errors2).toEqual(["Couldn't save that verse"]);
  });
});
