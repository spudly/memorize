import type { SyncClient, SyncPullResult, SyncPushPayload, SyncPushResult } from "./sync";

/**
 * The HTTP transport for the Fly API server (#149 T3). Sends only
 * the current session's access token; the server derives the user
 * from it. A factory returning the SyncClient shape (the repo's
 * no-classes convention), with the fetch implementation injectable
 * for tests.
 */

type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }>;

type RequestOptions = {
  baseUrl: string;
  fetchFn: FetchLike;
  path: string;
  accessToken: string;
  body?: unknown;
};

async function request<T>({ baseUrl, fetchFn, path, accessToken, body }: RequestOptions): Promise<T> {
  const res = await fetchFn(`${baseUrl.replace(/\/$/, "")}${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: {
      authorization: `Bearer ${accessToken}`,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!res.ok) {
    throw new Error(`Sync request failed (${res.status})`);
  }
  return (await res.json()) as T;
}

export function createHttpSyncClient(baseUrl: string, fetchFn: FetchLike = globalThis.fetch): SyncClient {
  return {
    pull: (cursor, accessToken) => {
      const query = cursor ? `?since=${encodeURIComponent(cursor)}` : "";
      return request<SyncPullResult>({ baseUrl, fetchFn, path: `/api/sync/pull${query}`, accessToken });
    },
    push: (payload: SyncPushPayload, accessToken) =>
      request<SyncPushResult>({ baseUrl, fetchFn, path: "/api/sync/push", accessToken, body: payload }),
  };
}
