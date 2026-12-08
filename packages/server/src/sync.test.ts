import assert from "node:assert/strict";
import type { Server } from "node:http";
import test, { after, before } from "node:test";

import type { User } from "@supabase/supabase-js";

import { createApp } from "./app.ts";
import { createInMemorySyncStore } from "./syncStore.ts";
import type { SyncPullResult, SyncPushResult, SyncVerse } from "./syncTypes.ts";

const users: Record<string, User> = {
  "token-a": { id: "user-a", email: "a@example.com" } as User,
  "token-b": { id: "user-b", email: "b@example.com" } as User,
};
const app = createApp({
  verifyToken: (token) => Promise.resolve(users[token] ?? null),
  syncStore: createInMemorySyncStore(),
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
});

const verse = (overrides: Partial<SyncVerse> = {}): SyncVerse => ({
  verse: {
    id: "ether-12-27",
    reference: "Ether 12:27",
    text: "I will make weak things become strong.",
  },
  status: "learning",
  addedAt: "2026-12-01T00:00:00.000Z",
  drillRound: 0,
  drillPeeks: 0,
  reviewsCompleted: 0,
  updatedAt: "2026-12-01T00:00:00.000Z",
  ...overrides,
});

const auth = (token: string): Record<string, string> => ({ authorization: `Bearer ${token}` });

const jsonBody = async <T>(res: Response): Promise<T> => (await res.json()) as T;

const push = async (token: string, body: unknown): Promise<Response> =>
  fetch(`${baseUrl}/api/sync/push`, {
    method: "POST",
    headers: { ...auth(token), "content-type": "application/json" },
    body: JSON.stringify(body),
  });

const pull = async (token: string, since?: string): Promise<SyncPullResult> => {
  const res = await fetch(
    `${baseUrl}/api/sync/pull${since ? `?since=${encodeURIComponent(since)}` : ""}`,
    { headers: auth(token) },
  );
  assert.equal(res.status, 200);
  return jsonBody<SyncPullResult>(res);
};

test("sync routes reject missing and invalid tokens", async () => {
  const noToken = await fetch(`${baseUrl}/api/sync/pull`);
  assert.equal(noToken.status, 401);
  const badPull = await fetch(`${baseUrl}/api/sync/pull`, { headers: auth("nope") });
  assert.equal(badPull.status, 401);
  const badPush = await push("nope", { verses: [], tombstones: [], settings: null });
  assert.equal(badPush.status, 401);
});

test("push then pull round-trips a verse and settings", async () => {
  const res = await push("token-a", {
    verses: [verse()],
    tombstones: [],
    settings: {
      settings: { gospelEngineBaseUrl: "https://engine.example" },
      updatedAt: "2026-12-01T00:00:00.000Z",
    },
  });
  assert.equal(res.status, 200);
  const pulled = await pull("token-a");
  assert.equal(pulled.verses.length, 1);
  assert.equal(pulled.verses[0]?.verse.id, "ether-12-27");
  assert.equal(pulled.settings?.settings.gospelEngineBaseUrl, "https://engine.example");
  assert.ok(pulled.cursor.length > 0);
});

test("sync data is scoped to the JWT user — another user sees nothing", async () => {
  const pulled = await pull("token-b");
  assert.equal(pulled.verses.length, 0);
});

test("server merge keeps monotonic progress from both sides", async () => {
  // Stored (from the round-trip test): reviewsCompleted 0, learning.
  const progressed = verse({
    status: "memorized",
    memorizedAt: "2026-12-02T00:00:00.000Z",
    reviewsCompleted: 3,
    lastReviewedAt: "2026-12-03T00:00:00.000Z",
    updatedAt: "2026-12-03T00:00:00.000Z",
  });
  const res = await push("token-a", { verses: [progressed], tombstones: [], settings: null });
  const body = await jsonBody<SyncPushResult>(res);
  const first = body.verses[0];
  assert.ok(first);
  assert.equal(first.reviewsCompleted, 3);
  assert.equal(first.status, "memorized");
  // A stale push (older updatedAt, fewer reviews) cannot regress it.
  const stale = await push("token-a", { verses: [verse()], tombstones: [], settings: null });
  const staleBody = await jsonBody<SyncPushResult>(stale);
  const staleFirst = staleBody.verses[0];
  assert.ok(staleFirst);
  assert.equal(staleFirst.reviewsCompleted, 3);
  assert.equal(staleFirst.status, "memorized");
  assert.equal(staleFirst.memorizedAt, "2026-12-02T00:00:00.000Z");
});

test("a tombstone deletes, but a review after the deletion resurrects", async () => {
  await push("token-b", { verses: [verse()], tombstones: [], settings: null });
  const deleted = await push("token-b", {
    verses: [],
    tombstones: [{ verseId: "ether-12-27", deletedAt: "2026-12-05T00:00:00.000Z" }],
    settings: null,
  });
  assert.equal(deleted.status, 200);
  const afterDelete = await pull("token-b");
  assert.equal(afterDelete.verses.length, 0);

  // Resurrection: the record's last review postdates the tombstone.
  const reviewed = verse({
    reviewsCompleted: 1,
    lastReviewedAt: "2026-12-06T00:00:00.000Z",
    updatedAt: "2026-12-06T00:00:00.000Z",
  });
  await push("token-b", { verses: [reviewed], tombstones: [], settings: null });
  const resurrected = await push("token-b", {
    verses: [],
    tombstones: [{ verseId: "ether-12-27", deletedAt: "2026-12-05T00:00:00.000Z" }],
    settings: null,
  });
  assert.equal(resurrected.status, 200);
  const afterResurrect = await pull("token-b");
  assert.equal(afterResurrect.verses.length, 1);
});

test("an invalid push payload is a 400", async () => {
  const res = await push("token-a", { verses: [{ nope: true }], tombstones: [] });
  assert.equal(res.status, 400);
});
