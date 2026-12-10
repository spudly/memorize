import express from "express";
import type { NextFunction, Request, Response } from "express";

/**
 * Same-origin proxy for the gospel-engine scripture API, served by this
 * server now that it hosts the web app at the same origin (#198). Until
 * #198 the web app's /api/* proxy ran as a Vercel edge function
 * (packages/web/api/_handler.ts, the dev/Vite half of that pair is
 * unchanged); on the single Fly origin those requests arrive here
 * instead. The API at https://engine.ibeco.me sends no CORS headers,
 * so browsers cannot call it directly. This is deliberately not an
 * open proxy: the upstream origin is hardcoded and only the scripture
 * endpoints below may be reached through it. When the
 * GOSPEL_ENGINE_API_KEY server secret is set it always wins — any
 * Authorization header the client sent is ignored; when it is not, the
 * client's own header passes through. The key is never logged or
 * returned.
 */

const UPSTREAM_ORIGIN = "https://engine.ibeco.me";

const ALLOWED_ENDPOINTS = new Set(["search", "get", "list", "related", "citations"]);

export type GospelFetch = (
  url: string,
  init: { method: string; headers: Headers },
) => Promise<globalThis.Response>;

const defaultFetch: GospelFetch = (url, init) => fetch(url, init);

const buildUpstreamHeaders = (req: Request): Headers => {
  const headers = new Headers();
  const serverKey = process.env["GOSPEL_ENGINE_API_KEY"];
  if (serverKey) {
    headers.set("authorization", `Bearer ${serverKey}`);
  } else {
    const authorization = req.header("authorization");
    if (authorization) {
      headers.set("authorization", authorization);
    }
  }
  headers.set("accept", req.header("accept") ?? "application/json");
  return headers;
};

const createProxyHandler =
  (fetchUpstream: GospelFetch) =>
  async (req: Request, res: Response, next: NextFunction) => {
    const endpoint = req.params["endpoint"];
    if (typeof endpoint !== "string" || !ALLOWED_ENDPOINTS.has(endpoint)) {
      next();
      return;
    }
    let upstream: globalThis.Response;
    try {
      upstream = await fetchUpstream(`${UPSTREAM_ORIGIN}/api${req.url}`, {
        method: "GET",
        headers: buildUpstreamHeaders(req),
      });
    } catch {
      res.status(502).json({ error: "Could not reach the scripture service" });
      return;
    }
    res
      .status(upstream.status)
      .set(
        "content-type",
        upstream.headers.get("content-type") ?? "application/json; charset=utf-8",
      )
      .set("cache-control", "private, no-store")
      .send(Buffer.from(await upstream.arrayBuffer()));
  };

export const createGospelProxyRouter = (fetchUpstream: GospelFetch = defaultFetch) => {
  const router = express.Router();
  router.get("/:endpoint", createProxyHandler(fetchUpstream));
  return router;
};
