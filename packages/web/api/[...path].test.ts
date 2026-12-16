/**
 * Edge-entry tests for the /api/* Vercel function, in the web
 * package's node:test style: the entry declares the edge runtime
 * and its default export is a request-only wrapper around
 * `handleGospelRequest` — Vercel invokes edge handlers with
 * (request, context), and the wrapper's whole contract is that
 * the platform context is NOT forwarded, because the shared
 * handler's optional second parameter is the server key and the
 * context object would otherwise be sent upstream as the bearer
 * token. The upstream is a recording fake `fetch`, as in the
 * handler's own suite.
 */
import assert from "node:assert/strict";
import test, { after } from "node:test";

import handler, { config } from "./[...path].ts";

type FetchCall = { url: string; init: RequestInit | undefined };

const realFetch = globalThis.fetch;
const realEnvKey = process.env.GOSPEL_ENGINE_API_KEY;
delete process.env.GOSPEL_ENGINE_API_KEY;

after(() => {
  globalThis.fetch = realFetch;
  if (realEnvKey === undefined) {
    delete process.env.GOSPEL_ENGINE_API_KEY;
  } else {
    process.env.GOSPEL_ENGINE_API_KEY = realEnvKey;
  }
});

async function withFetch(run: (calls: FetchCall[]) => Promise<void>): Promise<void> {
  const calls: FetchCall[] = [];
  globalThis.fetch = (input: string | URL | Request, init?: RequestInit) => {
    calls.push({
      url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      init,
    });
    return Promise.resolve(
      new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { "content-type": "application/json" },
      }),
    );
  };
  try {
    await run(calls);
  } finally {
    globalThis.fetch = realFetch;
  }
}

function firstCall(calls: FetchCall[]): FetchCall {
  const call = calls[0];
  assert.ok(call, "expected the upstream to be called");
  return call;
}

await test("the entry declares the edge runtime", () => {
  assert.deepEqual(config, { runtime: "edge" });
});

await test("the handler is a request-only function of one argument", () => {
  assert.equal(typeof handler, "function");
  assert.equal(handler.length, 1);
});

await test("a request crosses to the upstream through the shared handler", async () => {
  await withFetch(async (calls) => {
    const response = await handler(new Request("https://emindray.example/api/search?q=faith"));
    assert.equal(response.status, 200);
    assert.deepEqual(await response.json(), { ok: true });
    assert.equal(firstCall(calls).url, "https://engine.ibeco.me/api/search?q=faith");
  });
});

await test("the platform context argument is never forwarded as the server key", async () => {
  await withFetch(async (calls) => {
    const invoke: (request: Request, context?: unknown) => Promise<Response> = handler;
    const response = await invoke(
      new Request("https://emindray.example/api/get", {
        headers: { authorization: "Bearer client-key" },
      }),
      { waitUntil: () => null },
    );
    assert.equal(response.status, 200);
    // Had the context been forwarded as the handler's server key,
    // the upstream would carry "Bearer [object Object]"; instead
    // the client's own header passes through, as with no key.
    assert.equal(
      new Headers(firstCall(calls).init?.headers).get("authorization"),
      "Bearer client-key",
    );
  });
});

await test("the shared handler's routing still applies: an unknown path is a 404 with no upstream call", async () => {
  await withFetch(async (calls) => {
    const response = await handler(new Request("https://emindray.example/api/nope"));
    assert.equal(response.status, 404);
    assert.equal(calls.length, 0);
  });
});
