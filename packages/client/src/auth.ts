import type { KeyValueStorage } from "./storage";

/**
 * Auth for #149 tranche T2: email/password sign-in via Supabase Auth
 * (Stephen's approved plan, Q2(a) — email/password only at launch).
 * This module is platform-agnostic, like the rest of @emindray/client:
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

export type RawAuthSession = {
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
  onAuthStateChange(callback: (session: RawAuthSession | null) => void): { unsubscribe(): void };
  signInWithPassword(credentials: {
    email: string;
    password: string;
  }): Promise<{ session: RawAuthSession | null; error: string | null }>;
  signUp(credentials: {
    email: string;
    password: string;
    displayName?: string | undefined;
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
  signIn(email: string, password: string): Promise<AuthActionResult>;
  signUp(email: string, password: string, displayName?: string): Promise<AuthActionResult>;
  signOut(): Promise<AuthActionResult>;
  resetPassword(email: string): Promise<AuthActionResult>;
  updatePassword(newPassword: string): Promise<AuthActionResult>;
};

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

export type AuthEnv = { url: string; anonKey: string };

const DEFAULT_ENV_KEYS = { url: "SUPABASE_URL", anonKey: "SUPABASE_ANON_KEY" };

/**
 * Read the Supabase client configuration from an env record, using
 * whichever key names the host's platform uses (SUPABASE_URL /
 * SUPABASE_ANON_KEY, or a platform-prefixed variant). Returns null
 * when either value is missing — the unconfigured state, in which
 * the app runs signed out exactly as before T2.
 */
export function parseAuthEnv(
  source: Record<string, string | undefined>,
  keys: { url: string; anonKey: string } = DEFAULT_ENV_KEYS,
): AuthEnv | null {
  const url = source[keys.url];
  const anonKey = source[keys.anonKey];
  if (!url || !anonKey) {
    return null;
  }
  return { url, anonKey };
}

export { createSupabaseAuthClient, createSupabaseClient } from "./authSupabase";
export { createAuthStore } from "./authStore";
