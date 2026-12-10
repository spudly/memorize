import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";

import type { User } from "@supabase/supabase-js";
import express from "express";

import { createApp } from "./app.ts";
import { attachWebStatic, isWebDistAvailable, WEB_DIST_DIR } from "./staticWeb.ts";

const makeFixtureDist = (): string => {
  const dir = mkdtempSync(path.join(tmpdir(), "emindray-web-dist-"));
  writeFileSync(path.join(dir, "index.html"), "<!DOCTYPE html><html><body>spa</body></html>");
  writeFileSync(path.join(dir, "app.js"), 'console.log("bundle");');
  mkdirSync(path.join(dir, "assets"), { recursive: true });
  writeFileSync(path.join(dir, "assets", "logo.svg"), "<svg></svg>");
  return dir;
};

const distDir = makeFixtureDist();
const fakeUser = { id: "user-1", email: "a@example.com" } as User;
const app = createApp({
  verifyToken: (token) => Promise.resolve(token === "good-token" ? fakeUser : null),
  serveWeb: true,
  webDistDir: distDir,
});
let server: Server;
let baseUrl = "";

before(async () => {
  await new Promise<void>((resolve) => {
    server = app.listen(0, "127.0.0.1", resolve);
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

after(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((err) => {
      if (err) {
        reject(err);
      } else {
        resolve();
      }
    });
  });
  rmSync(distDir, { recursive: true, force: true });
});

test("serves built assets from the web dist", async () => {
  const res = await fetch(`${baseUrl}/app.js`);
  assert.equal(res.status, 200);
  assert.match(await res.text(), /bundle/);
});

test("serves the SPA index for the root and client-side routes", async () => {
  for (const route of ["/", "/verses", "/review/session"]) {
    const res = await fetch(`${baseUrl}${route}`);
    assert.equal(res.status, 200, route);
    assert.match(await res.text(), /spa/, route);
  }
});

test("API routes win over the SPA fallback and unknown API paths stay JSON 404", async () => {
  const health = await fetch(`${baseUrl}/api/health`);
  assert.equal(health.status, 200);
  assert.deepEqual(await health.json(), { status: "ok" });

  const missing = await fetch(`${baseUrl}/api/unknown`);
  assert.equal(missing.status, 404);
  assert.deepEqual(await missing.json(), { error: "Not found" });
});

test("serves the SPA index for HEAD requests on client routes", async () => {
  const res = await fetch(`${baseUrl}/verses`, { method: "HEAD" });
  assert.equal(res.status, 200);
});

test("does not serve the SPA fallback for non-GET/HEAD methods", async () => {
  const res = await fetch(`${baseUrl}/verses`, { method: "POST" });
  assert.equal(res.status, 404);
});

test("attachWebStatic on a bare app does not swallow /api paths", async () => {
  const bare = express();
  bare.get("/api/health", (_req, res) => {
    res.json({ status: "ok" });
  });
  attachWebStatic(bare, distDir);
  const bareServer = bare.listen(0, "127.0.0.1");
  await new Promise<void>((resolve) => {
    bareServer.once("listening", resolve);
  });
  const address = bareServer.address();
  assert.ok(address && typeof address === "object");
  try {
    const res = await fetch(`http://127.0.0.1:${address.port}/api/unknown`);
    assert.equal(res.status, 404);
  } finally {
    bareServer.close();
  }
});

test("isWebDistAvailable reflects whether the dist directory exists", () => {
  assert.equal(isWebDistAvailable(distDir), true);
  assert.equal(isWebDistAvailable(path.join(distDir, "missing")), false);
  assert.equal(typeof isWebDistAvailable(), "boolean");
  assert.ok(WEB_DIST_DIR.endsWith(path.join("web", "dist")));
});

test("createApp does not serve the web app outside production by default", async () => {
  const previous = process.env["NODE_ENV"];
  delete process.env["NODE_ENV"];
  try {
    const apiOnly = createApp({
      verifyToken: () => Promise.resolve(null),
      webDistDir: distDir,
    });
    const apiServer = apiOnly.listen(0, "127.0.0.1");
    await new Promise<void>((resolve) => {
      apiServer.once("listening", resolve);
    });
    const address = apiServer.address();
    assert.ok(address && typeof address === "object");
    try {
      const res = await fetch(`http://127.0.0.1:${address.port}/verses`);
      assert.equal(res.status, 404);
    } finally {
      apiServer.close();
    }
  } finally {
    if (previous === undefined) {
      delete process.env["NODE_ENV"];
    } else {
      process.env["NODE_ENV"] = previous;
    }
  }
});
