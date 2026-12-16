/**
 * Postgres sync-store tests, in the server package's node:test
 * style: a recording fake pool answers each query from the
 * test's fixtures, keyed by the query's shape, so the store's
 * SQL, parameters, and merge behavior are pinned without a
 * database — ensureProfile upserts the profile row; pull reads
 * live verses, tombstones, and settings since the cursor
 * (the epoch when none is given) and maps rows to the wire
 * shape; push merges a verse against its live row before the
 * shared upsert, applies a tombstone as an update unless a
 * review after the deletion resurrects the record (then no
 * write at all), keeps a bare tombstone row when no live row
 * exists, and upserts the last-write-wins settings merge.
 */
import assert from "node:assert/strict";
import test from "node:test";

import type pg from "pg";

import { createPgSyncStore } from "./pgSyncStore.ts";
import { UPSERT_VERSE_SQL, VERSE_COLUMNS, type VerseRow } from "./syncRows.ts";
import type { SyncSettings, SyncVerse } from "./syncTypes.ts";

type QueryCall = { sql: string; params: unknown[] };
type Responder = (sql: string, params: unknown[]) => unknown[];

function makePool(respond: Responder) {
  const calls: QueryCall[] = [];
  const query = (sql: string, params?: unknown[]) => {
    const args = params ?? [];
    calls.push({ sql, params: args });
    return Promise.resolve({ rows: respond(sql, args) });
  };
  return { pool: { query } as unknown as pg.Pool, calls };
}

const isVerseLookup = (sql: string) => sql.includes("verse_id = $2");
const isPullLive = (sql: string) => sql.includes("deleted_at is null and updated_at > $2");
const isPullTombstones = (sql: string) => sql.includes("deleted_at is not null");
const isSettingsSelect = (sql: string) => sql.startsWith("select gospel_engine_base_url");
const isSettingsInsert = (sql: string) => sql.startsWith("insert into user_settings");

const row = (overrides: Partial<VerseRow> = {}): VerseRow => ({
  verse_id: "john-3-16",
  reference: "John 3:16",
  text: "For God so loved the world...",
  book: "John",
  chapter: "3",
  status: "learning",
  added_at: new Date("2026-01-01T00:00:00.000Z"),
  memorized_at: null,
  drill_round: 1,
  drill_peeks: 2,
  reviews_completed: 3,
  last_reviewed_at: null,
  next_review_at: new Date("2026-02-01T00:00:00.000Z"),
  updated_at: new Date("2026-01-15T00:00:00.000Z"),
  deleted_at: null,
  ...overrides,
});

const settingsRow = (url: string, updatedAt: string) => ({
  gospel_engine_base_url: url,
  updated_at: new Date(updatedAt),
});

