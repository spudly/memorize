import { createEmptyAppData, type AppData, type MemorizedVerse, type Verse } from "@emindray/types";

import { createEmptySyncState, type KeyValueStorage, type SyncState } from "./storage";
import { createMemorizeStore } from "./store";
import {
  syncWithServer,
  type SyncClient,
  type SyncPullResult,
  type SyncPushPayload,
  type SyncPushResult,
} from "./sync";
import { mergeSettings, mergeVerseRecords, resolveTombstone } from "./syncMerge";

const T = (day: number): string => `2026-12-${String(day).padStart(2, "0")}T00:00:00.000Z`;

const VERSE: Verse = {
  id: "ether-12-27",
  reference: "Ether 12:27",
  text: "weak things become strong",
};

function record(overrides: Partial<MemorizedVerse> = {}): MemorizedVerse {
  return {
    verse: VERSE,
    status: "learning",
    addedAt: T(1),
    drillRound: 0,
    drillPeeks: 0,
    reviewsCompleted: 0,
    updatedAt: T(1),
    ...overrides,
  };
}

function dataWith(verses: MemorizedVerse[], overrides: Partial<AppData> = {}): AppData {
  return { ...createEmptyAppData(), verses, deletedVerses: [], updatedAt: T(1), ...overrides };
}

/** A fake SyncClient backed by a simple server-side record map, applying the same merge on push. */
function fakeClient(
  initial: {
    verses?: MemorizedVerse[];
    tombstones?: { verseId: string; deletedAt: string }[];
  } = {},
) {
  const server = {
    verses: new Map((initial.verses ?? []).map((v) => [v.verse.id, v])),
    tombstones: new Map((initial.tombstones ?? []).map((t) => [t.verseId, t])),
    settings: null as SyncPullResult["settings"],
    cursor: 0,
  };
  const calls: { pulls: (string | null)[]; pushes: SyncPushPayload[] } = { pulls: [], pushes: [] };
  const client: SyncClient = {
    pull: (cursor) => {
      calls.pulls.push(cursor);
      return Promise.resolve({
        verses: [...server.verses.values()],
        tombstones: [...server.tombstones.values()],
        settings: server.settings,
        cursor: `cursor-${++server.cursor}`,
      });
    },
    push: (payload) => {
      calls.pushes.push(payload);
      const merged: MemorizedVerse[] = [];
      for (const v of payload.verses) {
        const existing = server.verses.get(v.verse.id);
        const result = existing ? mergeVerseRecords(existing, v) : v;
        server.verses.set(v.verse.id, result);
        server.tombstones.delete(v.verse.id);
        merged.push(result);
      }
      for (const t of payload.tombstones) {
        const existing = server.verses.get(t.verseId);
        if (existing && resolveTombstone(existing, t)) continue;
        server.verses.delete(t.verseId);
        server.tombstones.set(t.verseId, t);
      }
      if (payload.settings) server.settings = payload.settings;
      return Promise.resolve({
        verses: merged,
        tombstones: payload.tombstones,
        settings: server.settings,
        cursor: `cursor-${++server.cursor}`,
      } satisfies SyncPushResult);
    },
  };
  return { client, server, calls };
}

const run = (
  data: AppData,
  client: SyncClient,
  state: SyncState = createEmptySyncState(),
): Promise<Awaited<ReturnType<typeof syncWithServer>>> =>
  syncWithServer({
    data,
    state,
    userId: "user-1",
    accessToken: "token",
    client,
    now: new Date(T(10)),
  });

