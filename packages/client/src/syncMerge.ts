import type { AppSettings, DeletedVerse, MemorizedVerse } from "@emindray/types";

import { nextReviewDate } from "./schedule";

/**
 * The §3.5 merge rules for sync (#149 T3, Stephen's Q3(b) decision):
 * per-record last-write-wins by the record's `updatedAt`, PLUS
 * monotonic guards so progress is never lost — `reviewsCompleted`
 * takes the max, `status` never regresses (memorized beats
 * learning), `memorizedAt` takes the earliest non-null,
 * `lastReviewedAt` the latest, `nextReviewAt` is recomputed from
 * the merged counters via schedule.ts, and `drillRound`/`drillPeeks`
 * come from the later-`updatedAt` side. A tombstone beats an
 * unmodified record; a record with a review completed after the
 * deletion resurrects. Settings are whole-object last-write-wins.
 * The server applies the identical rules on push (see
 * packages/server/src/syncMerge.ts).
 */

/** A settings snapshot as it travels over the wire. */
export type SyncSettings = {
  settings: AppSettings;
  updatedAt: string;
};

const laterOf = (a: string | undefined, b: string | undefined): string | undefined =>
  a === undefined ? b : b === undefined ? a : a >= b ? a : b;

const earlierNonNull = (a: string | undefined, b: string | undefined): string | undefined =>
  a === undefined ? b : b === undefined ? a : a <= b ? a : b;

/**
 * Recompute the next review from the merged counters: the schedule
 * advances from the latest review (or, for a verse memorized but
 * never reviewed, from when it was memorized). A learning verse
 * that was never reviewed keeps the later side's scheduled date —
 * there is no review event to recompute from.
 */
function recomputeNextReview(
  merged: MemorizedVerse,
  laterSide: MemorizedVerse,
): string | undefined {
  const base = merged.lastReviewedAt ?? merged.memorizedAt;
  return base === undefined
    ? laterSide.nextReviewAt
    : nextReviewDate(new Date(base), merged.reviewsCompleted).toISOString();
}

/**
 * Merge two versions of the same verse record per §3.5. Pure and
 * total: either side may win the descriptive fields, but the
 * monotonic guards apply regardless of timestamps. The optional
 * timestamps use conditional spreads: each merged value is
 * undefined only when BOTH sides lack it (so the later side's
 * spread cannot resurrect a stale value), and
 * exactOptionalPropertyTypes forbids assigning undefined directly.
 */
export function mergeVerseRecords(local: MemorizedVerse, remote: MemorizedVerse): MemorizedVerse {
  const laterSide = (remote.updatedAt ?? "") >= (local.updatedAt ?? "") ? remote : local;
  const base: MemorizedVerse = {
    ...laterSide,
    reviewsCompleted: Math.max(local.reviewsCompleted, remote.reviewsCompleted),
    status:
      local.status === "memorized" || remote.status === "memorized" ? "memorized" : "learning",
    drillRound: laterSide.drillRound,
    drillPeeks: laterSide.drillPeeks,
  };
  const memorizedAt = earlierNonNull(local.memorizedAt, remote.memorizedAt);
  const lastReviewedAt = laterOf(local.lastReviewedAt, remote.lastReviewedAt);
  const updatedAt = laterOf(local.updatedAt, remote.updatedAt);
  const merged: MemorizedVerse = {
    ...base,
    ...(memorizedAt === undefined ? {} : { memorizedAt }),
    ...(lastReviewedAt === undefined ? {} : { lastReviewedAt }),
    ...(updatedAt === undefined ? {} : { updatedAt }),
  };
  const nextReviewAt = recomputeNextReview(merged, laterSide);
  return { ...merged, ...(nextReviewAt === undefined ? {} : { nextReviewAt }) };
}

/** Settings merge: whole-object last-write-wins by `updatedAt`. */
export function mergeSettings(local: SyncSettings, remote: SyncSettings): SyncSettings {
  return remote.updatedAt >= local.updatedAt ? remote : local;
}

/**
 * Resolve a tombstone against a record (§3.5 rule 3): the tombstone
 * wins unless the record carries a review completed AFTER the
 * deletion — that progress is never silently discarded, so the
 * record resurrects. Returns the surviving record, or null when
 * the deletion stands.
 */
export function resolveTombstone(
  record: MemorizedVerse,
  tombstone: DeletedVerse,
): MemorizedVerse | null {
  return record.lastReviewedAt !== undefined && record.lastReviewedAt > tombstone.deletedAt
    ? record
    : null;
}
