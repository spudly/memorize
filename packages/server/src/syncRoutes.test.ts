/**
 * Sync-router tests, in the server package's node:test style:
 * the router is mounted on a bare Express app exactly as
 * createApp mounts it (under /api, behind the JSON body
 * parser), against a recording fake SyncStore. The user is
 * taken ONLY from the verified JWT — the pull/push handlers
 * ensure the profile and call the store with the JWT user id,
 * never a user_id from the body — the `since` query value
 * crosses only when it is a single string, and push bodies are
 * validated before the store is touched: a malformed payload
 * is a 400 with no store calls at all, and auth runs before
 * validation, so a bad token with a bad body is a 401.
 */
import assert from "node:assert/strict";
import type { Server } from "node:http";
import test from "node:test";

import type { User } from "@supabase/supabase-js";
import express from "express";

import { createSyncRouter } from "./syncRoutes.ts";
import type { SyncStore } from "./syncStore.ts";
import type { SyncPullResult, SyncPushResult } from "./syncTypes.ts";

const fakeUser = { id: "user-1", email: "a@example.com" } as User;
const verifyToken = (token: string) =>
  Promise.resolve(token === "good-token" ? fakeUser : null);
const auth = { authorization: "Bearer good-token" };

type StoreCall = { method: string; args: unknown[] };

function fakeStore() {
  const calls: StoreCall[] = [];
  const pullResult: SyncPullResult = {
    verses: [],
    tombstones: [],
    settings: null,
    cursor: "cursor-1",
  };
  const pushResult: SyncPushResult = {
    verses: [],
    tombstones: [],
    settings: null,
    cursor: "cursor-2",
  };
  const store: SyncStore = {
    ensureProfile: (userId, email) => {
      calls.push({ method: "ensureProfile", args: [userId, email] });
      return Promise.resolve();
    },
    pull: (userId, since) => {
      calls.push({ method: "pull", args: [userId, since] });
      return Promise.resolve(pullResult);
    },
    push: (userId, payload) => {
      calls.push({ method: "push", args: [userId, payload] });
      return Promise.resolve(pushResult);
    },
  };
  return { store, calls, pullResult, pushResult };
}

async function withRouter(
  store: SyncStore,
  run: (baseUrl: string) => Promise<void>,
): Promise<void> {
  const app = express();
  app.use(express.json());
  app.use("/api", createSyncRouter(store, verifyToken));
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

const post = (baseUrl: string, body: unknown, headers: Record<string, string> = auth) =>
  fetch(`${baseUrl}/api/sync/push`, {
    method: "POST",
    headers: { ...headers, "content-type": "application/json" },
    body: JSON.stringify(body),
  });

test("pull rejects missing and invalid tokens without touching the store", async () => {
  const fake = fakeStore();
  await withRouter(fake.store, async (base) => {
    const missing = await fetch(`${base}/api/sync/pull`);
    assert.equal(missing.status, 401);
    const bad = await fetch(`${base}/api/sync/pull`, {
      headers: { authorization: "Bearer nope" },
    });
    assert.equal(bad.status, 401);
  });
  assert.deepEqual(fake.calls, []);
});

test("pull ensures the profile, then pulls for the JWT user with no cursor", async () => {
  const fake = fakeStore();
  await withRouter(fake.store, async (base) => {
    const res = await fetch(`${base}/api/sync/pull`, { headers: auth });
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), fake.pullResult);
  });
  assert.deepEqual(fake.calls, [
    { method: "ensureProfile", args: ["user-1", "a@example.com"] },
    { method: "pull", args: ["user-1", null] },
  ]);
});

test("pull passes a single string since through and drops a repeated one", async () => {
  const fake = fakeStore();
  await withRouter(fake.store, async (base) => {
    const since = "2026-01-01T00:00:00.000Z";
    const single = await fetch(`${base}/api/sync/pull?since=${encodeURIComponent(since)}`, {
      headers: auth,
    });
    assert.equal(single.status, 200);
    const repeated = await fetch(`${base}/api/sync/pull?since=a&since=b`, { headers: auth });
    assert.equal(repeated.status, 200);
  });
  assert.deepEqual(
    fake.calls.filter(({ method }) => method === "pull"),
    [
      { method: "pull", args: ["user-1", "2026-01-01T00:00:00.000Z"] },
      { method: "pull", args: ["user-1", null] },
    ],
  );
});

test("push ensures the profile, then pushes the body for the JWT user", async () => {
  const fake = fakeStore();
  const payload = {
    verses: [{ verse: { id: "ether-12-27" }, status: "learning" }],
    tombstones: [{ verseId: "john-3-16", deletedAt: "2026-02-01T00:00:00.000Z" }],
    settings: null,
  };
  await withRouter(fake.store, async (base) => {
    const res = await post(base, payload);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), fake.pushResult);
  });
  assert.deepEqual(fake.calls, [
    { method: "ensureProfile", args: ["user-1", "a@example.com"] },
    { method: "push", args: ["user-1", payload] },
  ]);
});

test("push never takes the user from the body", async () => {
  const fake = fakeStore();
  await withRouter(fake.store, async (base) => {
    const res = await post(base, { verses: [], tombstones: [], user_id: "someone-else" });
    assert.equal(res.status, 200, "extra body fields do not invalidate the payload");
  });
  const pushCall = fake.calls.find(({ method }) => method === "push");
  assert.equal(pushCall?.args[0], "user-1", "the store is called with the JWT user id");
});

test("push accepts a payload with no settings field at all", async () => {
  const fake = fakeStore();
  await withRouter(fake.store, async (base) => {
    const res = await post(base, { verses: [], tombstones: [] });
    assert.equal(res.status, 200);
  });
  assert.deepEqual(
    fake.calls.map(({ method }) => method),
    ["ensureProfile", "push"],
  );
});

test("malformed push payloads are a 400 and the store is never touched", async () => {
  const invalid: unknown[] = [
    {},
    { verses: {}, tombstones: [] },
    { verses: [], tombstones: {} },
    { verses: [null], tombstones: [] },
    { verses: [{ verse: {} }], tombstones: [] },
    { verses: [{ verse: { id: 42 } }], tombstones: [] },
    { verses: [{ verse: "ether-12-27" }], tombstones: [] },
    { verses: [], tombstones: [{ verseId: "john-3-16" }] },
    { verses: [], tombstones: [{ deletedAt: "2026-02-01T00:00:00.000Z" }] },
    { verses: [], tombstones: [{ verseId: 42, deletedAt: "2026-02-01T00:00:00.000Z" }] },
    { verses: [], tombstones: [null] },
  ];
  for (const body of invalid) {
    const fake = fakeStore();
    await withRouter(fake.store, async (base) => {
      const res = await post(base, body);
      assert.equal(res.status, 400, JSON.stringify(body));
      assert.deepEqual(await res.json(), { error: "Invalid sync payload" });
    });
    assert.deepEqual(fake.calls, [], `no store calls for ${JSON.stringify(body)}`);
  }
});

test("push auth runs before payload validation", async () => {
  const fake = fakeStore();
  await withRouter(fake.store, async (base) => {
    const res = await post(base, { nope: true }, { authorization: "Bearer nope" });
    assert.equal(res.status, 401, "a bad token is a 401 even with a bad body");
  });
  assert.deepEqual(fake.calls, []);
});