describe("mergeVerseRecords (§3.5 monotonic guards)", () => {
  test("reviewsCompleted takes the max regardless of timestamps", () => {
    const merged = mergeVerseRecords(
      record({ reviewsCompleted: 5, updatedAt: T(2) }),
      record({ reviewsCompleted: 2, updatedAt: T(3) }),
    );
    expect(merged.reviewsCompleted).toBe(5);
  });

  test("status never regresses: memorized beats learning", () => {
    const merged = mergeVerseRecords(
      record({ status: "memorized", memorizedAt: T(2), updatedAt: T(2) }),
      record({ status: "learning", updatedAt: T(3) }),
    );
    expect(merged.status).toBe("memorized");
  });

  test("memorizedAt is the earliest non-null", () => {
    const merged = mergeVerseRecords(
      record({ status: "memorized", memorizedAt: T(3), updatedAt: T(3) }),
      record({ status: "memorized", memorizedAt: T(2), updatedAt: T(2) }),
    );
    expect(merged.memorizedAt).toBe(T(2));
  });

  test("lastReviewedAt is the latest and nextReviewAt is recomputed from merged counters", () => {
    const merged = mergeVerseRecords(
      record({ reviewsCompleted: 1, lastReviewedAt: T(2), updatedAt: T(2) }),
      record({ reviewsCompleted: 4, lastReviewedAt: T(5), updatedAt: T(5) }),
    );
    expect(merged.lastReviewedAt).toBe(T(5));
    expect(merged.reviewsCompleted).toBe(4);
    // Interval for 4 completed reviews is 1 day (daily week) after T(5).
    expect(merged.nextReviewAt).toBe("2026-12-06T00:00:00.000Z");
  });

  test("descriptive fields and drill state come from the later-updatedAt side", () => {
    const merged = mergeVerseRecords(
      record({ drillRound: 1, drillPeeks: 0, updatedAt: T(2) }),
      record({
        verse: { ...VERSE, text: "edited text" },
        drillRound: 3,
        drillPeeks: 2,
        updatedAt: T(4),
      }),
    );
    expect(merged.verse.text).toBe("edited text");
    expect(merged.drillRound).toBe(3);
    expect(merged.drillPeeks).toBe(2);
    expect(merged.updatedAt).toBe(T(4));
  });
});

describe("resolveTombstone (§3.5 rule 3)", () => {
  test("tombstone beats an unmodified record", () => {
    expect(
      resolveTombstone(record({ updatedAt: T(2) }), { verseId: VERSE.id, deletedAt: T(3) }),
    ).toBeNull();
  });

  test("a review completed after the deletion resurrects the record", () => {
    const reviewed = record({ reviewsCompleted: 1, lastReviewedAt: T(4), updatedAt: T(4) });
    expect(resolveTombstone(reviewed, { verseId: VERSE.id, deletedAt: T(3) })).toBe(reviewed);
  });
});

describe("mergeSettings", () => {
  test("whole-object last-write-wins", () => {
    const older = { settings: { gospelEngineBaseUrl: "https://a" }, updatedAt: T(1) };
    const newer = { settings: { gospelEngineBaseUrl: "https://b" }, updatedAt: T(2) };
    expect(mergeSettings(older, newer)).toBe(newer);
    expect(mergeSettings(newer, older)).toBe(newer);
  });
});

