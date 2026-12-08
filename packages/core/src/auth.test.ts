import type { AuthClientLike } from "./auth";
import { createAuthStore, createSupabaseClient, parseAuthEnv } from "./auth";
import type { KeyValueStorage } from "./storage";

type RawSession = {
  user: { id: string; email?: string | null };
  access_token: string;
  refresh_token?: string | null;
  expires_at?: number | null;
};

const SESSION: RawSession = {
  user: { id: "user-1", email: "ada@example.com" },
  access_token: "token-1",
  refresh_token: "refresh-1",
  expires_at: 1_900_000_000,
};

function fakeClient(overrides: Partial<AuthClientLike> = {}) {
  let listener: ((session: RawSession | null) => void) | null = null;
  const calls: string[] = [];
  const client: AuthClientLike = {
    getSession: () => Promise.resolve({ session: null, error: null }),
    onAuthStateChange: (callback) => {
      listener = callback;
      return {
        unsubscribe: () => {
          // The fake has no subscription to tear down.
        },
      };
    },
    signInWithPassword: () => Promise.resolve({ session: SESSION, error: null }),
    signUp: () => Promise.resolve({ session: null, error: null }),
    signOut: () => Promise.resolve({ error: null }),
    resetPasswordForEmail: () => Promise.resolve({ error: null }),
    updatePassword: () => Promise.resolve({ error: null }),
    ...overrides,
  };
  return {
    client,
    calls,
    emit(session: RawSession | null) {
      listener?.(session);
    },
  };
}

function memoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (key) => Promise.resolve(map.get(key) ?? null),
    setItem: (key, value) => {
      map.set(key, value);
      return Promise.resolve();
    },
    removeItem: (key) => {
      map.delete(key);
      return Promise.resolve();
    },
  };
}

describe("auth store", () => {
  test("starts signed out when no session is stored", async () => {
    const { client } = fakeClient();
    const store = createAuthStore(client);
    await store.ready;
    expect(store.getState()).toEqual({ session: null, isLoading: false });
  });

  test("restores a stored session on creation", async () => {
    const { client } = fakeClient({
      getSession: () => Promise.resolve({ session: SESSION, error: null }),
    });
    const store = createAuthStore(client);
    await store.ready;
    expect(store.getState().session?.user.email).toBe("ada@example.com");
    expect(store.getState().session?.accessToken).toBe("token-1");
    expect(store.getState().isLoading).toBe(false);
  });

  test("a failed session restore falls back to signed out", async () => {
    const { client } = fakeClient({
      getSession: () => Promise.reject(new Error("storage unavailable")),
    });
    const store = createAuthStore(client);
    await store.ready;
    expect(store.getState()).toEqual({ session: null, isLoading: false });
  });

  test("sign-in sets the session; a failed sign-in leaves state signed out", async () => {
    const ok = fakeClient();
    const store = createAuthStore(ok.client);
    await store.ready;
    const result = await store.signIn("ada@example.com", "correct horse");
    expect(result.error).toBeNull();
    expect(store.getState().session?.user.id).toBe("user-1");

    const failing = fakeClient({
      signInWithPassword: () =>
        Promise.resolve({ session: null, error: "Invalid login credentials" }),
    });
    const store2 = createAuthStore(failing.client);
    await store2.ready;
    const failed = await store2.signIn("ada@example.com", "wrong");
    expect(failed.error).toBe("Invalid login credentials");
    expect(store2.getState().session).toBeNull();
  });

  test("sign-up without a session (email confirmation) stays signed out", async () => {
    const { client } = fakeClient();
    const store = createAuthStore(client);
    await store.ready;
    const result = await store.signUp("ada@example.com", "correct horse", "Ada");
    expect(result.error).toBeNull();
    expect(store.getState().session).toBeNull();
  });

  test("sign-out clears the session and auth-state changes are observed", async () => {
    const fake = fakeClient({
      getSession: () => Promise.resolve({ session: SESSION, error: null }),
    });
    const store = createAuthStore(fake.client);
    await store.ready;
    expect(store.getState().session).not.toBeNull();

    fake.emit(null);
    expect(store.getState().session).toBeNull();

    fake.emit(SESSION);
    expect(store.getState().session?.user.id).toBe("user-1");

    const result = await store.signOut();
    expect(result.error).toBeNull();
    expect(store.getState().session).toBeNull();
  });

  test("password reset and update pass through to the client", async () => {
    const seen: string[] = [];
    const { client } = fakeClient({
      resetPasswordForEmail: (email) => {
        seen.push(`reset:${email}`);
        return Promise.resolve({ error: null });
      },
      updatePassword: (password) => {
        seen.push(`update:${password}`);
        return Promise.resolve({ error: null });
      },
    });
    const store = createAuthStore(client);
    await store.ready;
    const reset = await store.resetPassword("ada@example.com");
    expect(reset.error).toBeNull();
    const update = await store.updatePassword("new password");
    expect(update.error).toBeNull();
    expect(seen).toEqual(["reset:ada@example.com", "update:new password"]);
  });

  test("subscribers are notified on session changes", async () => {
    const { client } = fakeClient();
    const store = createAuthStore(client);
    await store.ready;
    let notifications = 0;
    const unsubscribe = store.subscribe(() => {
      notifications += 1;
    });
    await store.signIn("ada@example.com", "correct horse");
    expect(notifications).toBeGreaterThan(0);
    unsubscribe();
  });

  test("an unconfigured (null) client is permanently signed out", async () => {
    const store = createAuthStore(null);
    await store.ready;
    expect(store.getState()).toEqual({ session: null, isLoading: false });
    const signIn = await store.signIn("ada@example.com", "pw");
    expect(signIn.error).toMatch(/not configured/);
    const signOut = await store.signOut();
    expect(signOut.error).toMatch(/not configured/);
  });
});

describe("parseAuthEnv", () => {
  test("reads the configured keys and returns null when unset", () => {
    expect(
      parseAuthEnv({ SUPABASE_URL: "https://x.supabase.co", SUPABASE_ANON_KEY: "anon" }),
    ).toEqual({
      url: "https://x.supabase.co",
      anonKey: "anon",
    });
    expect(parseAuthEnv({ SUPABASE_URL: "https://x.supabase.co" })).toBeNull();
    expect(parseAuthEnv({})).toBeNull();
  });

  test("supports platform-prefixed key names", () => {
    expect(
      parseAuthEnv(
        { VITE_SUPABASE_URL: "https://x.supabase.co", VITE_SUPABASE_ANON_KEY: "anon" },
        { url: "VITE_SUPABASE_URL", anonKey: "VITE_SUPABASE_ANON_KEY" },
      ),
    ).toEqual({ url: "https://x.supabase.co", anonKey: "anon" });
  });
});

describe("createSupabaseClient factory", () => {
  test("builds a working signed-out store over in-memory storage", async () => {
    const auth = createSupabaseClient({
      url: "https://example.supabase.co",
      anonKey: "anon-key",
      storage: memoryStorage(),
      flowType: "pkce",
    });
    const store = createAuthStore(auth);
    await store.ready;
    expect(store.getState()).toEqual({ session: null, isLoading: false });
  });
});
