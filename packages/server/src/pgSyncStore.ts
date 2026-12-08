import type pg from "pg";

import { mergeSettings, mergeVerseRecords, resolveTombstone } from "./syncMerge.js";
import {
  UPSERT_VERSE_SQL,
  VERSE_COLUMNS,
  rowToVerse,
  verseUpsertValues,
  type VerseRow,
} from "./syncRows.js";
import type { SyncStore } from "./syncStore.js";
import type {
  SyncPullResult,
  SyncPushPayload,
  SyncPushResult,
  SyncSettings,
  SyncTombstone,
  SyncVerse,
} from "./syncTypes.js";

/** Postgres-backed SyncStore over the T1 schema (user_verses / user_settings). */

type SettingsRow = { gospel_engine_base_url: string; updated_at: Date };

const rowToSettings = (row: SettingsRow): SyncSettings => ({
  settings: { gospelEngineBaseUrl: row.gospel_engine_base_url },
  updatedAt: row.updated_at.toISOString(),
});

async function verseRow(pool: pg.Pool, userId: string, verseId: string): Promise<SyncVerse | null> {
  const result = await pool.query<VerseRow>(
    `select ${VERSE_COLUMNS} from user_verses where user_id = $1 and verse_id = $2 and deleted_at is null`,
    [userId, verseId],
  );
  return result.rows[0] ? rowToVerse(result.rows[0]) : null;
}

async function settingsRow(pool: pg.Pool, userId: string): Promise<SyncSettings | null> {
  const result = await pool.query<SettingsRow>(
    "select gospel_engine_base_url, updated_at from user_settings where user_id = $1",
    [userId],
  );
  return result.rows[0] ? rowToSettings(result.rows[0]) : null;
}

async function pull(pool: pg.Pool, userId: string, since: string | null): Promise<SyncPullResult> {
  const sinceTs = since ?? new Date(0).toISOString();
  const verses = await pool.query<VerseRow>(
    `select ${VERSE_COLUMNS} from user_verses where user_id = $1 and deleted_at is null and updated_at > $2`,
    [userId, sinceTs],
  );
  const tombstones = await pool.query<VerseRow>(
    `select ${VERSE_COLUMNS} from user_verses where user_id = $1 and deleted_at is not null and updated_at > $2`,
    [userId, sinceTs],
  );
  return {
    verses: verses.rows.map(rowToVerse),
    tombstones: tombstones.rows.map((row) => ({
      verseId: row.verse_id,
      deletedAt: (row.deleted_at as Date).toISOString(),
    })),
    settings: await settingsRow(pool, userId),
    cursor: new Date().toISOString(),
  };
}

async function pushVerses(
  pool: pg.Pool,
  userId: string,
  verses: SyncVerse[],
): Promise<SyncVerse[]> {
  const merged: SyncVerse[] = [];
  for (const incoming of verses) {
    const existing = await verseRow(pool, userId, incoming.verse.id);
    const result = existing ? mergeVerseRecords(existing, incoming) : incoming;
    await pool.query(UPSERT_VERSE_SQL, verseUpsertValues(userId, result, null));
    merged.push(result);
  }
  return merged;
}

async function applyTombstone(
  pool: pg.Pool,
  userId: string,
  tombstone: SyncTombstone,
): Promise<void> {
  const existing = await verseRow(pool, userId, tombstone.verseId);
  if (existing && resolveTombstone(existing, tombstone)) {
    return;
  }
  if (existing) {
    await pool.query(
      "update user_verses set deleted_at = $3, updated_at = $3 where user_id = $1 and verse_id = $2",
      [userId, tombstone.verseId, tombstone.deletedAt],
    );
    return;
  }
  // No live row: keep a bare tombstone row so the deletion can still
  // propagate to a device that has never seen the verse.
  await pool.query(
    `insert into user_verses (user_id, verse_id, reference, text, updated_at, deleted_at)
     values ($1, $2, '', '', $3, $3)
     on conflict (user_id, verse_id) do update set deleted_at = excluded.deleted_at, updated_at = excluded.updated_at`,
    [userId, tombstone.verseId, tombstone.deletedAt],
  );
}

async function pushSettings(
  pool: pg.Pool,
  userId: string,
  incoming: SyncSettings | null,
): Promise<SyncSettings | null> {
  const current = await settingsRow(pool, userId);
  if (!incoming) {
    return current;
  }
  const merged = current ? mergeSettings(current, incoming) : incoming;
  await pool.query(
    `insert into user_settings (user_id, gospel_engine_base_url, updated_at) values ($1, $2, $3)
     on conflict (user_id) do update set gospel_engine_base_url = excluded.gospel_engine_base_url,
       updated_at = excluded.updated_at`,
    [userId, merged.settings.gospelEngineBaseUrl, merged.updatedAt],
  );
  return merged;
}

async function push(
  pool: pg.Pool,
  userId: string,
  payload: SyncPushPayload,
): Promise<SyncPushResult> {
  const verses = await pushVerses(pool, userId, payload.verses);
  for (const tombstone of payload.tombstones) {
    await applyTombstone(pool, userId, tombstone);
  }
  const settings = await pushSettings(pool, userId, payload.settings);
  return { verses, tombstones: payload.tombstones, settings, cursor: new Date().toISOString() };
}

export const createPgSyncStore = (pool: pg.Pool): SyncStore => ({
  ensureProfile: async (userId, email) => {
    await pool.query(
      "insert into profiles (id, email) values ($1, $2) on conflict (id) do update set email = excluded.email",
      [userId, email],
    );
  },
  pull: (userId, since) => pull(pool, userId, since),
  push: (userId, payload) => push(pool, userId, payload),
});
