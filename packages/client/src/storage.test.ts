import type { AppData } from "@emindray/types";

import {
  createEmptySyncState,
  DATA_KEY,
  LEGACY_SECRETS_KEY,
  LocalStore,
  SYNC_KEY,
  upgradeLoadedAppData,
  withDeletionTombstone,
  withoutDeletionTombstone,
  type KeyValueStorage,
} from "./storage";

function data(overrides: Partial<AppData> = {}): AppData {
  return {
    version: 1,
    verses: [],
    settings: { gospelEngineBaseUrl: "https://example.test" },
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function memoryStorage(initial: Record<string, string> = {}): {
  storage: KeyValueStorage;
  entries: Map<string, string>;
} {
  const entries = new Map(Object.entries(initial));
  return {
    entries,
    storage: {
      getItem: (key) => Promise.resolve(entries.get(key) ?? null),
      setItem: (key, value) => {
        entries.set(key, value);
        return Promise.resolve();
      },
      removeItem: (key) => {
        entries.delete(key);
        return Promise.resolve();
      },
    },
  };
}

describe("storage keys", () => {
  test("the data, sync, and legacy-secrets keys are distinct versioned keys", () => {
    expect(DATA_KEY).toBe("memorize:data:v1");
    expect(SYNC_KEY).toBe("memorize:sync:v1");
    expect(LEGACY_SECRETS_KEY).toBe("memorize:secrets:v1");
  });
});

describe("upgradeLoadedAppData", () => {
  test("verses saved before per-verse updatedAt existed inherit the blob's updatedAt", () => {
    const legacy = data({
      verses: [
        {
          verse: { id: "john-3-16", reference: "John 3:16", text: "For God so loved..." },
          status: "learning",
          addedAt: "2025-12-01T00:00:00.000Z",
          drillRound: 0,
          drillPeeks: 0,
          reviewsCompleted: 0,
        },
      ],
    });
    const upgraded = upgradeLoadedAppData(legacy);
    expect(upgraded.verses[0]?.updatedAt).toBe("2026-01-01T00:00:00.000Z");
  });

  test("a verse that already carries updatedAt keeps it, and tombstones default to empty", () => {
    const current = data({
      verses: [
        {
          verse: { id: "john-3-16", reference: "John 3:16", text: "For God so loved..." },
          status: "learning",
          addedAt: "2025-12-01T00:00:00.000Z",
          drillRound: 0,
          drillPeeks: 0,
          reviewsCompleted: 0,
          updatedAt: "2025-12-15T00:00:00.000Z",
        },
      ],
    });
    const upgraded = upgradeLoadedAppData(current);
    expect(upgraded.verses[0]?.updatedAt).toBe("2025-12-15T00:00:00.000Z");
    expect(upgraded.deletedVerses).toEqual([]);
  });
});

describe("deletion tombstones", () => {
  test("withDeletionTombstone records the deletion without mutating the input", () => {
    const before = data();
    const after = withDeletionTombstone(before, "john-3-16", "2026-02-01T00:00:00.000Z");
    expect(after.deletedVerses).toEqual([
      { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" },
    ]);
    expect(before.deletedVerses).toBeUndefined();
  });

  test("recording a second deletion for the same verse replaces the first tombstone", () => {
    const once = withDeletionTombstone(data(), "john-3-16", "2026-02-01T00:00:00.000Z");
    const twice = withDeletionTombstone(once, "john-3-16", "2026-03-01T00:00:00.000Z");
    expect(twice.deletedVerses).toEqual([
      { verseId: "john-3-16", deletedAt: "2026-03-01T00:00:00.000Z" },
    ]);
  });

  test("withoutDeletionTombstone removes only that verse's tombstone", () => {
    const withTwo = withDeletionTombstone(
      withDeletionTombstone(data(), "john-3-16", "2026-02-01T00:00:00.000Z"),
      "ether-12-27",
      "2026-02-02T00:00:00.000Z",
    );
    expect(withoutDeletionTombstone(withTwo, "john-3-16").deletedVerses).toEqual([
      { verseId: "ether-12-27", deletedAt: "2026-02-02T00:00:00.000Z" },
    ]);
  });
});

describe("createEmptySyncState", () => {
  test("starts with no cursor, no sync time, and empty bookkeeping", () => {
    expect(createEmptySyncState()).toEqual({
      cursor: null,
      lastSyncedAt: null,
      syncedVerses: {},
      syncedTombstones: {},
      syncedSettings: null,
      adoptedUserIds: [],
    });
  });
});

describe("LocalStore data", () => {
  test("loadData returns null when nothing is stored, and for corrupt or non-object JSON", async () => {
    const { storage } = memoryStorage();
    await expect(new LocalStore(storage).loadData()).resolves.toBeNull();
    const corrupt = memoryStorage({ [DATA_KEY]: "{not json" });
    await expect(new LocalStore(corrupt.storage).loadData()).resolves.toBeNull();
    const scalar = memoryStorage({ [DATA_KEY]: "42" });
    await expect(new LocalStore(scalar.storage).loadData()).resolves.toBeNull();
  });

  test("saveData then loadData round-trips the snapshot under the data key", async () => {
    const { storage, entries } = memoryStorage();
    const store = new LocalStore(storage);
    const snapshot = data({ updatedAt: "2026-02-01T00:00:00.000Z" });
    await store.saveData(snapshot);
    expect(entries.get(DATA_KEY)).toBe(JSON.stringify(snapshot));
    await expect(store.loadData()).resolves.toEqual(snapshot);
  });
});

describe("LocalStore sync state", () => {
  test("loadSyncState returns the empty state when nothing is stored or the entry is corrupt", async () => {
    const { storage } = memoryStorage();
    await expect(new LocalStore(storage).loadSyncState()).resolves.toEqual(createEmptySyncState());
    const corrupt = memoryStorage({ [SYNC_KEY]: "not json{" });
    await expect(new LocalStore(corrupt.storage).loadSyncState()).resolves.toEqual(
      createEmptySyncState(),
    );
  });

  test("loadSyncState fills fields a partial stored blob omits from the empty state", async () => {
    const { storage } = memoryStorage({
      [SYNC_KEY]: JSON.stringify({ cursor: "cursor-1", adoptedUserIds: ["user-a"] }),
    });
    const state = await new LocalStore(storage).loadSyncState();
    expect(state.cursor).toBe("cursor-1");
    expect(state.adoptedUserIds).toEqual(["user-a"]);
    expect(state.syncedVerses).toEqual({});
    expect(state.syncedSettings).toBeNull();
  });

  test("saveSyncState then loadSyncState round-trips the state under the sync key", async () => {
    const { storage, entries } = memoryStorage();
    const store = new LocalStore(storage);
    const state = {
      ...createEmptySyncState(),
      cursor: "cursor-9",
      lastSyncedAt: "2026-02-01T00:00:00.000Z",
    };
    await store.saveSyncState(state);
    expect(entries.get(SYNC_KEY)).toBe(JSON.stringify(state));
    await expect(store.loadSyncState()).resolves.toEqual(state);
  });
});

describe("LocalStore clearLegacySecrets", () => {
  test("removes the legacy secrets entry", async () => {
    const { storage, entries } = memoryStorage({ [LEGACY_SECRETS_KEY]: "old-key" });
    await new LocalStore(storage).clearLegacySecrets();
    expect(entries.has(LEGACY_SECRETS_KEY)).toBe(false);
  });

  test("swallows a storage failure so startup is never blocked", async () => {
    const failing: KeyValueStorage = {
      getItem: () => Promise.resolve(null),
      setItem: () => Promise.resolve(),
      removeItem: () => Promise.reject(new Error("storage gone")),
    };
    await expect(new LocalStore(failing).clearLegacySecrets()).resolves.toBeUndefined();
  });
});
