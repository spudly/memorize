import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import express from "express";
import type { Express, Request, Response } from "express";

/** The API mount point; paths under it must never fall through to the SPA fallback. */
const API_PREFIX = "/api";

const serverSrcDir = path.dirname(fileURLToPath(import.meta.url));

export const WEB_DIST_DIR = path.resolve(serverSrcDir, "../../web/dist");

export const isWebDistAvailable = (distDir: string = WEB_DIST_DIR): boolean =>
  existsSync(distDir);

/**
 * Serve the built @emindray/web app from this server (#198, mirroring
 * Eciperay's staticWeb): real files from the dist directory first, then
 * the SPA fallback — index.html for GET/HEAD requests outside /api, so
 * client-side routes resolve on a fresh load. Mounted AFTER the /api
 * routes, and /api paths pass through untouched either way, so an
 * unknown API path keeps its JSON 404 instead of receiving the SPA.
 */
export const attachWebStatic = (app: Express, distDir: string = WEB_DIST_DIR): void => {
  app.use(express.static(distDir, { fallthrough: true, index: false }));

  app.use((req: Request, res: Response, next) => {
    if (req.path.startsWith(API_PREFIX)) {
      next();
      return;
    }
    if (req.method !== "GET" && req.method !== "HEAD") {
      next();
      return;
    }
    res.sendFile(path.join(distDir, "index.html"), next);
  });
};
