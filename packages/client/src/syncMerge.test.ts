import type { MemorizedVerse } from "@emindray/types";

import { mergeSettings, mergeVerseRecords, resolveTombstone } from "./syncMerge";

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

describe("mergeVerseRecords", () => {
  test("the later-updated side supplies the descriptive fields and drill state", () => {
    const local = record({ drillRound: 1, drillPeeks: 0 });
    const remote = record({
      verse: { id: "john-3-16", reference: "John 3:16", text: "Remote text" },
      drillRound: 3,
      drillPeeks: 2,
      updatedAt: "2026-02-01T00:00:00.000Z",
    });
    const merged = mergeVerseRecords(local, remote);
    expect(merged.verse.text).toBe("Remote text");
    expect(merged.drillRound).toBe(3);
    expect(merged.drillPeeks).toBe(2);
    expect(merged.updatedAt).toBe("2026-02-01T00:00:00.000Z");
  });

  test("reviewsCompleted takes the max from either side, never the later side alone", () => {
    const local = record({ reviewsCompleted: 5, updatedAt: "2026-02-01T00:00:00.000Z" });
    const remote = record({ reviewsCompleted: 2 });
    expect(mergeVerseRecords(local, remote).reviewsCompleted).toBe(5);
    expect(mergeVerseRecords(remote, local).reviewsCompleted).toBe(5);
  });

  test("status never regresses from memorized to learning", () => {
    const memorized = record({ status: "memorized" });
    const learning = record({ status: "learning", updatedAt: "2026-02-01T00:00:00.000Z" });
    expect(mergeVerseRecords(memorized, learning).status).toBe("memorized");
    expect(mergeVerseRecords(learning, memorized).status).toBe("memorized");
    expect(mergeVerseRecords(learning, record()).status).toBe("learning");
  });

  test("memorizedAt takes the earliest non-null value and lastReviewedAt the latest", () => {
    const local = record({
      memorizedAt: "2026-01-10T00:00:00.000Z",
      lastReviewedAt: "2026-01-12T00:00:00.000Z",
    });
    const remote = record({
      memorizedAt: "2026-01-05T00:00:00.000Z",
      lastReviewedAt: "2026-01-20T00:00:00.000Z",
    });
    const merged = mergeVerseRecords(local, remote);
    expect(merged.memorizedAt).toBe("2026-01-05T00:00:00.000Z");
    expect(merged.lastReviewedAt).toBe("2026-01-20T00:00:00.000Z");
  });

  test("nextReviewAt is recomputed from the latest review and the merged count", () => {
    const local = record({ reviewsCompleted: 1, lastReviewedAt: "2026-01-20T00:00:00.000Z" });
    const remote = record({ reviewsCompleted: 0 });
    const merged = mergeVerseRecords(local, remote);
    // One completed review: the schedule advances one day past the review.
    expect(merged.nextReviewAt).toBe("2026-01-21T00:00:00.000Z");
  });

  test("a never-reviewed learning verse keeps the later side's scheduled date", () => {
    const local = record({ nextReviewAt: "2026-01-02T00:00:00.000Z" });
    const remote = record({
      nextReviewAt: "2026-02-02T00:00:00.000Z",
      updatedAt: "2026-02-01T00:00:00.000Z",
    });
    expect(mergeVerseRecords(local, remote).nextReviewAt).toBe("2026-02-02T00:00:00.000Z");
  });
});

describe("mergeSettings", () => {
  const settings = (url: string, updatedAt: string) => ({
    settings: { gospelEngineBaseUrl: url },
    updatedAt,
  });

  test("whole-object last-write-wins by updatedAt", () => {
    const older = settings("https://old.example", "2026-01-01T00:00:00.000Z");
    const newer = settings("https://new.example", "2026-02-01T00:00:00.000Z");
    expect(mergeSettings(older, newer)).toBe(newer);
    expect(mergeSettings(newer, older)).toBe(newer);
  });

  test("a tie goes to the remote side", () => {
    const local = settings("https://local.example", "2026-01-01T00:00:00.000Z");
    const remote = settings("https://remote.example", "2026-01-01T00:00:00.000Z");
    expect(mergeSettings(local, remote)).toBe(remote);
  });
});

describe("resolveTombstone", () => {
  test("the deletion stands when the record was not reviewed after it", () => {
    const tombstone = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
    expect(resolveTombstone(record(), tombstone)).toBeNull();
    expect(
      resolveTombstone(record({ lastReviewedAt: "2026-01-15T00:00:00.000Z" }), tombstone),
    ).toBeNull();
  });

  test("a review completed after the deletion resurrects the record", () => {
    const reviewed = record({ lastReviewedAt: "2026-02-02T00:00:00.000Z" });
    const tombstone = { verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" };
    expect(resolveTombstone(reviewed, tombstone)).toBe(reviewed);
  });
});
