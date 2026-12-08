import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

import type { KeyValueStorage } from "./storage";

/**
 * Auth for #149 tranche T2: email/password sign-in via Supabase Auth
 * (Stephen's approved plan, Q2(a) — email/password only at launch).
 *
 * This module is platform-agnostic, like the rest of @emindray/core:
 * hosts inject their platform storage (AsyncStorage on native,
 * localStorage on web) and their env values, and render the session
 * state through their own React provider. With no Supabase
 * configuration present the store runs permanently signed out, so
 * the app behaves exactly as it did before T2.
 */

export type AuthUser = {
  id: string;
  email: string | null;
};

export type AuthSession = {
  user: AuthUser;
  accessToken: string;
  refreshToken: string | null;
  /** Unix seconds at which the access token expires, when known. */
  expiresAt: number | null;
};

export type AuthState = {
  session: AuthSession | null;
  isLoading: boolean;
};

/** The outcome of an auth action: an error message, or null on success. */
export type AuthActionResult = { error: string | null };

type RawAuthUser = { id: string; email?: string | null };

type RawAuthSession = {
  user: RawAuthUser;
  access_token: string;
  refresh_token?: string | null;
  expires_at?: number | null;
};

/**
 * The subset of the Supabase Auth API the store depends on. The real
 * client is adapted to this shape by {@link createSupabaseAuthClient};
 * tests substitute a fake with the same shape.
 */
export type AuthClientLike = {
  getSession(): Promise<{ session: RawAuthSession | null; error: string | null }>;
  onAuthStateChange(
    callback: (session: RawAuthSession | null) => void,
  ): { unsubscribe(): void };
  signInWithPassword(credentials: {
    email: string;
    password: <redacted>;
  }): Promise<{ session: RawAuthSession | null; error: string | null }>;
  signUp(credentials: {
    email: string;
    password: <redacted>;
    displayName?: string;
  }): Promise<{ session: RawAuthSession | null; error: string | null }>;
  signOut(): Promise<{ error: string | null }>;
  resetPasswordForEmail(email: string): Promise<{ error: string | null }>;
  updatePassword(newPassword: string): Promise<{ error: string | null }>;
};

export type AuthStore = {
  getState(): AuthState;
  subscribe(listener: () => void): () => void;
  /** Resolves once the initial session restore has settled. */
  ready: Promise<void>;
  signIn(email: string, password: <redacted>): Promise<AuthActionResult>;
  signUp(email: string, password: <redacted>, displayName?: string): Promise<AuthActionResult>;
  signOut(): Promise<AuthActionResult>;
  resetPassword(email: string): Promise<AuthActionResult>;
  updatePassword(newPassword: string): Promise<AuthActionResult>;
};

const NOT_CONFIGURED = "Accounts are not configured in this build.";

function toAuthSession(raw: RawAuthSession): AuthSession {
  return {
    user: { id: raw.user.id, email: raw.user.email ?? null },
    accessToken: raw.access_token,
    refreshToken: raw.refresh_token ?? null,
    expiresAt: raw.expires_at ?? null,
  };
}

function mapSession(session: Session | null): RawAuthSession | null {
  if (!session) {
    return null;
  }
  return {
    user: { id: session.user.id, email: session.user.email ?? null },
    access_token: session.access_token,
    refresh_token: session.refresh_token ?? null,
    expires_at: session.expires_at ?? null,
  };
}

const errorMessage = (error: unknown): string =>
  error instanceof Error ? error.message : "Something went wrong. Try again.";

/**
 * Adapt a Supabase client to {@link AuthClientLike}: the store only
 * ever sees plain session shapes and error strings, never the
 * client's own response types.
 */
export function createSupabaseAuthClient(client: SupabaseClient): AuthClientLike {
  return {
    async getSession() {
      const { data, error } = await client.auth.getSession();
      return { session: mapSession(data.session), error: error?.message ?? null };
    },
    onAuthStateChange(callback) {
      const { data } = client.auth.onAuthStateChange((_event, session) => {
        callback(mapSession(session));
      });
      return {
        unsubscribe: () => {
          data.subscription.unsubscribe();
        },
      };
    },
    async signInWithPassword(credentials) {
      const { data, error } = await client.auth.signInWithPassword(credentials);
      return { session: mapSession(data.session), error: error?.message ?? null };
    },
    async signUp({ displayName, ...credentials }) {
      const { data, error } = await client.auth.signUp({
        ...credentials,
        ...(displayName ? { options: { data: { display_name: displayName } } } : {}),
      });
      return { session: mapSession(data.session), error: error?.message ?? null };
    },
    async signOut() {
      const { error } = await client.auth.signOut();
      return { error: error?.message ?? null };
    },
    async resetPasswordForEmail(email) {
      const { error } = await client.auth.resetPasswordForEmail(email);
      return { error: error?.message ?? null };
    },
    async updatePassword(newPassword) {
      const { error } = await client.auth.updateUser({ password: <redacted> });
      return { error: error?.message ?? null };
    },
  };
}

