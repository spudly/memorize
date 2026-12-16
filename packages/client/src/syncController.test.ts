/**
 * Sync controller tests (#149 T3), in the client package's Jest
 * style (fakes patterned on sync.test.ts): the controller starts
 * idle, a signed-out syncNow is a no-op that never touches the
 * client, a signed-in syncNow runs a pass and records its time,
 * failures land in state without touching the store, and the
 * persisted last-synced time is restored on creation.
 */
import type { AuthSession } from "./auth";
import { createEmptySyncState, SYNC_KEY, type KeyValueStorage } from "./storage";
import { createMemorizeStore } from "./store";
import type { SyncClient } from "./sync";
import { createSyncController } from "./syncController";

const SESSION: AuthSession = {
  user: { id: "user-1", email: "ada@example.com" },
  accessToken: "token-1",
  refreshToken: null,
  expiresAt: null,
};

function memoryStorage(initial: Record<string, string> = {}): KeyValueStorage {
  const map = new Map(Object.entries(initial));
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

function fakeClient(overrides: Partial<SyncClient> = {}) {
  const calls = { pulls: 0, pushes: 0 };
  const client: SyncClient = {
    pull: () => {
      calls.pulls += 1;
      return Promise.resolve({ verses: [], tombstones: [], settings: null, cursor: "cursor-1" });
    },
    push: (payload) => {
      calls.pushes += 1;
      return Promise.resolve({ ...payload, settings: payload.settings, cursor: "cursor-2" });
    },
    ...overrides,
  };
  return { client, calls };
}

function harness(client: SyncClient, storage: KeyValueStorage = memoryStorage()) {
  let session: AuthSession | null = null;
  let authListener: (() => void) | null = null;
  const store = createMemorizeStore(storage);
  const controller = createSyncController({
    store,
    storage,
    getSession: () => session,
    subscribeAuth: (listener) => {
      authListener = listener;
      return () => {
        authListener = null;
      };
    },
    client,
    debounceMs: 5,
  });
  return {
    controller,
    store,
    signIn: () => {
      session = SESSION;
      authListener?.();
    },
  };
}

describe("createSyncController", () => {
  test("starts idle: no sync time, not syncing, no error", async () => {
    const { client } = fakeClient();
    const { controller } = harness(client);
    // Let the persisted-state restore settle before asserting.
    await Promise.resolve();
    expect(controller.getState()).toEqual({ lastSyncedAt: null, isSyncing: false, error: null });
    controller.dispose();
  });

  test("restores the persisted last-synced time on creation", async () => {
    const persisted = { ...createEmptySyncState(), lastSyncedAt: "2026-12-01T00:00:00.000Z" };
    const storage = memoryStorage({ [SYNC_KEY]: JSON.stringify(persisted) });
    const { client } = fakeClient();
    const { controller } = harness(client, storage);
    await new Promise((resolve) => { setImmediate(resolve); });
    expect(controller.getState().lastSyncedAt).toBe("2026-12-01T00:00:00.000Z");
    controller.dispose();
  });

  test("syncNow while signed out is a no-op and never calls the client", async () => {
    const { client, calls } = fakeClient();
    const { controller } = harness(client);
    await expect(controller.syncNow()).resolves.toBe(false);
    expect(calls).toEqual({ pulls: 0, pushes: 0 });
    expect(controller.getState()).toEqual({ lastSyncedAt: null, isSyncing: false, error: null });
    controller.dispose();
  });

  test("syncNow while signed in runs a pass and records the sync time", async () => {
    const { client, calls } = fakeClient();
    const { controller, signIn } = harness(client);
    signIn();
    await expect(controller.syncNow()).resolves.toBe(true);
    expect(calls.pulls).toBeGreaterThan(0);
    expect(controller.getState().isSyncing).toBe(false);
    expect(controller.getState().error).toBeNull();
    expect(controller.getState().lastSyncedAt).not.toBeNull();
    controller.dispose();
  });

  test("a failed sync lands in state as an error and leaves the store untouched", async () => {
    const { client } = fakeClient({
      pull: () => Promise.reject(new Error("network down")),
    });
    const { controller, store, signIn } = harness(client);
    await store.ready;
    const before = store.getState().data;
    signIn();
    await expect(controller.syncNow()).resolves.toBe(false);
    expect(controller.getState()).toEqual({
      lastSyncedAt: null,
      isSyncing: false,
      error: "network down",
    });
    expect(store.getState().data).toBe(before);
    controller.dispose();
  });

  test("subscribers are notified of state changes and unsubscribe stops them", async () => {
    const { client } = fakeClient();
    const { controller, signIn } = harness(client);
    const seen: boolean[] = [];
    const unsubscribe = controller.subscribe(() => {
      seen.push(controller.getState().isSyncing);
    });
    signIn();
    await controller.syncNow();
    expect(seen).toContain(true);
    expect(seen.at(-1)).toBe(false);
    unsubscribe();
    controller.dispose();
  });
});