describe("syncWithServer", () => {
  test("push-only: local verses upload on the adoption pass and the cursor persists", async () => {
    const { client, server, calls } = fakeClient();
    const outcome = await run(dataWith([record()]), client);
    expect(calls.pushes[0]?.verses).toHaveLength(1);
    expect(server.verses.get(VERSE.id)?.reviewsCompleted).toBe(0);
    expect(outcome.state.cursor).toMatch(/^cursor-/);
    expect(outcome.state.lastSyncedAt).toBe(T(10));
    expect(outcome.state.adoptedUserIds).toContain("user-1");
  });

  test("pull-only: remote verses land locally and are not pushed back", async () => {
    const { client, calls } = fakeClient({
      verses: [record({ reviewsCompleted: 2, updatedAt: T(3) })],
    });
    const outcome = await run(dataWith([]), client);
    expect(outcome.data.verses).toHaveLength(1);
    expect(outcome.data.verses[0]?.reviewsCompleted).toBe(2);
    // No verse is pushed back (a settings-only push is acceptable).
    expect(calls.pushes.every((p) => p.verses.length === 0)).toBe(true);
  });

  test("both-changed: progress from both sides survives the merge", async () => {
    const { client, server } = fakeClient({
      verses: [record({ reviewsCompleted: 4, lastReviewedAt: T(5), updatedAt: T(5) })],
    });
    const outcome = await run(
      dataWith([
        record({ status: "memorized", memorizedAt: T(2), reviewsCompleted: 1, updatedAt: T(3) }),
      ]),
      client,
    );
    expect(outcome.data.verses[0]?.reviewsCompleted).toBe(4);
    expect(outcome.data.verses[0]?.status).toBe("memorized");
    expect(server.verses.get(VERSE.id)?.reviewsCompleted).toBe(4);
    expect(server.verses.get(VERSE.id)?.status).toBe("memorized");
  });

  test("a pulled tombstone deletes the local record; a local tombstone pushes", async () => {
    const { client, server } = fakeClient({ tombstones: [{ verseId: VERSE.id, deletedAt: T(6) }] });
    const outcome = await run(dataWith([record({ updatedAt: T(2) })]), client);
    expect(outcome.data.verses).toHaveLength(0);
    expect(outcome.data.deletedVerses).toEqual([{ verseId: VERSE.id, deletedAt: T(6) }]);
    expect(server.tombstones.has(VERSE.id)).toBe(true);
  });

  test("adoption merge reconciles local data with an existing account", async () => {
    const { client, server } = fakeClient({
      verses: [record({ reviewsCompleted: 7, lastReviewedAt: T(6), updatedAt: T(6) })],
    });
    const localOnly = record({
      verse: {
        id: "alma-32-21",
        reference: "Alma 32:21",
        text: "faith is not a perfect knowledge",
      },
      updatedAt: T(2),
    });
    const outcome = await run(dataWith([record({ updatedAt: T(2) }), localOnly]), client);
    // Both verses exist locally and on the server afterwards, merged.
    expect(outcome.data.verses).toHaveLength(2);
    expect(server.verses.size).toBe(2);
    expect(outcome.data.verses.find((v) => v.verse.id === VERSE.id)?.reviewsCompleted).toBe(7);
  });

  test("offline failure leaves local state untouched (the pass throws before any outcome)", async () => {
    const failing: SyncClient = {
      pull: () => Promise.reject(new Error("offline")),
      push: () => Promise.reject(new Error("offline")),
    };
    const data = dataWith([record()]);
    await expect(run(data, failing)).rejects.toThrow("offline");
    expect(data.verses).toHaveLength(1);
  });

  test("settings follow last-write-wins across a sync", async () => {
    const { client, server } = fakeClient();
    server.settings = {
      settings: { gospelEngineBaseUrl: "https://remote.example" },
      updatedAt: T(5),
    };
    const outcome = await run(dataWith([], { updatedAt: T(2) }), client);
    expect(outcome.data.settings.gospelEngineBaseUrl).toBe("https://remote.example");
  });
});

describe("store per-verse updatedAt + tombstones (#149 T3)", () => {
  function memoryStorage(): KeyValueStorage {
    const map = new Map<string, string>();
    return {
      getItem: (key) => Promise.resolve(map.get(key) ?? null),
      setItem: (key, value) => {
        map.set(key, value);
        return Promise.resolve();
      },
      removeItem: (key) => {
        map.delete(key);
        return Promise.resolve();
      },
    };
  }

  test("addVerse stamps updatedAt; mutations restamp it; removeVerse leaves a tombstone", async () => {
    const store = createMemorizeStore(memoryStorage());
    await store.ready;
    await store.actions.addVerse(VERSE);
    const added = store.getState().data.verses[0];
    expect(added?.updatedAt).toBeDefined();
    const firstStamp = added?.updatedAt;
    await store.actions.setDrillProgress(VERSE.id, 2, 1);
    const progressed = store.getState().data.verses[0];
    expect(progressed?.updatedAt).toBeDefined();
    expect((progressed?.updatedAt ?? "") >= (firstStamp ?? "")).toBe(true);
    await store.actions.removeVerse(VERSE.id);
    expect(store.getState().data.verses).toHaveLength(0);
    expect(store.getState().data.deletedVerses).toEqual([
      { verseId: VERSE.id, deletedAt: expect.any(String) as string },
    ]);
    // Re-adding clears the tombstone.
    await store.actions.addVerse(VERSE);
    expect(store.getState().data.deletedVerses).toEqual([]);
  });

  test("legacy verses without updatedAt default from the blob updatedAt on load", async () => {
    const storage = memoryStorage();
    const legacy = {
      version: 1,
      verses: [
        {
          verse: VERSE,
          status: "learning",
          addedAt: T(1),
          drillRound: 0,
          drillPeeks: 0,
          reviewsCompleted: 0,
        },
      ],
      settings: { gospelEngineBaseUrl: "https://engine.ibeco.me" },
      updatedAt: T(3),
    };
    await storage.setItem("memorize:data:v1", JSON.stringify(legacy));
    const store = createMemorizeStore(storage);
    await store.ready;
    expect(store.getState().data.verses[0]?.updatedAt).toBe(T(3));
    expect(store.getState().data.deletedVerses).toEqual([]);
    expect(store.getState().data.version).toBe(1);
  });
});
