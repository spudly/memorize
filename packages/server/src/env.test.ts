import assert from "node:assert/strict";
import test from "node:test";

import { parseEnv } from "./env.ts";

test("parseEnv returns config when required variables are present", () => {
  const env = parseEnv({
    DATABASE_URL: "postgres://localhost/emindray",
    SUPABASE_URL: "https://example.supabase.co",
    SUPABASE_SECRET_KEY: "secret",
  });
  assert.equal(env.databaseUrl, "postgres://localhost/emindray");
  assert.equal(env.port, 8080);
  assert.equal(env.host, "0.0.0.0");
});

test("parseEnv fails clearly listing every missing required variable", () => {
  assert.throws(() => parseEnv({}), /Missing required environment variables: DATABASE_URL, SUPABASE_URL, SUPABASE_SECRET_KEY/);
});

test("parseEnv rejects a non-numeric PORT", () => {
  assert.throws(
    () =>
      parseEnv({
        DATABASE_URL: "postgres://localhost/emindray",
        SUPABASE_URL: "https://example.supabase.co",
        SUPABASE_SECRET_KEY: "secret",
        PORT: "nope",
      }),
    /PORT must be a positive integer/,
  );
});
