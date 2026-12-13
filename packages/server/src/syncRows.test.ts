import assert from "node:assert/strict";
import test from "node:test";

import {
  rowToVerse,
  UPSERT_VERSE_SQL,
  VERSE_COLUMNS,
  verseUpsertValues,
  type VerseRow,
} from "./syncRows.ts";
import type { SyncVerse } from "./syncTypes.ts";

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

test("rowToVerse maps a full row to the wire shape with ISO timestamps", () => {
  assert.deepEqual(rowToVerse(row({ memorized_at: new Date("2026-01-10T00:00:00.000Z") })), {
    verse: {
      id: "john-3-16",
      reference: "John 3:16",
      text: "For God so loved the world...",
      book: "John",
      chapter: "3",
    },
    status: "learning",
    addedAt: "2026-01-01T00:00:00.000Z",
    memorizedAt: "2026-01-10T00:00:00.000Z",
    drillRound: 1,
    drillPeeks: 2,
    reviewsCompleted: 3,
    nextReviewAt: "2026-02-01T00:00:00.000Z",
    updatedAt: "2026-01-15T00:00:00.000Z",
  });
});

test("rowToVerse omits null book, chapter, and optional timestamps instead of nulling them", () => {
  const verse = rowToVerse(row({ book: null, chapter: null, next_review_at: null }));
  assert.deepEqual(verse.verse, {
    id: "john-3-16",
    reference: "John 3:16",
    text: "For God so loved the world...",
  });
  assert.equal("memorizedAt" in verse, false);
  assert.equal("lastReviewedAt" in verse, false);
  assert.equal("nextReviewAt" in verse, false);
});

test("VERSE_COLUMNS lists every mapped column once, in row order", () => {
  assert.deepEqual(VERSE_COLUMNS.split(", "), [
    "verse_id",
    "reference",
    "text",
    "book",
    "chapter",
    "status",
    "added_at",
    "memorized_at",
    "drill_round",
    "drill_peeks",
    "reviews_completed",
    "last_reviewed_at",
    "next_review_at",
    "updated_at",
    "deleted_at",
  ]);
});

const syncVerse = (overrides: Partial<SyncVerse> = {}): SyncVerse => ({
  verse: { id: "ether-12-27", reference: "Ether 12:27", text: "Weak things become strong" },
  status: "memorized",
  addedAt: "2026-01-01T00:00:00.000Z",
  drillRound: 0,
  drillPeeks: 0,
  reviewsCompleted: 1,
  updatedAt: "2026-01-20T00:00:00.000Z",
  ...overrides,
});

test("verseUpsertValues emits the positional values in column order, user id first", () => {
  assert.deepEqual(verseUpsertValues("user-a", syncVerse(), null), [
    "user-a",
    "ether-12-27",
    "Ether 12:27",
    "Weak things become strong",
    null,
    null,
    "memorized",
    "2026-01-01T00:00:00.000Z",
    null,
    0,
    0,
    1,
    null,
    null,
    "2026-01-20T00:00:00.000Z",
    null,
  ]);
});

test("verseUpsertValues carries the optional fields and the deletion timestamp when present", () => {
  const values = verseUpsertValues(
    "user-a",
    syncVerse({
      verse: {
        id: "ether-12-27",
        reference: "Ether 12:27",
        text: "Weak things",
        book: "Ether",
        chapter: "12",
      },
      memorizedAt: "2026-01-10T00:00:00.000Z",
      lastReviewedAt: "2026-01-12T00:00:00.000Z",
      nextReviewAt: "2026-01-19T00:00:00.000Z",
    }),
    "2026-02-01T00:00:00.000Z",
  );
  assert.equal(values[4], "Ether");
  assert.equal(values[5], "12");
  assert.equal(values[8], "2026-01-10T00:00:00.000Z");
  assert.equal(values[12], "2026-01-12T00:00:00.000Z");
  assert.equal(values[13], "2026-01-19T00:00:00.000Z");
  assert.equal(values[15], "2026-02-01T00:00:00.000Z");
  assert.equal(values.length, 16);
});

test("UPSERT_VERSE_SQL inserts into user_verses and updates every column on conflict", () => {
  assert.match(UPSERT_VERSE_SQL, /insert into user_verses \(user_id, verse_id, reference, text/);
  assert.match(
    UPSERT_VERSE_SQL,
    /values \(\$1,\$2,\$3,\$4,\$5,\$6,\$7,\$8,\$9,\$10,\$11,\$12,\$13,\$14,\$15,\$16\)/,
  );
  assert.match(UPSERT_VERSE_SQL, /on conflict \(user_id, verse_id\) do update set/);
  assert.match(UPSERT_VERSE_SQL, /deleted_at = excluded\.deleted_at/);
});
