import type { AppData, MemorizedVerse, Verse } from "@emindray/types";

import { createLearningEntry, reconciledData, uniqueVerseToAdd } from "./storeEntries";

const VERSE: Verse = {
  id: "john-3-16",
  reference: "John 3:16",
  text: "For God so loved the world...",
};

function entry(verse: Verse): MemorizedVerse {
  return {
    verse,
    status: "learning",
    addedAt: "2026-01-01T00:00:00.000Z",
    drillRound: 0,
    drillPeeks: 0,
    reviewsCompleted: 0,
    nextReviewAt: "2026-01-02T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

function data(verses: MemorizedVerse[]): AppData {
  return {
    version: 1,
    verses,
    deletedVerses: [],
    settings: { gospelEngineBaseUrl: "https://engine.ibeco.me" },
    updatedAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("uniqueVerseToAdd", () => {
  test("returns the verse unchanged when its id is unused", () => {
    expect(uniqueVerseToAdd(data([entry(VERSE)]), { ...VERSE, id: "ether-12-27" })).toEqual({
      ...VERSE,
      id: "ether-12-27",
    });
  });

  test("suffixes a colliding id with ~2, leaving the verse otherwise intact", () => {
    const added = uniqueVerseToAdd(data([entry(VERSE)]), VERSE);
    expect(added.id).toBe("john-3-16~2");
    expect(added.reference).toBe(VERSE.reference);
    expect(added.text).toBe(VERSE.text);
  });

  test("skips suffixes that are already taken", () => {
    const taken = data([entry(VERSE), entry({ ...VERSE, id: "john-3-16~2" })]);
    expect(uniqueVerseToAdd(taken, VERSE).id).toBe("john-3-16~3");
  });
});

describe("reconciledData", () => {
  test("fills only the identity fields the stored verse lacks", () => {
    const stored = entry(VERSE);
    const incoming: Verse = {
      ...VERSE,
      chunkKey: "scripture:john-3-16",
      sourceType: "scriptures",
      sourceId: "123",
    };
    const result = reconciledData(data([stored]), 0, incoming);
    expect(result?.verses[0]?.verse).toEqual(incoming);
    // The entry's own progress and timestamps stay the stored entry's.
    expect(result?.verses[0]?.status).toBe("learning");
    expect(result?.verses[0]?.addedAt).toBe(stored.addedAt);
    expect(result?.verses[0]?.updatedAt).not.toBe(stored.updatedAt);
  });

  test("never overwrites identity fields the stored verse already has", () => {
    const stored = entry({ ...VERSE, chunkKey: "scripture:john-3-16" });
    const incoming: Verse = { ...VERSE, chunkKey: "scripture:other", sourceId: "999" };
    const result = reconciledData(data([stored]), 0, incoming);
    expect(result?.verses[0]?.verse.chunkKey).toBe("scripture:john-3-16");
    expect(result?.verses[0]?.verse.sourceId).toBe("999");
  });

  test("returns null when the incoming verse fills no missing field", () => {
    const stored = entry({
      ...VERSE,
      chunkKey: "scripture:john-3-16",
      sourceType: "scriptures",
      sourceId: "123",
    });
    expect(reconciledData(data([stored]), 0, VERSE)).toBeNull();
    expect(reconciledData(data([stored]), 0, stored.verse)).toBeNull();
  });

  test("returns null for an index with no entry", () => {
    expect(reconciledData(data([entry(VERSE)]), 5, { ...VERSE, chunkKey: "k" })).toBeNull();
  });

  test("leaves the other entries untouched", () => {
    const other = entry({ ...VERSE, id: "ether-12-27" });
    const result = reconciledData(data([entry(VERSE), other]), 0, {
      ...VERSE,
      chunkKey: "scripture:john-3-16",
    });
    expect(result?.verses[1]).toEqual(other);
    expect(result?.verses).toHaveLength(2);
  });
});

describe("createLearningEntry", () => {
  test("starts a verse learning, with zeroed progress and a review due in a day", () => {
    const before = Date.now();
    const created = createLearningEntry(VERSE);
    const after = Date.now();
    expect(created.verse).toBe(VERSE);
    expect(created.status).toBe("learning");
    expect(created.drillRound).toBe(0);
    expect(created.drillPeeks).toBe(0);
    expect(created.reviewsCompleted).toBe(0);
    const addedAt = new Date(created.addedAt).getTime();
    expect(addedAt).toBeGreaterThanOrEqual(before);
    expect(addedAt).toBeLessThanOrEqual(after);
    expect(created.updatedAt).toBe(created.addedAt);
    // Zero reviews completed schedules the first review one day out.
    expect(new Date(created.nextReviewAt ?? "").getTime() - addedAt).toBe(24 * 60 * 60 * 1000);
  });
});
