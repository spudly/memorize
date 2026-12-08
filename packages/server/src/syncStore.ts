import { mergeSettings, mergeVerseRecords, resolveTombstone } from "./syncMerge.js";
import type {
  SyncPullResult,
  SyncPushPayload,
  SyncPushResult,
  SyncSettings,
  SyncTombstone,
  SyncVerse,
} from "./syncTypes.js";

/**
 * Persistence behind the sync endpoints (#149 T3). Every method is
 * scoped by the authenticated `userId` (from the verified JWT —
 * never from the request body); that scoping IS the authorization
 * (Q1(b): server code enforces it, RLS stays deny-all). The
 * Postgres implementation lives in pgSyncStore.ts; this module
 * carries the interface and the in-memory implementation tests run
 * against (both apply the §3.5 merge rules on push).
 */
export type SyncStore = {
  /** Upsert the caller's profile row (id + email from the JWT). */
  ensureProfile(userId: string, email: string): Promise<void>;
  pull(userId: string, since: string | null): Promise<SyncPullResult>;
  push(userId: string, payload: SyncPushPayload): Promise<SyncPushResult>;
};

type UserData = {
  verses: Map<string, SyncVerse>;
  tombstones: Map<string, SyncTombstone>;
  settings: SyncSettings | null;
};

const emptyUserData = (): UserData => ({
  verses: new Map(),
  tombstones: new Map(),
  settings: null,
});

function applyVersePush(data: UserData, incoming: SyncVerse): SyncVerse {
  const existing = data.verses.get(incoming.verse.id);
  const merged = existing ? mergeVerseRecords(existing, incoming) : incoming;
  data.verses.set(incoming.verse.id, merged);
  data.tombstones.delete(incoming.verse.id);
  return merged;
}

function applyTombstonePush(data: UserData, tombstone: SyncTombstone): SyncTombstone {
  const existing = data.verses.get(tombstone.verseId);
  if (existing) {
    if (resolveTombstone(existing, tombstone)) {
      return tombstone;
    }
    data.verses.delete(tombstone.verseId);
  }
  const current = data.tombstones.get(tombstone.verseId);
  const winner = current && current.deletedAt > tombstone.deletedAt ? current : tombstone;
  data.tombstones.set(tombstone.verseId, winner);
  return winner;
}

type InMemoryStore = SyncStore & { profiles: Map<string, string> };

function dataFor(users: Map<string, UserData>, userId: string): UserData {
  let data = users.get(userId);
  if (!data) {
    data = emptyUserData();
    users.set(userId, data);
  }
  return data;
}

function pullFrom(users: Map<string, UserData>, userId: string, since: string | null): SyncPullResult {
  const data = dataFor(users, userId);
  const after = (ts: string | undefined): boolean => since === null || (ts ?? "") > since;
  return {
    verses: [...data.verses.values()].filter((v) => after(v.updatedAt)),
    tombstones: [...data.tombstones.values()].filter((t) => after(t.deletedAt)),
    settings: data.settings,
    cursor: new Date().toISOString(),
  };
}

function pushTo(users: Map<string, UserData>, userId: string, payload: SyncPushPayload): SyncPushResult {
  const data = dataFor(users, userId);
  const verses = payload.verses.map((v) => applyVersePush(data, v));
  const tombstones = payload.tombstones.map((t) => applyTombstonePush(data, t));
  if (payload.settings) {
    data.settings = data.settings ? mergeSettings(data.settings, payload.settings) : payload.settings;
  }
  return { verses, tombstones, settings: data.settings, cursor: new Date().toISOString() };
}

/** In-memory SyncStore for tests. The returned object also exposes the profile map for assertions. */
export const createInMemorySyncStore = (): InMemoryStore => {
  const users = new Map<string, UserData>();
  const profiles = new Map<string, string>();
  return {
    profiles,
    ensureProfile: (userId, email) => {
      profiles.set(userId, email);
      return Promise.resolve();
    },
    pull: (userId, since) => Promise.resolve(pullFrom(users, userId, since)),
    push: (userId, payload) => Promise.resolve(pushTo(users, userId, payload)),
  };
};
