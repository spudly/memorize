import express from "express";
import type { Request, Response } from "express";

import {
  type AuthedRequest,
  createRequireAuth,
  type VerifyToken,
} from "./middleware/requireAuth.js";
import { createGospelProxyRouter, type GospelFetch } from "./gospelProxy.js";
import { createSyncRouter } from "./syncRoutes.js";
import { attachWebStatic, isWebDistAvailable } from "./staticWeb.js";
import type { SyncStore } from "./syncStore.js";

export type AppDeps = {
  verifyToken: VerifyToken;
  /** Sync persistence (#149 T3); when absent the sync routes 404 like any unknown route. */
  syncStore?: SyncStore;
  /**
   * Serve the built web app (#198). Defaults to production-only, and
   * only when the web dist is present in the image — dev and test runs
   * (and API-only images) keep the API-only behavior.
   */
  serveWeb?: boolean;
  /** Override for the web dist directory (tests); defaults to packages/web/dist. */
  webDistDir?: string;
  /** Override for the gospel proxy's upstream fetch (tests). */
  gospelFetch?: GospelFetch;
};

type ApiDeps = Pick<AppDeps, "verifyToken"> & {
  syncStore?: SyncStore | undefined;
  gospelFetch?: GospelFetch | undefined;
};

const createApiRouter = ({ verifyToken, syncStore, gospelFetch }: ApiDeps) => {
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
  // The web app's scripture search calls /api/<endpoint> on this origin
  // (#198): the gospel proxy answers those, everything else falls to 404.
  api.use(createGospelProxyRouter(gospelFetch));
  api.use((_req: Request, res: Response) => {
    res.status(404).json({ error: "Not found" });
  });
  return api;
};

/** Build the Express app. Only /api/health is public; everything else mounts behind requireAuth. */
export const createApp = ({
  verifyToken,
  syncStore,
  serveWeb,
  webDistDir,
  gospelFetch,
}: AppDeps) => {
  const shouldServeWeb =
    serveWeb ?? (process.env["NODE_ENV"] === "production" && isWebDistAvailable(webDistDir));
  const app = express();
  app.use(express.json());
  app.use("/api", createApiRouter({ verifyToken, syncStore, gospelFetch }));
  // Mounted last, after the API routes: API paths never fall through
  // to the SPA fallback (#198).
  if (shouldServeWeb) {
    attachWebStatic(app, webDistDir);
  }
  return app;
};
