/**
 * Gospel-proxy handler tests, in the web package's node:test
 * style: `handleGospelRequest` is exercised through its public
 * surface with the global `fetch` replaced by a recording fake —
 * only the five scripture endpoints under /api may be reached,
 * only by GET, the server key always wins over a client
 * Authorization header (which otherwise passes through), the
 * upstream response crosses with its status and content type
 * under a no-store cache header, and an unreachable upstream is
 * a 502 ARE the handler's contract, observable without reading
 * source.
 */
import assert from "node:assert/strict";
import test, { after } from "node:test";

import { handleGospelRequest } from "./_handler.ts";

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

/** Run `run` with `fetch` replaced by a recording fake answering `respond`. */
async function withFetch(
  respond: (call: FetchCall) => Promise<Response>,
  run: (calls: FetchCall[]) => Promise<void>,
): Promise<void> {
  const calls: FetchCall[] = [];
  globalThis.fetch = (async (input: string | URL | Request, init?: RequestInit) => {
    const call: FetchCall = {
      url: typeof input === "string" ? input : input instanceof URL ? input.href : input.url,
      init,
    };
    calls.push(call);
    return respond(call);
  }) as typeof fetch;
  try {
    await run(calls);
  } finally {
    globalThis.fetch = realFetch;
  }
}

const upstreamOk = (): Promise<Response> =>
  Promise.resolve(
    new Response(JSON.stringify({ results: [] }), {
      status: 200,
      headers: { "content-type": "application/json" },
    }),
  );

function firstCall(calls: FetchCall[]): FetchCall {
  const call = calls[0];
  assert.ok(call, "expected the upstream to be called");
  return call;
}

function upstreamHeaders(call: FetchCall): Headers {
  return new Headers(call.init?.headers);
}

await test("an allowed endpoint is forwarded to the upstream origin with path and query intact", async () => {
  await withFetch(upstreamOk, async (calls) => {
    const response = await handleGospelRequest(
      new Request("https://emindray.example/api/search?q=ether+12"),
      "server-key",
    );
    assert.equal(response.status, 200);
    assert.equal(calls.length, 1);
    assert.equal(calls[0]?.url, "https://engine.ibeco.me/api/search?q=ether+12");
    assert.equal(calls[0]?.init?.method, "GET");
  });
});

await test("every allowed scripture endpoint is forwarded", async () => {
  for (const endpoint of ["search", "get", "list", "related", "citations"]) {
    await withFetch(upstreamOk, async (calls) => {
      const response = await handleGospelRequest(
        new Request(`https://emindray.example/api/${endpoint}`),
        "server-key",
      );
      assert.equal(response.status, 200, endpoint);
      assert.equal(calls[0]?.url, `https://engine.ibeco.me/api/${endpoint}`);
    });
  }
});

await test("paths outside /api, a bare /api, and unknown endpoints are a JSON 404 with no upstream call", async () => {
  for (const path of ["/", "/search", "/api", "/api/", "/api/scripture", "/api/searches"]) {
    await withFetch(upstreamOk, async (calls) => {
      const response = await handleGospelRequest(
        new Request(`https://emindray.example${path}`),
        "server-key",
      );
      assert.equal(response.status, 404, path);
      assert.equal(response.headers.get("content-type"), "application/json; charset=utf-8");
      assert.deepEqual(await response.json(), { error: "Not found" });
      assert.equal(calls.length, 0, path);
    });
  }
});

await test("a non-GET method on an allowed endpoint is a 405 with no upstream call", async () => {
  await withFetch(upstreamOk, async (calls) => {
    const response = await handleGospelRequest(
      new Request("https://emindray.example/api/search", { method: "POST" }),
      "server-key",
    );
    assert.equal(response.status, 405);
    assert.deepEqual(await response.json(), { error: "Method not allowed" });
    assert.equal(calls.length, 0);
  });
});

