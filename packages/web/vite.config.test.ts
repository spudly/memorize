import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

/**
 * Regression guard for #63: the production build must compile with
 * VITE_USE_GOSPEL_PROXY=1 so no-key visitors search the full library
 * through the same-origin proxy instead of the built-in demo set. The
 * flag reaching the *build* is the whole point: runtime/deployment env
 * plumbing never reliably reached the Vite build, so the 2026-10-28
 * production bundle constant-folded the proxy branch of
 * src/lib/gospel.ts away. Vite reads .env.production from disk at
 * build time, which no deployment-env plumbing can lose. (The second
 * guard that used to live here pinned the same flag in vercel.json;
 * that file was removed when Vercel was retired in #198.)
 */

const webRoot = dirname(fileURLToPath(import.meta.url));

function readWebFile(name: string) {
  return readFileSync(join(webRoot, name), "utf8");
}

await test(".env.production sets VITE_USE_GOSPEL_PROXY=1 for production builds", () => {
  const envProduction = readWebFile(".env.production");
  assert.match(envProduction, /^VITE_USE_GOSPEL_PROXY=1$/m);
});