const verse = (overrides: Partial<SyncVerse> = {}): SyncVerse => ({
  verse: { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world..." },
  status: "learning",
  addedAt: "2026-01-01T00:00:00.000Z",
  drillRound: 1,
  drillPeeks: 2,
  reviewsCompleted: 3,
  updatedAt: "2026-01-15T00:00:00.000Z",
  ...overrides,
});

test("ensureProfile upserts the profile row with the caller's id and email", async () => {
  const { pool, calls } = makePool(() => []);
  const store = createPgSyncStore(pool);
  await store.ensureProfile("user-1", "a@example.com");
  assert.deepEqual(calls, [
    {
      sql: "insert into profiles (id, email) values ($1, $2) on conflict (id) do update set email = excluded.email",
      params: ["user-1", "a@example.com"],
    },
  ]);
});

test("pull maps live verses, tombstones, and settings since the epoch by default", async () => {
  const { pool, calls } = makePool((sql) => {
    if (isPullLive(sql)) return [row()];
    if (isPullTombstones(sql)) {
      return [row({ deleted_at: new Date("2026-02-01T00:00:00.000Z") })];
    }
    if (isSettingsSelect(sql)) {
      return [settingsRow("https://engine.example", "2026-01-03T00:00:00.000Z")];
    }
    return [];
  });
  const store = createPgSyncStore(pool);
  const result = await store.pull("user-1", null);
  assert.deepEqual(calls, [
    {
      sql: `select ${VERSE_COLUMNS} from user_verses where user_id = $1 and deleted_at is null and updated_at > $2`,
      params: ["user-1", "1970-01-01T00:00:00.000Z"],
    },
    {
      sql: `select ${VERSE_COLUMNS} from user_verses where user_id = $1 and deleted_at is not null and updated_at > $2`,
      params: ["user-1", "1970-01-01T00:00:00.000Z"],
    },
    {
      sql: "select gospel_engine_base_url, updated_at from user_settings where user_id = $1",
      params: ["user-1"],
    },
  ]);
  assert.deepEqual(result.verses, [
    {
      verse: {
        id: "john-3-16",
        reference: "John 3:16",
        text: "For God so loved the world...",
        book: "John",
        chapter: "3",
      },
      status: "learning",
      addedAt: "2026-01-01T00:00:00.000Z",
      drillRound: 1,
      drillPeeks: 2,
      reviewsCompleted: 3,
      nextReviewAt: "2026-02-01T00:00:00.000Z",
      updatedAt: "2026-01-15T00:00:00.000Z",
    },
  ]);
  assert.deepEqual(result.tombstones, [
    { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" },
  ]);
  assert.deepEqual(result.settings, {
    settings: { gospelEngineBaseUrl: "https://engine.example" },
    updatedAt: "2026-01-03T00:00:00.000Z",
  });
  assert.equal(typeof result.cursor, "string");
  assert.ok(!Number.isNaN(Date.parse(result.cursor)), "the cursor is a fresh ISO timestamp");
});

test("pull passes a supplied since through to both verse queries and reads empty as empty", async () => {
  const { pool, calls } = makePool(() => []);
  const store = createPgSyncStore(pool);
  const result = await store.pull("user-1", "2026-06-01T00:00:00.000Z");
  assert.deepEqual(
    calls.map(({ params }) => params),
    [
      ["user-1", "2026-06-01T00:00:00.000Z"],
      ["user-1", "2026-06-01T00:00:00.000Z"],
      ["user-1"],
    ],
  );
  assert.deepEqual(result.verses, []);
  assert.deepEqual(result.tombstones, []);
  assert.equal(result.settings, null);
});

test("push upserts a new verse with the shared upsert values and no deletion", async () => {
  const { pool, calls } = makePool(() => []);
  const store = createPgSyncStore(pool);
  const incoming = verse();
  const result = await store.push("user-1", { verses: [incoming], tombstones: [], settings: null });
  assert.deepEqual(result.verses, [incoming]);
  assert.deepEqual(result.tombstones, []);
  assert.equal(result.settings, null);
  const upsert = calls.find(({ sql }) => sql === UPSERT_VERSE_SQL);
  assert.deepEqual(upsert?.params, [
    "user-1",
    "john-3-16",
    "John 3:16",
    "For God so loved the world...",
    null,
    null,
    "learning",
    "2026-01-01T00:00:00.000Z",
    null,
    1,
    2,
    3,
    null,
    null,
    "2026-01-15T00:00:00.000Z",
    null,
  ]);
  assert.equal(
    calls.some(({ sql }) => isSettingsInsert(sql)),
    false,
    "no settings write when the payload carries none and none is stored",
  );
});

test("push merges a verse against its live row before upserting", async () => {
  const existing = row({
    book: null,
    chapter: null,
    next_review_at: null,
    reviews_completed: 5,
    last_reviewed_at: new Date("2026-01-09T00:00:00.000Z"),
    updated_at: new Date("2026-01-10T00:00:00.000Z"),
  });
  const { pool, calls } = makePool((sql) => (isVerseLookup(sql) ? [existing] : []));
  const store = createPgSyncStore(pool);
  const incoming = verse({
    status: "memorized",
    memorizedAt: "2026-01-12T00:00:00.000Z",
    reviewsCompleted: 3,
    lastReviewedAt: "2026-01-14T00:00:00.000Z",
  });
  const result = await store.push("user-1", { verses: [incoming], tombstones: [], settings: null });
  const merged = result.verses[0];
  assert.ok(merged);
  assert.equal(merged.reviewsCompleted, 5, "progress never moves backwards");
  assert.equal(merged.status, "memorized", "memorized on either side wins");
  const upsert = calls.find(({ sql }) => sql === UPSERT_VERSE_SQL);
  assert.ok(upsert);
  assert.equal(upsert.params[6], "memorized");
  assert.equal(upsert.params[11], 5);
  assert.equal(upsert.params[12], "2026-01-14T00:00:00.000Z", "the later review wins");
  assert.equal(
    upsert.params[13],
    "2026-01-15T00:00:00.000Z",
    "the next review is recomputed one interval day after the last review",
  );
});

test("push applies a tombstone to a live verse as an update", async () => {
  const { pool, calls } = makePool((sql) => (isVerseLookup(sql) ? [row()] : []));
  const store = createPgSyncStore(pool);
  const tombstone = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
  const result = await store.push("user-1", { verses: [], tombstones: [tombstone], settings: null });
  assert.deepEqual(result.tombstones, [tombstone]);
  assert.deepEqual(
    calls.filter(({ sql }) => !isSettingsSelect(sql)),
    [
      {
        sql: `select ${VERSE_COLUMNS} from user_verses where user_id = $1 and verse_id = $2 and deleted_at is null`,
        params: ["user-1", "john-3-16"],
      },
      {
        sql: "update user_verses set deleted_at = $3, updated_at = $3 where user_id = $1 and verse_id = $2",
        params: ["user-1", "john-3-16", "2026-02-01T00:00:00.000Z"],
      },
    ],
  );
});

test("a tombstone loses to a review completed after the deletion — no write at all", async () => {
  const reviewed = row({ last_reviewed_at: new Date("2026-02-02T00:00:00.000Z") });
  const { pool, calls } = makePool((sql) => (isVerseLookup(sql) ? [reviewed] : []));
  const store = createPgSyncStore(pool);
  await store.push("user-1", {
    verses: [],
    tombstones: [{ verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" }],
    settings: null,
  });
  assert.deepEqual(
    calls.map(({ sql }) => sql),
    [
      `select ${VERSE_COLUMNS} from user_verses where user_id = $1 and verse_id = $2 and deleted_at is null`,
      "select gospel_engine_base_url, updated_at from user_settings where user_id = $1",
    ],
    "only the lookup and the settings read run — the record resurrects untouched",
  );
});

test("a tombstone with no live row is kept as a bare tombstone row", async () => {
  const { pool, calls } = makePool(() => []);
  const store = createPgSyncStore(pool);
  await store.push("user-1", {
    verses: [],
    tombstones: [{ verseId: "ether-12-27", deletedAt: "2026-02-01T00:00:00.000Z" }],
    settings: null,
  });
  const insert = calls.find(({ sql }) => sql.includes("values ($1, $2, '', '', $3, $3)"));
  assert.ok(insert, "the bare tombstone insert runs so the deletion can still propagate");
  assert.deepEqual(insert.params, ["user-1", "ether-12-27", "2026-02-01T00:00:00.000Z"]);
  assert.ok(insert.sql.includes("on conflict (user_id, verse_id) do update"));
});

test("push settings upserts the incoming settings when none is stored", async () => {
  const { pool, calls } = makePool(() => []);
  const store = createPgSyncStore(pool);
  const incoming: SyncSettings = {
    settings: { gospelEngineBaseUrl: "https://engine.example" },
    updatedAt: "2026-01-02T00:00:00.000Z",
  };
  const result = await store.push("user-1", { verses: [], tombstones: [], settings: incoming });
  assert.deepEqual(result.settings, incoming);
  const insert = calls.find(({ sql }) => isSettingsInsert(sql));
  assert.deepEqual(insert?.params, ["user-1", "https://engine.example", "2026-01-02T00:00:00.000Z"]);
});

test("push settings is last-write-wins against the stored settings", async () => {
  const stored = settingsRow("https://stored.example", "2026-01-05T00:00:00.000Z");
  const { pool, calls } = makePool((sql) => (isSettingsSelect(sql) ? [stored] : []));
  const store = createPgSyncStore(pool);
  const older: SyncSettings = {
    settings: { gospelEngineBaseUrl: "https://older.example" },
    updatedAt: "2026-01-02T00:00:00.000Z",
  };
  const stale = await store.push("user-1", { verses: [], tombstones: [], settings: older });
  assert.deepEqual(stale.settings, {
    settings: { gospelEngineBaseUrl: "https://stored.example" },
    updatedAt: "2026-01-05T00:00:00.000Z",
  });
  const newer: SyncSettings = {
    settings: { gospelEngineBaseUrl: "https://newer.example" },
    updatedAt: "2026-01-09T00:00:00.000Z",
  };
  const fresh = await store.push("user-1", { verses: [], tombstones: [], settings: newer });
  assert.deepEqual(fresh.settings, newer);
  assert.deepEqual(
    calls.filter(({ sql }) => isSettingsInsert(sql)).map(({ params }) => params),
    [
      ["user-1", "https://stored.example", "2026-01-05T00:00:00.000Z"],
      ["user-1", "https://newer.example", "2026-01-09T00:00:00.000Z"],
    ],
    "the merged winner is what gets upserted each time",
  );
});

test("push with no incoming settings returns the stored settings without writing", async () => {
  const stored = settingsRow("https://stored.example", "2026-01-05T00:00:00.000Z");
  const { pool, calls } = makePool((sql) => (isSettingsSelect(sql) ? [stored] : []));
  const store = createPgSyncStore(pool);
  const result = await store.push("user-1", { verses: [], tombstones: [], settings: null });
  assert.deepEqual(result.settings, {
    settings: { gospelEngineBaseUrl: "https://stored.example" },
    updatedAt: "2026-01-05T00:00:00.000Z",
  });
  assert.equal(calls.some(({ sql }) => isSettingsInsert(sql)), false);
});
