import { createAuthStore, createSupabaseClient, parseAuthEnv, type AuthStore } from "@emindray/client";

import { webStorage } from "./storage";

/**
 * The web auth client (#149 T2). Vite exposes VITE_* values on
 * import.meta.env; when either Supabase value is unset the store is
 * created with no client and runs permanently signed out — the app
 * behaves exactly as it did before T2. Web keeps Supabase's default
 * storage (localStorage) and enables detectSessionInUrl so
 * password-reset links landing on /reset-password restore the
 * recovery session.
 */
const config = parseAuthEnv(import.meta.env, {
  url: "VITE_SUPABASE_URL",
  anonKey: "VITE_SUPABASE_ANON_KEY",
});

/** Path destinations for the auth screens (routed in App). */
export const AUTH_HREFS = {
  signIn: "/sign-in",
  signUp: "/sign-up",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  settings: "/",
} as const;

/** The app-wide auth store. */
export const authStore: AuthStore = createAuthStore(
  config
    ? createSupabaseClient({
        url: config.url,
        anonKey: config.anonKey,
        storage: webStorage,
        detectSessionInUrl: true,
      })
    : null,
);
