import type { SyncSettings, SyncTombstone, SyncVerse } from "./syncTypes.js";

/**
 * Server-side merge rules for sync (#149 T3, plan §3.5, Q3(b)).
 * These mirror packages/client/src/sync.ts exactly — the server
 * applies the same reconciliation when a push meets an existing
 * row, so progress merged on one device is never lost to a later
 * push from another. The schedule intervals mirror
 * packages/client/src/schedule.ts (the server package does not depend
 * on core; both are pinned by tests on each side).
 */

const REVIEW_INTERVALS_DAYS: number[] = [
  ...Array.from({ length: 7 }, () => 1),
  ...Array.from({ length: 4 }, () => 7),
  ...Array.from({ length: 12 }, () => 30),
  ...Array.from({ length: 10 }, () => 365),
];
const MS_PER_DAY = 24 * 60 * 60 * 1000;

const nextReviewDate = (from: Date, reviewsCompleted: number): Date => {
  const index = Math.min(Math.max(reviewsCompleted, 0), REVIEW_INTERVALS_DAYS.length - 1);
  const days = REVIEW_INTERVALS_DAYS[index] ?? 365;
  return new Date(from.getTime() + days * MS_PER_DAY);
};

const laterOf = (a: string | undefined, b: string | undefined): string | undefined => {
  if (a === undefined) return b;
  if (b === undefined) return a;
  return a >= b ? a : b;
};

const earlierNonNull = (a: string | undefined, b: string | undefined): string | undefined => {
  if (a === undefined) return b;
  if (b === undefined) return a;
  return a <= b ? a : b;
};

/** Merge two versions of the same verse record per §3.5 (see the core twin). */
export const mergeVerseRecords = (existing: SyncVerse, incoming: SyncVerse): SyncVerse => {
  const laterSide = (incoming.updatedAt ?? "") >= (existing.updatedAt ?? "") ? incoming : existing;
  const merged: SyncVerse = {
    ...laterSide,
    reviewsCompleted: Math.max(existing.reviewsCompleted, incoming.reviewsCompleted),
    status:
      existing.status === "memorized" || incoming.status === "memorized" ? "memorized" : "learning",
    drillRound: laterSide.drillRound,
    drillPeeks: laterSide.drillPeeks,
  };
  // Optional timestamps are set or deleted explicitly:
  // exactOptionalPropertyTypes forbids assigning undefined.
  const memorizedAt = earlierNonNull(existing.memorizedAt, incoming.memorizedAt);
  if (memorizedAt === undefined) delete merged.memorizedAt;
  else merged.memorizedAt = memorizedAt;
  const lastReviewedAt = laterOf(existing.lastReviewedAt, incoming.lastReviewedAt);
  if (lastReviewedAt === undefined) delete merged.lastReviewedAt;
  else merged.lastReviewedAt = lastReviewedAt;
  const updatedAt = laterOf(existing.updatedAt, incoming.updatedAt);
  if (updatedAt === undefined) delete merged.updatedAt;
  else merged.updatedAt = updatedAt;
  const base = merged.lastReviewedAt ?? merged.memorizedAt;
  const nextReviewAt =
    base === undefined
      ? laterSide.nextReviewAt
      : nextReviewDate(new Date(base), merged.reviewsCompleted).toISOString();
  if (nextReviewAt === undefined) delete merged.nextReviewAt;
  else merged.nextReviewAt = nextReviewAt;
  return merged;
};

/** Settings merge: whole-object last-write-wins by `updatedAt`. */
export const mergeSettings = (existing: SyncSettings, incoming: SyncSettings): SyncSettings =>
  incoming.updatedAt >= existing.updatedAt ? incoming : existing;

/**
 * Resolve a tombstone against a stored record (§3.5 rule 3): the
 * tombstone wins unless the record carries a review completed AFTER
 * the deletion, in which case the record resurrects.
 */
export const resolveTombstone = (record: SyncVerse, tombstone: SyncTombstone): SyncVerse | null => {
  if (record.lastReviewedAt !== undefined && record.lastReviewedAt > tombstone.deletedAt) {
    return record;
  }
  return null;
};
