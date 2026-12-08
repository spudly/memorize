import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import type { ServerEnv } from "./env.js";

/** Service-role Supabase client (server only; the secret key must never ship to clients). */
export const createSupabaseClient = (env: ServerEnv): SupabaseClient =>
  createClient(env.supabaseUrl, env.supabaseSecretKey, {
    auth: { persistSession: false },
  });
