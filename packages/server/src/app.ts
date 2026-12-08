import express from "express";
import type { Request, Response } from "express";

import {
  type AuthedRequest,
  createRequireAuth,
  type VerifyToken,
} from "./middleware/requireAuth.js";
import { createSyncRouter } from "./syncRoutes.js";
import type { SyncStore } from "./syncStore.js";

export type AppDeps = {
  verifyToken: VerifyToken;
  /** Sync persistence (#149 T3); when absent the sync routes 404 like any unknown route. */
  syncStore?: SyncStore;
};

/** Build the Express app. Only /api/health is public; everything else mounts behind requireAuth. */
export const createApp = ({ verifyToken, syncStore }: AppDeps) => {
  const app = express();
  app.use(express.json());

  const api = express.Router();
  api.get("/health", (_req: Request, res: Response) => {
    res.json({ status: "ok" });
  });
  api.get("/me", createRequireAuth(verifyToken), (req: Request, res: Response) => {
    const authed = req as AuthedRequest;
    res.json({ userId: authed.userId, email: authed.userEmail });
  });
  if (syncStore) {
    api.use(createSyncRouter(syncStore, verifyToken));
  }
  api.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Not found" });
  });
  app.use("/api", api);
  return app;
};
