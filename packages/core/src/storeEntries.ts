import type { AppData, MemorizedVerse, Verse } from "@emindray/types";

import { nextReviewDate } from "./schedule";
import { suppliesMissingVerseIdentity } from "./scripture";

/** Entry-construction helpers for the store (store.ts). */

// A pre-chunkKey save matched by the bridge in isSameVerse has been
// VERIFIED as this chunk, so persist the incoming verse's source +
// chunk identity onto the stored entry — keeping its id and all
// progress — instead of leaving it key-less. Returns the reconciled
// data, or null when the incoming verse fills no field the stored
// verse lacks (persisting that no-op would advance updatedAt for
// no change in the data). Fields already on the stored verse are
// never overwritten.
export function reconciledData(data: AppData, matchIndex: number, verse: Verse): AppData | null {
  const entry = data.verses[matchIndex];
  if (!entry || !suppliesMissingVerseIdentity(entry.verse, verse)) {
    return null;
  }
  const annotated: Verse = { ...entry.verse };
  if (annotated.chunkKey === undefined && verse.chunkKey !== undefined)
    annotated.chunkKey = verse.chunkKey;
  if (annotated.sourceType === undefined && verse.sourceType !== undefined)
    annotated.sourceType = verse.sourceType;
  if (annotated.sourceId === undefined && verse.sourceId !== undefined)
    annotated.sourceId = verse.sourceId;
  return {
    ...data,
    verses: data.verses.map((v, i) =>
      i === matchIndex ? { ...v, verse: annotated, updatedAt: new Date().toISOString() } : v,
    ),
  };
}

// The incoming verse is a distinct item (its chunk identity matched
// no saved entry), but its id can still collide with a saved entry's
// id: source-less results carry the bare reference-slug id, and
// withUniqueIds only disambiguates WITHIN one response. Persist the
// new item under an unused id instead: duplicate ids give library
// cards duplicate React keys and make id-based progress updates and
// removal hit both entries. Existing entries keep their ids and
// progress untouched, and the new item's chunkKey is unchanged, so
// identity-based membership/dedupe is unaffected.
export function uniqueVerseToAdd(data: AppData, verse: Verse): Verse {
  if (!data.verses.some((entry) => entry.verse.id === verse.id)) return verse;
  let suffix = 2;
  let candidate = `${verse.id}~${suffix}`;
  while (data.verses.some((entry) => entry.verse.id === candidate)) {
    suffix += 1;
    candidate = `${verse.id}~${suffix}`;
  }
  return { ...verse, id: candidate };
}

export function createLearningEntry(verse: Verse): MemorizedVerse {
  const now = new Date();
  return {
    verse,
    status: "learning",
    addedAt: now.toISOString(),
    drillRound: 0,
    drillPeeks: 0,
    reviewsCompleted: 0,
    nextReviewAt: nextReviewDate(now, 0).toISOString(),
    updatedAt: now.toISOString(),
  };
}
