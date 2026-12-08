import type { SyncVerse } from "./syncTypes.js";

/** Row mapping between user_verses rows and the sync wire shape (#149 T3). */

export type VerseRow = {
  verse_id: string;
  reference: string;
  text: string;
  book: string | null;
  chapter: string | null;
  status: "learning" | "memorized";
  added_at: Date;
  memorized_at: Date | null;
  drill_round: number;
  drill_peeks: number;
  reviews_completed: number;
  last_reviewed_at: Date | null;
  next_review_at: Date | null;
  updated_at: Date;
  deleted_at: Date | null;
};

export const VERSE_COLUMNS =
  "verse_id, reference, text, book, chapter, status, added_at, memorized_at, drill_round, drill_peeks, reviews_completed, last_reviewed_at, next_review_at, updated_at, deleted_at";

export const rowToVerse = (row: VerseRow): SyncVerse => ({
  verse: {
    id: row.verse_id,
    reference: row.reference,
    text: row.text,
    ...(row.book === null ? {} : { book: row.book }),
    ...(row.chapter === null ? {} : { chapter: row.chapter }),
  },
  status: row.status,
  addedAt: row.added_at.toISOString(),
  ...(row.memorized_at === null ? {} : { memorizedAt: row.memorized_at.toISOString() }),
  drillRound: row.drill_round,
  drillPeeks: row.drill_peeks,
  reviewsCompleted: row.reviews_completed,
  ...(row.last_reviewed_at === null ? {} : { lastReviewedAt: row.last_reviewed_at.toISOString() }),
  ...(row.next_review_at === null ? {} : { nextReviewAt: row.next_review_at.toISOString() }),
  updatedAt: row.updated_at.toISOString(),
});

/** Positional values for the user_verses upsert, in column order. */
export const verseUpsertValues = (
  userId: string,
  verse: SyncVerse,
  deletedAt: string | null,
): unknown[] => [
  userId,
  verse.verse.id,
  verse.verse.reference,
  verse.verse.text,
  verse.verse.book ?? null,
  verse.verse.chapter ?? null,
  verse.status,
  verse.addedAt,
  verse.memorizedAt ?? null,
  verse.drillRound,
  verse.drillPeeks,
  verse.reviewsCompleted,
  verse.lastReviewedAt ?? null,
  verse.nextReviewAt ?? null,
  verse.updatedAt ?? new Date().toISOString(),
  deletedAt,
];

export const UPSERT_VERSE_SQL = `insert into user_verses (user_id, verse_id, reference, text, book, chapter, status, added_at,
   memorized_at, drill_round, drill_peeks, reviews_completed, last_reviewed_at, next_review_at,
   updated_at, deleted_at)
 values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
 on conflict (user_id, verse_id) do update set
   reference = excluded.reference, text = excluded.text, book = excluded.book,
   chapter = excluded.chapter, status = excluded.status, added_at = excluded.added_at,
   memorized_at = excluded.memorized_at, drill_round = excluded.drill_round,
   drill_peeks = excluded.drill_peeks, reviews_completed = excluded.reviews_completed,
   last_reviewed_at = excluded.last_reviewed_at, next_review_at = excluded.next_review_at,
   updated_at = excluded.updated_at, deleted_at = excluded.deleted_at`;
