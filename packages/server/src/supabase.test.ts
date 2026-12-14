/**
 * Supabase client factory tests, in the server package's node:test
 * style: the factory builds a usable client from the parsed env
 * without any network access (client construction is lazy).
 */
import assert from "node:assert/strict";
import test from "node:test";

import type { ServerEnv } from "./env.ts";
import { createSupabaseClient } from "./supabase.ts";

const env: ServerEnv = {
  databaseUrl: "postgres://localhost:5432/emindray",
  supabaseUrl: "https://example.supabase.co",
  supabaseSecretKey: "test-secret-key",
  supabaseAnonKey: undefined,
  port: 8080,
  host: "0.0.0.0",
};

await test("createSupabaseClient builds a client bound to the env URL", () => {
  const client = createSupabaseClient(env);
  assert.equal(client.supabaseUrl, "https://example.supabase.co");
  assert.equal(client.supabaseKey, "test-secret-key");
});

await test("the built client exposes the query and auth surfaces", () => {
  const client = createSupabaseClient(env);
  const query = client.from("user_verses");
  assert.equal(typeof query.select, "function");
  assert.equal(typeof client.auth.getUser, "function");
});
