import type { AppData, MemorizedVerse } from "@emindray/types";

import { createEmptySyncState, type SyncState } from "./storage";
import type { SyncPullResult } from "./sync";
import { applyPulled, planPush, planSettings } from "./syncInternals";

function record(overrides: Partial<MemorizedVerse> = {}): MemorizedVerse {
  return {
    verse: { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world..." },
    status: "learning",
    addedAt: "2026-01-01T00:00:00.000Z",
    drillRound: 0,
    drillPeeks: 0,
    reviewsCompleted: 0,
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function appData(overrides: Partial<AppData> = {}): AppData {
  return {
    version: 1,
    verses: [record()],
    deletedVerses: [],
    settings: { gospelEngineBaseUrl: "https://local.example" },
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function pulled(overrides: Partial<SyncPullResult> = {}): SyncPullResult {
  return { verses: [], tombstones: [], settings: null, cursor: "cursor-1", ...overrides };
}

describe("applyPulled", () => {
  test("a pulled verse with no local twin is added, and local verses are kept", () => {
    const remote = record({
      verse: { id: "ether-12-27", reference: "Ether 12:27", text: "Weak things become strong" },
    });
    const outcome = applyPulled(appData(), pulled({ verses: [remote] }));
    expect(outcome.verses.map((v) => v.verse.id)).toEqual(["john-3-16", "ether-12-27"]);
    expect(outcome.tombstones).toEqual([]);
  });

  test("a pulled verse merges with its local twin instead of duplicating it", () => {
    const remote = record({ reviewsCompleted: 4, updatedAt: "2026-02-01T00:00:00.000Z" });
    const outcome = applyPulled(appData(), pulled({ verses: [remote] }));
    expect(outcome.verses).toHaveLength(1);
    expect(outcome.verses[0]?.reviewsCompleted).toBe(4);
  });

  test("a live pulled record supersedes a local tombstone for the same verse", () => {
    const data = appData({
      verses: [],
      deletedVerses: [{ verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" }],
    });
    const outcome = applyPulled(data, pulled({ verses: [record()] }));
    expect(outcome.verses.map((v) => v.verse.id)).toEqual(["john-3-16"]);
    expect(outcome.tombstones).toEqual([]);
  });

  test("a pulled tombstone deletes the local verse and is recorded", () => {
    const tombstone = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
    const outcome = applyPulled(appData(), pulled({ tombstones: [tombstone] }));
    expect(outcome.verses).toEqual([]);
    expect(outcome.tombstones).toEqual([tombstone]);
  });

  test("a verse reviewed after its pulled tombstone survives, and the tombstone is not recorded", () => {
    const reviewed = record({ lastReviewedAt: "2026-02-02T00:00:00.000Z" });
    const tombstone = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
    const outcome = applyPulled(
      appData({ verses: [reviewed] }),
      pulled({ tombstones: [tombstone] }),
    );
    expect(outcome.verses).toEqual([reviewed]);
    expect(outcome.tombstones).toEqual([]);
  });

  test("the newest tombstone for a verse wins over an older local one", () => {
    const data = appData({
      verses: [],
      deletedVerses: [{ verseId: "john-3-16", deletedAt: "2026-01-01T00:00:00.000Z" }],
    });
    const newer = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
    expect(applyPulled(data, pulled({ tombstones: [newer] })).tombstones).toEqual([newer]);
    const older = { verseId: "john-3-16", deletedAt: "2025-12-01T00:00:00.000Z" };
    expect(applyPulled(data, pulled({ tombstones: [older] })).tombstones).toEqual([
      { verseId: "john-3-16", deletedAt: "2026-01-01T00:00:00.000Z" },
    ]);
  });
});

describe("planSettings", () => {
  test("with nothing pulled, unchanged settings need no push and changed settings do", () => {
    const state: SyncState = {
      ...createEmptySyncState(),
      syncedSettings: {
        settings: { gospelEngineBaseUrl: "https://local.example" },
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    };
    const unchanged = planSettings(appData(), state, pulled());
    expect(unchanged.settings).toEqual({ gospelEngineBaseUrl: "https://local.example" });
    expect(unchanged.forPush).toBeNull();

    const fresh = planSettings(appData(), createEmptySyncState(), pulled());
    expect(fresh.forPush).toEqual({
      settings: { gospelEngineBaseUrl: "https://local.example" },
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
  });

  test("newer pulled settings win, are not pushed back, and become the synced snapshot", () => {
    const state = createEmptySyncState();
    const remoteSettings = {
      settings: { gospelEngineBaseUrl: "https://remote.example" },
      updatedAt: "2026-02-01T00:00:00.000Z",
    };
    const plan = planSettings(appData(), state, pulled({ settings: remoteSettings }));
    expect(plan.settings).toEqual({ gospelEngineBaseUrl: "https://remote.example" });
    expect(plan.forPush).toBeNull();
    expect(state.syncedSettings).toEqual(remoteSettings);
  });

  test("newer local settings win and are planned for push at the blob's timestamp", () => {
    const data = appData({ updatedAt: "2026-03-01T00:00:00.000Z" });
    const remoteSettings = {
      settings: { gospelEngineBaseUrl: "https://remote.example" },
      updatedAt: "2026-02-01T00:00:00.000Z",
    };
    const plan = planSettings(data, createEmptySyncState(), pulled({ settings: remoteSettings }));
    expect(plan.settings).toEqual({ gospelEngineBaseUrl: "https://local.example" });
    expect(plan.forPush).toEqual({
      settings: { gospelEngineBaseUrl: "https://local.example" },
      updatedAt: "2026-03-01T00:00:00.000Z",
    });
  });
});

describe("planPush", () => {
  test("a merged verse identical to the pulled one is not pushed; a changed one is", () => {
    const remote = record();
    const changed = record({ drillRound: 2 });
    const plan = planPush(
      { verses: [remote, changed], tombstones: [] },
      pulled({
        verses: [
          remote,
          record({ verse: { id: "ether-12-27", reference: "Ether 12:27", text: "Weak things" } }),
        ],
      }),
      createEmptySyncState(),
      false,
    );
    // `changed` shares john-3-16 with `remote` in the pulled map, so it
    // compares against the identical pulled record and must be pushed.
    expect(plan.verses).toEqual([changed]);
  });

  test("a verse the server has never seen is pushed only when adopting or when its synced timestamp differs", () => {
    const verse = record();
    const merged = { verses: [verse], tombstones: [] };
    const empty = pulled();
    expect(planPush(merged, empty, createEmptySyncState(), true).verses).toEqual([verse]);
    const synced: SyncState = {
      ...createEmptySyncState(),
      syncedVerses: { "john-3-16": "2026-01-01T00:00:00.000Z" },
    };
    expect(planPush(merged, empty, synced, false).verses).toEqual([]);
    expect(planPush(merged, empty, createEmptySyncState(), false).verses).toEqual([verse]);
  });

  test("tombstones follow the same rule: identical pulled tombstones are skipped, new ones pushed", () => {
    const same = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
    const fresh = { verseId: "ether-12-27", deletedAt: "2026-02-01T00:00:00.000Z" };
    const plan = planPush(
      { verses: [], tombstones: [same, fresh] },
      pulled({ tombstones: [same] }),
      createEmptySyncState(),
      true,
    );
    expect(plan.tombstones).toEqual([fresh]);
  });
});
