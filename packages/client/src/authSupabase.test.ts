/**
 * Contract test for the Supabase auth adapter (authSupabase),
 * following the client contract tests' pattern: a hand-written
 * fake Supabase client stands in for the real one, and the
 * adapter's mapping is pinned — a Supabase session crosses as
 * the plain RawAuthSession shape (user id, an email that falls
 * back to null, the tokens passed through, an expiry that
 * falls back to null), an error crosses as its message string
 * or null, sign-up only attaches the display-name options when
 * a display name is supplied, and password updates cross as an
 * updateUser({ password }) call ARE the adapter's contract,
 * observable without reading source. `createSupabaseClient` is
 * pinned through a mocked `createClient`: the factory config
 * (session persistence and auto-refresh always on, session
 * detection in the URL off unless the host enables it, and the
 * flow type / storage options crossing only when supplied)
 * and the adaptation of the created client.
 */
/* eslint-disable jest/expect-expect -- this suite asserts with node:assert (strict equality on the mapped shapes and the recorded calls is the contract being pinned); jest/expect-expect only counts expect() calls. */
import assert from "node:assert/strict";

import type { Session, SupabaseClient } from "@supabase/supabase-js";

import type { KeyValueStorage } from "./storage";
import { createSupabaseAuthClient, createSupabaseClient } from "./authSupabase";

let mockCreatedClient: unknown = null;
const mockCreateClientCalls: unknown[][] = [];

jest.mock("@supabase/supabase-js", () => ({
  createClient: (...args: unknown[]) => {
    mockCreateClientCalls.push(args);
    return mockCreatedClient;
  },
}));

type SessionResult = {
  data: { session: Session | null };
  error: { message: string } | null;
};
type ErrorResult = { error: { message: string } | null };

const sessionResult = (session: Session | null, error: { message: string } | null = null) => ({
  data: { session },
  error,
});

function makeSession(overrides: Record<string, unknown> = {}): Session {
  return {
    access_token: "access-1",
    refresh_token: "refresh-1",
    expires_at: 1_900_000_000,
    user: { id: "user-1", email: "ada@example.com" },
    ...overrides,
  } as unknown as Session;
}

function fakeSupabaseAuth(
  overrides: {
    getSession?: SessionResult;
    signInWithPassword?: SessionResult;
    signUp?: SessionResult;
    signOut?: ErrorResult;
    resetPasswordForEmail?: ErrorResult;
    updateUser?: ErrorResult;
  } = {},
) {
  const calls: { method: string; args: unknown[] }[] = [];
  let listener: ((event: string, session: Session | null) => void) | null = null;
  let unsubscribes = 0;
  const auth = {
    getSession: () => {
      calls.push({ method: "getSession", args: [] });
      return Promise.resolve(overrides.getSession ?? sessionResult(null));
    },
    onAuthStateChange: (callback: (event: string, session: Session | null) => void) => {
      listener = callback;
      return {
        data: {
          subscription: {
            unsubscribe: () => {
              unsubscribes += 1;
            },
          },
        },
      };
    },
    signInWithPassword: (credentials: unknown) => {
      calls.push({ method: "signInWithPassword", args: [credentials] });
      return Promise.resolve(overrides.signInWithPassword ?? sessionResult(null));
    },
    signUp: (credentials: unknown) => {
      calls.push({ method: "signUp", args: [credentials] });
      return Promise.resolve(overrides.signUp ?? sessionResult(null));
    },
    signOut: () => {
      calls.push({ method: "signOut", args: [] });
      return Promise.resolve(overrides.signOut ?? { error: null });
    },
    resetPasswordForEmail: (email: unknown) => {
      calls.push({ method: "resetPasswordForEmail", args: [email] });
      return Promise.resolve(overrides.resetPasswordForEmail ?? { error: null });
    },
    updateUser: (attributes: unknown) => {
      calls.push({ method: "updateUser", args: [attributes] });
      return Promise.resolve(overrides.updateUser ?? { error: null });
    },
  };
  const client = { auth } as unknown as SupabaseClient;
  return {
    client,
    calls,
    emit: (session: Session | null) => {
      listener?.("SIGNED_IN", session);
    },
    unsubscribeCount: () => unsubscribes,
  };
}

test("getSession maps a full session to the plain raw shape", async () => {
  const fake = fakeSupabaseAuth({ getSession: sessionResult(makeSession()) });
  const client = createSupabaseAuthClient(fake.client);
  assert.deepEqual(await client.getSession(), {
    session: {
      user: { id: "user-1", email: "ada@example.com" },
      access_token: "access-1",
      refresh_token: "refresh-1",
      expires_at: 1_900_000_000,
    },
    error: null,
  });
});

test("a missing email and expiry fall back to null in the mapped session", async () => {
  const fake = fakeSupabaseAuth({
    getSession: sessionResult(makeSession({ user: { id: "user-2" }, expires_at: undefined })),
  });
  const client = createSupabaseAuthClient(fake.client);
  const { session, error } = await client.getSession();
  assert.equal(error, null);
  assert.ok(session);
  assert.deepEqual(session.user, { id: "user-2", email: null });
  assert.equal(session.expires_at, null);
});

