import type { AuthSession } from "./auth";
import { LocalStore, type KeyValueStorage } from "./storage";
import type { MemorizeStore } from "./storeTypes";
import type { SyncClient } from "./sync";
import { syncWithServer } from "./syncRun";

/**
 * Wires the sync engine to the app (#149 T3): syncs on sign-in, on
 * a debounced local mutation while signed in, and on demand
 * (`syncNow`, also the foreground trigger hosts call). Every
 * failure is captured into the controller state and leaves the
 * store untouched. Signed-out means no sync attempts at all.
 */

export type SyncControllerState = {
  lastSyncedAt: string | null;
  isSyncing: boolean;
  /** Message of the last failed sync, or null. Local data is never changed by a failure. */
  error: string | null;
};

export type SyncController = {
  getState(): SyncControllerState;
  subscribe(listener: () => void): () => void;
  /** Run a sync pass now; a no-op (resolving false) while signed out. */
  syncNow(): Promise<boolean>;
  dispose(): void;
};

export type SyncControllerDeps = {
  store: MemorizeStore;
  storage: KeyValueStorage;
  getSession(): AuthSession | null;
  subscribeAuth(listener: () => void): () => void;
  client: SyncClient;
  debounceMs?: number;
};

type ControllerBox = {
  deps: SyncControllerDeps;
  local: LocalStore;
  state: SyncControllerState;
  listeners: Set<() => void>;
  inFlight: Promise<boolean> | null;
  debounce: ReturnType<typeof setTimeout> | null;
  disposed: boolean;
  lastUserId: string | null;
};

function emit(box: ControllerBox): void {
  for (const listener of box.listeners) listener();
}

function setState(box: ControllerBox, next: SyncControllerState): void {
  box.state = next;
  emit(box);
}

async function performSync(box: ControllerBox, session: AuthSession): Promise<boolean> {
  setState(box, { ...box.state, isSyncing: true, error: null });
  try {
    const syncState = await box.local.loadSyncState();
    const outcome = await syncWithServer({
      data: box.deps.store.getState().data,
      state: syncState,
      userId: session.user.id,
      accessToken: session.accessToken,
      client: box.deps.client,
    });
    if (outcome.data !== box.deps.store.getState().data) {
      await box.deps.store.actions.replaceAll(outcome.data);
    }
    await box.local.saveSyncState(outcome.state);
    setState(box, { lastSyncedAt: outcome.state.lastSyncedAt, isSyncing: false, error: null });
    return true;
  } catch (error) {
    setState(box, {
      ...box.state,
      isSyncing: false,
      error: error instanceof Error ? error.message : "Sync failed. Try again.",
    });
    return false;
  } finally {
    box.inFlight = null;
  }
}

function runSync(box: ControllerBox): Promise<boolean> {
  if (box.inFlight) return box.inFlight;
  const session = box.deps.getSession();
  if (!session) return Promise.resolve(false);
  box.inFlight = performSync(box, session);
  return box.inFlight;
}

function wireTriggers(box: ControllerBox): {
  unsubscribeAuth: () => void;
  unsubscribeStore: () => void;
} {
  const unsubscribeAuth = box.deps.subscribeAuth(() => {
    const userId = box.deps.getSession()?.user.id ?? null;
    if (userId !== null && userId !== box.lastUserId) {
      void runSync(box);
    }
    box.lastUserId = userId;
  });
  const unsubscribeStore = box.deps.store.subscribe(() => {
    if (!box.deps.getSession() || box.disposed) return;
    if (box.debounce) clearTimeout(box.debounce);
    box.debounce = setTimeout(() => {
      void runSync(box);
    }, box.deps.debounceMs ?? 2000);
  });
  return { unsubscribeAuth, unsubscribeStore };
}

function createBox(deps: SyncControllerDeps): ControllerBox {
  const box: ControllerBox = {
    deps,
    local: new LocalStore(deps.storage),
    state: { lastSyncedAt: null, isSyncing: false, error: null },
    listeners: new Set(),
    inFlight: null,
    debounce: null,
    disposed: false,
    lastUserId: deps.getSession()?.user.id ?? null,
  };
  // Restore the last-synced display value from persisted state.
  void box.local.loadSyncState().then((persisted) => {
    if (!box.disposed && box.state.lastSyncedAt === null) {
      setState(box, { ...box.state, lastSyncedAt: persisted.lastSyncedAt });
    }
  });
  return box;
}

export function createSyncController(deps: SyncControllerDeps): SyncController {
  const box = createBox(deps);
  const { unsubscribeAuth, unsubscribeStore } = wireTriggers(box);
  return {
    getState: () => box.state,
    subscribe: (listener) => {
      box.listeners.add(listener);
      return () => box.listeners.delete(listener);
    },
    syncNow: () => runSync(box),
    dispose: () => {
      box.disposed = true;
      if (box.debounce) clearTimeout(box.debounce);
      unsubscribeAuth();
      unsubscribeStore();
    },
  };
}
