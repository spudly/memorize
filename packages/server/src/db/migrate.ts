import "../loadEnv.js";

import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import type { PoolClient } from "pg";

import { parseEnv } from "../env.js";

import { createPool } from "./pool.js";

const MIGRATIONS_DIR = join(fileURLToPath(import.meta.url), "..", "migrations");

const ensureMigrationsTable = (client: PoolClient) =>
  client.query(`
    create table if not exists _migrations (
      filename   text primary key,
      applied_at timestamptz not null default now()
    )
  `);

const getAppliedMigrations = async (client: PoolClient): Promise<Set<string>> => {
  const result = await client.query<{ filename: string }>("select filename from _migrations order by filename");
  return new Set(result.rows.map((r) => r.filename));
};

const getPendingFiles = async (applied: Set<string>): Promise<string[]> => {
  const files = await readdir(MIGRATIONS_DIR);
  return files.filter((f) => f.endsWith(".sql") && !applied.has(f)).sort();
};

const applyMigration = async (client: PoolClient, file: string) => {
  const sql = await readFile(join(MIGRATIONS_DIR, file), "utf8");
  console.log(`Applying migration: ${file}`);
  await client.query(sql);
  await client.query("insert into _migrations (filename) values ($1)", [file]);
};

const run = async () => {
  const pool = createPool(parseEnv());
  const client = await pool.connect();
  try {
    await client.query("begin");
    await ensureMigrationsTable(client);
    const applied = await getAppliedMigrations(client);
    for (const file of await getPendingFiles(applied)) {
      await applyMigration(client, file);
    }
    await client.query("commit");
    console.log("Migrations complete.");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
    await pool.end();
  }
};

await run();
