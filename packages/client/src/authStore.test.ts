import type { AuthClientLike, RawAuthSession } from "./auth";
import { createAuthStore } from "./authStore";

const SESSION: RawAuthSession = {
  user: { id: "user-1", email: "ada@example.com" },
  access_token: "token-1",
  refresh_token: "refresh-1",
  expires_at: 1_900_000_000,
};

const NOT_CONFIGURED = "Accounts are not configured in this build.";

function fakeClient(overrides: Partial<AuthClientLike> = {}) {
  let listener: ((session: RawAuthSession | null) => void) | null = null;
  const seen: string[] = [];
  const client: AuthClientLike = {
    getSession: () => Promise.resolve({ session: null, error: null }),
    onAuthStateChange: (callback) => {
      listener = callback;
      return {
        unsubscribe: () => {
          listener = null;
        },
      };
    },
    signInWithPassword: ({ email }) => {
      seen.push(`signIn:${email}`);
      return Promise.resolve({ session: SESSION, error: null });
    },
    signUp: ({ email }) => {
      seen.push(`signUp:${email}`);
      return Promise.resolve({ session: null, error: null });
    },
    signOut: () => {
      seen.push("signOut");
      return Promise.resolve({ error: null });
    },
    resetPasswordForEmail: (email) => {
      seen.push(`reset:${email}`);
      return Promise.resolve({ error: null });
    },
    updatePassword: () => {
      seen.push("updatePassword");
      return Promise.resolve({ error: null });
    },
    ...overrides,
  };
  return {
    client,
    seen,
    emit(session: RawAuthSession | null) {
      listener?.(session);
    },
  };
}

