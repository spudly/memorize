import { createAuthStore, createSupabaseClient, parseAuthEnv, type AuthStore } from "@emindray/client";

import { appStorage } from "../lib";

/**
 * The native auth client (#149 T2). Expo inlines EXPO_PUBLIC_* values
 * at build time; they are read through globalThis so this module has
 * no Node typings dependency. When either value is unset the store
 * is created with no client and runs permanently signed out — the
 * app behaves exactly as it did before T2.
 */
const env =
  (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};

const config = parseAuthEnv(env, {
  url: "EXPO_PUBLIC_SUPABASE_URL",
  anonKey: "EXPO_PUBLIC_SUPABASE_ANON_KEY",
});

/** Deep-link destinations for the auth screens (routed in App). */
export const AUTH_HREFS = {
  signIn: "emindray://sign-in",
  signUp: "emindray://sign-up",
  forgotPassword: "emindray://forgot-password",
  resetPassword: "emindray://reset-password",
  settings: "emindray://settings",
} as const;

/**
 * The app-wide auth store. Native sessions persist through
 * AsyncStorage with the PKCE flow (the deep-link code exchange the
 * auth deep links in App complete).
 */
export const authStore: AuthStore = createAuthStore(
  config
    ? createSupabaseClient({
        url: config.url,
        anonKey: config.anonKey,
        storage: appStorage,
        flowType: "pkce",
      })
    : null,
);
