import type { AppData, AppSettings } from "@emindray/types";

/** Minimal async key-value interface; implemented per platform. */
export type KeyValueStorage = {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export const DATA_KEY = "memorize:data:v1";

/**
 * Storage key that held the user API key before #101 removed it
 * end-to-end. Existing installs may still carry an entry under this
 * key; the store deletes it on initialization (see
 * {@link LocalStore.clearLegacySecrets}) so no dead credential is
 * left on device.
 */
export const LEGACY_SECRETS_KEY = "memorize:secrets:v1";

/**
 * Storage key for the sync engine's bookkeeping (#149 T3): the pull
 * cursor, the last successful sync time, per-record snapshots of
 * what the server has already seen, and which accounts this device
 * has run the first-sign-in adoption merge for. This is device-local
 * state ABOUT sync — it is never itself synced, and it holds no
 * credentials (auth tokens live in the Supabase client's own
 * storage). The pre-#101 Drive-era fields are not reused: Drive sync
 * is untouched by T3 and comes out in T4.
 */
export const SYNC_KEY = "memorize:sync:v1";

/** Device-local sync bookkeeping (see {@link SYNC_KEY}). */
export type SyncState = {
  /** Opaque server cursor from the last successful pull, or null before the first sync. */
  cursor: string | null;
  /** ISO-8601 timestamp of the last successful sync, for display. */
  lastSyncedAt: string | null;
  /** Per-verse `updatedAt` the server is known to hold, by verse id. */
  syncedVerses: Record<string, string>;
  /** Per-verse tombstone `deletedAt` the server is known to hold, by verse id. */
  syncedTombstones: Record<string, string>;
  /** The settings snapshot the server is known to hold, or null before the first sync. */
  syncedSettings: { settings: AppSettings; updatedAt: string } | null;
  /** Account ids this device has already run the adoption merge for. */
  adoptedUserIds: string[];
};

/**
 * Read-and-upgrade for pre-T3 blobs (#149 T3): verses saved before
 * per-verse `updatedAt` existed default it from the blob's own
 * `updatedAt`, and the tombstone list defaults to empty. The blob
 * format stays version 1 — the upgrade happens in place on load and
 * is persisted by the next mutation's save.
 */
export function upgradeLoadedAppData(loaded: AppData): AppData {
  return {
    ...loaded,
    verses: loaded.verses.map((v) =>
      v.updatedAt === undefined ? { ...v, updatedAt: loaded.updatedAt } : v,
    ),
    deletedVerses: loaded.deletedVerses ?? [],
  };
}

/** Return the data with a deletion tombstone recorded for the verse (#149 T3). */
export function withDeletionTombstone(data: AppData, verseId: string, deletedAt: string): AppData {
  return {
    ...data,
    deletedVerses: [
      ...(data.deletedVerses ?? []).filter((t) => t.verseId !== verseId),
      { verseId, deletedAt },
    ],
  };
}

/** Return the data with any tombstone for the verse removed (a re-add is the newer fact). */
export function withoutDeletionTombstone(data: AppData, verseId: string): AppData {
  return {
    ...data,
    deletedVerses: (data.deletedVerses ?? []).filter((t) => t.verseId !== verseId),
  };
}

export function createEmptySyncState(): SyncState {
  return {
    cursor: null,
    lastSyncedAt: null,
    syncedVerses: {},
    syncedTombstones: {},
    syncedSettings: null,
    adoptedUserIds: [],
  };
}

/**
 * Local persistence for the app data snapshot. There is no secret
 * storage anymore (#101): the user API key was removed end-to-end —
 * web search is server-key-only via the edge proxy and native search
 * uses the offline demo set, so nothing secret is kept on device.
 */
export class LocalStore {
  constructor(private readonly storage: KeyValueStorage) {}

  async loadData(): Promise<AppData | null> {
    const raw = await this.storage.getItem(DATA_KEY);
    if (raw === null) {
      return null;
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      return typeof parsed === "object" && parsed !== null ? (parsed as AppData) : null;
    } catch {
      return null;
    }
  }

  async saveData(data: AppData): Promise<void> {
    await this.storage.setItem(DATA_KEY, JSON.stringify(data));
  }

  /** Load the sync bookkeeping, tolerating a missing or corrupt entry. */
  async loadSyncState(): Promise<SyncState> {
    const raw = await this.storage.getItem(SYNC_KEY);
    if (raw === null) {
      return createEmptySyncState();
    }
    try {
      const parsed: unknown = JSON.parse(raw);
      if (typeof parsed !== "object" || parsed === null) {
        return createEmptySyncState();
      }
      return { ...createEmptySyncState(), ...(parsed as Partial<SyncState>) };
    } catch {
      return createEmptySyncState();
    }
  }

  async saveSyncState(state: SyncState): Promise<void> {
    await this.storage.setItem(SYNC_KEY, JSON.stringify(state));
  }

  /**
   * Deletes any pre-#101 secrets entry (the removed user API key).
   * Best-effort: a storage failure here must never block startup —
   * the entry is inert either way, since nothing reads it anymore.
   */
  async clearLegacySecrets(): Promise<void> {
    try {
      await this.storage.removeItem(LEGACY_SECRETS_KEY);
    } catch {
      // Swallow: cleanup only; see the doc comment above.
    }
  }
}
