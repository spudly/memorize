import type {
  AuthActionResult,
  AuthClientLike,
  AuthSession,
  AuthState,
  AuthStore,
  RawAuthSession,
} from "./auth";

const NOT_CONFIGURED = "Accounts are not configured in this build.";

function toAuthSession(raw: RawAuthSession): AuthSession {
  return {
    user: { id: raw.user.id, email: raw.user.email ?? null },
    accessToken: raw.access_token,
    refreshToken: raw.refresh_token ?? null,
    expiresAt: raw.expires_at ?? null,
  };
}

type StoreCore = {
  getState: () => AuthState;
  setSession: (raw: RawAuthSession | null) => void;
  subscribe: (listener: () => void) => () => void;
};

function createStoreCore(startSignedOut: boolean): StoreCore {
  let state: AuthState = { session: null, isLoading: !startSignedOut };
  const listeners = new Set<() => void>();
  const setSession = (raw: RawAuthSession | null): void => {
    state = { session: raw ? toAuthSession(raw) : null, isLoading: false };
    for (const listener of listeners) {
      listener();
    }
  };
  return {
    getState: () => state,
    setSession,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

function restoreSession(client: AuthClientLike, core: StoreCore): Promise<void> {
  const restored = client.getSession().then(
    ({ session }) => {
      core.setSession(session);
    },
    () => {
      // A failed restore must never wedge the app on a loading
      // gate: fall back to signed out, as if no session existed.
      core.setSession(null);
    },
  );
  client.onAuthStateChange((session) => {
    core.setSession(session);
  });
  return restored;
}

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong. Try again.";

async function runAction(
  client: AuthClientLike | null,
  action: (auth: AuthClientLike) => Promise<AuthActionResult>,
): Promise<AuthActionResult> {
  if (!client) {
    return { error: NOT_CONFIGURED };
  }
  try {
    return await action(client);
  } catch (error) {
    return { error: errorMessage(error) };
  }
}

type SessionCall = (
  auth: AuthClientLike,
) => Promise<{ session: RawAuthSession | null; error: string | null }>;

function sessionAction(client: AuthClientLike | null, core: StoreCore, call: SessionCall) {
  return runAction(client, async (auth) => {
    const { session, error } = await call(auth);
    if (!error && session) {
      core.setSession(session);
    }
    return { error };
  });
}

function signOutAction(client: AuthClientLike | null, core: StoreCore) {
  return runAction(client, async (auth) => {
    const { error } = await auth.signOut();
    if (!error) {
      core.setSession(null);
    }
    return { error };
  });
}

function errorAction(
  client: AuthClientLike | null,
  call: (auth: AuthClientLike) => Promise<{ error: string | null }>,
) {
  return runAction(client, async (auth) => {
    const { error } = await call(auth);
    return { error };
  });
}

/**
 * The session store both apps render through their AuthProvider.
 * Mirrors createMemorizeStore's shape (getState / subscribe / ready).
 * A null client is the unconfigured build: permanently signed out,
 * and every action reports that accounts are not configured.
 */
export function createAuthStore(client: AuthClientLike | null): AuthStore {
  const core = createStoreCore(client === null);
  const ready = client ? restoreSession(client, core) : Promise.resolve();
  return {
    getState: core.getState,
    subscribe: core.subscribe,
    ready,
    signIn: (email, password) =>
      sessionAction(client, core, (auth) => auth.signInWithPassword({ email, password })),
    // With email confirmation on, sign-up returns no session: state
    // stays signed out until the user confirms and signs in.
    signUp: (email, password, displayName) =>
      sessionAction(client, core, (auth) => auth.signUp({ email, password, displayName })),
    signOut: () => signOutAction(client, core),
    resetPassword: (email) => errorAction(client, (auth) => auth.resetPasswordForEmail(email)),
    updatePassword: (newPassword) =>
      errorAction(client, (auth) => auth.updatePassword(newPassword)),
  };
}