await test("the endpoint check runs before the method check: a POST to an unknown endpoint is a 404", async () => {
  await withFetch(upstreamOk, async (calls) => {
    const response = await handleGospelRequest(
      new Request("https://emindray.example/api/nope", { method: "POST" }),
      "server-key",
    );
    assert.equal(response.status, 404);
    assert.equal(calls.length, 0);
  });
});

await test("the server key always wins over a client Authorization header", async () => {
  await withFetch(upstreamOk, async (calls) => {
    await handleGospelRequest(
      new Request("https://emindray.example/api/get", {
        headers: { authorization: "Bearer client-key" },
      }),
      "server-key",
    );
    assert.equal(upstreamHeaders(firstCall(calls)).get("authorization"), "Bearer server-key");
  });
});

await test("without a server key the client's Authorization header passes through", async () => {
  await withFetch(upstreamOk, async (calls) => {
    await handleGospelRequest(
      new Request("https://emindray.example/api/get", {
        headers: { authorization: "Bearer client-key" },
      }),
      undefined,
    );
    assert.equal(upstreamHeaders(firstCall(calls)).get("authorization"), "Bearer client-key");
  });
});

await test("without a server key or a client header no Authorization crosses upstream", async () => {
  await withFetch(upstreamOk, async (calls) => {
    await handleGospelRequest(new Request("https://emindray.example/api/list"), undefined);
    assert.equal(upstreamHeaders(firstCall(calls)).get("authorization"), null);
  });
});

await test("the default server key comes from the GOSPEL_ENGINE_API_KEY environment variable", async () => {
  process.env.GOSPEL_ENGINE_API_KEY = "env-key";
  try {
    await withFetch(upstreamOk, async (calls) => {
      await handleGospelRequest(new Request("https://emindray.example/api/list"));
      assert.equal(upstreamHeaders(firstCall(calls)).get("authorization"), "Bearer env-key");
    });
  } finally {
    delete process.env.GOSPEL_ENGINE_API_KEY;
  }
});

await test("the client's Accept header crosses, defaulting to application/json", async () => {
  await withFetch(upstreamOk, async (calls) => {
    await handleGospelRequest(
      new Request("https://emindray.example/api/get", {
        headers: { accept: "application/vnd.example+json" },
      }),
      "server-key",
    );
    assert.equal(upstreamHeaders(firstCall(calls)).get("accept"), "application/vnd.example+json");
  });
  await withFetch(upstreamOk, async (calls) => {
    await handleGospelRequest(new Request("https://emindray.example/api/get"), "server-key");
    assert.equal(upstreamHeaders(firstCall(calls)).get("accept"), "application/json");
  });
});

await test("the upstream response crosses with its status and body under a no-store cache header", async () => {
  await withFetch(
    () =>
      Promise.resolve(
        new Response("upstream body", {
          status: 201,
          headers: { "content-type": "text/plain" },
        }),
      ),
    async () => {
      const response = await handleGospelRequest(
        new Request("https://emindray.example/api/related"),
        "server-key",
      );
      assert.equal(response.status, 201);
      assert.equal(response.headers.get("content-type"), "text/plain");
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      assert.equal(await response.text(), "upstream body");
    },
  );
});

await test("an upstream response without a content type defaults to JSON", async () => {
  await withFetch(
    () => Promise.resolve(new Response(new Uint8Array([123, 125]), { status: 200 })),
    async () => {
      const response = await handleGospelRequest(
        new Request("https://emindray.example/api/citations"),
        "server-key",
      );
      assert.equal(
        response.headers.get("content-type"),
        "application/json; charset=utf-8",
      );
      assert.equal(await response.text(), "{}");
    },
  );
});

await test("an unreachable upstream is a 502", async () => {
  await withFetch(
    () => Promise.reject(new Error("connection refused")),
    async () => {
      const response = await handleGospelRequest(
        new Request("https://emindray.example/api/search"),
        "server-key",
      );
      assert.equal(response.status, 502);
      assert.deepEqual(await response.json(), {
        error: "Could not reach the scripture service",
      });
    },
  );
});
