import { createClient, type Session, type SupabaseClient } from "@supabase/supabase-js";

import type { AuthClientLike, RawAuthSession, SupabaseClientConfig } from "./auth";

function mapSession(session: Session | null): RawAuthSession | null {
  if (!session) {
    return null;
  }
  return {
    user: { id: session.user.id, email: session.user.email ?? null },
    access_token: session.access_token,
    refresh_token: session.refresh_token,
    expires_at: session.expires_at ?? null,
  };
}

type AuthError = { message: string } | null;

const errorText = (error: AuthError): string | null => error?.message ?? null;

function sessionResult(data: { session: Session | null }, error: AuthError) {
  return { session: mapSession(data.session), error: errorText(error) };
}

function errorResult(error: AuthError) {
  return { error: errorText(error) };
}

type SessionCall = Promise<{ data: { session: Session | null }; error: AuthError }>;
type ErrorCall = Promise<{ error: AuthError }>;

async function sessionCall(call: SessionCall) {
  const { data, error } = await call;
  return sessionResult(data, error);
}

async function errorCall(call: ErrorCall) {
  const { error } = await call;
  return errorResult(error);
}

function subscribeToAuthChanges(
  auth: SupabaseClient["auth"],
  callback: (session: RawAuthSession | null) => void,
) {
  const { data } = auth.onAuthStateChange((_event, session) => {
    callback(mapSession(session));
  });
  return {
    unsubscribe: () => {
      data.subscription.unsubscribe();
    },
  };
}

/**
 * Adapt a Supabase client to {@link AuthClientLike}: the store only
 * ever sees plain session shapes and error strings, never the
 * client's own response types.
 */
export function createSupabaseAuthClient(client: SupabaseClient): AuthClientLike {
  const { auth } = client;
  return {
    getSession: () => sessionCall(auth.getSession()),
    onAuthStateChange: (callback) => subscribeToAuthChanges(auth, callback),
    signInWithPassword: (credentials) => sessionCall(auth.signInWithPassword(credentials)),
    signUp: ({ displayName, ...credentials }) =>
      sessionCall(
        auth.signUp({
          ...credentials,
          ...(displayName ? { options: { data: { display_name: displayName } } } : {}),
        }),
      ),
    signOut: () => errorCall(auth.signOut()),
    resetPasswordForEmail: (email) => errorCall(auth.resetPasswordForEmail(email)),
    updatePassword: (newPassword) => errorCall(auth.updateUser({ password: newPassword })),
  };
}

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