export type SupabaseClientConfig = {
  url: string;
  anonKey: string;
  /**
   * Session persistence storage. Native hosts pass an adapter over
   * AsyncStorage (with `flowType: "pkce"`); web hosts omit it and
   * Supabase uses the browser's localStorage.
   */
  storage?: KeyValueStorage;
  /** Native uses "pkce" (deep-link code exchange); web keeps the default. */
  flowType?: "pkce" | "implicit";
  /** Web hosts enable this so password-reset links restore a session. */
  detectSessionInUrl?: boolean;
};

/**
 * The client factory both apps build their auth client with
 * (mirrors the server package's createSupabaseClient in shape).
 */
export function createSupabaseClient(config: SupabaseClientConfig): AuthClientLike {
  const client = createClient(config.url, config.anonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: config.detectSessionInUrl ?? false,
      ...(config.flowType ? { flowType: config.flowType } : {}),
      ...(config.storage ? { storage: config.storage } : {}),
    },
  });
  return createSupabaseAuthClient(client);
}

export type AuthEnv = { url: string; anonKey: string };

/**
 * Read the Supabase client configuration from an env record, using
 * whichever key names the host's platform uses (SUPABASE_URL /
 * SUPABASE_ANON_KEY, or a platform-prefixed variant). Returns null
 * when either value is missing — the unconfigured state, in which
 * the app runs signed out exactly as before T2.
 */
export function parseAuthEnv(
  source: Record<string, string | undefined>,
  keys: { url: string; anonKey: string } = { url: "SUPABASE_URL", anonKey: "SUPABASE_ANON_KEY" },
): AuthEnv | null {
  const url = source[keys.url];
  const anonKey = source[keys.anonKey];
  if (!url || !anonKey) {
    return null;
  }
  return { url, anonKey };
}

/**
 * The session store both apps render through their AuthProvider.
 * Mirrors createMemorizeStore's shape (getState / subscribe / ready).
 * A null client is the unconfigured build: permanently signed out,
 * and every action reports that accounts are not configured.
 */
export function createAuthStore(client: AuthClientLike | null): AuthStore {
  let state: AuthState = { session: null, isLoading: true };
  const listeners = new Set<() => void>();
  const emit = (): void => {
    for (const listener of listeners) {
      listener();
    }
  };
  const setSession = (raw: RawAuthSession | null): void => {
    state = { session: raw ? toAuthSession(raw) : null, isLoading: false };
    emit();
  };

  let resolveReady: () => void = () => undefined;
  const ready = new Promise<void>((resolve) => {
    resolveReady = resolve;
  });

  if (!client) {
    state = { session: null, isLoading: false };
    resolveReady();
  } else {
    client
      .getSession()
      .then(
        ({ session }) => {
          setSession(session);
        },
        () => {
          // A failed restore must never wedge the app on a loading
          // gate: fall back to signed out, as if no session existed.
          setSession(null);
        },
      )
      .finally(() => {
        resolveReady();
      });
    client.onAuthStateChange((session) => {
      setSession(session);
    });
  }

  const run = async (
    action: (auth: AuthClientLike) => Promise<AuthActionResult>,
  ): Promise<AuthActionResult> => {
    if (!client) {
      return { error: NOT_CONFIGURED };
    }
    try {
      return await action(client);
    } catch (error) {
      return { error: errorMessage(error) };
    }
  };

  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    ready,
    signIn: (email, password) =>
      run(async (auth) => {
        const { session, error } = await auth.signInWithPassword({ email, password });
        if (!error && session) {
          setSession(session);
        }
        return { error };
      }),
    signUp: (email, password, displayName) =>
      run(async (auth) => {
        const { session, error } = await auth.signUp({ email, password, displayName });
        // With email confirmation on, sign-up returns no session:
        // state stays signed out until the user confirms and signs in.
        if (!error && session) {
          setSession(session);
        }
        return { error };
      }),
    signOut: () =>
      run(async (auth) => {
        const { error } = await auth.signOut();
        if (!error) {
          setSession(null);
        }
        return { error };
      }),
    resetPassword: (email) =>
      run(async (auth) => {
        const { error } = await auth.resetPasswordForEmail(email);
        return { error };
      }),
    updatePassword: (newPassword) =>
      run(async (auth) => {
        const { error } = await auth.updatePassword(newPassword);
        return { error };
      }),
  };
}
