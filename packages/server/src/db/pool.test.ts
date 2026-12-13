import assert from "node:assert/strict";
import test from "node:test";

import type { ServerEnv } from "../env.ts";

import { createPool } from "./pool.ts";

const env: ServerEnv = {
  databaseUrl: "postgres://localhost/emindray-test",
  supabaseUrl: "https://example.supabase.co",
  supabaseSecretKey: "secret",
  supabaseAnonKey: undefined,
  port: 8080,
  host: "0.0.0.0",
};

test("createPool builds a pool addressed by the env's database URL", async () => {
  const pool = createPool(env);
  try {
    assert.equal(pool.options.connectionString, env.databaseUrl);
  } finally {
    await pool.end();
  }
});

test("createPool carries the pool sizing and timeout contract", async () => {
  const pool = createPool(env);
  try {
    assert.equal(pool.options.max, 10);
    assert.equal(pool.options.idleTimeoutMillis, 30_000);
    assert.equal(pool.options.connectionTimeoutMillis, 5000);
  } finally {
    await pool.end();
  }
});

test("each call returns a distinct pool", async () => {
  const first = createPool(env);
  const second = createPool(env);
  try {
    assert.notEqual(first, second);
  } finally {
    await first.end();
    await second.end();
  }
});
