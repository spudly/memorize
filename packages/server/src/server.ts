import "./loadEnv.js";

import type { User } from "@supabase/supabase-js";

import { createApp } from "./app.js";
import { createPool } from "./db/pool.js";
import { parseEnv } from "./env.js";
import { createSupabaseClient } from "./supabase.js";
import { createPgSyncStore } from "./pgSyncStore.js";

const env = parseEnv();
const supabase = createSupabaseClient(env);
// The pool is created at startup so a bad DATABASE_URL fails fast; the
// sync store (#149 T3) runs over it, scoping every query to the
// JWT-verified user id.
const pool = createPool(env);

const verifyToken = async (token: string): Promise<User | null> => {
  const { data, error } = await supabase.auth.getUser(token);
  return error ? null : data.user;
};

const app = createApp({ verifyToken, syncStore: createPgSyncStore(pool) });
app.listen(env.port, env.host, () => {
  console.log(`Server listening on http://${env.host}:${env.port}`);
});
