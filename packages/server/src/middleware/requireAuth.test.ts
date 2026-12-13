import assert from "node:assert/strict";
import test from "node:test";

import type { User } from "@supabase/supabase-js";
import type { NextFunction, Request, Response } from "express";

import { createRequireAuth, type AuthedRequest, type VerifyToken } from "./requireAuth.ts";

type Harness = {
  req: AuthedRequest;
  statusCode: number | null;
  body: unknown;
  nextCalls: unknown[];
  run: (authorization?: string) => Promise<void>;
};

function harness(verifyToken: VerifyToken): Harness {
  const state: Harness = {
    req: { headers: {} } as unknown as AuthedRequest,
    statusCode: null,
    body: null,
    nextCalls: [],
    run: async (authorization?: string) => {
      if (authorization !== undefined) {
        state.req.headers.authorization = authorization;
      }
      const res = {
        status: (code: number) => {
          state.statusCode = code;
          return {
            json: (payload: unknown) => {
              state.body = payload;
            },
          };
        },
      } as unknown as Response;
      const next: NextFunction = (error?: unknown) => {
        state.nextCalls.push(error ?? null);
      };
      await createRequireAuth(verifyToken)(state.req as Request, res, next);
    },
  };
  return state;
}

const user = { id: "user-1", email: "person@example.com" } as User;

test("a missing Authorization header is a 401 and next is not called", async () => {
  const h = harness(() => Promise.resolve(user));
  await h.run();
  assert.equal(h.statusCode, 401);
  assert.deepEqual(h.body, { error: "Missing authorization token" });
  assert.deepEqual(h.nextCalls, []);
});

test("a non-Bearer or tokenless header is a 401", async () => {
  for (const header of ["Basic abc123", "Bearer", "Bearer ", "bearer abc123"]) {
    const h = harness(() => Promise.resolve(user));
    await h.run(header);
    assert.equal(h.statusCode, 401, header);
    assert.deepEqual(h.body, { error: "Missing authorization token" });
    assert.deepEqual(h.nextCalls, []);
  }
});

test("the bearer token is passed to the verifier exactly as sent", async () => {
  const seen: string[] = [];
  const h = harness((token) => {
    seen.push(token);
    return Promise.resolve(user);
  });
  await h.run("Bearer token-123");
  assert.deepEqual(seen, ["token-123"]);
});

test("a token the verifier rejects is a 401 Invalid or expired token", async () => {
  const h = harness(() => Promise.resolve(null));
  await h.run("Bearer stale-token");
  assert.equal(h.statusCode, 401);
  assert.deepEqual(h.body, { error: "Invalid or expired token" });
  assert.deepEqual(h.nextCalls, []);
});

test("a verifier error is handed to next and no response is written", async () => {
  const failure = new Error("jwks unreachable");
  const h = harness(() => Promise.reject(failure));
  await h.run("Bearer token-123");
  assert.equal(h.statusCode, null);
  assert.deepEqual(h.nextCalls, [failure]);
});

test("a verified user is attached to the request and next runs with no error", async () => {
  const h = harness(() => Promise.resolve(user));
  await h.run("Bearer token-123");
  assert.equal(h.statusCode, null);
  assert.equal(h.req.userId, "user-1");
  assert.equal(h.req.userEmail, "person@example.com");
  assert.deepEqual(h.nextCalls, [null]);
});

test("a verified user with no email attaches an empty email string", async () => {
  const h = harness(() => Promise.resolve({ id: "user-2" } as User));
  await h.run("Bearer token-123");
  assert.equal(h.req.userId, "user-2");
  assert.equal(h.req.userEmail, "");
  assert.deepEqual(h.nextCalls, [null]);
});
