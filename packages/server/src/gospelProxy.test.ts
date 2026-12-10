import assert from "node:assert/strict";
import type { Server } from "node:http";
import test, { after, before } from "node:test";

import { createApp } from "./app.ts";
import type { GospelFetch } from "./gospelProxy.ts";

const calls: { url: string; authorization: string | null }[] = [];
let upstreamFails = false;
const gospelFetch: GospelFetch = (url, init) => {
  calls.push({ url, authorization: init.headers.get("authorization") });
  if (upstreamFails) {
    return Promise.reject(new Error("unreachable"));
  }
  return Promise.resolve(
    new Response(JSON.stringify({ results: [] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  );
};

const app = createApp({ verifyToken: () => Promise.resolve(null), gospelFetch });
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

test("proxies an allowed scripture endpoint to the upstream origin", async () => {
  calls.length = 0;
  const res = await fetch(`${baseUrl}/api/search?q=ether`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { results: [] });
  assert.equal(calls.length, 1);
  assert.equal(calls[0]?.url, "https://engine.ibeco.me/api/search?q=ether");
});

test("the server key wins over a client Authorization header", async () => {
  calls.length = 0;
  process.env["GOSPEL_ENGINE_API_KEY"] = "server-key";
  try {
    const res = await fetch(`${baseUrl}/api/get?ref=Ether+12`, {
      headers: { authorization: "Bearer client-key" },
    });
    assert.equal(res.status, 200);
    assert.equal(calls[0]?.authorization, "Bearer server-key");
  } finally {
    delete process.env["GOSPEL_ENGINE_API_KEY"];
  }
});

test("passes the client Authorization header through when no server key is set", async () => {
  calls.length = 0;
  const res = await fetch(`${baseUrl}/api/list`, {
    headers: { authorization: "Bearer client-key" },
  });
  assert.equal(res.status, 200);
  assert.equal(calls[0]?.authorization, "Bearer client-key");
});

test("non-scripture /api paths are not proxied and keep the JSON 404", async () => {
  calls.length = 0;
  const res = await fetch(`${baseUrl}/api/unknown`);
  assert.equal(res.status, 404);
  assert.deepEqual(await res.json(), { error: "Not found" });
  assert.equal(calls.length, 0);
});

test("an unreachable upstream returns 502", async () => {
  upstreamFails = true;
  try {
    const res = await fetch(`${baseUrl}/api/related?id=1`);
    assert.equal(res.status, 502);
    assert.deepEqual(await res.json(), { error: "Could not reach the scripture service" });
  } finally {
    upstreamFails = false;
  }
});
