import type { SyncPushPayload } from "./sync";
import { createHttpSyncClient } from "./syncClient";

type RecordedCall = {
  url: string;
  init: { method: string; headers: Record<string, string>; body?: string };
};

function fakeFetch(response: { ok: boolean; status: number; payload: unknown }) {
  const calls: RecordedCall[] = [];
  const fetchFn = (url: string, init: RecordedCall["init"]) => {
    calls.push({ url, init });
    return Promise.resolve({
      ok: response.ok,
      status: response.status,
      json: () => Promise.resolve(response.payload),
    });
  };
  return { calls, fetchFn };
}

const pullResult = { verses: [], tombstones: [], settings: null, cursor: "cursor-1" };

describe("createHttpSyncClient", () => {
  test("pull without a cursor is a bare GET to the pull endpoint with the bearer token", async () => {
    const { calls, fetchFn } = fakeFetch({ ok: true, status: 200, payload: pullResult });
    const client = createHttpSyncClient("https://api.example", fetchFn);
    await expect(client.pull(null, "token-1")).resolves.toEqual(pullResult);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("https://api.example/api/sync/pull");
    expect(calls[0]?.init.method).toBe("GET");
    expect(calls[0]?.init.headers).toEqual({ authorization: "Bearer token-1" });
    expect(calls[0]?.init.body).toBeUndefined();
  });

  test("pull with a cursor encodes it as the since query parameter", async () => {
    const { calls, fetchFn } = fakeFetch({ ok: true, status: 200, payload: pullResult });
    const client = createHttpSyncClient("https://api.example/", fetchFn);
    await client.pull("cursor 1&more", "token-1");
    // The trailing slash on the base URL is stripped, not doubled.
    expect(calls[0]?.url).toBe(
      "https://api.example/api/sync/pull?since=cursor%201%26more",
    );
  });

  test("push posts the payload as JSON to the push endpoint with the bearer token", async () => {
    const pushResult = { verses: [], tombstones: [], settings: null, cursor: "cursor-2" };
    const { calls, fetchFn } = fakeFetch({ ok: true, status: 200, payload: pushResult });
    const client = createHttpSyncClient("https://api.example", fetchFn);
    const payload: SyncPushPayload = { verses: [], tombstones: [], settings: null };
    await expect(client.push(payload, "token-2")).resolves.toEqual(pushResult);
    expect(calls[0]?.url).toBe("https://api.example/api/sync/push");
    expect(calls[0]?.init.method).toBe("POST");
    expect(calls[0]?.init.headers).toEqual({
      authorization: "Bearer token-2",
      "content-type": "application/json",
    });
    expect(calls[0]?.init.body).toBe(JSON.stringify(payload));
  });

  test("a non-ok response throws with the status and the body is not returned", async () => {
    const { fetchFn } = fakeFetch({ ok: false, status: 401, payload: { error: "nope" } });
    const client = createHttpSyncClient("https://api.example", fetchFn);
    await expect(client.pull(null, "bad-token")).rejects.toThrow("Sync request failed (401)");
    await expect(
      client.push({ verses: [], tombstones: [], settings: null }, "bad-token"),
    ).rejects.toThrow("Sync request failed (401)");
  });
});
