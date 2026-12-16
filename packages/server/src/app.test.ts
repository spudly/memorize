/**
 * App-composition tests for createApp, in the server package's
 * node:test style: only /api/health is public, /api/me answers
 * behind requireAuth with the JWT user's id and email, unknown
 * /api paths keep the JSON 404, the sync routes mount only when
 * a sync store is supplied (absent, they 404 like any unknown
 * route), and the web app is served only when serveWeb resolves
 * true — an explicit false wins even when a web dist is present
 * on disk.
 */
import assert from "node:assert/strict";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import type { Server } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { after, before } from "node:test";

import type { User } from "@supabase/supabase-js";
import type { Express } from "express";

import { createApp } from "./app.ts";
import { createInMemorySyncStore } from "./syncStore.ts";

const fakeUser = { id: "user-1", email: "a@example.com" } as User;
const verifyToken = (token: string) =>
  Promise.resolve(token === "good-token" ? fakeUser : null);
const auth = { authorization: "Bearer good-token" };

async function withServer(
  app: Express,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const server = await new Promise<Server>((resolve) => {
    const listening = app.listen(0, "127.0.0.1", () => {
      resolve(listening);
    });
  });
  const address = server.address();
  assert.ok(address && typeof address === "object");
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => {
        if (err) {
          reject(err);
        } else {
          resolve();
        }
      });
    });
  }
}

const app = createApp({ verifyToken });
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
});

test("GET /api/health is public and returns ok", async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok" });
});

test("GET /api/me answers with the verified user's id and email only", async () => {
  const missing = await fetch(`${baseUrl}/api/me`);
  assert.equal(missing.status, 401);
  const bad = await fetch(`${baseUrl}/api/me`, {
    headers: { authorization: "Bearer nope" },
  });
  assert.equal(bad.status, 401);
  const good = await fetch(`${baseUrl}/api/me`, { headers: auth });
  assert.equal(good.status, 200);
  assert.deepEqual(await good.json(), { userId: "user-1", email: "a@example.com" });
});

test("unknown /api paths keep the JSON 404, with or without a token", async () => {
  const authed = await fetch(`${baseUrl}/api/nope`, { headers: auth });
  assert.equal(authed.status, 404);
  assert.deepEqual(await authed.json(), { error: "Not found" });
  const anon = await fetch(`${baseUrl}/api/nope`, { method: "POST" });
  assert.equal(anon.status, 404);
  assert.deepEqual(await anon.json(), { error: "Not found" });
});

test("without a sync store the sync routes 404 like any unknown route", async () => {
  const pull = await fetch(`${baseUrl}/api/sync/pull`, { headers: auth });
  assert.equal(pull.status, 404);
  assert.deepEqual(await pull.json(), { error: "Not found" });
  const push = await fetch(`${baseUrl}/api/sync/push`, {
    method: "POST",
    headers: { ...auth, "content-type": "application/json" },
    body: JSON.stringify({ verses: [], tombstones: [], settings: null }),
  });
  assert.equal(push.status, 404);
  assert.deepEqual(await push.json(), { error: "Not found" });
});

test("non-API paths are not served when web serving is off", async () => {
  const res = await fetch(`${baseUrl}/some/page`);
  assert.equal(res.status, 404);
  assert.match(res.headers.get("content-type") ?? "", /text\/html/, "the Express default 404");
});

test("with a sync store the sync routes mount under /api", async () => {
  const withSync = createApp({ verifyToken, syncStore: createInMemorySyncStore() });
  await withServer(withSync, async (base) => {
    const pull = await fetch(`${base}/api/sync/pull`, { headers: auth });
    assert.equal(pull.status, 200);
    const body = (await pull.json()) as { verses: unknown[]; settings: unknown };
    assert.deepEqual(body.verses, []);
    assert.equal(body.settings, null);
    const health = await fetch(`${base}/api/health`);
    assert.equal(health.status, 200, "the rest of the API is unaffected");
  });
});

test("an explicit serveWeb false wins even when a web dist is present", async () => {
  const distDir = mkdtempSync(path.join(tmpdir(), "emindray-app-test-dist-"));
  writeFileSync(path.join(distDir, "index.html"), "<!DOCTYPE html><html><body>spa</body></html>");
  try {
    const noWeb = createApp({ verifyToken, serveWeb: false, webDistDir: distDir });
    await withServer(noWeb, async (base) => {
      const res = await fetch(`${base}/`);
      assert.equal(res.status, 404, "no SPA fallback is mounted");
    });
  } finally {
    rmSync(distDir, { recursive: true, force: true });
  }
});
