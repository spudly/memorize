import type { AppData, MemorizedVerse } from "@emindray/types";

import { createEmptySyncState, type SyncState } from "./storage";
import type { SyncClient, SyncPullResult, SyncPushPayload, SyncPushResult } from "./sync";
import { syncWithServer } from "./syncRun";

const NOW = new Date("2026-02-10T00:00:00.000Z");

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

function fakeClient(pulled: Partial<SyncPullResult> = {}) {
  const pullResult: SyncPullResult = {
    verses: [],
    tombstones: [],
    settings: null,
    cursor: "cursor-pull",
    ...pulled,
  };
  const calls: { pulls: (string | null)[]; pushes: SyncPushPayload[]; tokens: string[] } = {
    pulls: [],
    pushes: [],
    tokens: [],
  };
  const client: SyncClient = {
    pull: (cursor, accessToken) => {
      calls.pulls.push(cursor);
      calls.tokens.push(accessToken);
      return Promise.resolve(pullResult);
    },
    push: (payload, accessToken) => {
      calls.pushes.push(payload);
      calls.tokens.push(accessToken);
      const result: SyncPushResult = {
        verses: payload.verses,
        tombstones: payload.tombstones,
        settings: payload.settings,
        cursor: "cursor-push",
      };
      return Promise.resolve(result);
    },
  };
  return { client, calls, pullResult };
}

const run = (data: AppData, state: SyncState, client: SyncClient) =>
  syncWithServer({ data, state, userId: "user-1", accessToken: "token-1", client, now: NOW });

describe("syncWithServer", () => {
  test("the adoption pass pulls with a null cursor, pushes every local record, and records adoption", async () => {
    const { client, calls } = fakeClient();
    const outcome = await run(appData(), createEmptySyncState(), client);
    expect(calls.pulls).toEqual([null]);
    expect(calls.tokens).toEqual(["token-1", "token-1"]);
    expect(calls.pushes).toHaveLength(1);
    expect(calls.pushes[0]?.verses).toEqual([record()]);
    expect(calls.pushes[0]?.settings).toEqual({
      settings: { gospelEngineBaseUrl: "https://local.example" },
      updatedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(outcome.pushedVerses).toBe(1);
    expect(outcome.pushedTombstones).toBe(0);
    expect(outcome.state.adoptedUserIds).toEqual(["user-1"]);
    expect(outcome.state.cursor).toBe("cursor-push");
    expect(outcome.state.lastSyncedAt).toBe(NOW.toISOString());
    expect(outcome.state.syncedVerses).toEqual({ "john-3-16": "2026-01-01T00:00:00.000Z" });
  });

  test("the incremental pass pulls with the stored cursor and pushes nothing when nothing is new", async () => {
    const state: SyncState = {
      ...createEmptySyncState(),
      cursor: "cursor-1",
      adoptedUserIds: ["user-1"],
      syncedVerses: { "john-3-16": "2026-01-01T00:00:00.000Z" },
      syncedSettings: {
        settings: { gospelEngineBaseUrl: "https://local.example" },
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    };
    const { client, calls } = fakeClient();
    const data = appData();
    const outcome = await run(data, state, client);
    expect(calls.pulls).toEqual(["cursor-1"]);
    expect(calls.pushes).toEqual([]);
    expect(outcome.pushedVerses).toBe(0);
    expect(outcome.state.cursor).toBe("cursor-pull");
    expect(outcome.state.lastSyncedAt).toBe(NOW.toISOString());
    expect(outcome.state.adoptedUserIds).toEqual(["user-1"]);
    // A no-op sync returns the input data object itself.
    expect(outcome.data).toBe(data);
  });

  test("pulled records are merged into the outcome and are not pushed back", async () => {
    const remote = record({
      verse: { id: "ether-12-27", reference: "Ether 12:27", text: "Weak things become strong" },
      updatedAt: "2026-02-01T00:00:00.000Z",
    });
    const mergedLocal = record({ reviewsCompleted: 4, updatedAt: "2026-02-01T00:00:00.000Z" });
    const state: SyncState = {
      ...createEmptySyncState(),
      cursor: "cursor-1",
      adoptedUserIds: ["user-1"],
      syncedSettings: {
        settings: { gospelEngineBaseUrl: "https://local.example" },
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    };
    const { client, calls } = fakeClient({ verses: [remote, mergedLocal] });
    const outcome = await run(appData(), state, client);
    expect(outcome.pulledVerses).toBe(2);
    expect(outcome.data.verses.map((v) => v.verse.id)).toEqual(["john-3-16", "ether-12-27"]);
    expect(outcome.data.verses[0]?.reviewsCompleted).toBe(4);
    expect(calls.pushes.every((p) => p.verses.length === 0)).toBe(true);
    expect(outcome.state.syncedVerses["ether-12-27"]).toBe("2026-02-01T00:00:00.000Z");
  });

  test("a pulled tombstone deletes the local verse in the outcome", async () => {
    const tombstone = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
    const state: SyncState = {
      ...createEmptySyncState(),
      cursor: "cursor-1",
      adoptedUserIds: ["user-1"],
      syncedSettings: {
        settings: { gospelEngineBaseUrl: "https://local.example" },
        updatedAt: "2026-01-01T00:00:00.000Z",
      },
    };
    const { client } = fakeClient({ tombstones: [tombstone] });
    const outcome = await run(appData(), state, client);
    expect(outcome.pulledTombstones).toBe(1);
    expect(outcome.data.verses).toEqual([]);
    expect(outcome.data.deletedVerses).toEqual([tombstone]);
    expect(outcome.state.syncedTombstones).toEqual({ "john-3-16": "2026-02-01T00:00:00.000Z" });
  });

  test("the pass does not mutate its input data or state", async () => {
    const data = appData();
    const state = createEmptySyncState();
    const dataSnapshot = JSON.parse(JSON.stringify(data)) as unknown;
    const stateSnapshot = JSON.parse(JSON.stringify(state)) as unknown;
    const { client } = fakeClient();
    const outcome = await run(data, state, client);
    expect(data).toEqual(dataSnapshot);
    expect(state).toEqual(stateSnapshot);
    expect(outcome.state).not.toBe(state);
    expect(outcome.state.adoptedUserIds).toEqual(["user-1"]);
    expect(state.adoptedUserIds).toEqual([]);
  });
});
