import "./loadEnv.js";

import type { User } from "@supabase/supabase-js";

import { createApp } from "./app.js";
import { createPool } from "./db/pool.js";
import { parseEnv } from "./env.js";
import { createSupabaseClient } from "./supabase.js";

const env = parseEnv();
const supabase = createSupabaseClient(env);
// The pool is created at startup so a bad DATABASE_URL fails fast; route
// handlers receive it in later tranches (sync endpoints are not in T1).
createPool(env);

const verifyToken = async (token: string): Promise<User | null> => {
  const { data, error } = await supabase.auth.getUser(token);
  return error || !data.user ? null : data.user;
};

const app = createApp({ verifyToken });
app.listen(env.port, env.host, () => {
  console.log(`Server listening on http://${env.host}:${env.port}`);
});
