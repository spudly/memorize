/**
 * Wire shapes for the sync endpoints (#149 T3). These mirror
 * MemorizedVerse / DeletedVerse / AppSettings in @emindray/types —
 * the server package deliberately does not depend on the types
 * package (T1 precedent), so the shapes are declared here and kept
 * in step with the client by the endpoint tests.
 */

export type SyncVerse = {
  verse: {
    id: string;
    reference: string;
    text: string;
    book?: string;
    chapter?: string;
    sourceType?: string;
    sourceId?: string;
    chunkKey?: string;
  };
  status: "learning" | "memorized";
  addedAt: string;
  memorizedAt?: string;
  drillRound: number;
  drillPeeks: number;
  reviewsCompleted: number;
  lastReviewedAt?: string;
  nextReviewAt?: string;
  updatedAt?: string;
};

export type SyncTombstone = {
  verseId: string;
  deletedAt: string;
};

export type SyncSettings = {
  settings: { gospelEngineBaseUrl: string };
  updatedAt: string;
};

export type SyncPullResult = {
  verses: SyncVerse[];
  tombstones: SyncTombstone[];
  settings: SyncSettings | null;
  cursor: string;
};

export type SyncPushPayload = {
  verses: SyncVerse[];
  tombstones: SyncTombstone[];
  settings: SyncSettings | null;
};

export type SyncPushResult = {
  verses: SyncVerse[];
  tombstones: SyncTombstone[];
  settings: SyncSettings | null;
  cursor: string;
};
