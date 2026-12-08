import express from "express";
import type { Request, Response } from "express";

import {
  type AuthedRequest,
  type VerifyToken,
  createRequireAuth,
} from "./middleware/requireAuth.js";
import type { SyncStore } from "./syncStore.js";
import type { SyncPushPayload } from "./syncTypes.js";

/**
 * Sync routes (#149 T3): pull/push for user_verses and
 * user_settings. The user is taken ONLY from the verified JWT
 * (requireAuth) — a user_id in the body or query is never read.
 */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const isSyncPushPayload = (value: unknown): value is SyncPushPayload => {
  if (!isRecord(value) || !Array.isArray(value.verses) || !Array.isArray(value.tombstones)) {
    return false;
  }
  const verseOk = (v: unknown): boolean =>
    isRecord(v) && isRecord(v.verse) && typeof v.verse["id"] === "string";
  const tombstoneOk = (t: unknown): boolean =>
    isRecord(t) && typeof t.verseId === "string" && typeof t.deletedAt === "string";
  return value.verses.every(verseOk) && value.tombstones.every(tombstoneOk);
};

export const createSyncRouter = (
  syncStore: SyncStore,
  verifyToken: VerifyToken,
): express.Router => {
  const router = express.Router();
  const requireAuth = createRequireAuth(verifyToken);
  router.get("/sync/pull", requireAuth, async (req: Request, res: Response) => {
    const authed = req as AuthedRequest;
    await syncStore.ensureProfile(authed.userId, authed.userEmail);
    const since = typeof req.query.since === "string" ? req.query.since : null;
    res.json(await syncStore.pull(authed.userId, since));
  });
  router.post("/sync/push", requireAuth, async (req: Request, res: Response) => {
    const authed = req as AuthedRequest;
    if (!isSyncPushPayload(req.body)) {
      res.status(400).json({ error: "Invalid sync payload" });
      return;
    }
    await syncStore.ensureProfile(authed.userId, authed.userEmail);
    res.json(await syncStore.push(authed.userId, req.body));
  });
  return router;
};
