import assert from "node:assert/strict";
import type { Server } from "node:http";
import test, { after, before } from "node:test";

import type { User } from "@supabase/supabase-js";

import { createApp } from "./app.ts";

const fakeUser = { id: "user-1", email: "a@example.com" } as User;
const app = createApp({
  verifyToken: (token) => Promise.resolve(token === "good-token" ? fakeUser : null),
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

test("GET /api/health is public and returns ok", async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok" });
});

test("GET /api/me rejects a missing token", async () => {
  const res = await fetch(`${baseUrl}/api/me`);
  assert.equal(res.status, 401);
});

test("GET /api/me rejects an invalid token and accepts a valid one", async () => {
  const bad = await fetch(`${baseUrl}/api/me`, { headers: { authorization: "Bearer bad" } });
  assert.equal(bad.status, 401);
  const good = await fetch(`${baseUrl}/api/me`, { headers: { authorization: "Bearer good-token" } });
  assert.equal(good.status, 200);
  assert.deepEqual(await good.json(), { userId: "user-1", email: "a@example.com" });
});
