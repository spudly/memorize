import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const sql = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "migrations", "001_initial_schema.sql"), "utf8");

const createdTables = [...sql.matchAll(/create table (\w+)/g)].map((m) => m[1] as string);

test("001 creates the sync tables", () => {
  assert.deepEqual(createdTables.sort(), ["profiles", "user_settings", "user_verses"]);
});

test("every table created in 001 has RLS enabled and no policies are created", () => {
  for (const table of createdTables) {
    assert.match(sql, new RegExp(`alter table ${table} enable row level security;`));
  }
  assert.doesNotMatch(sql, /create policy/i);
});

test("user_verses carries the progress and tombstone columns", () => {
  for (const column of ["verse_id", "reference", "text", "book", "chapter", "status", "added_at", "memorized_at", "drill_round", "drill_peeks", "reviews_completed", "last_reviewed_at", "next_review_at", "updated_at", "deleted_at"]) {
    assert.match(sql, new RegExp(String.raw`\b${column}\b`));
  }
  assert.match(sql, /primary key \(user_id, verse_id\)/);
});