test("a null session crosses as null and an error crosses as its message", async () => {
  const fake = fakeSupabaseAuth({
    getSession: sessionResult(null, { message: "refresh token expired" }),
  });
  const client = createSupabaseAuthClient(fake.client);
  assert.deepEqual(await client.getSession(), {
    session: null,
    error: "refresh token expired",
  });
});

test("signInWithPassword forwards the credentials exactly and maps the result", async () => {
  const fake = fakeSupabaseAuth({ signInWithPassword: sessionResult(makeSession()) });
  const client = createSupabaseAuthClient(fake.client);
  const result = await client.signInWithPassword({
    email: "ada@example.com",
    password: "correct horse",
  });
  assert.deepEqual(fake.calls, [
    {
      method: "signInWithPassword",
      args: [{ email: "ada@example.com", password: "correct horse" }],
    },
  ]);
  assert.equal(result.session?.user.id, "user-1");
  assert.equal(result.error, null);
});

test("signUp sends bare credentials when no display name is supplied", async () => {
  const fake = fakeSupabaseAuth();
  const client = createSupabaseAuthClient(fake.client);
  await client.signUp({ email: "ada@example.com", password: "correct horse" });
  assert.deepEqual(fake.calls, [
    { method: "signUp", args: [{ email: "ada@example.com", password: "correct horse" }] },
  ]);
});

test("signUp attaches the display name as user metadata when supplied", async () => {
  const fake = fakeSupabaseAuth();
  const client = createSupabaseAuthClient(fake.client);
  await client.signUp({
    email: "ada@example.com",
    password: "correct horse",
    displayName: "Ada",
  });
  assert.deepEqual(fake.calls, [
    {
      method: "signUp",
      args: [
        {
          email: "ada@example.com",
          password: "correct horse",
          options: { data: { display_name: "Ada" } },
        },
      ],
    },
  ]);
});

test("signOut, password reset, and password update cross as error-only results", async () => {
  const fake = fakeSupabaseAuth({
    signOut: { error: { message: "network down" } },
    updateUser: { error: { message: "password too weak" } },
  });
  const client = createSupabaseAuthClient(fake.client);
  assert.deepEqual(await client.signOut(), { error: "network down" });
  assert.deepEqual(await client.resetPasswordForEmail("ada@example.com"), { error: null });
  assert.deepEqual(await client.updatePassword("new password"), {
    error: "password too weak",
  });
  assert.deepEqual(fake.calls, [
    { method: "signOut", args: [] },
    { method: "resetPasswordForEmail", args: ["ada@example.com"] },
    { method: "updateUser", args: [{ password: "new password" }] },
  ]);
});

test("onAuthStateChange maps each session for the callback and unsubscribes the subscription", () => {
  const fake = fakeSupabaseAuth();
  const client = createSupabaseAuthClient(fake.client);
  const seen: unknown[] = [];
  const subscription = client.onAuthStateChange((session) => {
    seen.push(session);
  });
  fake.emit(makeSession());
  fake.emit(null);
  assert.deepEqual(seen, [
    {
      user: { id: "user-1", email: "ada@example.com" },
      access_token: "access-1",
      refresh_token: "refresh-1",
      expires_at: 1_900_000_000,
    },
    null,
  ]);
  subscription.unsubscribe();
  assert.equal(fake.unsubscribeCount(), 1);
});

test("createSupabaseClient builds the client with the default auth config and adapts it", async () => {
  const fake = fakeSupabaseAuth({ getSession: sessionResult(makeSession()) });
  mockCreatedClient = fake.client;
  mockCreateClientCalls.length = 0;
  const client = createSupabaseClient({ url: "https://x.supabase.co", anonKey: "anon-key" });
  assert.deepEqual(mockCreateClientCalls, [
    [
      "https://x.supabase.co",
      "anon-key",
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: false,
        },
      },
    ],
  ]);
  const { session } = await client.getSession();
  assert.equal(session?.user.id, "user-1", "the returned client adapts the created client");
});

test("createSupabaseClient passes the host's flow type, storage, and URL detection through", () => {
  const storage: KeyValueStorage = {
    getItem: () => Promise.resolve(null),
    setItem: () => Promise.resolve(),
    removeItem: () => Promise.resolve(),
  };
  mockCreatedClient = fakeSupabaseAuth().client;
  mockCreateClientCalls.length = 0;
  createSupabaseClient({
    url: "https://x.supabase.co",
    anonKey: "anon-key",
    detectSessionInUrl: true,
    flowType: "pkce",
    storage,
  });
  assert.deepEqual(mockCreateClientCalls, [
    [
      "https://x.supabase.co",
      "anon-key",
      {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
          flowType: "pkce",
          storage,
        },
      },
    ],
  ]);
});
