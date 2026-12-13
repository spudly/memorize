import assert from "node:assert/strict";
import test from "node:test";

import { mergeSettings, mergeVerseRecords, resolveTombstone } from "./syncMerge.ts";
import type { SyncVerse } from "./syncTypes.ts";

const verse = (overrides: Partial<SyncVerse> = {}): SyncVerse => ({
  verse: { id: "john-3-16", reference: "John 3:16", text: "For God so loved the world..." },
  status: "learning",
  addedAt: "2026-01-01T00:00:00.000Z",
  drillRound: 0,
  drillPeeks: 0,
  reviewsCompleted: 0,
  updatedAt: "2026-01-01T00:00:00.000Z",
  ...overrides,
});

test("mergeVerseRecords takes the descriptive fields and drill state from the later-updated side", () => {
  const existing = verse({ drillRound: 1 });
  const incoming = verse({
    verse: { id: "john-3-16", reference: "John 3:16", text: "Remote text" },
    drillRound: 3,
    drillPeeks: 2,
    updatedAt: "2026-02-01T00:00:00.000Z",
  });
  const merged = mergeVerseRecords(existing, incoming);
  assert.equal(merged.verse.text, "Remote text");
  assert.equal(merged.drillRound, 3);
  assert.equal(merged.drillPeeks, 2);
  assert.equal(merged.updatedAt, "2026-02-01T00:00:00.000Z");
});

test("mergeVerseRecords takes reviewsCompleted as the max from either side", () => {
  const ahead = verse({ reviewsCompleted: 5, updatedAt: "2026-02-01T00:00:00.000Z" });
  const behind = verse({ reviewsCompleted: 2 });
  assert.equal(mergeVerseRecords(ahead, behind).reviewsCompleted, 5);
  assert.equal(mergeVerseRecords(behind, ahead).reviewsCompleted, 5);
});

test("mergeVerseRecords never regresses status from memorized to learning", () => {
  const memorized = verse({ status: "memorized" });
  const learning = verse({ status: "learning", updatedAt: "2026-02-01T00:00:00.000Z" });
  assert.equal(mergeVerseRecords(memorized, learning).status, "memorized");
  assert.equal(mergeVerseRecords(learning, memorized).status, "memorized");
  assert.equal(mergeVerseRecords(learning, verse()).status, "learning");
});

test("mergeVerseRecords takes the earliest memorizedAt and the latest lastReviewedAt", () => {
  const existing = verse({
    memorizedAt: "2026-01-10T00:00:00.000Z",
    lastReviewedAt: "2026-01-12T00:00:00.000Z",
  });
  const incoming = verse({
    memorizedAt: "2026-01-05T00:00:00.000Z",
    lastReviewedAt: "2026-01-20T00:00:00.000Z",
  });
  const merged = mergeVerseRecords(existing, incoming);
  assert.equal(merged.memorizedAt, "2026-01-05T00:00:00.000Z");
  assert.equal(merged.lastReviewedAt, "2026-01-20T00:00:00.000Z");
});

test("mergeVerseRecords recomputes nextReviewAt from the latest review and the merged count", () => {
  const existing = verse({ reviewsCompleted: 1, lastReviewedAt: "2026-01-20T00:00:00.000Z" });
  const merged = mergeVerseRecords(existing, verse());
  // One completed review: the schedule advances one day past the review.
  assert.equal(merged.nextReviewAt, "2026-01-21T00:00:00.000Z");
});

test("mergeVerseRecords omits optional timestamps neither side carries", () => {
  const merged = mergeVerseRecords(verse(), verse());
  assert.equal("memorizedAt" in merged, false);
  assert.equal("lastReviewedAt" in merged, false);
  assert.equal("nextReviewAt" in merged, false);
});

test("mergeSettings is whole-object last-write-wins, with a tie going to the incoming side", () => {
  const older = {
    settings: { gospelEngineBaseUrl: "https://old.example" },
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  const newer = {
    settings: { gospelEngineBaseUrl: "https://new.example" },
    updatedAt: "2026-02-01T00:00:00.000Z",
  };
  assert.equal(mergeSettings(older, newer), newer);
  assert.equal(mergeSettings(newer, older), newer);
  const tied = {
    settings: { gospelEngineBaseUrl: "https://tied.example" },
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
  assert.equal(mergeSettings(older, tied), tied);
});

test("resolveTombstone lets the deletion stand unless a review completed after it", () => {
  const tombstone = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
  assert.equal(resolveTombstone(verse(), tombstone), null);
  assert.equal(
    resolveTombstone(verse({ lastReviewedAt: "2026-01-15T00:00:00.000Z" }), tombstone),
    null,
  );
  const reviewed = verse({ lastReviewedAt: "2026-02-02T00:00:00.000Z" });
  assert.equal(resolveTombstone(reviewed, tombstone), reviewed);
});