describe("createAuthStore", () => {
  test("starts loading, then restores a stored session mapped to the store shape", async () => {
    const { client } = fakeClient({
      getSession: () => Promise.resolve({ session: SESSION, error: null }),
    });
    const store = createAuthStore(client);
    expect(store.getState()).toEqual({ session: null, isLoading: true });
    await store.ready;
    expect(store.getState()).toEqual({
      session: {
        user: { id: "user-1", email: "ada@example.com" },
        accessToken: "token-1",
        refreshToken: "refresh-1",
        expiresAt: 1_900_000_000,
      },
      isLoading: false,
    });
  });

  test("a missing stored session settles signed out, and optional raw fields map to null", async () => {
    const sparse: RawAuthSession = { user: { id: "user-2" }, access_token: "token-2" };
    const { client } = fakeClient({
      getSession: () => Promise.resolve({ session: sparse, error: null }),
    });
    const store = createAuthStore(client);
    await store.ready;
    expect(store.getState().session).toEqual({
      user: { id: "user-2", email: null },
      accessToken: "token-2",
      refreshToken: null,
      expiresAt: null,
    });

    const empty = createAuthStore(fakeClient().client);
    await empty.ready;
    expect(empty.getState()).toEqual({ session: null, isLoading: false });
  });

  test("a failed session restore falls back to signed out instead of wedging on loading", async () => {
    const { client } = fakeClient({
      getSession: () => Promise.reject(new Error("storage unavailable")),
    });
    const store = createAuthStore(client);
    await store.ready;
    expect(store.getState()).toEqual({ session: null, isLoading: false });
  });

  test("sign-in sets the session on success and leaves state alone on a reported error", async () => {
    const fake = fakeClient();
    const store = createAuthStore(fake.client);
    await store.ready;
    await expect(store.signIn("ada@example.com", "pw")).resolves.toEqual({ error: null });
    expect(fake.seen).toEqual(["signIn:ada@example.com"]);
    expect(store.getState().session?.accessToken).toBe("token-1");

    const failing = createAuthStore(
      fakeClient({
        signInWithPassword: () =>
          Promise.resolve({ session: null, error: "Invalid login credentials" }),
      }).client,
    );
    await failing.ready;
    await expect(failing.signIn("ada@example.com", "wrong")).resolves.toEqual({
      error: "Invalid login credentials",
    });
    expect(failing.getState().session).toBeNull();
  });

  test("a thrown action error is reported as its message, and a non-Error as the generic message", async () => {
    const throwing = createAuthStore(
      fakeClient({
        signInWithPassword: () => Promise.reject(new Error("network down")),
      }).client,
    );
    await throwing.ready;
    await expect(throwing.signIn("ada@example.com", "pw")).resolves.toEqual({
      error: "network down",
    });

    const odd = createAuthStore(
      fakeClient({ signOut: () => Promise.reject("boom") }).client,
    );
    await odd.ready;
    await expect(odd.signOut()).resolves.toEqual({
      error: "Something went wrong. Try again.",
    });
  });

  test("sign-up with a session sets it; sign-up without one stays signed out", async () => {
    const withSession = createAuthStore(
      fakeClient({
        signUp: () => Promise.resolve({ session: SESSION, error: null }),
      }).client,
    );
    await withSession.ready;
    await expect(withSession.signUp("ada@example.com", "pw", "Ada")).resolves.toEqual({
      error: null,
    });
    expect(withSession.getState().session?.user.id).toBe("user-1");

    const noSession = createAuthStore(fakeClient().client);
    await noSession.ready;
    await expect(noSession.signUp("ada@example.com", "pw")).resolves.toEqual({ error: null });
    expect(noSession.getState().session).toBeNull();
  });

  test("sign-out clears the session only when the client reports no error", async () => {
    const fake = fakeClient({
      getSession: () => Promise.resolve({ session: SESSION, error: null }),
    });
    const store = createAuthStore(fake.client);
    await store.ready;
    await expect(store.signOut()).resolves.toEqual({ error: null });
    expect(store.getState().session).toBeNull();

    const failing = createAuthStore(
      fakeClient({
        getSession: () => Promise.resolve({ session: SESSION, error: null }),
        signOut: () => Promise.resolve({ error: "sign-out failed" }),
      }).client,
    );
    await failing.ready;
    await expect(failing.signOut()).resolves.toEqual({ error: "sign-out failed" });
    expect(failing.getState().session?.user.id).toBe("user-1");
  });

  test("reset and update password pass through without touching the session", async () => {
    const fake = fakeClient({
      getSession: () => Promise.resolve({ session: SESSION, error: null }),
    });
    const store = createAuthStore(fake.client);
    await store.ready;
    await expect(store.resetPassword("ada@example.com")).resolves.toEqual({ error: null });
    await expect(store.updatePassword("new-pw")).resolves.toEqual({ error: null });
    expect(fake.seen).toEqual(["reset:ada@example.com", "updatePassword"]);
    expect(store.getState().session?.user.id).toBe("user-1");
  });

  test("auth-state changes update the store, subscribers are notified, and unsubscribe stops it", async () => {
    const fake = fakeClient();
    const store = createAuthStore(fake.client);
    await store.ready;
    let notifications = 0;
    const unsubscribe = store.subscribe(() => {
      notifications += 1;
    });
    fake.emit(SESSION);
    expect(store.getState().session?.user.id).toBe("user-1");
    expect(notifications).toBe(1);
    fake.emit(null);
    expect(store.getState().session).toBeNull();
    expect(notifications).toBe(2);
    unsubscribe();
    fake.emit(SESSION);
    expect(notifications).toBe(2);
  });

  test("a null client is the NOT_CONFIGURED build: signed out at once, every action reports it", async () => {
    const store = createAuthStore(null);
    expect(store.getState()).toEqual({ session: null, isLoading: false });
    await store.ready;
    await expect(store.signIn("ada@example.com", "pw")).resolves.toEqual({
      error: NOT_CONFIGURED,
    });
    await expect(store.signUp("ada@example.com", "pw")).resolves.toEqual({
      error: NOT_CONFIGURED,
    });
    await expect(store.signOut()).resolves.toEqual({ error: NOT_CONFIGURED });
    await expect(store.resetPassword("ada@example.com")).resolves.toEqual({
      error: NOT_CONFIGURED,
    });
    await expect(store.updatePassword("new-pw")).resolves.toEqual({ error: NOT_CONFIGURED });
    expect(store.getState()).toEqual({ session: null, isLoading: false });
  });
});
