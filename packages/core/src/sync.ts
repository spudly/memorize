import type { AppData, DeletedVerse, MemorizedVerse } from "@emindray/types";

import type { SyncState } from "./storage";
import type { SyncSettings } from "./syncMerge";

/**
 * Sync engine (#149 tranche T3, plan §3.4 as amended by Stephen's
 * Q1(b)/Q3(b) decisions). The unit of sync is the individual verse
 * record. Clients talk to the thin Fly API server (packages/server)
 * — never to Supabase directly — and the server enforces `user_id`
 * from the verified JWT, so this module only ever sends the
 * session's access token. The merge rules live in syncMerge.ts; the
 * pass itself in syncRun.ts; the HTTP transport in syncClient.ts;
 * the app wiring in syncController.ts.
 *
 * Offline-first: every failure leaves local state untouched — the
 * engine computes the merged snapshot on the side and the caller
 * only commits it after the server round-trip succeeds. Signed-out
 * means no sync attempts at all. The first sync for an account on a
 * device runs the adoption merge: local on-device data only (Q5(a)
 * as corrected — nothing was ever stored in Drive, so there is no
 * Drive import; Drive code is untouched in T3 and removed in T4).
 */

export type SyncPullResult = {
  verses: MemorizedVerse[];
  tombstones: DeletedVerse[];
  settings: SyncSettings | null;
  /** Opaque server cursor to persist for the next pull. */
  cursor: string;
};

export type SyncPushPayload = {
  verses: MemorizedVerse[];
  tombstones: DeletedVerse[];
  settings: SyncSettings | null;
};

export type SyncPushResult = {
  /** The server's authoritative merged records for the pushed verse ids. */
  verses: MemorizedVerse[];
  tombstones: DeletedVerse[];
  settings: SyncSettings | null;
  cursor: string;
};

/**
 * The server transport, injected into the sync function — the same
 * fake-client pattern the auth store uses, so the engine is unit
 * tested without any network.
 */
export type SyncClient = {
  pull(cursor: string | null, accessToken: string): Promise<SyncPullResult>;
  push(payload: SyncPushPayload, accessToken: string): Promise<SyncPushResult>;
};

export type SyncOutcome = {
  /** The merged snapshot to commit locally (the input object itself on a no-op sync). */
  data: AppData;
  state: SyncState;
  pushedVerses: number;
  pushedTombstones: number;
  pulledVerses: number;
  pulledTombstones: number;
};

export { syncWithServer } from "./syncRun";
