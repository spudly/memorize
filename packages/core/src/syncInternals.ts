import type { AppData, DeletedVerse, MemorizedVerse } from "@emindray/types";

import type { SyncState } from "./storage";
import type { SyncPullResult } from "./sync";
import { mergeSettings, mergeVerseRecords, resolveTombstone, type SyncSettings } from "./syncMerge";

/** Internal helpers for the sync pass (syncRun.ts). Not part of the package's public API. */

export type MergeOutcome = {
  verses: MemorizedVerse[];
  tombstones: DeletedVerse[];
};

function applyPulledTombstone(
  byId: Map<string, MemorizedVerse>,
  tombstones: Map<string, DeletedVerse>,
  tombstone: DeletedVerse,
): void {
  const local = byId.get(tombstone.verseId);
  if (local) {
    if (resolveTombstone(local, tombstone)) {
      return;
    }
    byId.delete(tombstone.verseId);
  }
  const existing = tombstones.get(tombstone.verseId);
  if (!existing || tombstone.deletedAt > existing.deletedAt) {
    tombstones.set(tombstone.verseId, tombstone);
  }
}

/** Merge pulled records/tombstones into a local snapshot (pure). */
export function applyPulled(data: AppData, pulled: SyncPullResult): MergeOutcome {
  const byId = new Map(data.verses.map((v) => [v.verse.id, v]));
  const tombstones = new Map((data.deletedVerses ?? []).map((t) => [t.verseId, t]));
  for (const remote of pulled.verses) {
    const local = byId.get(remote.verse.id);
    byId.set(remote.verse.id, local ? mergeVerseRecords(local, remote) : remote);
    // A live record supersedes any tombstone for it on this device.
    tombstones.delete(remote.verse.id);
  }
  for (const tombstone of pulled.tombstones) {
    applyPulledTombstone(byId, tombstones, tombstone);
  }
  return { verses: [...byId.values()], tombstones: [...tombstones.values()] };
}

export type SettingsPlan = {
  /** The settings the merged snapshot should carry. */
  settings: AppData["settings"];
  /** The local settings snapshot to push, when the server still needs it. */
  forPush: SyncSettings | null;
};

/**
 * Decide the merged settings and whether the local side must be
 * pushed. The local side's timestamp is the persisted synced
 * timestamp when the settings have not changed since that sync,
 * and the blob's updatedAt when they have (settings carry no
 * timestamp of their own; any local mutation advances the blob's).
 */
export function planSettings(
  data: AppData,
  state: SyncState,
  pulled: SyncPullResult,
): SettingsPlan {
  const synced = state.syncedSettings;
  const unchanged =
    synced !== null && JSON.stringify(synced.settings) === JSON.stringify(data.settings);
  const local: SyncSettings = {
    settings: data.settings,
    updatedAt: synced && unchanged ? synced.updatedAt : data.updatedAt,
  };
  if (!pulled.settings) {
    return { settings: data.settings, forPush: unchanged ? null : local };
  }
  const winner = mergeSettings(local, pulled.settings);
  state.syncedSettings = pulled.settings;
  const differs = JSON.stringify(local.settings) !== JSON.stringify(pulled.settings.settings);
  return {
    settings: winner.settings,
    forPush:
      winner === local && differs ? { settings: winner.settings, updatedAt: data.updatedAt } : null,
  };
}

export type PushPlan = {
  verses: MemorizedVerse[];
  tombstones: DeletedVerse[];
};

const sameVerse = (a: MemorizedVerse, b: MemorizedVerse): boolean =>
  JSON.stringify(a) === JSON.stringify(b);

/** Records the server has not seen at exactly this version must be pushed. */
export function planPush(
  merged: MergeOutcome,
  pulled: SyncPullResult,
  state: SyncState,
  adopting: boolean,
): PushPlan {
  const pulledById = new Map(pulled.verses.map((v) => [v.verse.id, v]));
  const verses = merged.verses.filter((v) => {
    const remote = pulledById.get(v.verse.id);
    if (remote) return !sameVerse(v, remote);
    return adopting || state.syncedVerses[v.verse.id] !== v.updatedAt;
  });
  const pulledTombstones = new Map(pulled.tombstones.map((t) => [t.verseId, t]));
  const tombstones = merged.tombstones.filter((t) => {
    const remote = pulledTombstones.get(t.verseId);
    if (remote) return remote.deletedAt !== t.deletedAt;
    return adopting || state.syncedTombstones[t.verseId] !== t.deletedAt;
  });
  return { verses, tombstones };
}
